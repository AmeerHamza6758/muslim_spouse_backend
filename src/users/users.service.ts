import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Between, ILike, IsNull, Not, Repository } from 'typeorm';
import { UserOtp } from './entities/user-otp.entity';
import { SaveUserOtpDto } from './dto/save-user-otp.dto';
import {
  FilterRegistrationTrendsDto,
  FilterUserDto,
} from './dto/filter-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CommonService, GENDER_ENUMS, INTERACTION_TYPE } from '@app/common';
import { ChangeStatusDto } from './dto/change-status.dto';
import { UserAnswer } from 'src/questions/entities/user-answer.entity';
import { PortfolioImage } from 'src/portfolio-images/entities/portfolio-image.entity';
import {
  subDays,
  format,
  startOfWeek,
  subWeeks,
  subMonths,
  startOfMonth,
  endOfMonth,
} from 'date-fns';
import { UserInteraction } from 'src/swipe/entities/user-interactions.entity';
import { UserFilter } from 'src/user-filters/entities/user-filter.entity';
import { min } from 'class-validator';
import { Block } from 'src/chats/entities/block.entity';
import { ImageAccessRequestsService } from 'src/portfolio-images/image-access-request.service';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(UserAnswer)
    private readonly userAnswer: Repository<UserAnswer>,
    @InjectRepository(UserOtp)
    private readonly userOtpRepository: Repository<UserOtp>,
    @InjectRepository(PortfolioImage)
    private readonly portfolioImagesRepository: Repository<PortfolioImage>,
    @InjectRepository(UserInteraction)
    private readonly userInteractionRepository: Repository<UserInteraction>,
    @InjectRepository(UserFilter)
    private readonly userFilterRepository: Repository<UserFilter>,
    private readonly commonService: CommonService,
    @InjectRepository(Block)
    private readonly blockRepository: Repository<Block>,
    private readonly ImageAccessRequestsService: ImageAccessRequestsService,
  ) { }

  getRepo() {
    return this.userRepository;
  }

  async create(createUserDto: CreateUserDto) {
    return await this.userRepository.save(createUserDto);
  }

  async findBy(conditions: object) {
    return await this.userRepository.findOne(conditions);
  }

  async findUserById(user, profileId: number) {
    const profile = await this.userRepository.findOne({
      where: { id: profileId },
      relations: [
        'portfolio_images',
        'interests',
        'answers.question.title',
        'answers.questionAnswer',
        'receivedInteractions',
      ],
    })
    if (!profile) throw new NotFoundException('User not found');

    if (
      profile?.portfolio_images &&
      profile.portfolio_images.length &&
      !user.isAdmin
    ) {
      profile.portfolio_images =
        await this.ImageAccessRequestsService.maskImages(
          profile.portfolio_images,
          profile,
          user,
        );
    }

    profile['requests'] = await this.ImageAccessRequestsService.getUserRequests(
      profile,
      user,
    );

    const interaction = profile?.receivedInteractions.find(
      (i) => i.user_id === user.id,
    );
    profile['interaction_type'] = interaction
      ? interaction.interaction_type
      : null;

    delete profile?.reset_password_expires;
    delete profile?.reset_password_token;
    delete profile?.password;
    delete (profile as any).receivedInteractions;
    // Check if current user has blocked the profile user
    const block = await this.blockRepository.findOne({
      where: [
        { blocker: { id: user.id }, blockedUser: { id: profile.id } },
      ],
    });
    profile['isBlocked'] = !!block;
    return profile;
  }

  async saveOtp(body: SaveUserOtpDto) {
    return await this.userOtpRepository.save({
      ...body,
      user: { id: body.user_id },
    });
  }

  async verifyOtp(userId: number, type: string, otp: string) {
    const otpRecord = await this.userOtpRepository.findOne({
      where: { user: { id: userId }, type },
      order: { created_at: 'desc' },
      relations: ['user'],
    });

    if (!otpRecord) return false;

    if (otpRecord.otp !== otp) return false;

    if (new Date() > otpRecord.expires_at) {
      await this.userOtpRepository.delete({ id: otpRecord.id });
      return false;
    }

    await this.userOtpRepository.delete({ id: otpRecord.id });
    return true;
  }

  async saveUser(user: User) {
    const locationParts = (user.location ?? '')
      .split(',')
      .map((part) => part.trim());

    const staticFilterUpdate = {
      lat: parseFloat(user.lat),
      long: parseFloat(user.long),
      city: locationParts[0],
      state: locationParts[1],
      country: locationParts[2],
      addressLine: user.location,
    };

    let userFilters = await this.userFilterRepository.findOne({
      where: { user: { id: user.id } },
    });

    if (userFilters) {
      const existingFilters = userFilters.filters || {};

      userFilters.filters = {
        staticFilters: {
          ...(existingFilters.staticFilters || {}),
          ...staticFilterUpdate,
        },
        dynamicFilters: existingFilters.dynamicFilters || [],
      };

      await this.userFilterRepository.save(userFilters);
    } else {
      const newUserFilter = this.userFilterRepository.create({
        user,
        filters: {
          staticFilters: {
            ...staticFilterUpdate,
            minAge: 18,
            maxAge: 50,
          },
          dynamicFilters: [],
        },
      });

      await this.userFilterRepository.save(newUserFilter);
    }

    return await this.userRepository.save(user);
  }

  async updateUser(user: User, body: UpdateUserDto) {
    return await this.userRepository.save({ ...user, ...body });
  }

  async findAll(query: FilterUserDto) {
    const { search, page, perPage } = query;
    const skip = (page - 1) * perPage;
    const filters = search
      ? [
        { name: ILike(`%${search}%`), isAdmin: false },
        { email: ILike(`%${search}%`), isAdmin: false },
        { phone_number: ILike(`%${search}%`), isAdmin: false },
      ]
      : { isAdmin: false }; // If no search, filter only by isAdmin

    const [results, count] = await this.userRepository.findAndCount({
      where: filters, // Now properly formatted
      order: { created_at: 'DESC' },
      skip,
      take: perPage,
    });
    return {
      results,
      count,
    };
  }

  async updateLastActivity(userId: number): Promise<void> {
    await this.userRepository.update(userId, { last_activity_at: new Date() });
  }

  async changePassword(user: User, body: ChangePasswordDto) {
    const { currentPassword, newPassword } = body;
    if (!user.password)
      throw new UnauthorizedException('wrong password provided');
    const isOldPasswordMatched = await this.commonService.comparePasswords(
      currentPassword,
      user.password,
    );
    if (!isOldPasswordMatched)
      throw new UnauthorizedException('wrong password provided');

    const newPasswordHased =
      await this.commonService.generatePasswordHash(newPassword);
    const changePassword = await this.userRepository.save({
      ...user,
      password: newPasswordHased,
    });
    const { password, ...rest } = changePassword;
    return rest;
  }

  async changeStatus(id: number, body: ChangeStatusDto) {
    const { status } = body;
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    const updated = await this.userRepository.save({ ...user, status });
    delete updated.password;
    delete updated.reset_password_expires;
    delete updated.reset_password_token;
    return updated;
  }

  async logout(user: User) {
    delete user.fcm_token;
    await this.saveUser(user);
  }

  async resetAccount(user: User) {
    delete user.my_ideal_spouse;
    delete user.kyc_image;
    delete user.height;
    delete user.video_intro;
    delete user.audio_intro;
    delete user.bio;
    delete user.profile_pic;
    delete user.oauth_proof;
    user.interests = [];
    await this.saveUser(user);
    await this.userAnswer.delete({ user: { id: user.id } });
    await this.portfolioImagesRepository.delete({ user: { id: user.id } });
  }

  async deleteAccount(user: User) {
    await this.userRepository.softDelete(user.id);
  }

  async getDashboard() {
    const now = new Date();
    const thisMonthStart = startOfMonth(now);
    const thisMonthEnd = endOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const lastMonthEnd = endOfMonth(subMonths(now, 1));

    // Fetch current & previous counts in parallel
    const [
      totalUsers,
      newProfiles,
      successfulMatches,
      prevNewProfiles,
      prevSuccessfulMatches,
      maleUsers,
      femaleUsers,
    ] = await Promise.all([
      this.userRepository.count({ where: { isAdmin: false } }),

      // Current month's new profiles
      this.userRepository.count({
        where: {
          isAdmin: false,
          created_at: Between(thisMonthStart, thisMonthEnd),
        },
      }),

      // Current month's successful matches (Mutual "like" interactions)
      this.userInteractionRepository
        .createQueryBuilder('ui')
        .innerJoin(
          UserInteraction,
          'match',
          'ui.target_user_id = match.user_id AND ui.user_id = match.target_user_id',
        )
        .where('ui.interaction_type = :like', { like: 'like' })
        .andWhere('match.interaction_type = :like', { like: 'like' })
        .andWhere('ui.created_at BETWEEN :start AND :end', {
          start: thisMonthStart,
          end: thisMonthEnd,
        })
        .getCount(),

      // Previous month's new profiles
      this.userRepository.count({
        where: {
          isAdmin: false,
          created_at: Between(lastMonthStart, lastMonthEnd),
        },
      }),

      // Previous month's successful matches
      this.userInteractionRepository
        .createQueryBuilder('ui')
        .innerJoin(
          UserInteraction,
          'match',
          'ui.target_user_id = match.user_id AND ui.user_id = match.target_user_id',
        )
        .where('ui.interaction_type = :like', { like: INTERACTION_TYPE.LIKE })
        .andWhere('match.interaction_type = :like', {
          like: INTERACTION_TYPE.LIKE,
        })
        .andWhere('ui.created_at BETWEEN :start AND :end', {
          start: lastMonthStart,
          end: lastMonthEnd,
        })
        .getCount(),

      // male distribution
      this.userRepository.count({
        where: { gender: GENDER_ENUMS.MALE, isAdmin: false },
      }),
      this.userRepository.count({
        where: { gender: GENDER_ENUMS.FEMALE, isAdmin: false },
      }),
    ]);

    // Helper function to calculate percentage increase
    const calculatePercentageIncrease = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    const percentIncreaseNewProfiles = calculatePercentageIncrease(
      newProfiles,
      prevNewProfiles,
    );
    const percentIncreaseMatches = calculatePercentageIncrease(
      successfulMatches,
      prevSuccessfulMatches,
    );

    return {
      totalUsers,
      newProfiles,
      percentIncreaseNewProfiles: `${percentIncreaseNewProfiles.toFixed(2)}%`,
      successfulMatches,
      percentIncreaseMatches: `${percentIncreaseMatches.toFixed(2)}%`,
      maleUsers,
      femaleUsers,
    };
  }

  async getRegistrationTrends(query: FilterRegistrationTrendsDto) {
    const { period } = query;

    if (period === 'daily') {
      // Fetch registrations grouped by day for the last 7 days
      const dailyRegistrations = await this.userRepository
        .createQueryBuilder('user')
        .select('DATE(user.created_at) as day')
        .addSelect('COUNT(user.id)', 'count')
        .where('user.created_at >= :date', { date: subDays(new Date(), 7) })
        .groupBy('DATE(user.created_at)')
        .orderBy('day', 'ASC')
        .getRawMany();

      return dailyRegistrations.map((record) => ({
        day: format(new Date(record.day), 'yyyy-MM-dd'),
        count: Number(record.count),
      }));
    }

    if (period === 'weekly') {
      // Fetch registrations grouped by week for the last 8 weeks
      const weeklyRegistrations = await this.userRepository
        .createQueryBuilder('user')
        .select("DATE_TRUNC('week', user.created_at) as week_start")
        .addSelect('COUNT(user.id)', 'count')
        .where('user.created_at >= :date', { date: subWeeks(new Date(), 8) })
        .groupBy("DATE_TRUNC('week', user.created_at)")
        .orderBy('week_start', 'ASC')
        .getRawMany();

      return weeklyRegistrations.map((record) => ({
        week_start: format(new Date(record.week_start), 'yyyy-MM-dd'),
        count: Number(record.count),
      }));
    }

    if (period === 'monthly') {
      // Fetch registrations grouped by month for the last 6 months
      const monthlyRegistrations = await this.userRepository
        .createQueryBuilder('user')
        .select("DATE_TRUNC('month', user.created_at) as month")
        .addSelect('COUNT(user.id)', 'count')
        .where('user.created_at >= :date', { date: subMonths(new Date(), 6) })
        .groupBy("DATE_TRUNC('month', user.created_at)")
        .orderBy('month', 'ASC')
        .getRawMany();

      return monthlyRegistrations.map((record) => ({
        month: format(new Date(record.month), 'yyyy-MM'),
        count: Number(record.count),
      }));
    }

    return [];
  }
}
