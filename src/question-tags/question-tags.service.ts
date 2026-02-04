import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateQuestionTagDto } from './dto/create-question-tag.dto';
import { UpdateQuestionTagDto } from './dto/update-question-tag.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { QuestionTag } from './entities/question-tag.entity';
import { Repository } from 'typeorm';

@Injectable()
export class QuestionTagsService {
  constructor(
    @InjectRepository(QuestionTag)
    private readonly questionTagsRepository: Repository<QuestionTag>,
  ) {}

  async create(body: CreateQuestionTagDto) {
    return await this.questionTagsRepository.save(body);
  }

  async findAll() {
    return await this.questionTagsRepository.find({
      order: { created_at: 'desc' },
    });
  }

  async findOne(id: number) {
    return await this.questionTagsRepository.findOne({ where: { id } });
  }

  async update(id: number, body: UpdateQuestionTagDto) {
    const title = await this.findOne(id);
    if (!title) throw new NotFoundException('Title not found');
    return await this.questionTagsRepository.save({ ...title, ...body });
  }

  async remove(id: number) {
    await this.questionTagsRepository.delete({ id });
  }

  async deleteAll() {
    await this.questionTagsRepository.clear();
  }
}
