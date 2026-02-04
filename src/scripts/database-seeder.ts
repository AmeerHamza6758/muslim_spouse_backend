import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BillingPeriod, FEATURE_KEYS, PlanTier } from '@app/common';
import { Feature } from '../subscriptions/entities/features.entity';
import { Plan } from '../subscriptions/entities/plan.entity';
import { PlanFeature } from '../subscriptions/entities/plan-feature.entity';

@Injectable()
export class DatabaseSeeder {
  private readonly logger = new Logger(DatabaseSeeder.name);

  constructor(
    @InjectRepository(Feature)
    private readonly featureRepository: Repository<Feature>,
    @InjectRepository(Plan)
    private readonly planRepository: Repository<Plan>,
    @InjectRepository(PlanFeature)
    private readonly planFeatureRepository: Repository<PlanFeature>,
  ) {}

  async run(): Promise<void> {
    await this.seedFeatures();
    await this.seedFreePlan();
    await this.assignFeaturesToFreePlan();
  }

  async seedFeatures(): Promise<void> {
    this.logger.log('Seeding features...');

    const features = [
      { key: FEATURE_KEYS.INTROS, name: 'Introductions', description: 'Send introduction messages to other users', is_count_based: true },
      { key: FEATURE_KEYS.ADS, name: 'Advertisements', description: 'View and create advertisements', is_count_based: false },
      { key: FEATURE_KEYS.WHO_VIEWED_ME, name: 'Who Viewed Me', description: 'See who has viewed your profile', is_count_based: false },
      { key: FEATURE_KEYS.WHO_LIKES_ME, name: 'Who Likes Me', description: 'See who has liked your profile', is_count_based: false },
      { key: FEATURE_KEYS.ADVANCE_FILTER, name: 'Advanced Filters', description: 'Use advanced search and filter options', is_count_based: false },
      { key: FEATURE_KEYS.READ_RECEIPTS, name: 'Read Receipts', description: 'See when messages are read by recipients', is_count_based: false },
      { key: FEATURE_KEYS.VIEW_PROFILES, name: 'View Profiles', description: 'View profiles of other users', is_count_based: false },
    ];

    for (const featureData of features) {
      const existing = await this.featureRepository.findOne({ where: { key: featureData.key } });
      if (!existing) {
        const feature = this.featureRepository.create(featureData);
        await this.featureRepository.save(feature);
        this.logger.log(`Created feature: ${featureData.key}`);
      }
    }
  }

  async seedFreePlan(): Promise<void> {
    this.logger.log('Seeding free plan...');

    const existing = await this.planRepository.findOne({ where: { tier: PlanTier.FREE } });
    if (!existing) {
      const plan = this.planRepository.create({
        tier: PlanTier.FREE,
        name: 'Free Plan',
        description: 'Free tier with basic features - perfect to get started',
        price: 0,
        finalPrice: 0,
        isActiveShow: true,
        is_active: true,
        billing_period: BillingPeriod.MONTH,
        interval_count: 1,
        discount_percentage: 0,
      });
      await this.planRepository.save(plan);
      this.logger.log('Created free plan');
    }
  }

  async assignFeaturesToFreePlan(): Promise<void> {
    this.logger.log('Assigning features to free plan...');

    const freePlan = await this.planRepository.findOne({ where: { tier: PlanTier.FREE } });
    if (!freePlan) {
      this.logger.warn('Free plan not found');
      return;
    }

    const assignments = [
      { featureKey: FEATURE_KEYS.INTROS, limit: 3, enabled: true },
      { featureKey: FEATURE_KEYS.VIEW_PROFILES, limit: null, enabled: true },
      { featureKey: FEATURE_KEYS.ADS, limit: null, enabled: true },
      { featureKey: FEATURE_KEYS.WHO_VIEWED_ME, limit: null, enabled: false },
      { featureKey: FEATURE_KEYS.WHO_LIKES_ME, limit: null, enabled: false },
      { featureKey: FEATURE_KEYS.ADVANCE_FILTER, limit: null, enabled: false },
      { featureKey: FEATURE_KEYS.READ_RECEIPTS, limit: null, enabled: false },
    ];

    for (const assignment of assignments) {
      const feature = await this.featureRepository.findOne({ where: { key: assignment.featureKey } });
      if (!feature) continue;

      const existing = await this.planFeatureRepository.findOne({
        where: { plan_id: freePlan.id, feature_id: feature.id },
      });

      if (!existing) {
        const planFeature = this.planFeatureRepository.create({
          plan_id: freePlan.id,
          feature_id: feature.id,
          intros_count: assignment.limit ?? undefined,
          enabled: assignment.enabled,
        } as any);
        await this.planFeatureRepository.save(planFeature);
        this.logger.log(`Assigned ${assignment.featureKey} to free plan`);
      }
    }
  }
}
