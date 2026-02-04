import { Module } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Report } from './entities/report.entity';
import { AuthModule } from 'src/auth/auth.module';
import { UsersModule } from 'src/users/users.module';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';
import { ReportImage } from 'src/report_images/entities/report_image.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Report, ReportImage]), AuthModule, UsersModule],
  controllers: [ReportsController],
  providers: [ReportsService, ImageModerationService],
})
export class ReportsModule {}
