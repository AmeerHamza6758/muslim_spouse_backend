import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SubscriptionsService } from './subscriptions.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionStatus, UserSubscription } from './entities/user-subscription.entity';
import { User } from 'src/users/entities/user.entity';
import { PlanTier } from '@app/common';

@Injectable()
export class SubscriptionRenewalService {
  private readonly logger = new Logger(SubscriptionRenewalService.name);

  constructor(
    private readonly subscriptionsService: SubscriptionsService,
    @InjectRepository(UserSubscription)
    private readonly userSubscriptionRepository: Repository<UserSubscription>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Process expired subscriptions daily at midnight
   * Handles FREE plan expiration and auto-renewal
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleExpiredSubscriptions() {
    this.logger.log('Processing expired subscriptions...');
    try {
      await this.subscriptionsService.processExpiredSubscriptions();
      this.logger.log('Expired subscriptions processed successfully');
    } catch (error) {
      this.logger.error('Error processing expired subscriptions', error);
    }
  }

  /**
   * Reconcile subscriptions from Stripe periodically
   * Runs every 6 hours to catch missed webhooks
   */
  @Cron('0 */6 * * *') // Every 6 hours
  async reconcileSubscriptionsFromStripe() {
    this.logger.log('Starting periodic subscription reconciliation from Stripe...');
    try {
      // Get all users with Stripe customer IDs and active subscriptions
      const usersWithSubscriptions = await this.userRepository
        .createQueryBuilder('user')
        .innerJoin('user_subscriptions', 'sub', 'sub.user_id = user.id')
        .where('user.stripe_cust_id IS NOT NULL')
        .andWhere('sub.is_active = :isActive', { isActive: true })
        .andWhere('sub.deleted_at IS NULL')
        .select('DISTINCT user.id', 'id')
        .getRawMany();

      let totalUpdated = 0;
      let totalErrors = 0;

      for (const user of usersWithSubscriptions) {
        try {
          const result = await this.subscriptionsService.reconcileUserSubscriptionsFromStripe(
            user.id,
          );
          totalUpdated += result.updated;
          totalErrors += result.errors;
        } catch (error) {
          this.logger.error(
            `Failed to reconcile subscriptions for user ${user.id}: ${error.message}`,
          );
          totalErrors++;
        }
      }

      this.logger.log(
        `Reconciliation complete: ${totalUpdated} subscriptions updated, ${totalErrors} errors`,
      );
    } catch (error) {
      this.logger.error('Error during periodic reconciliation', error);
    }
  }

  /**
   * Handle FREE plan expiration and auto-renewal
   * Runs daily to check for expired FREE plans and renew them if no paid subscription exists
   */
  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async handleFreePlanRenewal() {
    this.logger.log('Processing FREE plan renewals...');
    try {
      const now = new Date();

      // Find expired FREE plan subscriptions
      const expiredFreeSubscriptions = await this.userSubscriptionRepository
        .createQueryBuilder('sub')
        .innerJoin('sub.plan', 'plan')
        .where('plan.tier = :freeTier', { freeTier: PlanTier.FREE })
        .andWhere('sub.is_active = :isActive', { isActive: true })
        .andWhere('sub.end_date <= :now', { now })
        .andWhere('sub.deleted_at IS NULL')
        .getMany();

      for (const subscription of expiredFreeSubscriptions) {
        try {
          // Check if user has any active paid subscriptions
          const activePaidSubscription = await this.userSubscriptionRepository
            .createQueryBuilder('sub')
            .innerJoin('sub.plan', 'plan')
            .where('sub.user_id = :userId', { userId: subscription.user_id })
            .andWhere('sub.is_active = :isActive', { isActive: true })
            .andWhere('sub.deleted_at IS NULL')
            .andWhere('plan.tier != :freeTier', { freeTier: PlanTier.FREE })
            .getOne();

          if (activePaidSubscription) {
            // User has active paid subscription, expire FREE plan
            subscription.isActive = false;
            subscription.status = SubscriptionStatus.EXPIRED;
            await this.userSubscriptionRepository.save(subscription);
            this.logger.log(
              `Expired FREE plan for user ${subscription.user_id} (has active paid subscription)`,
            );
          } else {
            // Renew FREE plan for another month
            subscription.startDate = now;
            const newEndDate = new Date(now);
            newEndDate.setMonth(newEndDate.getMonth() + 1);
            subscription.endDate = newEndDate;
            await this.userSubscriptionRepository.save(subscription);
            this.logger.log(
              `Renewed FREE plan for user ${subscription.user_id} for another month`,
            );
          }
        } catch (error) {
          this.logger.error(
            `Failed to process FREE plan renewal for subscription ${subscription.id}: ${error.message}`,
          );
        }
      }

      this.logger.log('FREE plan renewals processed successfully');
    } catch (error) {
      this.logger.error('Error processing FREE plan renewals', error);
    }
  }
}
