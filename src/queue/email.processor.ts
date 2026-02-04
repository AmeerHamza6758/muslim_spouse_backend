import { PROCESS_NAME, QUEUE_NAMES } from '@app/common';
import { MailerService } from '../mailer/mailer.service';
import { OnQueueCompleted, Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';

interface JobData {
  to: string;
  subject: string;
  template: string;
  context: Record<string, unknown>;
}

@Processor(QUEUE_NAMES.EMAILS)
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);
  constructor(private readonly mailService: MailerService) {}

  @Process(PROCESS_NAME.SEND_EMAILS)
  async handleSendEmail(job: Job) {
    this.logger.log('Sending Mail');
    const { to, subject, template, context } = job.data as JobData;
    this.logger.log('Sending Mail', to, subject, template, context);
    try {
      await this.mailService.sendMail({
        to,
        subject,
        template,
        context,
      });
    } catch (error) {
      console.log(error);
    }
  }
  @OnQueueCompleted()
  onQueueCompleted() {
    console.log('ok');
  }
}
