import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as handlebars from 'handlebars';
import { readFileSync } from 'fs';
import { join } from 'path';

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  template: string;
  context?: Record<string, unknown>;
  from?: string;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private transporter: nodemailer.Transporter;
  private readonly templatesDir: string;
  private readonly defaultFrom: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('MAIL_HOST');
    const port = this.configService.get<number>('MAIL_PORT');
    const secure = port === 465;
    const user = this.configService.get<string>('MAIL_USER');
    const pass = this.configService.get<string>('MAIL_PASSWORD');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
    });

    this.templatesDir = join(__dirname, '../templates');
    this.defaultFrom = this.configService.get<string>('MAIL_FROM') || user || 'noreply@example.com';
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    try {
      const { to, subject, template, context = {}, from } = options;

      // Read and compile the Handlebars template
      const templatePath = join(this.templatesDir, `${template}.hbs`);
      const templateContent = readFileSync(templatePath, 'utf-8');
      const compiledTemplate = handlebars.compile(templateContent);
      const html = compiledTemplate(context);

      // Send email
      await this.transporter.sendMail({
        from: from || this.defaultFrom,
        to: Array.isArray(to) ? to.join(',') : to,
        subject,
        html,
      });

      this.logger.log(`Email sent successfully to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`, error.stack);
      throw error;
    }
  }
}
