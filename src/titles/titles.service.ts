import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateTitleDto } from './dto/create-title.dto';
import { UpdateTitleDto } from './dto/update-title.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Title } from './entities/title.entity';
import { QueryFailedError, Repository } from 'typeorm';

@Injectable()
export class TitlesService {
  constructor(
    @InjectRepository(Title)
    private readonly titleRepository: Repository<Title>,
  ) {}

  async create(body: CreateTitleDto) {
    try {
      return await this.titleRepository.save(body);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const pgError = error as any; // TypeORM doesn't expose full error type
        if (pgError.code === '23505') {
          // PostgreSQL unique violation error code
          throw new ConflictException('Title with this name already exists.');
        }
      }
      throw new InternalServerErrorException('Unexpected error occurred.');
    }
  }

  async findAll() {
    return await this.titleRepository.find({ order: { created_at: 'desc' } });
  }

  async findOne(id: number) {
    return await this.titleRepository.findOne({ where: { id } });
  }

  async update(id: number, body: UpdateTitleDto) {
    const title = await this.findOne(id);
    if (!title) {
      throw new NotFoundException('Title not found');
    }

    try {
      return await this.titleRepository.save({ ...title, ...body });
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const pgError = error as any; // TypeORM doesn't expose full error type
        if (pgError.code === '23505') {
          // PostgreSQL unique violation error code
          throw new ConflictException('Title with this name already exists.');
        }
      }
      throw new InternalServerErrorException('Unexpected error occurred.');
    }
  }

  async remove(id: number) {
    await this.titleRepository.delete({ id });
  }

  async deleteAll() {
    await this.titleRepository.clear();
  }
}
