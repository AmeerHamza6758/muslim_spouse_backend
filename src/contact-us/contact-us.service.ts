import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateContactUsDto } from './dto/create-contact-us.dto';
import { UpdateContactUsDto } from './dto/update-contact-us.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { ContactUs } from './entities/contact-us.entity';
import { Repository } from 'typeorm';
import { PaginationQueryDto } from './dto/pagination-query.dto';

@Injectable()
export class ContactUsService {
  constructor(
    @InjectRepository(ContactUs)
    private readonly contactUsRepository: Repository<ContactUs>,
  ) {}

  async create(body: CreateContactUsDto): Promise<ContactUs> {
    return await this.contactUsRepository.save(body);
  }

  async findAll(): Promise<ContactUs[]> {
    return await this.contactUsRepository.find({
      order: { created_at: 'DESC' },
    });
  }

  async findAllPaginated(
    pagination: PaginationQueryDto,
  ): Promise<{ results: ContactUs[]; count: number; page: number; perPage: number }> {
    const { page, perPage } = pagination;
    const skip = (page - 1) * perPage;

    const [results, count] = await this.contactUsRepository.findAndCount({
      order: { created_at: 'DESC' },
      skip,
      take: perPage,
    });

    return {
      results,
      count,
      page,
      perPage,
    };
  }

  async findOne(id: number): Promise<ContactUs> {
    const contactUs = await this.contactUsRepository.findOne({ where: { id } });
    if (!contactUs) {
      throw new NotFoundException(`Contact Us entry with ID ${id} not found`);
    }
    return contactUs;
  }

  async update(id: number, body: UpdateContactUsDto): Promise<ContactUs> {
    const contactUs = await this.findOne(id);
    return await this.contactUsRepository.save({ ...contactUs, ...body });
  }

  async remove(id: number): Promise<{ message: string }> {
    const contactUs = await this.findOne(id);
    await this.contactUsRepository.softDelete({ id });
    return {
      message: 'Contact Us entry deleted successfully',
    };
  }
}

