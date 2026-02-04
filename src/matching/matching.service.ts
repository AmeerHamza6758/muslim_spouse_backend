import { Injectable } from '@nestjs/common';
import { CreateMatchingDto } from './dto/create-matching.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { UserAnswer } from 'src/questions/entities/user-answer.entity';
import { User } from 'src/users/entities/user.entity';
import { UsersService } from 'src/users/users.service';
import { UserFiltersService } from 'src/user-filters/user-filters.service';

@Injectable()
export class MatchingService {
  constructor(
    // @Inject(CACHE_MANAGER) private cacheManager: Cache,
    // @InjectRepository(UserAnswer)
    // private readonly userAnswerRepository: Repository<UserAnswer>,
    private readonly userService: UsersService,
    private readonly userFilterService: UserFiltersService,
  ) {}

  


  async findMatchingUsers(user: User) {
    const queryBuilder = this.userService
      .getRepo()
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.answers', 'ua1')
      .leftJoinAndSelect('ua1.question', 'q')
      .leftJoinAndSelect('ua1.questionAnswer', 'qa')
      .leftJoinAndSelect('user.interests', 'ui1')
      .leftJoin(
        UserAnswer,
        'ua2',
        'ua1.question_answer_id = ua2.question_answer_id AND ua2.user_id = :userId',
        { userId: user.id },
      )
      .leftJoin(
        'user_interactions',
        'interactions',
        'interactions.target_user_id = user.id AND interactions.user_id = :userId AND interactions.interaction_type IN (:...excludedTypes)',
        { userId: user.id, excludedTypes: ['like', 'pass'] },
      )
      // Exclude blocked users (current user blocked them)
      .leftJoin(
        'blocks',
        'blocked_by_me',
        'blocked_by_me."blockerId" = :userId AND blocked_by_me."blockedUserId" = user.id',
        { userId: user.id },
      )
      // Exclude users who blocked current user
      .leftJoin(
        'blocks',
        'blocked_me',
        'blocked_me."blockerId" = user.id AND blocked_me."blockedUserId" = :userId',
        { userId: user.id },
      )
      .where('user.id != :userId', { userId: user.id })
      .andWhere('interactions.id IS NULL')
      .andWhere('blocked_by_me.id IS NULL')
      .andWhere('blocked_me.id IS NULL');

    const userFilters = await this.userFilterService.findUserFilters(user);
    if (userFilters && !user?.isDefaultFilters) {
      const { staticFilters, dynamicFilters } = userFilters.filters;
      // **Apply Dynamic Filters Using EXISTS**
      if (dynamicFilters && dynamicFilters.length > 0) {
        dynamicFilters.forEach((filter, index) => {
          if (filter.questionId && filter.answerId) {
            queryBuilder.andWhere(
              `EXISTS (
                SELECT 1 FROM user_answers ua_filter
                WHERE ua_filter.user_id = "user".id
                AND ua_filter.question_id = :questionId${index}
                AND ua_filter.question_answer_id = :answerId${index}
              )`,
              {
                [`questionId${index}`]: filter.questionId,
                [`answerId${index}`]: filter.answerId,
              },
            );
          }

          if (filter.questionId && filter.answerText) {
            queryBuilder.andWhere(
              `EXISTS (
                SELECT 1 FROM user_answers ua_filter_text
                WHERE ua_filter_text.user_id = "user"."id"
                AND ua_filter_text.question_id = :questionId${index}
                AND SIMILARITY(COALESCE(ua_filter_text.answer_text, ''), :answerText${index}) > 0.3
              )`,
              {
                [`questionId${index}`]: filter.questionId,
                [`answerText${index}`]: filter.answerText,
              },
            );
          }
        });
      }

      if (staticFilters) {
        // **Filter by Age**
        if (staticFilters.minAge && staticFilters.maxAge) {
          queryBuilder.andWhere('user.age BETWEEN :min AND :max', {
            min: staticFilters.minAge,
            max: staticFilters.maxAge,
          });
        }
        // **Filter by Country, State, and City**
        if (staticFilters.country) {
          queryBuilder.andWhere(`user.location ILIKE :country`, {
            country: `%${staticFilters.country}`,
          });
        }

        if (staticFilters.state) {
          queryBuilder.andWhere(`user.location ILIKE :state`, {
            state: `%, ${staticFilters.state},%`,
          });
        }

        if (staticFilters.city) {
          queryBuilder.andWhere(`user.location ILIKE :city`, {
            city: `${staticFilters.city},%`,
          });
        }
      }
    }

    // **Aggregation & Scoring**
    queryBuilder
      .select([
        'user.id AS user_id',
        'user.name AS user_name',
        'user.profile_pic AS user_profile_pic',
        'user.age AS user_age',
        'user.location AS user_location',
      ])
      .addSelect('COUNT(DISTINCT ua1.question_id)', 'matchCount')
      .addSelect('COUNT(DISTINCT ui1.id)', 'sharedInterestCount')
      .addSelect(
        `COUNT(DISTINCT ua1.question_id) + COUNT(DISTINCT ui1.id)`,
        'totalScore',
      )
      .addSelect(
        `COALESCE(
          jsonb_agg(
            DISTINCT jsonb_build_object(
              'questionId', q.id,
              'questionImage', q.image,
              'questionText', q.text,
              'answerText', ua1.answer_text,
              'questionAnswerOption', qa.answer_text
            )
          ) FILTER (WHERE q.show_on_profile = TRUE),
          '[]'::jsonb
        )`,
        'profileAnswers',
      )
      .groupBy('user.id')
      // .having('COUNT(DISTINCT ua1.question_id) + COUNT(DISTINCT ui1.id) >= 40') // Filter users with totalScore >= 40
      .orderBy('"totalScore"', 'DESC');

    return await queryBuilder.getRawMany();
  }

