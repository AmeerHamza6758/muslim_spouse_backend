import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateHelpCenterDto } from './dto/create-help_center.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { HelpCenter } from './entities/help_center.entity';
import { Brackets, Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { InjectQueue } from '@nestjs/bull';
import {
  CommonService,
  EMAIL_SUBJECTS,
  EMAIL_TEMPLATES,
  HelpCenterStatus,
  PROCESS_NAME,
  QUEUE_NAMES,
} from '@app/common';
import { Queue } from 'bull';
import { HELP_CENTERSearchDto } from './dto/search-help_center.dto';
import { HelpCenterComment } from 'src/help_center_comments/entities/help_center_comments.entity';
import { HelpCenterImage } from 'src/help_center_images/entities/help_center_image.entity';

@Injectable()
export class HelpCenterService {
  constructor(
    @InjectQueue(QUEUE_NAMES.EMAILS) private readonly emailQueue: Queue,
    @InjectRepository(HelpCenter)
    private readonly helpCenterRepository: Repository<HelpCenter>,
    @InjectRepository(HelpCenterComment)
    private readonly helpCenterCommentRepository: Repository<HelpCenterComment>,
    @InjectRepository(HelpCenterImage)
    private readonly helpCenterImageRepository: Repository<HelpCenterImage>,
    private readonly commonService: CommonService,
  ) {}
  async create(
    body: CreateHelpCenterDto,
    user: User,
    files: Express.Multer.File[],
  ) {
    try {
      const keywords = ['M', 'MS'];
      const randomKeyword =
        keywords[Math.floor(Math.random() * keywords.length)];
      const randomTicketId = Math.random()
        .toString(36)
        .substring(2, 4)
        .toUpperCase();
      const ticketId = `${randomKeyword}${randomTicketId}`;
      const { subject, message } = body;
      const helpCenter = this.helpCenterRepository.create({
        user,
        subject,
        ticketId,
        status: HelpCenterStatus.PENDING,
      });
      const savedHelpCenter = await this.helpCenterRepository.save(helpCenter);
      const helpCenterMessage = this.helpCenterCommentRepository.create({
        ticket: savedHelpCenter,
        user,
        message,
      });
      await this.helpCenterCommentRepository.save(helpCenterMessage);
      if (files && files.length > 0) {
        const imageEntities = files.map((file) =>
          this.helpCenterImageRepository.create({
            ticket: savedHelpCenter,
            image_url: file.path,
          }),
        );
        await this.helpCenterImageRepository.save(imageEntities);
      }

      await this.emailQueue.add(PROCESS_NAME.SEND_EMAILS, {
        to: process.env.MAIL_USER,
        subject: EMAIL_SUBJECTS.HELP_CENTER,
        template: EMAIL_TEMPLATES.HELP_CENTER,
        context: {
          name: user.name,
          email: user.email,
          subject: subject,
          message: message,
          appName: this.commonService.getAppName(),
        },
      });

      await this.emailQueue.add(PROCESS_NAME.SEND_EMAILS, {
        to: user.email,
        subject: EMAIL_SUBJECTS.HELP_CENTER_RQQUEST_USER,
        template: EMAIL_TEMPLATES.HELP_CENTER_RQQUEST_USER,
        context: {
          name: user.name,
          email: user.email,
          subject: subject,
          message: message,
          year: new Date().getFullYear(),
          appName: this.commonService.getAppName(),
        },
      });

      return savedHelpCenter;
    } catch (error) {
      console.error('Error creating help center:', error);
      throw new InternalServerErrorException('Unexpected error occurred.');
    }
  }
  async findAll(query: HELP_CENTERSearchDto, user: User) {
    const offset = parseInt(query.page as any) || 0;
    const limit = parseInt(query.perPage as any) || 10;
    const search = query.search;
    const status = query.status;
    const fromDate = query.fromDate;
    const toDate = query.toDate;

    const qb = this.helpCenterRepository
      .createQueryBuilder('help_center')
      .leftJoinAndSelect('help_center.user', 'user')
      .leftJoinAndSelect('help_center.messages', 'messages')
      .leftJoinAndSelect('messages.user', 'messageUser')
      .leftJoinAndSelect('help_center.images', 'images')
      .orderBy('help_center.createdAt', 'DESC')
      .take(limit)
      .skip(offset);

    const isSuperAdmin = user.email === 'superadmin@muslimspouse.com';

    if (search) {
      qb.where(
        new Brackets((qbExpr) => {
          qbExpr
            .where('help_center.ticketId = :search', { search })
            .orWhere('help_center.subject ILIKE :partial', {
              partial: `%${search}%`,
            })
            .orWhere('user.name ILIKE :partial', { partial: `%${search}%` })
            .orWhere('user.email ILIKE :partial', { partial: `%${search}%` })
            .orWhere('user.phone_number = :search', { search });
        }),
      );
    }

    if (status) {
      if (qb.expressionMap.wheres.length > 0) {
        qb.andWhere('help_center.status = :status', { status });
      } else {
        qb.where('help_center.status = :status', { status });
      }
    }

    if (fromDate || toDate) {
      const from = fromDate
        ? new Date(fromDate)
        : new Date(new Date().getFullYear(), 0, 1);
      const to = toDate ? new Date(toDate) : new Date();

      to.setHours(23, 59, 59, 999);

      if (qb.expressionMap.wheres.length > 0) {
        qb.andWhere('help_center.createdAt BETWEEN :from AND :to', {
          from,
          to,
        });
      } else {
        qb.where('help_center.createdAt BETWEEN :from AND :to', {
          from,
          to,
        });
      }
    }

    if (!isSuperAdmin) {
      if (qb.expressionMap.wheres.length > 0) {
        qb.andWhere('help_center.userId = :userId', { userId: user.id });
      } else {
        qb.where('help_center.userId = :userId', { userId: user.id });
      }
    }
    const [data, count] = await qb.getManyAndCount();

    if (!data || data.length === 0) {
      throw new NotFoundException('No help center data found.');
    }

    for (const helpCenter of data) {
      helpCenter.messages.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      helpCenter['lastMessage'] = helpCenter.messages[0]; // Virtual field
    }

    return {
      data: data.map((ticket) => ({
        ...ticket,
        lastMessage: ticket['lastMessage'],
      })),
      count,
    };
  }

  async findOne(id: number, user: User) {
    const isSuperAdmin = user.email === 'superadmin@muslimspouse.com';

    const qb = this.helpCenterRepository
      .createQueryBuilder('help_center')
      .leftJoinAndSelect('help_center.user', 'user')
      .leftJoinAndSelect('help_center.messages', 'messages')
      .leftJoinAndSelect('messages.user', 'messageUser')
      .leftJoinAndSelect('help_center.images', 'images')
      .where('help_center.id = :id', { id });

    if (!isSuperAdmin) {
      qb.andWhere('help_center.userId = :userId', { userId: user.id });
    }

    const helpCenter = await qb.getOne();

    if (!helpCenter) {
      throw new NotFoundException('Help center ticket not found.');
    }

    helpCenter.messages = helpCenter.messages?.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );

    return helpCenter;
  }

  async updateStatus(id: number, status: HelpCenterStatus, user: User) {
    const ticket = await this.helpCenterRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!ticket) {
      throw new NotFoundException('Help Center ticket not found.');
    }

    const isSuperAdmin = user.email === 'superadmin@muslimspouse.com';
    if (!isSuperAdmin && ticket.user.id !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to update this ticket.',
      );
    }

    ticket.status = status;
    return await this.helpCenterRepository.save(ticket);
  }
}
