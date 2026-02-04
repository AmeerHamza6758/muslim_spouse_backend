import { BadRequestException, Injectable, ForbiddenException } from '@nestjs/common';
import { CreateUserFilterDto } from './dto/create-user-filter.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { UserFilter } from './entities/user-filter.entity';
import { Repository, IsNull } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { QuestionsService } from 'src/questions/questions.service';
import { UserCityFilter } from './entities/user-city-filter.entity';
import { UserAgeFilter } from './entities/user-age-filter.entity';
import { UserInterestFilter } from './entities/user-interest-filter.entity';
import { Question } from 'src/questions/entities/question.entity';
import { QuestionAnswer } from 'src/questions/entities/question-answer.entity';
import { Feature } from 'src/subscriptions/entities/features.entity';
import { UserSubscription } from 'src/subscriptions/entities/user-subscription.entity';
import { PlanFeature } from 'src/subscriptions/entities/plan-feature.entity';
import { FEATURE_KEYS } from '@app/common';

@Injectable()
export class UserFiltersService {
  constructor(
    @InjectRepository(UserFilter)
    private readonly userFiltersRepository: Repository<UserFilter>,
    @InjectRepository(UserCityFilter)
    private readonly userCityFilterRepository: Repository<UserCityFilter>,
    @InjectRepository(UserAgeFilter)
    private readonly userAgeFilterRepository: Repository<UserAgeFilter>,
    @InjectRepository(UserInterestFilter)
    private readonly userInterestFilterRepository: Repository<UserInterestFilter>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(QuestionAnswer)
    private readonly questionAnswerRepository: Repository<QuestionAnswer>,
    @InjectRepository(Feature)
    private readonly featureRepository: Repository<Feature>,
    @InjectRepository(UserSubscription)
    private readonly userSubscriptionRepository: Repository<UserSubscription>,
    @InjectRepository(PlanFeature)
    private readonly planFeatureRepository: Repository<PlanFeature>,
    private readonly questionService: QuestionsService,
  ) {}

  async create(user: User, body: CreateUserFilterDto) {
    const { filters } = body;

    const staticFilters = filters?.staticFilters ?? {};
    const dynamicFilters = filters?.dynamicFilters ?? [];

    // Check if user has ADVANCE_FILTER feature for dynamic filters
    const hasAdvanceFilter = await this.userHasAdvanceFilter(user.id);
    
    // If dynamic filters are provided but user doesn't have the feature, throw error
    if (dynamicFilters.length > 0 && !hasAdvanceFilter) {
      throw new ForbiddenException(
        'Advanced filters (dynamic filters) require the Advanced Filter feature. Please upgrade your subscription.',
      );
    }

    if (staticFilters.addressLine) {
      const addressParts = staticFilters.addressLine
        .split(',')
        .map((part) => part.trim());

      staticFilters.city = staticFilters.city ?? addressParts[0] ?? null;
      staticFilters.state = staticFilters.state ?? addressParts[2] ?? null;
      staticFilters.country = staticFilters.country ?? addressParts[3] ?? null;
    }

    const hasBasicAddress =
      staticFilters.addressLine || staticFilters.city || staticFilters.country;

    if (!hasBasicAddress) {
      throw new BadRequestException(
        'Either addressLine or basic address components (city, street, etc.) must be provided.',
      );
    }

    // ✅ Remove old filters if exist
    const existingFilter = await this.userFiltersRepository.findOne({
      where: { user: { id: user.id } },
    });

    if (existingFilter) {
      await this.userFiltersRepository.delete({ user: { id: user.id } });
    }

    // ✅ Save main filter - only include dynamic filters if user has the feature
    const userFilter = await this.userFiltersRepository.save({
      user,
      filters: {
        staticFilters,
        dynamicFilters: hasAdvanceFilter ? dynamicFilters : [],
      },
    });

    user.isDefaultFilters = false;
    await this.userFiltersRepository.manager.getRepository(User).save(user);

    // ✅ Step 3: Update city filter count (static filter - always allowed)
    if (staticFilters.city) {
      const cityRepo =
        this.userFiltersRepository.manager.getRepository(UserCityFilter);
      let cityRecord = await cityRepo.findOne({
        where: { user: { id: user.id }, city: staticFilters.city },
      });

      if (cityRecord) {
        cityRecord.count += 1;
      } else {
        cityRecord = cityRepo.create({
          user,
          city: staticFilters.city,
          count: 1,
        });
      }
      await cityRepo.save(cityRecord);
    }

    // ✅ Step 4: Update age filter count (static filter - always allowed)
    if (staticFilters.minAge && staticFilters.maxAge) {
      const ageRange = `${staticFilters.minAge}-${staticFilters.maxAge}`;
      const ageRepo =
        this.userFiltersRepository.manager.getRepository(UserAgeFilter);
      let ageRecord = await ageRepo.findOne({
        where: { user: { id: user.id }, ageRange },
      });

      if (ageRecord) {
        ageRecord.count += 1;
      } else {
        ageRecord = ageRepo.create({ user, ageRange, count: 1 });
      }
      await ageRepo.save(ageRecord);
    }

    // ✅ Step 5: Update dynamic filters (interests) - only if user has ADVANCE_FILTER feature
    if (dynamicFilters.length > 0 && hasAdvanceFilter) {
      const interestRepo =
        this.userFiltersRepository.manager.getRepository(UserInterestFilter);
      for (const filter of dynamicFilters) {
        let interestRecord = await interestRepo.findOne({
          where: {
            user: { id: user.id },
            questionId: filter.questionId,
            answerId: filter.answerId,
          },
        });

        if (interestRecord) {
          interestRecord.count += 1;
        } else {
          interestRecord = interestRepo.create({
            user,
            questionId: filter.questionId,
            answerId: filter.answerId,
            answerText: filter.answerText,
            count: 1,
          });
        }
        await interestRepo.save(interestRecord);
      }
    }

    return userFilter;
  }

