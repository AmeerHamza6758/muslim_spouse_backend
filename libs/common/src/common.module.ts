import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonService } from './common.service';
import { HttpModule } from '@nestjs/axios';
import { FirebaseModule } from 'src/firebase/firebase.module';
import { FeatureAccessGuard } from './guards/feature-access.guard';
import { Feature } from 'src/subscriptions/entities/features.entity';
import { UserSubscription } from 'src/subscriptions/entities/user-subscription.entity';
import { PlanFeature } from 'src/subscriptions/entities/plan-feature.entity';
import { UserFeatureUsage } from 'src/subscriptions/entities/user-feature-usage.entity';

@Module({
  imports: [
    HttpModule,
    FirebaseModule,
    TypeOrmModule.forFeature([
      Feature,
      UserSubscription,
      PlanFeature,
      UserFeatureUsage,
    ]),
  ],
  providers: [CommonService, FeatureAccessGuard],
  exports: [CommonService, FeatureAccessGuard],
})
export class CommonModule {}
