import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateFaqDto } from './dto/create-faq.dto';
import { UpdateFaqDto } from './dto/update-faq.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Faq } from './entities/faq.entity';
import { Repository, IsNull } from 'typeorm';

@Injectable()
export class FaqsService {
  constructor(
    @InjectRepository(Faq)
    private readonly faqRepository: Repository<Faq>,
  ) {}

  async create(body: CreateFaqDto): Promise<Faq> {
    // Validation is handled by DTO decorators, but we ensure trimmed values
    const faq = this.faqRepository.create({
      question: body.question.trim(),
      answer: body.answer.trim(),
    });
    return await this.faqRepository.save(faq);
  }

  async findAll(): Promise<Faq[]> {
    return await this.faqRepository.find({
      where: { deleted_at: IsNull() },
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Faq> {
    const faq = await this.faqRepository.findOne({
      where: { id, deleted_at: IsNull() },
    });
    if (!faq) {
      throw new NotFoundException(`FAQ with ID ${id} not found`);
    }
    return faq;
  }

  async update(id: number, body: UpdateFaqDto): Promise<Faq> {
    const faq = await this.findOne(id);

    // Check if at least one field is provided
    if (!body.question && !body.answer) {
      throw new BadRequestException('At least one field (question or answer) must be provided for update');
    }

    // Prepare update data with trimmed values
    const updateData: Partial<Faq> = {};
    if (body.question !== undefined) {
      updateData.question = body.question.trim();
    }
    if (body.answer !== undefined) {
      updateData.answer = body.answer.trim();
    }

    return await this.faqRepository.save({ ...faq, ...updateData });
  }

  async remove(id: number): Promise<{ message: string }> {
    const faq = await this.findOne(id);
    await this.faqRepository.softDelete({ id });
    return {
      message: 'FAQ deleted successfully',
    };
  }
}

