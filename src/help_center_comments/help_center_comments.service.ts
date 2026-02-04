import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateHelpCenterCommentDto } from './dto/create-help_center_comment.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
import { HelpCenterComment } from './entities/help_center_comments.entity';
import { HelpCenter } from 'src/help_center/entities/help_center.entity';

@Injectable()
export class HelpCenterCommentService {
  constructor(
    @InjectQueue(QUEUE_NAMES.EMAILS) private readonly emailQueue: Queue,
    @InjectRepository(HelpCenter)
    private readonly helpCenterRepository: Repository<HelpCenter>,
    @InjectRepository(HelpCenterComment)
    private readonly helpCenterMessageRepository: Repository<HelpCenterComment>,
    private readonly commonService: CommonService,
  ) {}
  async create(
    body: CreateHelpCenterCommentDto,
    user: User,
    image: Express.Multer.File,
  ) {
    try {
      const helpCenter = await this.helpCenterRepository.findOne({
        where: { id: body.helpCenterId },
      });

      if (!helpCenter) {
        throw new NotFoundException('Ticket not found');
      }
      const helpCenterMessage = this.helpCenterMessageRepository.create({
        ticket: helpCenter,
        user,
        message: body.message,
        imageUrl: image ? image.path : '',
      });

      const helpCenterComment =
        await this.helpCenterMessageRepository.save(helpCenterMessage);

      // await this.emailQueue.add(PROCESS_NAME.SEND_EMAILS, {
      //   to: process.env.MAIL_USER,
      //   subject: EMAIL_SUBJECTS.HELP_CENTER,
      //   template: EMAIL_TEMPLATES.HELP_CENTER,
      //   context: {
      //     name: user.name,
      //     email: user.email,
      //     message: body.message,
      //     appName: this.commonService.getAppName(),
      //   },
      // });

      // await this.emailQueue.add(PROCESS_NAME.SEND_EMAILS, {
      //   to: user.email,
      //   subject: EMAIL_SUBJECTS.HELP_CENTER_RQQUEST_USER,
      //   template: EMAIL_TEMPLATES.HELP_CENTER_RQQUEST_USER,
      //   context: {
      //     name: user.name,
      //     email: user.email,
      //     message: body.message,
      //     year: new Date().getFullYear(),
      //     appName: this.commonService.getAppName(),
      //   },
      // });

      const messagesLength = await this.helpCenterMessageRepository.count({
        where: { ticket: { id: helpCenter.id } },
      });

      if (messagesLength && messagesLength === 2) {
        helpCenter.status = HelpCenterStatus.IN_PROGRESS;
      }

      helpCenter.updatedAt = new Date();
      await this.helpCenterRepository.manager
        .getRepository(HelpCenter)
        .save(helpCenter);

      return helpCenterComment;
    } catch (error) {
      console.error('Error creating help center:', error);
      throw new InternalServerErrorException('Unexpected error occurred.');
    }
  }
}
