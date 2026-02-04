import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateInterestDto } from './dto/create-interest.dto';
import { UpdateInterestDto } from './dto/update-interest.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Interest } from './entities/interest.entity';
import { In, Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { AttachInterestsDto } from './dto/attach-interests.dto';
import { UsersService } from 'src/users/users.service';

@Injectable()
export class InterestsService {
  constructor(
    @InjectRepository(Interest)
    private readonly interestRepository: Repository<Interest>,
    private readonly userService: UsersService,
  ) {}

  async create(body: CreateInterestDto, image: Express.Multer.File) {
    return await this.interestRepository.save({ ...body, image: image.path });
  }

  async truncateInterestsTable() {
    const queryRunner =
      this.interestRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Truncate all related tables with CASCADE to handle foreign keys
      await queryRunner.query(`
            TRUNCATE TABLE interests, user_interests RESTART IDENTITY CASCADE;
        `);

      await queryRunner.commitTransaction();
      console.log('✅ Tables truncated successfully!');
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('❌ Error truncating tables:', error);
    } finally {
      await queryRunner.release();
    }
  }

  async findAll() {
    return await this.interestRepository.find({
      where: {},
      order: { created_at: 'desc' },
    });
  }

  async findOne(id: number) {
    return await this.interestRepository.findOne({ where: { id } });
  }

  async update(
    id: number,
    body: UpdateInterestDto,
    image: Express.Multer.File,
  ) {
    const interest = await this.findOne(id);
    if (!interest) throw new NotFoundException('Interest not found');
    return await this.interestRepository.save({
      ...interest,
      ...body,
      image: image ? image.path : interest.image,
    });
  }

  async remove(id: number) {
    await this.interestRepository.delete({ id });
  }

  async attachInterests(userId: number, body: AttachInterestsDto) {
    const { interestIds } = body;
  
    // Fetch the user
    const user = await this.userService.findBy({
      where: { id: userId },
      relations: ['interests'],
    });
  
    if (!user) throw new NotFoundException('User not found');
  
    // Fetch new interests
    const interests = await this.interestRepository.findBy({
      id: In(interestIds),
    });
  
    if (!interests.length) throw new NotFoundException('Interests not found');
  
    // Replace existing interests with the new ones
    user.interests = interests;
  
    return this.userService.saveUser(user);
  }
  
}
