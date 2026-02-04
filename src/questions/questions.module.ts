import { Module } from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { QuestionsController } from './questions.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Question } from './entities/question.entity';
import { AuthModule } from 'src/auth/auth.module';
import { QuestionAnswer } from './entities/question-answer.entity';
import { TitlesModule } from 'src/titles/titles.module';
import { QuestionTagsModule } from 'src/question-tags/question-tags.module';
import { UserAnswer } from './entities/user-answer.entity';
import { UserFilter } from 'src/user-filters/entities/user-filter.entity';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Question,
      QuestionAnswer,
      UserAnswer,
      UserFilter,
    ]),
    AuthModule,
    TitlesModule,
    QuestionTagsModule,
  ],
  controllers: [QuestionsController],
  providers: [QuestionsService, ImageModerationService],
  exports: [QuestionsService],
})
export class QuestionsModule {}
