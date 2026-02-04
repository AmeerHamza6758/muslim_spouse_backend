import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import {
  SaveUserAnswerDto,
  SaveUserAnswersDto,
} from './dto/save-user-answer.dto';
import { GetUser, imageFileValidator } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { unlink } from 'fs/promises';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Controller('questions')
@ApiTags('Questions')
@ApiBearerAuth()
@UseGuards(AuthGuard())
export class QuestionsController {
  constructor(
    private readonly questionsService: QuestionsService,
    private readonly imageModerationService: ImageModerationService,
  ) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/questions',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async create(
    @Body() body: CreateQuestionDto,
    @UploadedFile(imageFileValidator(false))
    image: Express.Multer.File,
  ) {
    if (image) {
      try {
        await this.imageModerationService.validateImageSafety(image.path);
      } catch (err) {
        await unlink(image.path).catch((fsErr) => {
          console.error('Failed to delete file:', fsErr.message);
        });
        throw err;
      }
    }
    return this.questionsService.create(body, image);
  }

  @Post('save-answer')
  saveAnswer(@GetUser() user: User, @Body() body: SaveUserAnswersDto) {
    return this.questionsService.saveOrUpdateAnswers(user, body);
  }

  @Get('fix-questions')
  fixQuestion() {
    return this.questionsService.fixOrder();
  }

  @Get()
  findAll(@GetUser() user: User) {
    return this.questionsService.findAll(user.id);
  }

  @Get('next')
  getNextQuestion(@GetUser() user: User) {
    return this.questionsService.getNextQuestionV2(user);
  }

  @Get('filters')
  getFilters(@GetUser() user: User) {
    return this.questionsService.getFilters(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.questionsService.findOne(+id);
  }

  @Patch(':id')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/interests',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async update(
    @Param('id') id: number,
    @Body() body: UpdateQuestionDto,
    @UploadedFile(imageFileValidator(false))
    image: Express.Multer.File,
  ) {
    if (image) {
      try {
        await this.imageModerationService.validateImageSafety(image.path);
      } catch (err) {
        await unlink(image.path).catch((fsErr) => {
          console.error('Failed to delete file:', fsErr.message);
        });

        throw err;
      }
    }
    return this.questionsService.update(id, body, image);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: number) {
    return this.questionsService.remove(id);
  }
}
