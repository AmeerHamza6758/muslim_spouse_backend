import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { SubscriptionsService } from './subscriptions.service';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionRenewalService } from './subscription-renewal.service';
import { StripeWebhookController } from './stripe-webhook.controller';
import { Feature } from './entities/features.entity';
import { Plan } from './entities/plan.entity';
import { PlanFeature } from './entities/plan-feature.entity';
import { UserSubscription } from './entities/user-subscription.entity';
import { UserFeatureUsage } from './entities/user-feature-usage.entity';
import { StripeWebhookEvent } from './entities/stripe-webhook-event.entity';
import { User } from 'src/users/entities/user.entity';
import { UsersModule } from 'src/users/users.module';
import { AuthModule } from 'src/auth/auth.module';
import { StripeModule } from 'src/stripe/stripe.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Feature,
      Plan,
      PlanFeature,
      UserSubscription,
      UserFeatureUsage,
      StripeWebhookEvent,
      User,
    ]),
    forwardRef(() => UsersModule),
    forwardRef(() => AuthModule),
    forwardRef(() => StripeModule),
    ConfigModule,
  ],
  controllers: [SubscriptionsController, StripeWebhookController],
  providers: [
    SubscriptionsService,
    SubscriptionRenewalService,
  ],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
