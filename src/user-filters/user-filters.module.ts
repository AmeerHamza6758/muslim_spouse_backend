import { Module } from '@nestjs/common';
import { UserFiltersService } from './user-filters.service';
import { UserFiltersController } from './user-filters.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserFilter } from './entities/user-filter.entity';
import { AuthModule } from 'src/auth/auth.module';
import { QuestionsModule } from 'src/questions/questions.module';
import { UserCityFilter } from './entities/user-city-filter.entity';
import { UserAgeFilter } from './entities/user-age-filter.entity';
import { UserInterestFilter } from './entities/user-interest-filter.entity';
import { Question } from 'src/questions/entities/question.entity';
import { QuestionAnswer } from 'src/questions/entities/question-answer.entity';
import { CommonModule } from '@app/common';
import { Feature } from 'src/subscriptions/entities/features.entity';
import { UserSubscription } from 'src/subscriptions/entities/user-subscription.entity';
import { PlanFeature } from 'src/subscriptions/entities/plan-feature.entity';
import { UserFeatureUsage } from 'src/subscriptions/entities/user-feature-usage.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserFilter,
      UserCityFilter,
      UserAgeFilter,
      UserInterestFilter,
      Question,
      QuestionAnswer,
      Feature,
      UserSubscription,
      PlanFeature,
      UserFeatureUsage,
    ]),
    AuthModule,
    QuestionsModule,
    CommonModule,
  ],
  controllers: [UserFiltersController],
  providers: [UserFiltersService],
  exports: [UserFiltersService],
})
export class UserFiltersModule {}