  /**
   * Check if user has the ADVANCE_FILTER feature enabled in their active subscription
   */
  private async userHasAdvanceFilter(userId: number): Promise<boolean> {
    try {
      // Get user's active subscription
      const subscription = await this.userSubscriptionRepository.findOne({
        where: {
          user_id: userId,
          isActive: true,
          deleted_at: IsNull(),
        },
        relations: ['plan'],
      });

      if (!subscription) {
        return false;
      }

      // Get the ADVANCE_FILTER feature
      const advanceFilterFeature = await this.featureRepository.findOne({
        where: { key: FEATURE_KEYS.ADVANCE_FILTER },
      });

      if (!advanceFilterFeature) {
        return false;
      }

      // Check if the feature is enabled for the user's plan
      const planFeature = await this.planFeatureRepository.findOne({
        where: {
          plan_id: subscription.plan_id,
          feature_id: advanceFilterFeature.id,
          enabled: true,
        },
      });

      return !!planFeature;
    } catch (error) {
      // If there's any error checking, default to false (no access)
      return false;
    }
  }

  async findUserFilters(user: User) {
    return await this.userFiltersRepository.findOne({
      where: { user: { id: user.id } },
    });
  }

  async getUserTopFilter(userId: number) {
    // ✅ Fetch all filter data for the user
    const [cityFilters, ageFilters, interestFilters] = await Promise.all([
      this.userCityFilterRepository.find({ where: { user: { id: userId } } }),
      this.userAgeFilterRepository.find({ where: { user: { id: userId } } }),
      this.userInterestFilterRepository.find({
        where: { user: { id: userId } },
      }),
    ]);

    // ✅ Totals for percentage calculation
    const totalCities = cityFilters.reduce((sum, item) => sum + item.count, 0);
    const totalAges = ageFilters.reduce((sum, item) => sum + item.count, 0);
    const totalInterests = interestFilters.reduce(
      (sum, item) => sum + item.count,
      0,
    );

    // ✅ Find top items
    const topCity = cityFilters.sort((a, b) => b.count - a.count)[0] || null;
    const topAge = ageFilters.sort((a, b) => b.count - a.count)[0] || null;
    const topInterest =
      interestFilters.sort((a, b) => b.count - a.count)[0] || null;

    let question;
    let answer;

    // ✅ If we have an interest, fetch question and answer details manually
    if (topInterest) {
      question = await this.questionRepository
        .createQueryBuilder('q')
        .where('q.id = :id', { id: topInterest.questionId })
        .select(['q.id', 'q.text'])
        .getOne();

      answer = await this.questionAnswerRepository
        .createQueryBuilder('a')
        .where('a.id = :id', { id: topInterest.answerId })
        .select(['a.id', 'a.answer_text'])
        .getOne();
    }

    return {
      topCity: topCity
        ? {
            city: topCity.city,
            count: topCity.count,
            percentage: totalCities
              ? ((topCity.count / totalCities) * 100).toFixed(2)
              : '0.00',
          }
        : null,

      topAgeRange: topAge
        ? {
            ageRange: topAge.ageRange,
            count: topAge.count,
            percentage: totalAges
              ? ((topAge.count / totalAges) * 100).toFixed(2)
              : '0.00',
          }
        : null,

      topInterest: topInterest
        ? {
            question: question ? question.text : null,
            answer: answer ? answer.answer_text : topInterest.answerText,
            count: topInterest.count,
            percentage: totalInterests
              ? ((topInterest.count / totalInterests) * 100).toFixed(2)
              : '0.00',
          }
        : null,
    };
  }

  async removeUserFilter(user: User) {
    const userFilters = await this.userFiltersRepository.findOne({
      where: { user: { id: user.id } },
    });

    const questions = await this.questionService
      .getRepo()
      .createQueryBuilder('question')
      .leftJoinAndSelect('question.answers', 'answers')
      .where('question.show_on_profile = :show', { show: true })
      .andWhere('question.deleted_at IS NULL')
      .getMany();

    if (userFilters && userFilters.filters.staticFilters) {
      userFilters.filters.staticFilters.lat = parseInt(user.lat);
      userFilters.filters.staticFilters.city =
        user?.location?.split(',')?.[0]?.trim() ?? '';
      userFilters.filters.staticFilters.long = parseInt(user.long);
      userFilters.filters.staticFilters.state =
        user?.location?.split(',')?.[1]?.trim() ?? '';
      userFilters.filters.staticFilters.country =
        user?.location?.split(',')?.[2]?.trim() ?? '';

      userFilters.filters.staticFilters.addressLine = '';
      userFilters.filters.staticFilters.minAge = 18;
      userFilters.filters.staticFilters.maxAge = 50;

      const dynamicsFiltersResponse = questions?.map((question) => {
        return {
          questionId: question.id + '',
          answerId: question?.answers?.[0]?.id + '',
          answerText: question?.answers?.[0]?.answer_text,
        };
      });
      userFilters.filters.dynamicFilters = dynamicsFiltersResponse;

      user.isDefaultFilters = true;
      await this.userFiltersRepository.manager.getRepository(User).save(user);

      return await this.userFiltersRepository.save(userFilters);
    }
  }
}
