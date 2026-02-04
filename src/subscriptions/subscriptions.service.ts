import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, LessThanOrEqual } from 'typeorm';
import { Plan } from './entities/plan.entity';
import { Feature } from './entities/features.entity';
import { PlanFeature } from './entities/plan-feature.entity';
import { UserSubscription, SubscriptionStatus } from './entities/user-subscription.entity';
import { UserFeatureUsage } from './entities/user-feature-usage.entity';
import { StripeWebhookEvent } from './entities/stripe-webhook-event.entity';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { AssignFeatureToPlanDto } from './dto/assign-feature-to-plan.dto';
import { TrackFeatureUsageDto } from './dto/track-feature-usage.dto';
import {
  BillingStatisticsQueryDto,
  BillingPeriodFilter,
} from './dto/billing-statistics-query.dto';
import {
  BillingStatisticsResponseDto,
  MonthlyRevenueDto,
} from './dto/billing-statistics-response.dto';
import { PricingUtil } from './utils/pricing.util';
import { User } from 'src/users/entities/user.entity';
import { StripeService } from 'src/stripe/stripe.service';
import { UsersService } from 'src/users/users.service';
import { Inject, forwardRef } from '@nestjs/common';
import { BillingPeriod, FEATURE_KEYS, PlanTier } from '@app/common';
import Stripe from 'stripe';
import { PlanUtil } from '@app/common/helpers/plans.utils';
import { PlanQueryDto } from './dto/plan-query.dto';

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    @InjectRepository(Plan)
    private readonly planRepository: Repository<Plan>,
    @InjectRepository(Feature)
    private readonly featureRepository: Repository<Feature>,
    @InjectRepository(PlanFeature)
    private readonly planFeatureRepository: Repository<PlanFeature>,
    @InjectRepository(UserSubscription)
    private readonly userSubscriptionRepository: Repository<UserSubscription>,
    @InjectRepository(UserFeatureUsage)
    private readonly userFeatureUsageRepository: Repository<UserFeatureUsage>,
    @InjectRepository(StripeWebhookEvent)
    private readonly webhookEventRepository: Repository<StripeWebhookEvent>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly stripeService: StripeService,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
  ) { }

  // ========== Plans CRUD ==========

  /**
   * Validate interval_count based on billing period (Stripe limitations)
   * - day: 1-365 days
   * - week: 1-52 weeks
   * - month: 1-12 months
   * - year: 1-3 years
   */
  private validateIntervalCount(
    billingPeriod: BillingPeriod,
    intervalCount: number | null | undefined,
  ): void {
    if (billingPeriod === BillingPeriod.LIFETIME) {
      return;
    }

    if (!intervalCount || intervalCount < 1) {
      throw new BadRequestException(
        'interval_count is required and must be at least 1 for non-lifetime plans',
      );
    }

    switch (billingPeriod) {
      case BillingPeriod.DAY:
        if (intervalCount > 365) {
          throw new BadRequestException(
            'interval_count for daily prices cannot be greater than 365 (Stripe limitation)',
          );
        }
        break;
      case BillingPeriod.WEEK:
        if (intervalCount > 52) {
          throw new BadRequestException(
            'interval_count for weekly prices cannot be greater than 52 (Stripe limitation)',
          );
        }
        break;
      case BillingPeriod.MONTH:
        if (intervalCount > 12) {
          throw new BadRequestException(
            'interval_count for monthly prices cannot be greater than 12 (Stripe limitation)',
          );
        }
        break;
      case BillingPeriod.YEAR:
        if (intervalCount > 3) {
          throw new BadRequestException(
            'interval_count for yearly prices cannot be greater than 3 (Stripe limitation)',
          );
        }
        break;
    }
  }

  /**
    * Create a new subscription plan (Admin only)
    * Creates Stripe Product with BASE price and optional Coupon for discounts
    */
  async createPlan(createPlanDto: CreatePlanDto): Promise<Plan> {
    if (createPlanDto.tier === PlanTier.FREE) {
      throw new ForbiddenException('Free plans cannot be created via API. They are seeded automatically.');
    }

    // 2. Check for existing plan
    const existingPlan = await this.planRepository.findOne({
      where: { name: createPlanDto.name, deleted_at: IsNull() },
    });

    if (existingPlan) {
      throw new ConflictException(`Plan with name "${createPlanDto.name}" already exists`);
    }

    // 3. Validate interval_count based on billing period (Stripe limitations)
    const billingPeriod = createPlanDto.billing_period || BillingPeriod.MONTH;
    this.validateIntervalCount(billingPeriod, createPlanDto.interval_count);

    // 4. Validate discount dates
    if (
      createPlanDto.discount_valid_from &&
      createPlanDto.discount_valid_to &&
      new Date(createPlanDto.discount_valid_from) >= new Date(createPlanDto.discount_valid_to)
    ) {
      throw new BadRequestException('discount_valid_from must be before discount_valid_to');
    }

    // 5. Additional validations
    const validationErrors = PlanUtil.validatePlan(createPlanDto);
    if (validationErrors.length > 0) {
      throw new BadRequestException(validationErrors.join(', '));
    }

    // 6. Create plan entity (Stripe IDs will be created below for paid plans)
    // Convert enum to string for database storage
    const plan = this.planRepository.create({
      tier: createPlanDto.tier as string, // Convert enum to string
      name: createPlanDto.name,
      description: createPlanDto.description,
      price: createPlanDto.price,
      isActiveShow: createPlanDto.isActiveShow ?? true,
      is_active: createPlanDto.is_active ?? true,
      billing_period: billingPeriod,
      interval_count:
        createPlanDto.billing_period === BillingPeriod.LIFETIME ? null : createPlanDto.interval_count,
      discount_percentage: createPlanDto.discount_percentage ?? 0,
      discountValidFrom: createPlanDto.discount_valid_from,
      discountValidTo: createPlanDto.discount_valid_to,
      stripe_price_id: null,
      stripe_product_id: null,
    } as Plan);

    // Calculate final price for display
    plan.finalPrice = PlanUtil.calculateFinalPrice(plan);
    const savedPlan = await this.planRepository.save(plan);
    this.logger.log(`Plan created: ${savedPlan.name} (ID: ${savedPlan.id}, Tier: ${savedPlan.tier})`);

    // 7. Always create Stripe Product and Price for paid plans (not for FREE plans)
    if (savedPlan.tier !== PlanTier.FREE) {
      try {
        const productName = this.generateStripeProductName(savedPlan);
        // Create Stripe Product
        const stripeProduct = await this.stripeService.createProduct(
          productName,
          savedPlan.description || undefined,
          {
            plan_id: savedPlan.id.toString(),
            tier: savedPlan.tier,
            billing_period: savedPlan.billing_period,
            interval_count: savedPlan.interval_count?.toString() || '1',
          },
        );
        this.logger.log(`Stripe Product created: ${stripeProduct.id}`);
        // Create Stripe Price with BASE PRICE (no discount)
        const priceAmount = Number(savedPlan.price);

        if (isNaN(priceAmount)) {
          throw new BadRequestException(`Invalid price value: ${savedPlan.price}`);
        }

        const stripePrice = await this.stripeService.createPrice(
          stripeProduct.id,
          priceAmount, // USE BASE PRICE (converted to number)
          savedPlan.billing_period,
          savedPlan.interval_count || 1,
          'usd',
          {
            plan_id: savedPlan.id.toString(),
            tier: savedPlan.tier,
            base_price: priceAmount.toString(),
          },
        );
        this.logger.log(`Stripe Price created: ${stripePrice.id}`);

        // Update plan with Stripe IDs (always overwrite any provided IDs)
        savedPlan.stripe_product_id = stripeProduct.id;
        savedPlan.stripe_price_id = stripePrice.id;
        await this.planRepository.save(savedPlan);

        // 8. Create Stripe Coupon if discount is specified
        if (savedPlan.discount_percentage && savedPlan.discount_percentage > 0) {
          try {
            const coupon = await this.stripeService.createOrUpdateCoupon({
              planId: savedPlan.id,
              discountPercentage: savedPlan.discount_percentage,
              validFrom: savedPlan.discountValidFrom,
              validTo: savedPlan.discountValidTo,
            });

            savedPlan.stripe_coupon_id = coupon.id;
            await this.planRepository.save(savedPlan);
            this.logger.log(`Stripe Coupon created for plan "${savedPlan.name}": ${coupon.id}`);
          } catch (couponError) {
            this.logger.error(
              `Failed to create Stripe Coupon for plan "${savedPlan.name}": ${couponError.message}`,
              couponError.stack,
            );
          }
        }
      } catch (error) {
        this.logger.error(
          `Failed to create Stripe Product/Price for plan "${savedPlan.name}": ${error.message}`,
          error.stack,
        );
      }
    } else {
      this.logger.log(`Skipping Stripe Product/Price creation for FREE plan "${savedPlan.name}"`);
    }
    return savedPlan;
  }

  /**
    * Generate descriptive Stripe product name
    */
  private generateStripeProductName(plan: Plan): string {
    const tierName = plan.tier.charAt(0).toUpperCase() + plan.tier.slice(1);

    if (plan.billing_period === BillingPeriod.LIFETIME) {
      return `${tierName} - ${plan.name} (Lifetime Access)`;
    }

    const count = plan.interval_count || 1;
    let periodText = '';

    if (count === 1) {
      const periodMap = {
        [BillingPeriod.DAY]: 'Daily',
        [BillingPeriod.WEEK]: 'Weekly',
        [BillingPeriod.MONTH]: 'Monthly',
        [BillingPeriod.YEAR]: 'Annual',
      };
      periodText = periodMap[plan.billing_period];
    } else {
      switch (plan.billing_period) {
        case BillingPeriod.DAY:
          periodText = `${count}-Day`;
          break;
        case BillingPeriod.WEEK:
          periodText = `${count}-Week`;
          break;
        case BillingPeriod.MONTH:
          periodText = count === 3 ? 'Quarterly' : count === 6 ? 'Semi-Annual' : `${count}-Month`;
          break;
        case BillingPeriod.YEAR:
          periodText = `${count}-Year`;
          break;
      }
    }

    return `${tierName} - ${plan.name} (${periodText})`;
  }

  /**
   * Update plan discount
   */
  async updatePlanDiscount(
    planId: number,
    discountPercentage: number,
    validFrom?: Date,
    validTo?: Date,
  ): Promise<Plan> {
    const plan = await this.findPlanById(planId);

    // Delete old coupon if exists
    if (plan.stripe_coupon_id) {
      await this.stripeService.deleteCoupon(plan.stripe_coupon_id);
    }

    // Update plan
    plan.discount_percentage = discountPercentage;
    plan.discountValidFrom = validFrom || null;
    plan.discountValidTo = validTo || null;
    plan.finalPrice = PlanUtil.calculateFinalPrice(plan);

    await this.planRepository.save(plan);

    // Create new coupon if discount > 0
    if (discountPercentage > 0) {
      const coupon = await this.stripeService.createOrUpdateCoupon({
        planId: plan.id,
        discountPercentage,
        validFrom,
        validTo,
      });

      plan.stripe_coupon_id = coupon.id;
      await this.planRepository.save(plan);

      this.logger.log(`Discount updated for plan "${plan.name}": ${discountPercentage}%`);
    } else {
      plan.stripe_coupon_id = null;
      await this.planRepository.save(plan);
      this.logger.log(`Discount removed from plan "${plan.name}"`);
    }

    return plan;
  }

  async findAllPlans(filters: PlanQueryDto): Promise<Plan[]> {
    const qb = this.planRepository
      .createQueryBuilder('plan')
      .leftJoinAndSelect('plan.planFeatures', 'planFeatures')
      .leftJoinAndSelect('planFeatures.feature', 'feature')
      .where('plan.deleted_at IS NULL');

    // Filter by plan ID
    if (filters?.id !== undefined && filters.id !== null && !isNaN(Number(filters.id))) {
      qb.andWhere('plan.id = :id', { id: Number(filters.id) });
    }

    // Helper function to convert string to boolean
    const stringToBoolean = (value: string | boolean | undefined): boolean | undefined => {
      if (value === undefined || value === null) {
        return undefined;
      }
      if (typeof value === 'boolean') {
        return value;
      }
      if (typeof value === 'string') {
        const normalized = value.toLowerCase().trim();
        if (normalized === 'true' || normalized === '1') {
          return true;
        }
        if (normalized === 'false' || normalized === '0') {
          return false;
        }
      }
      return undefined;
    };

    // Filter by "visible to users" - convert string to boolean if needed
    const isActiveShowValue = stringToBoolean(filters?.isActiveShow);
    if (isActiveShowValue !== undefined) {
      qb.andWhere('plan.is_active_show = :isActiveShow', { isActiveShow: isActiveShowValue });
      this.logger.debug(`Applied isActiveShow filter: ${isActiveShowValue} (converted from: ${filters?.isActiveShow})`);
    }

    // Filter by "enabled for subscription" - convert string to boolean if needed
    const isActiveValue = stringToBoolean(filters?.isActive);
    if (isActiveValue !== undefined) {
      qb.andWhere('plan.is_active = :isActive', { isActive: isActiveValue });
      this.logger.debug(`Applied isActive filter: ${isActiveValue} (converted from: ${filters?.isActive})`);
    }
    qb.orderBy('plan.price', 'ASC').addOrderBy('plan.created_at', 'DESC');
    // this.logger.debug(`findAllPlans filters: ${JSON.stringify(filters)}`);
    // this.logger.debug(`findAllPlans SQL: ${qb.getSql()}`);
    // this.logger.debug(`findAllPlans parameters: ${JSON.stringify(qb.getParameters())}`);

    const results = await qb.getMany();
    // this.logger.debug(`findAllPlans results count: ${results.length}`);
    return results;
  }

  async findPlanById(id: number): Promise<Plan> {
    const plan = await this.planRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['planFeatures', 'planFeatures.feature'],
    });

    if (!plan) {
      throw new NotFoundException(`Plan with ID ${id} not found`);
    }

    // Ensure final_price is calculated
    // if (plan.finalPrice === null || plan.finalPrice === undefined) {
    //   plan.finalPrice = PricingUtil.calculateFinalPrice(plan);
    //   await this.planRepository.save(plan);
    // }
    return plan;
  }

  async updatePlan(
    id: number,
    updatePlanDto: UpdatePlanDto,
  ): Promise<Plan> {
    const plan = await this.findPlanById(id);

    // Check if plan has any subscriptions (active or inactive)
    const hasSubscriptions = await this.hasAnySubscriptions(id);

    // If plan has subscriptions, restrict updates to non-breaking fields only
    if (hasSubscriptions) {
      const restrictedFields: string[] = [];

      // Check for restricted field changes
      if (updatePlanDto.price !== undefined && updatePlanDto.price !== plan.price) {
        restrictedFields.push('price');
      }
      if (
        updatePlanDto.billing_period !== undefined &&
        updatePlanDto.billing_period !== plan.billing_period
      ) {
        restrictedFields.push('billing_period');
      }
      if (updatePlanDto.interval_count !== undefined) {
        const currentIntervalCount = plan.interval_count ?? null;
        const newIntervalCount = updatePlanDto.interval_count ?? null;
        if (currentIntervalCount !== newIntervalCount) {
          restrictedFields.push('interval_count (duration)');
        }
      }
      if (
        updatePlanDto.stripe_product_id !== undefined &&
        updatePlanDto.stripe_product_id !== plan.stripe_product_id
      ) {
        restrictedFields.push('stripe_product_id');
      }
      if (
        updatePlanDto.stripe_price_id !== undefined &&
        updatePlanDto.stripe_price_id !== plan.stripe_price_id
      ) {
        restrictedFields.push('stripe_price_id');
      }

      // Throw error if any restricted fields are being changed
      if (restrictedFields.length > 0) {
        throw new BadRequestException(
          `Cannot update restricted fields for a plan that has user subscriptions. ` +
          `Restricted fields: ${restrictedFields.join(', ')}. ` +
          `Only isActiveShow and is_active can be updated for subscribed plans.`,
        );
      }

      // Only allow updates to non-breaking fields
      if (updatePlanDto.isActiveShow !== undefined) {
        plan.isActiveShow = updatePlanDto.isActiveShow;
      }
      if (updatePlanDto.is_active !== undefined) {
        plan.is_active = updatePlanDto.is_active;
      }

      const updatedPlan = await this.planRepository.save(plan);
      this.logger.log(
        `Plan "${plan.name}" (ID: ${plan.id}) updated (restricted mode - only visibility/active status changed)`,
      );
      return updatedPlan;
    }

    // If plan has no subscriptions, allow full updates
    // Validate interval_count based on billing period (Stripe limitations)
    const billingPeriod = updatePlanDto.billing_period ?? plan.billing_period;
    const intervalCount = updatePlanDto.interval_count ?? plan.interval_count;
    this.validateIntervalCount(billingPeriod, intervalCount);

    // Check for duplicate plan name if name is being updated
    if (updatePlanDto.name && updatePlanDto.name !== plan.name) {
      const existingPlan = await this.planRepository.findOne({
        where: { name: updatePlanDto.name, deleted_at: IsNull() },
      });

      if (existingPlan && existingPlan.id !== id) {
        throw new ConflictException(
          `Plan with name "${updatePlanDto.name}" already exists`,
        );
      }
    }

    // Track changes for Stripe updates
    const nameChanged = updatePlanDto.name && updatePlanDto.name !== plan.name;
    const descriptionChanged =
      updatePlanDto.description !== undefined &&
      updatePlanDto.description !== plan.description;
    const priceChanged = updatePlanDto.price !== undefined && updatePlanDto.price !== plan.price;
    const billingPeriodChanged =
      updatePlanDto.billing_period !== undefined &&
      updatePlanDto.billing_period !== plan.billing_period;
    const currentIntervalCount = plan.interval_count ?? null;
    const newIntervalCount = updatePlanDto.interval_count ?? null;
    const intervalCountChanged =
      updatePlanDto.interval_count !== undefined &&
      currentIntervalCount !== newIntervalCount;
    const discountValidFromChanged =
      updatePlanDto.discount_valid_from !== undefined &&
      ((updatePlanDto.discount_valid_from === null) !== (plan.discountValidFrom === null) ||
        (updatePlanDto.discount_valid_from !== null &&
          plan.discountValidFrom !== null &&
          new Date(updatePlanDto.discount_valid_from).getTime() !== plan.discountValidFrom.getTime()));
    const discountValidToChanged =
      updatePlanDto.discount_valid_to !== undefined &&
      ((updatePlanDto.discount_valid_to === null) !== (plan.discountValidTo === null) ||
        (updatePlanDto.discount_valid_to !== null &&
          plan.discountValidTo !== null &&
          new Date(updatePlanDto.discount_valid_to).getTime() !== plan.discountValidTo.getTime()));
    const discountChanged =
      (updatePlanDto.discount_percentage !== undefined &&
        updatePlanDto.discount_percentage !== plan.discount_percentage) ||
      discountValidFromChanged ||
      discountValidToChanged;

    // Update plan fields (full update allowed since plan has no subscriptions)
    Object.assign(plan, {
      tier: updatePlanDto.tier ? (updatePlanDto.tier as string) : plan.tier, // Convert enum to string
      name: updatePlanDto.name ?? plan.name,
      description: updatePlanDto.description ?? plan.description,
      price: updatePlanDto.price ?? plan.price,
      isActiveShow:
        updatePlanDto.isActiveShow !== undefined
          ? updatePlanDto.isActiveShow
          : plan.isActiveShow,
      is_active:
        updatePlanDto.is_active !== undefined
          ? updatePlanDto.is_active
          : plan.is_active,
      billing_period:
        updatePlanDto.billing_period ?? plan.billing_period,
      interval_count:
        updatePlanDto.interval_count !== undefined
          ? updatePlanDto.interval_count
          : plan.interval_count,
      discount_percentage:
        updatePlanDto.discount_percentage !== undefined
          ? updatePlanDto.discount_percentage
          : plan.discount_percentage,
      discountValidFrom:
        updatePlanDto.discount_valid_from !== undefined
          ? updatePlanDto.discount_valid_from
          : plan.discountValidFrom,
      discountValidTo:
        updatePlanDto.discount_valid_to !== undefined
          ? updatePlanDto.discount_valid_to
          : plan.discountValidTo,
      stripe_price_id:
        updatePlanDto.stripe_price_id ?? plan.stripe_price_id,
      stripe_product_id:
        updatePlanDto.stripe_product_id ?? plan.stripe_product_id,
    });

    const updatedPlan = await this.planRepository.save(plan);

    // Recalculate and update final_price
    updatedPlan.finalPrice = PricingUtil.calculateFinalPrice(updatedPlan);
    await this.planRepository.save(updatedPlan);

    // Handle Stripe updates if plan has Stripe IDs
    if (updatedPlan.stripe_product_id) {
      try {
        // Update Stripe Product if name or description changed
        if (nameChanged || descriptionChanged) {
          await this.stripeService.updateProduct(
            updatedPlan.stripe_product_id,
            updatedPlan.name,
            updatedPlan.description || undefined,
            {
              plan_id: updatedPlan.id.toString(),
              tier: updatedPlan.tier,
              billing_period: updatedPlan.billing_period,
            },
          );
        }

        // Create new Stripe Price if price, billing period, interval count, or discount changed
        // (Stripe prices are immutable, so we need to create a new one)
        if (
          (priceChanged || billingPeriodChanged || intervalCountChanged || discountChanged) &&
          updatedPlan.stripe_price_id
        ) {
          const finalPrice =
            updatedPlan.finalPrice || PricingUtil.calculateFinalPrice(updatedPlan);
          const newStripePrice = await this.stripeService.createPrice(
            updatedPlan.stripe_product_id,
            finalPrice,
            updatedPlan.billing_period,
            updatedPlan.interval_count || 1,
            'usd',
            {
              plan_id: updatedPlan.id.toString(),
              tier: updatedPlan.tier,
            },
          );

          // Update plan with new price ID
          updatedPlan.stripe_price_id = newStripePrice.id;
          await this.planRepository.save(updatedPlan);
        }
      } catch (error) {
        // Log error but don't fail plan update
        this.logger.error(
          `Failed to update Stripe Product/Price for plan "${updatedPlan.name}" (ID: ${updatedPlan.id}): ${error.message}`,
          error.stack,
        );
      }
    } else if (
      // If no Stripe product exists but plan should have one, create it
      !updatePlanDto.stripe_product_id &&
      !updatePlanDto.stripe_price_id
    ) {
      try {
        // Automatically create Stripe Product and Price if they don't exist
        const stripeProduct = await this.stripeService.createProduct(
          updatedPlan.name,
          updatedPlan.description || undefined,
          {
            plan_id: updatedPlan.id.toString(),
            tier: updatedPlan.tier,
            billing_period: updatedPlan.billing_period,
          },
        );

        const finalPrice =
          updatedPlan.finalPrice || PricingUtil.calculateFinalPrice(updatedPlan);
        const stripePrice = await this.stripeService.createPrice(
          stripeProduct.id,
          updatedPlan.price, // USE BASE PRICE
          updatedPlan.billing_period,
          updatedPlan.interval_count || 1,
          'usd',
          {
            plan_id: updatedPlan.id.toString(),
            tier: updatedPlan.tier,
            base_price: updatedPlan.price.toString(),
          },
        );

        updatedPlan.stripe_product_id = stripeProduct.id;
        updatedPlan.stripe_price_id = stripePrice.id;
        await this.planRepository.save(updatedPlan);
      } catch (error) {
        // Log error but don't fail plan update
        console.error('Failed to create Stripe Product/Price automatically:', error);
      }
    }

    return updatedPlan;
  }

  async deletePlan(id: number): Promise<void> {
    const plan = await this.findPlanById(id);
    if (!plan) {
      throw new NotFoundException(`Plan with ID ${id} not found`);
    }
    // Check if plan has active subscriptions
    const hasSubscriptions = await this.hasActiveSubscriptions(id);
    if (hasSubscriptions) {
      throw new ConflictException(
        'Cannot delete plan that has active subscriptions. Please cancel all subscriptions first.',
      );
    }

    // Soft delete
    await this.planRepository.softDelete(id);
    this.logger.log(`Plan "${plan.name}" (ID: ${id}) soft deleted`);
  }

  // Check if a plan has any active subscriptions
  private async hasActiveSubscriptions(planId: number): Promise<boolean> {
    const count = await this.userSubscriptionRepository.count({
      where: {
        plan_id: planId,
        isActive: true,
        deleted_at: IsNull(),
      },
    });

    return count > 0;
  }

  // Check if a plan has any subscriptions (active or inactive)
  private async hasAnySubscriptions(planId: number): Promise<boolean> {
    const count = await this.userSubscriptionRepository.count({
      where: {
        plan_id: planId,
        deleted_at: IsNull(),
      },
    });

    return count > 0;
  }

  // ========== Features ==========

  async findAllFeatures(): Promise<Feature[]> {
    return await this.featureRepository.find();
  }

  async findFeatureById(id: number): Promise<Feature> {
    const feature = await this.featureRepository.findOne({
      where: { id },
    });
    if (!feature) {
      throw new NotFoundException(`Feature with ID ${id} not found`);
    }
    return feature;
  }

  // ========== Plan Features (Assign Features to Plans) ==========

  async assignFeatureToPlan(
    planId: number,
    assignDto: AssignFeatureToPlanDto,
  ): Promise<PlanFeature> {
    const plan = await this.findPlanById(planId);
    const feature = await this.findFeatureById(assignDto.feature_id);

    const existing = await this.planFeatureRepository.findOne({
      where: {
        plan_id: planId,
        feature_id: assignDto.feature_id,
      },
    });

    if (existing) {
      // Update existing assignment
      existing.intros_count = assignDto.intros_count ?? existing.intros_count;
      existing.enabled = assignDto.enabled ?? existing.enabled;
      return await this.planFeatureRepository.save(existing);
    }
    // Create new assignment
    const planFeature = this.planFeatureRepository.create({
      plan_id: planId,
      feature_id: assignDto.feature_id,
      intros_count: feature.is_count_based ? assignDto.intros_count : undefined,
      enabled: assignDto.enabled ?? true,
    });
    const saved = await this.planFeatureRepository.save(planFeature);
    this.logger.log(
      `Feature "${feature.name}" (ID: ${feature.id}) assigned to plan "${plan.name}" (ID: ${planId})`,
    );
    return saved;
  }

  async removeFeatureFromPlan(
    planId: number,
    featureId: number,
  ): Promise<void> {
    const plan = await this.findPlanById(planId);
    const feature = await this.findFeatureById(featureId);

    const planFeature = await this.planFeatureRepository.findOne({
      where: {
        plan_id: planId,
        feature_id: featureId,
      },
      relations: ['feature'],
    });

    if (!planFeature) {
      throw new NotFoundException(
        `Feature "${feature.name}" (ID: ${featureId}) is not assigned to plan "${plan.name}" (ID: ${planId})`,
      );
    }

    // Check if plan has active subscriptions - warn but allow removal
    // (Business decision: allow removal but log warning for audit)
    const hasActiveSubscriptions = await this.hasActiveSubscriptions(planId);
    if (hasActiveSubscriptions) {
      this.logger.warn(
        `Removing feature "${feature.name}" (ID: ${featureId}) from plan "${plan.name}" (ID: ${planId}) which has active subscriptions. This may affect existing users.`,
      );
    }

    await this.planFeatureRepository.remove(planFeature);
    this.logger.log(
      `Feature "${feature.name}" (ID: ${featureId}) removed from plan "${plan.name}" (ID: ${planId})`,
    );
  }

  async getPlanFeatures(planId: number): Promise<PlanFeature[]> {
    await this.findPlanById(planId);

    const planFeatures = await this.planFeatureRepository.find({
      where: {
        plan_id: planId,
      },
      relations: ['feature'],
      order: {
        created_at: 'ASC',
      },
    });

    return planFeatures;
  }

  // ========== User Subscriptions ==========

  /**
    * Create checkout session for user subscription
    * ONLY applies discount if currently within valid date range
    */
  async createCheckoutSession(
    planId: number,
    userId: number,
    successUrl: string,
    cancelUrl: string,
  ): Promise<{
    sessionUrl: string;
    sessionId: string;
    discountApplied: boolean;
    finalPrice: number;
  }> {
    const plan = await this.findPlanById(planId);
    // Prevent subscription to FREE plan via checkout (should be automatic)
    if (plan.tier === PlanTier.FREE) {
      throw new BadRequestException('FREE plan subscription is automatic and cannot be purchased');
    }

    if (!plan.is_active) {
      throw new BadRequestException('This plan is not available for subscription');
    }

    if (!plan.stripe_price_id) {
      throw new BadRequestException('Plan does not have a Stripe Price ID');
    }

    // Ensure user has Stripe customer ID
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.stripe_cust_id) {
      throw new BadRequestException(
        'User does not have a Stripe customer ID. Please complete registration first.',
      );
    }

    // Cancel all existing active subscriptions (including FREE plan) before creating paid subscription
    await this.cancelAllActiveSubscriptions(userId);
    this.logger.log(`Cancelled existing subscriptions for user ${userId} before creating paid subscription`);

    // Check if discount is CURRENTLY active
    const isDiscountActive = PlanUtil.isDiscountActive(plan);
    const couponId = isDiscountActive && plan.stripe_coupon_id ? plan.stripe_coupon_id : undefined;
    const finalPrice = PlanUtil.calculateFinalPrice(plan);

    if (isDiscountActive && couponId) {
      this.logger.log(
        `Creating checkout WITH discount: Plan "${plan.name}", ${plan.discount_percentage}% off (Coupon: ${couponId})`,
      );
    } else if (plan.discount_percentage > 0 && !isDiscountActive) {
      const discountStatus = PlanUtil.getDiscountStatus(plan);
      this.logger.log(
        `Discount exists but NOT active for plan "${plan.name}": ${discountStatus.message}`,
      );
    } else {
      this.logger.log(`Creating checkout at full price: Plan "${plan.name}", $${plan.price}`);
    }

    const session = await this.stripeService.createCheckoutSession({
      priceId: plan.stripe_price_id,
      successUrl,
      cancelUrl,
      customerId: user.stripe_cust_id, // Use existing Stripe customer
      couponId, // Only applied if discount is currently active
      metadata: {
        plan_id: plan.id.toString(),
        user_id: userId.toString(),
        discount_applied: isDiscountActive ? 'true' : 'false',
        base_price: plan.price.toString(),
        final_price: finalPrice.toString(),
        discount_percentage: plan.discount_percentage?.toString() || '0',
      },
    });
    console.log(session, 'here is session')
    // Handle nullable session.url from Stripe
    if (!session.url) {
      this.logger.error(`Stripe checkout session created but URL is null: ${session.id}`);
      throw new BadRequestException('Failed to create checkout session URL');
    }

    return {
      sessionUrl: session.url,
      sessionId: session.id,
      discountApplied: isDiscountActive,
      finalPrice,
    };
  }

  async getUserActiveSubscription(
    userId: number,
  ): Promise<UserSubscription | null> {
    return await this.userSubscriptionRepository.findOne({
      where: {
        user_id: userId,
        isActive: true,
        deleted_at: IsNull(),
      },
      relations: ['plan', 'plan.planFeatures', 'plan.planFeatures.feature'],
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Subscribe user to FREE plan automatically after registration
   * FREE plan subscriptions don't require Stripe
   * Only subscribes if user has no active paid subscriptions
   */
  async subscribeUserToFreePlan(userId: number): Promise<UserSubscription> {
    // Find free tier plan
    const freePlan = await this.planRepository.findOne({
      where: {
        tier: PlanTier.FREE,
        is_active: true,
        deleted_at: IsNull(),
      },
    });

    if (!freePlan) {
      this.logger.warn('FREE plan not found. User will not have default subscription.');
      throw new NotFoundException('FREE plan not found in the system');
    }

    // Check if user has any active paid subscriptions
    const activePaidSubscription = await this.userSubscriptionRepository
      .createQueryBuilder('subscription')
      .innerJoin('subscription.plan', 'plan')
      .where('subscription.user_id = :userId', { userId })
      .andWhere('subscription.is_active = :isActive', { isActive: true })
      .andWhere('subscription.deleted_at IS NULL')
      .andWhere('plan.tier != :freeTier', { freeTier: PlanTier.FREE })
      .getOne();

    if (activePaidSubscription) {
      this.logger.log(
        `User ${userId} already has active paid subscription (Plan ID: ${activePaidSubscription.plan_id}), skipping FREE plan subscription`,
      );
      throw new BadRequestException(
        'Cannot subscribe to FREE plan while user has an active paid subscription',
      );
    }

    // Check if user already has a FREE plan subscription
    const existingFreeSubscription = await this.userSubscriptionRepository.findOne({
      where: {
        user_id: userId,
        plan_id: freePlan.id,
        deleted_at: IsNull(),
      },
    });

    if (existingFreeSubscription) {
      // Reactivate if it was cancelled
      if (!existingFreeSubscription.isActive) {
        // Ensure no other active subscriptions before reactivating FREE
        await this.ensureSingleActiveSubscription(userId);

        existingFreeSubscription.isActive = true;
        existingFreeSubscription.status = SubscriptionStatus.ACTIVE;
        existingFreeSubscription.startDate = new Date();
        // FREE plan duration is 1 month
        const freePlanEndDate = new Date();
        freePlanEndDate.setMonth(freePlanEndDate.getMonth() + 1);
        existingFreeSubscription.endDate = freePlanEndDate;
        existingFreeSubscription.cancelledAt = null;
        const saved = await this.userSubscriptionRepository.save(existingFreeSubscription);
        this.logger.log(`Reactivated FREE plan subscription for user ${userId}`);
        return saved;
      }
      return existingFreeSubscription;
    }

    // Ensure no other active subscriptions before creating FREE subscription
    await this.ensureSingleActiveSubscription(userId);

    // Create new FREE plan subscription with 1-month duration
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1); // FREE plan expires after 1 month

    const freeSubscriptionData: Partial<UserSubscription> = {
      user_id: userId,
      plan_id: freePlan.id,
      status: SubscriptionStatus.ACTIVE,
      isActive: true,
      startDate,
      endDate, // FREE plan expires after 1 month
      // stripe_subscription_id and stripe_invoice_id are nullable, so omit them for FREE plan
    };

    const freeSubscription = this.userSubscriptionRepository.create(freeSubscriptionData);
    const saved = await this.userSubscriptionRepository.save(freeSubscription);
    this.logger.log(`User ${userId} subscribed to FREE plan (ID: ${freePlan.id})`);
    return saved;
  }

  /**
   * Cancel all active subscriptions for a user (typically FREE plan before paid subscription)
   */
  async cancelAllActiveSubscriptions(userId: number): Promise<void> {
    const activeSubscriptions = await this.userSubscriptionRepository.find({
      where: {
        user_id: userId,
        isActive: true,
        deleted_at: IsNull(),
      },
      relations: ['plan'],
    });

    for (const subscription of activeSubscriptions) {
      subscription.isActive = false;
      subscription.status = SubscriptionStatus.CANCELLED;
      subscription.cancelledAt = new Date();

      // Cancel Stripe subscription if it exists (paid plans)
      if (subscription.stripe_subscription_id && subscription.plan.tier !== PlanTier.FREE) {
        try {
          const stripe = this.stripeService.getStripeInstance();
          await stripe.subscriptions.cancel(subscription.stripe_subscription_id);
          this.logger.log(
            `Cancelled Stripe subscription ${subscription.stripe_subscription_id} for user ${userId}`,
          );
        } catch (error) {
          this.logger.error(
            `Failed to cancel Stripe subscription ${subscription.stripe_subscription_id}: ${error.message}`,
          );
          // Continue with database cancellation even if Stripe cancellation fails
        }
      }

      await this.userSubscriptionRepository.save(subscription);
      this.logger.log(
        `Cancelled subscription ${subscription.id} (Plan: ${subscription.plan.name}) for user ${userId}`,
      );
    }
  }

  /**
   * Ensure only one active subscription per user (enforced at database level)
   */
  private async ensureSingleActiveSubscription(userId: number): Promise<void> {
    const activeSubscriptions = await this.userSubscriptionRepository.find({
      where: {
        user_id: userId,
        isActive: true,
        deleted_at: IsNull(),
      },
      order: { created_at: 'DESC' },
    });

    // If multiple active subscriptions found, keep the most recent one and cancel others
    if (activeSubscriptions.length > 1) {
      this.logger.warn(
        `User ${userId} has ${activeSubscriptions.length} active subscriptions. Cancelling older ones.`,
      );

      // Keep the most recent (first in DESC order)
      const [mostRecent, ...others] = activeSubscriptions;

      for (const subscription of others) {
        subscription.isActive = false;
        subscription.status = SubscriptionStatus.CANCELLED;
        subscription.cancelledAt = new Date();
        await this.userSubscriptionRepository.save(subscription);
      }

      this.logger.log(
        `Kept subscription ${mostRecent.id} active for user ${userId}, cancelled ${others.length} others`,
      );
    }
  }

  async cancelSubscription(
    userId: number,
    subscriptionId: number,
  ): Promise<UserSubscription> {
    const subscription = await this.userSubscriptionRepository.findOne({
      where: {
        id: subscriptionId,
        user_id: userId,
        deleted_at: IsNull(),
      },
      relations: ['plan'],
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    // Never cancel FREE plan via API.
    // FREE is the default fallback subscription and should remain available.
    if (subscription.plan.tier === PlanTier.FREE) {
      this.logger.log(
        `Ignoring cancellation request for FREE plan subscription ${subscription.id} (user ${userId})`,
      );
      return subscription;
    }

    // Cancel Stripe subscription if it exists
    if (subscription.stripe_subscription_id) {
      try {
        const stripe = this.stripeService.getStripeInstance();
        await stripe.subscriptions.cancel(subscription.stripe_subscription_id);
        this.logger.log(
          `Cancelled Stripe subscription ${subscription.stripe_subscription_id} for user ${userId}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to cancel Stripe subscription ${subscription.stripe_subscription_id}: ${error.message}`,
        );
        // Continue with database cancellation even if Stripe cancellation fails
      }
    }

    subscription.isActive = false;
    subscription.status = SubscriptionStatus.CANCELLED;
    subscription.cancelledAt = new Date();
    await this.userSubscriptionRepository.save(subscription);

    // Reactivate FREE plan after cancelling paid subscription (only if no other active subscription exists)
    try {
      // Check if user has any other active subscriptions
      const otherActiveSubscriptions = await this.userSubscriptionRepository.findOne({
        where: {
          user_id: userId,
          isActive: true,
          deleted_at: IsNull(),
        },
      });

      // Only activate FREE plan if no other active subscriptions exist
      if (!otherActiveSubscriptions) {
        await this.subscribeUserToFreePlan(userId);
        this.logger.log(
          `Reactivated FREE plan for user ${userId} after cancelling paid subscription`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to reactivate FREE plan for user ${userId} after cancellation: ${error.message}`,
      );
      // Don't fail the cancellation if FREE plan activation fails
    }

    return subscription;
  }

  async getAllSubscriptions(options?: {
    userId?: number;
    planId?: number;
    status?: SubscriptionStatus;
    isActive?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ subscriptions: UserSubscription[]; total: number }> {
    const queryBuilder = this.userSubscriptionRepository
      .createQueryBuilder('subscription')
      .leftJoinAndSelect('subscription.plan', 'plan')
      .leftJoinAndSelect('subscription.user', 'user')
      .where('subscription.deleted_at IS NULL');

    // Apply filters
    if (options?.userId) {
      queryBuilder.andWhere('subscription.user_id = :userId', {
        userId: options.userId,
      });
    }

    if (options?.planId) {
      queryBuilder.andWhere('subscription.plan_id = :planId', {
        planId: options.planId,
      });
    }

    if (options?.status) {
      queryBuilder.andWhere('subscription.status = :status', {
        status: options.status,
      });
    }

    if (options?.isActive !== undefined) {
      queryBuilder.andWhere('subscription.is_active = :isActive', {
        isActive: options.isActive,
      });
    }

    // Get total count before applying pagination
    const total = await queryBuilder.getCount();

    // Apply pagination
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    queryBuilder.limit(limit).offset(offset);

    // Apply ordering
    queryBuilder.orderBy('subscription.created_at', 'DESC');

    // Execute query
    const subscriptions = await queryBuilder.getMany();

    this.logger.debug(
      `getAllSubscriptions: Found ${subscriptions.length} subscriptions (total: ${total}) with filters: ${JSON.stringify(options)}`,
    );

    return { subscriptions, total };
  }

  // ========== Feature Usage Tracking ==========

  async trackFeatureUsage(
    user: User,
    trackDto: TrackFeatureUsageDto,
  ): Promise<UserFeatureUsage> {
    const subscription = await this.getUserActiveSubscription(user.id);
    if (!subscription) {
      throw new ForbiddenException(
        'User does not have an active subscription',
      );
    }

    const feature = await this.findFeatureById(trackDto.feature_id);

    // Check if feature is enabled for the plan
    const planFeature = await this.planFeatureRepository.findOne({
      where: {
        plan_id: subscription.plan_id,
        feature_id: trackDto.feature_id,
      },
    });

    if (!planFeature || !planFeature.enabled) {
      throw new ForbiddenException(
        `Feature "${feature.name}" is not available in your current plan`,
      );
    }

    // Check limit if count-based feature
    if (feature.is_count_based && planFeature.intros_count !== null) {
      const usageCount = trackDto.usage_count ?? 1;
      const canUse = await this.checkFeatureLimit(
        user.id,
        subscription.id,
        trackDto.feature_id,
        planFeature.intros_count,
        usageCount,
      );

      if (!canUse) {
        const currentUsage = await this.getCurrentFeatureUsage(
          user.id,
          subscription.id,
          trackDto.feature_id,
        );
        throw new ForbiddenException(
          `Feature limit reached. Current usage: ${currentUsage}/${planFeature.intros_count}. Cannot add ${usageCount} more.`,
        );
      }
    }
    const now = new Date();
    const usageMonth = now.getMonth() + 1; // 1-12
    const usageYear = now.getFullYear();

    const usage = this.userFeatureUsageRepository.create({
      user_id: user.id,
      feature_id: trackDto.feature_id,
      subscription_id: subscription.id,
      usage_count: trackDto.usage_count ?? 1,
      usage_month: usageMonth,
      usage_year: usageYear,
      metadata: trackDto.metadata,
    });
    return await this.userFeatureUsageRepository.save(usage);
  }

  // ========== Feature Limit Enforcement ==========

  async checkFeatureLimit(
    userId: number,
    subscriptionId: number,
    featureId: number,
    limit: number,
    additionalUsage: number = 1,
  ): Promise<boolean> {
    const currentUsage = await this.getCurrentFeatureUsage(
      userId,
      subscriptionId,
      featureId,
    );
    return currentUsage + additionalUsage <= limit;
  }

  private async getCurrentFeatureUsage(
    userId: number,
    subscriptionId: number,
    featureId: number,
  ): Promise<number> {
    const totalUsage = await this.userFeatureUsageRepository
      .createQueryBuilder('usage')
      .select('SUM(usage.usage_count)', 'total')
      .where('usage.user_id = :userId', { userId })
      .andWhere('usage.subscription_id = :subscriptionId', { subscriptionId })
      .andWhere('usage.feature_id = :featureId', { featureId })
      .andWhere('usage.deleted_at IS NULL')
      .getRawOne();

    return Number(totalUsage?.total || 0);
  }

  async getFeatureUsage(
    userId: number,
    subscriptionId: number,
    featureId: number,
  ): Promise<{ current: number; limit: number | null }> {
    // Get total usage using helper method
    const current = await this.getCurrentFeatureUsage(
      userId,
      subscriptionId,
      featureId,
    );

    // Get limit from plan feature
    const subscription = await this.userSubscriptionRepository.findOne({
      where: { id: subscriptionId },
      relations: ['plan'],
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    const planFeature = await this.planFeatureRepository.findOne({
      where: {
        plan_id: subscription.plan_id,
        feature_id: featureId,
      },
    });

    return {
      current,
      limit: planFeature?.intros_count ?? null,
    };
  }

  // ========== Pricing ==========

  getPlanPricing(plan: Plan) {
    return PricingUtil.getPricingBreakdown(plan);
  }

  // ========== Subscription Renewal ==========

  async processExpiredSubscriptions(): Promise<void> {
    const now = new Date();

    // Find subscriptions that have expired
    const expiredSubscriptions = await this.userSubscriptionRepository.find({
      where: {
        isActive: true,
        endDate: LessThanOrEqual(now),
        deleted_at: IsNull(),
      },
      relations: ['plan'],
    });

    // Find free tier plan
    const freePlan = await this.planRepository.findOne({
      where: {
        tier: PlanTier.FREE,
        is_active: true,
        deleted_at: IsNull(),
      },
    });

    if (!freePlan) {
      // If no free plan exists, just expire subscriptions
      for (const subscription of expiredSubscriptions) {
        subscription.isActive = false;
        subscription.status = SubscriptionStatus.EXPIRED;
        await this.userSubscriptionRepository.save(subscription);
      }
      return;
    }

    for (const subscription of expiredSubscriptions) {
      // Mark old subscription as expired
      subscription.isActive = false;
      subscription.status = SubscriptionStatus.EXPIRED;
      await this.userSubscriptionRepository.save(subscription);

      // Check if user has any other active subscriptions (paid plans)
      const otherActiveSubscriptions = await this.userSubscriptionRepository.findOne({
        where: {
          user_id: subscription.user_id,
          isActive: true,
          deleted_at: IsNull(),
        },
        relations: ['plan'],
      });

      // Only subscribe to FREE plan if user has no other active subscriptions
      if (!otherActiveSubscriptions) {
        // Check if user already has a free tier subscription
        const existingFreeSubscription = await this.userSubscriptionRepository.findOne({
          where: {
            user_id: subscription.user_id,
            plan_id: freePlan.id,
            deleted_at: IsNull(),
          },
        });

        // If no free subscription exists, create one. If it exists but is inactive, reactivate it
        if (!existingFreeSubscription) {
          const freeSubscriptionData: Partial<UserSubscription> = {
            user_id: subscription.user_id,
            plan_id: freePlan.id,
            status: SubscriptionStatus.ACTIVE,
            isActive: true,
            startDate: now,
            endDate: (() => {
              const endDate = new Date(now);
              endDate.setMonth(endDate.getMonth() + 1); // FREE plan expires after 1 month
              return endDate;
            })(),
          };

          const freeSubscription = this.userSubscriptionRepository.create(freeSubscriptionData);
          await this.userSubscriptionRepository.save(freeSubscription);
          this.logger.log(
            `Created FREE plan subscription for user ${subscription.user_id} after paid plan expired`,
          );
        } else if (!existingFreeSubscription.isActive) {
          // Reactivate existing FREE subscription
          existingFreeSubscription.isActive = true;
          existingFreeSubscription.status = SubscriptionStatus.ACTIVE;
          existingFreeSubscription.startDate = now;
          // FREE plan duration is 1 month
          const freePlanEndDate = new Date(now);
          freePlanEndDate.setMonth(freePlanEndDate.getMonth() + 1);
          existingFreeSubscription.endDate = freePlanEndDate;
          existingFreeSubscription.cancelledAt = null;
          await this.userSubscriptionRepository.save(existingFreeSubscription);
          this.logger.log(
            `Reactivated FREE plan subscription for user ${subscription.user_id} after paid plan expired`,
          );
        }
      } else {
        this.logger.log(
          `User ${subscription.user_id} still has active paid subscription, skipping FREE plan activation`,
        );
      }
    }
  }

  // ========== Webhook Handlers ==========

  /**
   * Handle Stripe subscription webhook events (created/updated)
   * Creates or updates user subscription based on Stripe subscription data
   */
  async handleStripeSubscriptionWebhook(
    stripeSubscription: Stripe.Subscription,
  ): Promise<UserSubscription> {
    const stripeCustomerId = stripeSubscription.customer as string;
    const stripeSubscriptionId = stripeSubscription.id;
    const stripePriceId = stripeSubscription.items.data[0]?.price?.id;

    if (!stripePriceId) {
      throw new BadRequestException(
        'Stripe subscription does not have a price ID',
      );
    }

    // Find user by Stripe customer ID
    const user = await this.userRepository.findOne({
      where: { stripe_cust_id: stripeCustomerId },
    });

    if (!user) {
      throw new NotFoundException(
        `User not found for Stripe customer ID: ${stripeCustomerId}`,
      );
    }

    const plan = await this.planRepository.findOne({
      where: { stripe_price_id: stripePriceId, deleted_at: IsNull() },
    });

    if (!plan) {
      throw new NotFoundException(
        `Plan not found for Stripe price ID: ${stripePriceId}`,
      );
    }

    // Check if subscription already exists
    const existingSubscription =
      await this.userSubscriptionRepository.findOne({
        where: {
          stripe_subscription_id: stripeSubscriptionId,
          deleted_at: IsNull(),
        },
      });

    // Map Stripe status to our SubscriptionStatus enum
    let status: SubscriptionStatus;
    switch (stripeSubscription.status) {
      case 'active':
      case 'trialing':
        status = SubscriptionStatus.ACTIVE;
        break;
      case 'past_due':
      case 'unpaid':
        status = SubscriptionStatus.PENDING;
        break;
      case 'canceled':
      case 'incomplete_expired':
        status = SubscriptionStatus.CANCELLED;
        break;
      default:
        status = SubscriptionStatus.EXPIRED;
    }

    // Calculate dates from Stripe subscription
    // Stripe provides Unix timestamps (seconds since epoch) as numbers
    // Note: TypeScript types may not expose these, but they exist at runtime
    let startDate: Date;
    let endDate: Date | null = null;

    // Access properties safely - Stripe TypeScript types may not expose these directly
    const subscriptionData = stripeSubscription as any;
    const currentPeriodStart = subscriptionData.current_period_start;
    const currentPeriodEnd = subscriptionData.current_period_end;

    // Validate and convert start date
    if (
      currentPeriodStart !== null &&
      currentPeriodStart !== undefined &&
      typeof currentPeriodStart === 'number' &&
      !isNaN(currentPeriodStart) &&
      currentPeriodStart > 0
    ) {
      startDate = new Date(currentPeriodStart * 1000);
      if (isNaN(startDate.getTime())) {
        this.logger.error(
          `Invalid startDate for subscription ${stripeSubscriptionId}`,
        );
        startDate = new Date();
      }
    } else {
      startDate = new Date();
    }

    // Validate and convert end date
    if (
      currentPeriodEnd !== null &&
      currentPeriodEnd !== undefined &&
      typeof currentPeriodEnd === 'number' &&
      !isNaN(currentPeriodEnd) &&
      currentPeriodEnd > 0
    ) {
      endDate = new Date(currentPeriodEnd * 1000);
      if (isNaN(endDate.getTime())) {
        endDate = null;
      }
    } else {
      endDate = null;
    }

    if (existingSubscription) {
      // Update existing subscription
      existingSubscription.status = status;
      existingSubscription.isActive =
        status === SubscriptionStatus.ACTIVE &&
        stripeSubscription.status !== 'canceled';
      existingSubscription.startDate = startDate;
      existingSubscription.endDate = endDate;
      if (
        status === SubscriptionStatus.CANCELLED &&
        !existingSubscription.cancelledAt
      ) {
        existingSubscription.cancelledAt = new Date();
      }

      const saved = await this.userSubscriptionRepository.save(existingSubscription);

      // Ensure only one active subscription (safety check)
      if (saved.isActive) {
        await this.ensureSingleActiveSubscription(user.id);
      }

      return saved;
    } else {
      // Create new subscription
      // Cancel all existing active subscriptions to ensure only one active subscription
      await this.cancelAllActiveSubscriptions(user.id);

      const subscriptionDataToCreate: Partial<UserSubscription> = {
        user_id: user.id,
        plan_id: plan.id,
        status,
        isActive:
          status === SubscriptionStatus.ACTIVE &&
          stripeSubscription.status !== 'canceled',
        startDate,
        endDate,
        stripe_subscription_id: stripeSubscriptionId,
      };

      if (stripeSubscription.latest_invoice) {
        subscriptionDataToCreate.stripe_invoice_id =
          typeof stripeSubscription.latest_invoice === 'string'
            ? stripeSubscription.latest_invoice
            : (stripeSubscription.latest_invoice as Stripe.Invoice).id;
      }

      const newSubscription =
        this.userSubscriptionRepository.create(subscriptionDataToCreate);
      const saved = await this.userSubscriptionRepository.save(newSubscription);

      // Ensure only one active subscription (safety check)
      await this.ensureSingleActiveSubscription(user.id);

      return saved;
    }
  }

  /**
   * Handle Stripe subscription deletion webhook
   * When a paid subscription is deleted, automatically subscribe user to FREE plan
   */
  async handleStripeSubscriptionDeleted(
    stripeSubscription: Stripe.Subscription,
  ): Promise<void> {
    const stripeSubscriptionId = stripeSubscription.id;
    const stripeCustomerId = stripeSubscription.customer as string;

    const subscription = await this.userSubscriptionRepository.findOne({
      where: {
        stripe_subscription_id: stripeSubscriptionId,
        deleted_at: IsNull(),
      },
      relations: ['plan', 'user'],
    });

    if (!subscription) {
      this.logger.warn(
        `Subscription not found for Stripe subscription ID: ${stripeSubscriptionId}`,
      );
      return;
    }

    // Mark subscription as cancelled
    subscription.isActive = false;
    subscription.status = SubscriptionStatus.CANCELLED;
    subscription.cancelledAt = new Date();
    await this.userSubscriptionRepository.save(subscription);

    // If this was a paid plan, subscribe user to FREE plan
    if (subscription.plan.tier !== PlanTier.FREE) {
      try {
        // Check if user has any other active paid subscriptions
        const otherActiveSubscriptions = await this.userSubscriptionRepository
          .createQueryBuilder('sub')
          .innerJoin('sub.plan', 'plan')
          .where('sub.user_id = :userId', { userId: subscription.user_id })
          .andWhere('sub.is_active = :isActive', { isActive: true })
          .andWhere('sub.deleted_at IS NULL')
          .andWhere('plan.tier != :freeTier', { freeTier: PlanTier.FREE })
          .getOne();

        // Only subscribe to FREE plan if no other active paid subscriptions exist
        if (!otherActiveSubscriptions) {
          await this.subscribeUserToFreePlan(subscription.user_id);
          this.logger.log(
            `Subscribed user ${subscription.user_id} to FREE plan after paid subscription deletion`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to subscribe user ${subscription.user_id} to FREE plan after subscription deletion: ${error.message}`,
        );
      }
    }
  }

  /**
   * Record webhook event for idempotency tracking
   */
  async recordWebhookEvent(
    stripeEventId: string,
    eventType: string,
    metadata: {
      stripeSubscriptionId?: string;
      stripeCustomerId?: string;
      stripeInvoiceId?: string;
    },
  ): Promise<StripeWebhookEvent> {
    // Check if event already exists
    let webhookEvent = await this.webhookEventRepository.findOne({
      where: { stripe_event_id: stripeEventId },
    });

    if (webhookEvent) {
      return webhookEvent;
    }

    // Create new webhook event record
    webhookEvent = this.webhookEventRepository.create({
      stripe_event_id: stripeEventId,
      event_type: eventType,
      stripe_subscription_id: metadata.stripeSubscriptionId || null,
      stripe_customer_id: metadata.stripeCustomerId || null,
      stripe_invoice_id: metadata.stripeInvoiceId || null,
      processed: false,
      retry_count: 0,
    });

    return await this.webhookEventRepository.save(webhookEvent);
  }

  /**
   * Mark webhook event as processed
   */
  async markWebhookEventProcessed(
    stripeEventId: string,
    success: boolean,
    errorMessage?: string,
  ): Promise<void> {
    const webhookEvent = await this.webhookEventRepository.findOne({
      where: { stripe_event_id: stripeEventId },
    });

    if (webhookEvent) {
      webhookEvent.processed = success;
      if (!success && errorMessage) {
        webhookEvent.error_message = errorMessage;
        webhookEvent.retry_count = (webhookEvent.retry_count || 0) + 1;
      }
      await this.webhookEventRepository.save(webhookEvent);
    }
  }

  /**
   * Handle subscription expiration (canceled, unpaid, past_due)
   * Automatically subscribes user to FREE plan if no active paid subscription exists
   */
  async handleSubscriptionExpiration(
    stripeSubscription: Stripe.Subscription,
  ): Promise<void> {
    const stripeSubscriptionId = stripeSubscription.id;
    const stripeCustomerId = stripeSubscription.customer as string;

    // Find user by Stripe customer ID
    const user = await this.userRepository.findOne({
      where: { stripe_cust_id: stripeCustomerId },
    });

    if (!user) {
      this.logger.warn(
        `User not found for Stripe customer ID: ${stripeCustomerId}`,
      );
      return;
    }

    // Find subscription
    const subscription = await this.userSubscriptionRepository.findOne({
      where: {
        stripe_subscription_id: stripeSubscriptionId,
        deleted_at: IsNull(),
      },
      relations: ['plan'],
    });

    if (!subscription) {
      this.logger.warn(
        `Subscription not found for Stripe subscription ID: ${stripeSubscriptionId}`,
      );
      return;
    }

    // Mark subscription as inactive based on status
    const isCanceled =
      stripeSubscription.status === 'canceled' ||
      stripeSubscription.status === 'incomplete_expired';
    const isUnpaid =
      stripeSubscription.status === 'unpaid' ||
      stripeSubscription.status === 'past_due';

    if (isCanceled || isUnpaid) {
      subscription.isActive = false;
      subscription.status = isCanceled
        ? SubscriptionStatus.CANCELLED
        : SubscriptionStatus.PENDING;
      subscription.cancelledAt = isCanceled ? new Date() : subscription.cancelledAt;
      await this.userSubscriptionRepository.save(subscription);

      this.logger.log(
        `Subscription ${stripeSubscriptionId} marked as ${subscription.status} for user ${user.id}`,
      );

      // If this was a paid plan, subscribe user to FREE plan
      if (subscription.plan.tier !== PlanTier.FREE) {
        try {
          // Check if user has any other active paid subscriptions
          const otherActiveSubscriptions = await this.userSubscriptionRepository
            .createQueryBuilder('sub')
            .innerJoin('sub.plan', 'plan')
            .where('sub.user_id = :userId', { userId: user.id })
            .andWhere('sub.is_active = :isActive', { isActive: true })
            .andWhere('sub.deleted_at IS NULL')
            .andWhere('plan.tier != :freeTier', { freeTier: PlanTier.FREE })
            .getOne();

          // Only subscribe to FREE plan if no other active paid subscriptions exist
          if (!otherActiveSubscriptions) {
            await this.subscribeUserToFreePlan(user.id);
            this.logger.log(
              `Subscribed user ${user.id} to FREE plan after subscription expiration`,
            );
          }
        } catch (error) {
          this.logger.error(
            `Failed to subscribe user ${user.id} to FREE plan after expiration: ${error.message}`,
          );
        }
      }
    }
  }

  /**
   * Handle subscription reactivation (when payment succeeds)
   * Removes FREE plan subscription if it exists
   */
  async handleSubscriptionReactivation(
    stripeSubscription: Stripe.Subscription,
  ): Promise<void> {
    const stripeSubscriptionId = stripeSubscription.id;
    const stripeCustomerId = stripeSubscription.customer as string;

    // Find user by Stripe customer ID
    const user = await this.userRepository.findOne({
      where: { stripe_cust_id: stripeCustomerId },
    });

    if (!user) {
      this.logger.warn(
        `User not found for Stripe customer ID: ${stripeCustomerId}`,
      );
      return;
    }

    // Check if user has active FREE plan subscription
    const freePlan = await this.planRepository.findOne({
      where: {
        tier: PlanTier.FREE,
        is_active: true,
        deleted_at: IsNull(),
      },
    });

    if (freePlan) {
      const freeSubscription = await this.userSubscriptionRepository.findOne({
        where: {
          user_id: user.id,
          plan_id: freePlan.id,
          isActive: true,
          deleted_at: IsNull(),
        },
      });

      if (freeSubscription) {
        // Cancel FREE plan subscription
        freeSubscription.isActive = false;
        freeSubscription.status = SubscriptionStatus.CANCELLED;
        freeSubscription.cancelledAt = new Date();
        await this.userSubscriptionRepository.save(freeSubscription);

        this.logger.log(
          `Cancelled FREE plan subscription for user ${user.id} after paid subscription reactivation`,
        );
      }
    }
  }

  /**
   * Reconcile subscription status with Stripe (for failed webhooks)
   * Fetches subscription from Stripe and updates database accordingly
   */
  async reconcileSubscriptionFromStripe(
    stripeSubscriptionId: string,
  ): Promise<UserSubscription | null> {
    try {
      const stripe = this.stripeService.getStripeInstance();
      const stripeSubscription = await stripe.subscriptions.retrieve(
        stripeSubscriptionId,
      );

      // Use the webhook handler to update subscription status
      return await this.handleStripeSubscriptionWebhook(stripeSubscription);
    } catch (error) {
      this.logger.error(
        `Failed to reconcile subscription ${stripeSubscriptionId} from Stripe: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Reconcile all user subscriptions from Stripe
   * Useful for periodic reconciliation to catch missed webhooks
   */
  async reconcileUserSubscriptionsFromStripe(
    userId: number,
  ): Promise<{ updated: number; errors: number }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user || !user.stripe_cust_id) {
      this.logger.warn(`User ${userId} not found or has no Stripe customer ID`);
      return { updated: 0, errors: 0 };
    }

    try {
      const stripe = this.stripeService.getStripeInstance();
      const stripeSubscriptions = await stripe.subscriptions.list({
        customer: user.stripe_cust_id,
        status: 'all',
        limit: 100,
      });

      let updated = 0;
      let errors = 0;

      for (const stripeSubscription of stripeSubscriptions.data) {
        try {
          await this.handleStripeSubscriptionWebhook(stripeSubscription);
          updated++;
        } catch (error) {
          this.logger.error(
            `Failed to reconcile subscription ${stripeSubscription.id}: ${error.message}`,
          );
          errors++;
        }
      }

      this.logger.log(
        `Reconciled ${updated} subscriptions for user ${userId}, ${errors} errors`,
      );

      return { updated, errors };
    } catch (error) {
      this.logger.error(
        `Failed to reconcile subscriptions for user ${userId}: ${error.message}`,
      );
      return { updated: 0, errors: 1 };
    }
  }

  // ========== Billing Statistics ==========

  /**
   * Get billing statistics from Stripe (source of truth)
   * Calculates revenue, refunds, and subscriptions from Stripe paid invoices
   */
  async getBillingStatistics(
    query: BillingStatisticsQueryDto,
  ): Promise<BillingStatisticsResponseDto> {
    // Calculate date range based on query parameters
    const { startDate, endDate } = this.calculateDateRange(query);

    // Fetch paid invoices from Stripe
    const invoices = await this.stripeService.getPaidInvoices(startDate, endDate);

    // Fetch refunds from Stripe
    const refunds = await this.stripeService.getRefunds(startDate, endDate);

    // Calculate total revenue from paid invoices (amount_paid in cents, convert to dollars)
    const totalRevenue =
      invoices.reduce((sum, invoice) => sum + (invoice.amount_paid || 0), 0) /
      100;

    // Calculate total refunds (amount in cents, convert to dollars)
    const totalRefunds =
      refunds.reduce((sum, refund) => sum + (refund.amount || 0), 0) / 100;

    // Calculate net revenue
    const netRevenue = totalRevenue - totalRefunds;

    // Get active subscriptions count from Stripe
    const totalSubscriptionsCount =
      await this.stripeService.getActiveSubscriptionsCount();

    // Group revenue by month
    const monthlyBreakdown = this.groupRevenueByMonth(
      invoices,
      refunds,
      startDate,
      endDate,
    );

    return {
      total_revenue: Math.round(totalRevenue * 100) / 100, // Round to 2 decimals
      total_refunds: Math.round(totalRefunds * 100) / 100,
      net_revenue: Math.round(netRevenue * 100) / 100,
      total_invoices_count: invoices.length,
      total_subscriptions_count: totalSubscriptionsCount,
      monthly_breakdown: monthlyBreakdown,
      period_start: startDate.toISOString(),
      period_end: endDate.toISOString(),
    };
  }

  /**
   * Calculate date range based on query parameters
   */
  private calculateDateRange(query: BillingStatisticsQueryDto): {
    startDate: Date;
    endDate: Date;
  } {
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    if (query.period === BillingPeriodFilter.CUSTOM) {
      // Custom date range
      if (!query.start_date || !query.end_date) {
        throw new BadRequestException(
          'start_date and end_date are required for custom period',
        );
      }
      startDate = new Date(query.start_date);
      endDate = new Date(query.end_date);
    } else if (query.period === BillingPeriodFilter.MONTH) {
      // Monthly filter
      const year = query.year || now.getFullYear();
      const month = query.month || now.getMonth() + 1;

      if (month < 1 || month > 12) {
        throw new BadRequestException('Month must be between 1 and 12');
      }

      startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
      endDate = new Date(year, month, 0, 23, 59, 59, 999); // Last day of month
    } else if (query.period === BillingPeriodFilter.YEAR) {
      // Yearly filter
      const year = query.year || now.getFullYear();

      startDate = new Date(year, 0, 1, 0, 0, 0, 0); // January 1st
      endDate = new Date(year, 11, 31, 23, 59, 59, 999); // December 31st
    } else {
      // Default: current month
      const year = now.getFullYear();
      const month = now.getMonth() + 1;

      startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
      endDate = new Date(year, month, 0, 23, 59, 59, 999);
    }

    // Validate date range
    if (startDate > endDate) {
      throw new BadRequestException('start_date must be before end_date');
    }

    return { startDate, endDate };
  }

  /**
   * Group revenue and refunds by month for chart visualization
   */
  private groupRevenueByMonth(
    invoices: Stripe.Invoice[],
    refunds: Stripe.Refund[],
    startDate: Date,
    endDate: Date,
  ): MonthlyRevenueDto[] {
    // Create a map to store monthly data
    const monthlyMap = new Map<string, MonthlyRevenueDto>();

    // Initialize all months in the range
    const current = new Date(startDate);
    while (current <= endDate) {
      const year = current.getFullYear();
      const month = current.getMonth() + 1;
      const key = `${year}-${month.toString().padStart(2, '0')}`;

      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          year,
          month,
          revenue: 0,
          refunds: 0,
          net_revenue: 0,
          invoice_count: 0,
        });
      }

      current.setMonth(current.getMonth() + 1);
    }

    // Process invoices
    for (const invoice of invoices) {
      if (!invoice.created) continue;

      const invoiceDate = new Date(invoice.created * 1000);
      const year = invoiceDate.getFullYear();
      const month = invoiceDate.getMonth() + 1;
      const key = `${year}-${month.toString().padStart(2, '0')}`;

      const monthly = monthlyMap.get(key);
      if (monthly) {
        monthly.revenue += (invoice.amount_paid || 0) / 100;
        monthly.invoice_count += 1;
      }
    }

    // Process refunds
    for (const refund of refunds) {
      if (!refund.created) continue;

      const refundDate = new Date(refund.created * 1000);
      const year = refundDate.getFullYear();
      const month = refundDate.getMonth() + 1;
      const key = `${year}-${month.toString().padStart(2, '0')}`;

      const monthly = monthlyMap.get(key);
      if (monthly) {
        monthly.refunds += (refund.amount || 0) / 100;
      }
    }

    // Calculate net revenue and round values
    const monthlyBreakdown: MonthlyRevenueDto[] = Array.from(
      monthlyMap.values(),
    )
      .map((monthly) => {
        monthly.net_revenue = monthly.revenue - monthly.refunds;
        monthly.revenue = Math.round(monthly.revenue * 100) / 100;
        monthly.refunds = Math.round(monthly.refunds * 100) / 100;
        monthly.net_revenue = Math.round(monthly.net_revenue * 100) / 100;
        return monthly;
      })
      .sort((a, b) => {
        // Sort by year, then month
        if (a.year !== b.year) return a.year - b.year;
        return a.month - b.month;
      });

    return monthlyBreakdown;
  }
}