  async getMatchingUsers(
    user: User,
  ): Promise<{ userId: number; matchCount: number }[]> {
    // const cacheKey = `user_matches:${userId}`;
    // const cachedData: any = await this.cacheManager.get(cacheKey);

    // if (cachedData) return JSON.parse(cachedData); // Return cached result

    return await this.findMatchingUsers(user);

    // Store in cache for 6 hours
    // await this.cacheManager.set(cacheKey, JSON.stringify(matches), 21600);

    // return matches;
  }

  async getMatchingUsersV2(
    user: User,
    query: PaginationQueryDto,
  ) {
    return await this.findMatchingUsersV2(user, query);
  }

  async findMatchingUsersV2(user: User, query: PaginationQueryDto) {
    const { page, perPage } = query;
    const skip = (page - 1) * (perPage || 10);
    const limit = perPage || 10;

    const queryBuilder = this.userService
      .getRepo()
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.answers', 'ua1')
      .leftJoinAndSelect('ua1.question', 'q')
      .leftJoinAndSelect('ua1.questionAnswer', 'qa')
      .leftJoinAndSelect('user.interests', 'ui1')
      .leftJoin(
        UserAnswer,
        'ua2',
        'ua1.question_answer_id = ua2.question_answer_id AND ua2.user_id = :userId',
        { userId: user.id },
      )
      .leftJoin(
        'user_interactions',
        'interactions',
        'interactions.target_user_id = user.id AND interactions.user_id = :userId AND interactions.interaction_type IN (:...excludedTypes)',
        { userId: user.id, excludedTypes: ['like', 'pass'] },
      )
      // Exclude blocked users (current user blocked them)
      .leftJoin(
        'blocks',
        'blocked_by_me',
        'blocked_by_me."blockerId" = :userId AND blocked_by_me."blockedUserId" = user.id',
        { userId: user.id },
      )
      // Exclude users who blocked current user
      .leftJoin(
        'blocks',
        'blocked_me',
        'blocked_me."blockerId" = user.id AND blocked_me."blockedUserId" = :userId',
        { userId: user.id },
      )
      .where('user.id != :userId', { userId: user.id })
      .andWhere('interactions.id IS NULL')
      .andWhere('blocked_by_me.id IS NULL')
      .andWhere('blocked_me.id IS NULL');

    const userFilters = await this.userFilterService.findUserFilters(user);
    if (userFilters && !user?.isDefaultFilters) {
      const { staticFilters, dynamicFilters } = userFilters.filters;
      // **Apply Dynamic Filters Using EXISTS**
      if (dynamicFilters && dynamicFilters.length > 0) {
        dynamicFilters.forEach((filter, index) => {
          if (filter.questionId && filter.answerId) {
            queryBuilder.andWhere(
              `EXISTS (
                SELECT 1 FROM user_answers ua_filter
                WHERE ua_filter.user_id = "user".id
                AND ua_filter.question_id = :questionId${index}
                AND ua_filter.question_answer_id = :answerId${index}
              )`,
              {
                [`questionId${index}`]: filter.questionId,
                [`answerId${index}`]: filter.answerId,
              },
            );
          }

          if (filter.questionId && filter.answerText) {
            queryBuilder.andWhere(
              `EXISTS (
                SELECT 1 FROM user_answers ua_filter_text
                WHERE ua_filter_text.user_id = "user"."id"
                AND ua_filter_text.question_id = :questionId${index}
                AND SIMILARITY(COALESCE(ua_filter_text.answer_text, ''), :answerText${index}) > 0.3
              )`,
              {
                [`questionId${index}`]: filter.questionId,
                [`answerText${index}`]: filter.answerText,
              },
            );
          }
        });
      }

      if (staticFilters) {
        // **Filter by Age**
        if (staticFilters.minAge && staticFilters.maxAge) {
          queryBuilder.andWhere('user.age BETWEEN :min AND :max', {
            min: staticFilters.minAge,
            max: staticFilters.maxAge,
          });
        }
        // **Filter by Country, State, and City**
        if (staticFilters.country) {
          queryBuilder.andWhere(`user.location ILIKE :country`, {
            country: `%${staticFilters.country}`,
          });
        }

        if (staticFilters.state) {
          queryBuilder.andWhere(`user.location ILIKE :state`, {
            state: `%, ${staticFilters.state},%`,
          });
        }

        if (staticFilters.city) {
          queryBuilder.andWhere(`user.location ILIKE :city`, {
            city: `${staticFilters.city},%`,
          });
        }
      }
    }

    // **Aggregation & Scoring**
    queryBuilder
      .select([
        'user.id AS user_id',
        'user.name AS user_name',
        'user.profile_pic AS user_profile_pic',
        'user.age AS user_age',
        'user.location AS user_location',
      ])
      .addSelect('COUNT(DISTINCT ua1.question_id)', 'matchCount')
      .addSelect('COUNT(DISTINCT ui1.id)', 'sharedInterestCount')
      .addSelect(
        `COUNT(DISTINCT ua1.question_id) + COUNT(DISTINCT ui1.id)`,
        'totalScore',
      )
      .addSelect(
        `COALESCE(
          jsonb_agg(
            DISTINCT jsonb_build_object(
              'questionId', q.id,
              'questionImage', q.image,
              'questionText', q.text,
              'answerText', ua1.answer_text,
              'questionAnswerOption', qa.answer_text
            )
          ) FILTER (WHERE q.show_on_profile = TRUE),
          '[]'::jsonb
        )`,
        'profileAnswers',
      )
      .groupBy('user.id')
      // .having('COUNT(DISTINCT ua1.question_id) + COUNT(DISTINCT ui1.id) >= 40') // Filter users with totalScore >= 40
      .orderBy('"totalScore"', 'DESC');

    // Get total count before pagination
    // Use the same query but count the grouped results
    const [baseSql, baseSqlParameters] = queryBuilder.getQueryAndParameters();
    
    // Wrap the query in a COUNT(*) to get total number of grouped results
    const countSql = `SELECT COUNT(*) as total FROM (${baseSql}) AS count_query`;
    
    // Execute count query
    const countResult = await this.userService
      .getRepo()
      .manager
      .connection
      .query(countSql, baseSqlParameters);
    
    const totalCount = parseInt(countResult[0]?.total || '0', 10);

    // For GROUP BY queries, TypeORM's skip/take doesn't work correctly with getRawMany()
    // We need to wrap the query in a subquery and apply LIMIT/OFFSET
    // Get the SQL query - this will have parameter placeholders
    const [sql, sqlParameters] = queryBuilder.getQueryAndParameters();
    
    // Wrap in subquery and add LIMIT/OFFSET with parameter placeholders
    const paginatedSql = `SELECT * FROM (${sql}) AS paginated_results LIMIT $${sqlParameters.length + 1} OFFSET $${sqlParameters.length + 2}`;
    
    // Add limit and offset to parameters array
    const allParameters = [...sqlParameters, limit, skip];
    
    // Execute using the connection's query method
    const result = await this.userService
      .getRepo()
      .manager
      .connection
      .query(paginatedSql, allParameters);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNext = page < totalPages;
    const hasPrevious = page > 1;

    return {
      data: result,
      pagination: {
        total: totalCount,
        page,
        perPage: limit,
        hasNext,
        hasPrevious,
      },
    };
  }
}
