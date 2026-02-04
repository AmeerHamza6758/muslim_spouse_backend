import { Module } from '@nestjs/common';
import { QuestionTagsService } from './question-tags.service';
import { QuestionTagsController } from './question-tags.controller';
import { AuthModule } from 'src/auth/auth.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionTag } from './entities/question-tag.entity';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([QuestionTag])],
  controllers: [QuestionTagsController],
  providers: [QuestionTagsService],
  exports: [QuestionTagsService],
})
export class QuestionTagsModule {}
