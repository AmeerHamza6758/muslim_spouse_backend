import { Module } from '@nestjs/common';
import { CompanyContactDetailsService } from './company-contact-details.service';
import { CompanyContactDetailsController } from './company-contact-details.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyContactDetail } from './entities/company-contact-detail.entity';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyContactDetail]), AuthModule],
  controllers: [CompanyContactDetailsController],
  providers: [CompanyContactDetailsService],
  exports: [CompanyContactDetailsService],
})
export class CompanyContactDetailsModule {}

