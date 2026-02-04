import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { QuestionTagsService } from './question-tags.service';
import { CreateQuestionTagDto } from './dto/create-question-tag.dto';
import { UpdateQuestionTagDto } from './dto/update-question-tag.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';

@Controller('question-tags')
@ApiTags('QuestionTags')
@ApiBearerAuth()
@UseGuards(AuthGuard())
export class QuestionTagsController {
  constructor(private readonly questionTagsService: QuestionTagsService) {}

  @Post()
  create(@Body() body: CreateQuestionTagDto) {
    return this.questionTagsService.create(body);
  }

  @Get()
  findAll() {
    return this.questionTagsService.findAll();
  }

  @Patch(':id')
  update(@Param('id') id: number, @Body() body: UpdateQuestionTagDto) {
    return this.questionTagsService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.questionTagsService.remove(id);
  }
}
