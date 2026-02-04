import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { ModuleRef } from '@nestjs/core';
import { User } from 'src/users/entities/user.entity';
import { Feature } from 'src/subscriptions/entities/features.entity';
import { UserSubscription } from 'src/subscriptions/entities/user-subscription.entity';
import { PlanFeature } from 'src/subscriptions/entities/plan-feature.entity';
import { UserFeatureUsage } from 'src/subscriptions/entities/user-feature-usage.entity';
import { FEATURE_KEYS } from '../helpers/constants';

interface FeatureAccessOptions {
  featureKey: string;
  allowOnLimitReached?: boolean;
}

@Injectable()
export class FeatureAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @InjectRepository(Feature)
    private readonly featureRepository: Repository<Feature>,
    @InjectRepository(UserSubscription)
    private readonly userSubscriptionRepository: Repository<UserSubscription>,
    @InjectRepository(PlanFeature)
    private readonly planFeatureRepository: Repository<PlanFeature>,
    @InjectRepository(UserFeatureUsage)
    private readonly userFeatureUsageRepository: Repository<UserFeatureUsage>,
    private readonly moduleRef: ModuleRef,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user: User = request.user;
    return true;

    // if (!user) {
    //   throw new ForbiddenException('User not authenticated');
    // }

    // const featureOptions = this.reflector.get<FeatureAccessOptions>(
    //   REQUIRE_FEATURE_KEY,
    //   context.getHandler(),
    // );

    // if (!featureOptions) {
    //   return true;
    // }

    // const { featureKey, allowOnLimitReached = false } = featureOptions;

    // const feature = await this.featureRepository.findOne({
    //   where: { key: featureKey, deleted_at: IsNull() },
    // });

    // if (!feature) {
    //   throw new NotFoundException(`Feature "${featureKey}" not found`);
    // }

    // const subscription = await this.userSubscriptionRepository.findOne({
    //   where: {
    //     user_id: user.id,
    //     isActive: true,
    //     deleted_at: IsNull(),
    //   },
    //   relations: ['plan'],
    // });

    // if (!subscription) {
    //   throw new ForbiddenException(
    //     'Active subscription required to access this feature',
    //   );
    // }

    // const planFeature = await this.planFeatureRepository.findOne({
    //   where: {
    //     plan_id: subscription.plan_id,
    //     feature_id: feature.id,
    //   },
    // });

    // if (!planFeature || !planFeature.enabled) {
    //   throw new ForbiddenException(
    //     `Feature "${feature.name}" is not available in your current plan`,
    //   );
    // }

    // if (feature.is_count_based && planFeature.intros_count !== null) {
    //   if (allowOnLimitReached) {
    //     return true;
    //   }

    //   if (featureKey === FEATURE_KEYS.INTROS) {
    //     const chatId = request.params?.chatId;
    //     if (chatId) {
    //       const chatIdNumber = parseInt(chatId, 10);
    //       if (!isNaN(chatIdNumber)) {
    //         try {
    //           // Dynamically get ChatHelperService using token to avoid circular dependency
    //           const chatHelperService = this.moduleRef.get('ChatHelperService', {
    //             strict: false,
    //           });

    //           if (chatHelperService) {
    //             // Check if this is the first message in the chat
    //             const isFirstMessage =
    //               await chatHelperService.isFirstMessageInChat(chatIdNumber);

    //             // Only enforce limit for first message (new introduction)
    //             if (!isFirstMessage) {
    //               // Not a first message, allow access
    //               return true;
    //             }
    //           }
    //         } catch (error) {
    //           // If ChatHelperService is not available, continue with limit check
    //           // This handles cases where ChatsModule might not be loaded
    //         }
    //       }
    //     }
    //   }

    //   // Check remaining count
    //   const hasRemainingCount = await this.checkRemainingCount(
    //     user.id,
    //     subscription.id,
    //     feature.id,
    //     planFeature.intros_count,
    //   );

    //   if (!hasRemainingCount) {
    //     throw new ForbiddenException(
    //       `You have reached your limit of ${planFeature.intros_count} introductions. You cannot start new chats.`,
    //     );
    //   }
    // }

    // return true;
  }

    // Check if user has remaining count for a count-based feature
  private async checkRemainingCount(
    userId: number,
    subscriptionId: number,
    featureId: number,
    limit: number,
  ): Promise<boolean> {
    const totalUsage = await this.userFeatureUsageRepository
      .createQueryBuilder('usage')
      .select('SUM(usage.usage_count)', 'total')
      .where('usage.user_id = :userId', { userId })
      .andWhere('usage.subscription_id = :subscriptionId', { subscriptionId })
      .andWhere('usage.feature_id = :featureId', { featureId })
      .andWhere('usage.deleted_at IS NULL')
      .getRawOne();

    const currentUsage = Number(totalUsage?.total || 0);
    return currentUsage < limit;
  }
}
