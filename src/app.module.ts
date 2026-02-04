import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UsersModule } from './users/users.module';
import { MailerModule } from './mailer/mailer.module';
import { BullModule } from '@nestjs/bull';
import { CommonService, QUEUE_NAMES } from '@app/common';
import { ScheduleModule } from '@nestjs/schedule';
import { QueueModule } from './queue/queue.module';
import { PortfolioImagesModule } from './portfolio-images/portfolio-images.module';
import { UsersService } from './users/users.service';
import { HttpModule } from '@nestjs/axios';
import { SettingsModule } from './settings/settings.module';
import { TitlesModule } from './titles/titles.module';
import { QuestionTagsModule } from './question-tags/question-tags.module';
import { QuestionsModule } from './questions/questions.module';
import { InterestsModule } from './interests/interests.module';
import { MatchingModule } from './matching/matching.module';
import { CacheModule } from '@nestjs/cache-manager';
import { SwipeModule } from './swipe/swipe.module';
import { ChatsModule } from './chats/chats.module';
import { FirebaseModule } from './firebase/firebase.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { UserFiltersModule } from './user-filters/user-filters.module';
import { HelpCenterModule } from './help_center/help_center.module';
import { HelpCenterCommentModule } from './help_center_comments/help_center_comments.module';
import { TwilioModule } from './twilio/twilio.module';
import { FaqsModule } from './faqs/faqs.module';
import { ContactUsModule } from './contact-us/contact-us.module';
import { CompanyContactDetailsModule } from './company-contact-details/company-contact-details.module';
import { BlogsModule } from './blogs/blogs.module';
import { CategoriesModule } from './categories/categories.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { Feature } from './subscriptions/entities/features.entity';
import { Plan } from './subscriptions/entities/plan.entity';
import { PlanFeature } from './subscriptions/entities/plan-feature.entity';
import { DatabaseSeeder } from './scripts/database-seeder';

@Module({
  imports: [
    CacheModule.register({
      isGlobal: true,
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MailerModule,
    ScheduleModule.forRoot(),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get<string>('REDIS_HOST'),
          port: configService.get<number>('REDIS_PORT'),
          username: configService.get<string>('REDIS_USERNAME'),
          password: configService.get<string>('REDIS_PASSWORD'),
        },
        // TODO(@damon): Automatically delete after 5 failed attempts or a minute timeout (with a log)
        defaultJobOptions: {
          attempts: 5, // Retry up to 5 times
          backoff: 5000, // Retry after 5 seconds
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue(
      {
        name: QUEUE_NAMES.EMAILS,
      },
      {
        name: QUEUE_NAMES.NOTIFICATIONS,

      },
    ),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        migrations: [__dirname + 'migrations//*[.ts, .js]'],
        migrationsTableName: 'migrations',
        migrationsRun: false,
        autoLoadEntities: true,
      }),
      inject: [ConfigService],
    }),
    HttpModule,
    AuthModule,
    UsersModule,
    QueueModule,
    FirebaseModule,
    PortfolioImagesModule,
    SettingsModule,
    TitlesModule,
    QuestionTagsModule,
    QuestionsModule,
    InterestsModule,
    MatchingModule,
    SwipeModule,
    ChatsModule,
    ReportsModule,
    NotificationsModule,
    UserFiltersModule,
    HelpCenterModule,
    HelpCenterCommentModule,
    TwilioModule,
    FaqsModule,
    ContactUsModule,
    CompanyContactDetailsModule,
    BlogsModule,
    CategoriesModule,
    SubscriptionsModule,
    TypeOrmModule.forFeature([Feature, Plan, PlanFeature]),
  ],
  controllers: [AppController],
  providers: [AppService, CommonService, DatabaseSeeder],
})
export class AppModule implements OnModuleInit {
  private readonly logger = new Logger(AppModule.name);
  constructor(
    private readonly userService: UsersService,
    private readonly commonService: CommonService,
  ) {}

  async onModuleInit() {
    const admin = await this.userService.findBy({ where: { isAdmin: true } });
    if (!admin) {
      const hashedPassword =
        await this.commonService.generatePasswordHash('12345678');

      await this.userService.create({
        isAdmin: true,
        name: 'Super Admin',
        email: 'superadmin@muslimspouse.com',
        password: hashedPassword,
      });
      this.logger.log('Super Admin Seeded');
    }
    this.logger.log('Super Admin seed completed');
  }
}
