import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CreateCompanyContactDetailDto } from './dto/create-company-contact-detail.dto';
import { UpdateCompanyContactDetailDto } from './dto/update-company-contact-detail.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { CompanyContactDetail } from './entities/company-contact-detail.entity';
import { Repository } from 'typeorm';

@Injectable()
export class CompanyContactDetailsService {
  private readonly SINGLE_RECORD_ID = 1;
  private readonly logger = new Logger(CompanyContactDetailsService.name);

  constructor(
    @InjectRepository(CompanyContactDetail)
    private readonly contactDetailRepository: Repository<CompanyContactDetail>,
  ) {}

  private sanitizeArrays(data: {
    email?: string[];
    phone?: string[];
    location?: string[];
    business_hours?: string[];
  }): {
    email?: string[];
    phone?: string[];
    location?: string[];
    business_hours?: string[];
  } {
    const sanitized: any = {};
    
    if (data.email !== undefined) {
      sanitized.email = Array.isArray(data.email) ? data.email.filter(item => item && item.trim().length > 0) : [];
    }
    if (data.phone !== undefined) {
      sanitized.phone = Array.isArray(data.phone) ? data.phone.filter(item => item && item.trim().length > 0) : [];
    }
    if (data.location !== undefined) {
      sanitized.location = Array.isArray(data.location) ? data.location.filter(item => item && item.trim().length > 0) : [];
    }
    if (data.business_hours !== undefined) {
      sanitized.business_hours = Array.isArray(data.business_hours) ? data.business_hours.filter(item => item && item.trim().length > 0) : [];
    }
    
    return sanitized;
  }

  async create(
    body: CreateCompanyContactDetailDto,
  ): Promise<CompanyContactDetail> {
    try {
      const sanitized = this.sanitizeArrays(body);

      let existing = await this.contactDetailRepository.findOne({
        where: { id: this.SINGLE_RECORD_ID },
      });

      if (existing) {
        // Update existing record
        const updatedData: Partial<CompanyContactDetail> = {};
        
        if (sanitized.email !== undefined) updatedData.email = sanitized.email;
        if (sanitized.phone !== undefined) updatedData.phone = sanitized.phone;
        if (sanitized.location !== undefined) updatedData.location = sanitized.location;
        if (sanitized.business_hours !== undefined) updatedData.business_hours = sanitized.business_hours;

        return await this.contactDetailRepository.save({
          ...existing,
          ...updatedData,
        });
      }

      // Create new record with id = 1
      return await this.contactDetailRepository.save({
        id: this.SINGLE_RECORD_ID,
        email: sanitized.email || [],
        phone: sanitized.phone || [],
        location: sanitized.location || [],
        business_hours: sanitized.business_hours || [],
      });
    } catch (error) {
      this.logger.error(`Error creating company contact details: ${error.message}`, error.stack);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create company contact details');
    }
  }

  async findAll(): Promise<CompanyContactDetail> {
    try {
      const contactDetail = await this.contactDetailRepository.findOne({
        where: { id: this.SINGLE_RECORD_ID },
      });

      if (!contactDetail) {
        // Return empty structure if no record exists
        return {
          id: this.SINGLE_RECORD_ID,
          email: [],
          phone: [],
          location: [],
          business_hours: [],
          created_at: new Date(),
          updated_at: new Date(),
        };
      }

      return contactDetail;
    } catch (error) {
      this.logger.error(`Error fetching company contact details: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to fetch company contact details');
    }
  }

  async update(
    body: UpdateCompanyContactDetailDto,
  ): Promise<CompanyContactDetail> {
    try {
      if (!body.email && !body.phone && !body.location && !body.business_hours) {
        throw new BadRequestException('At least one field must be provided for update');
      }
      const sanitized = this.sanitizeArrays(body);

      let contactDetail = await this.contactDetailRepository.findOne({
        where: { id: this.SINGLE_RECORD_ID },
      });

      if (!contactDetail) {
        contactDetail = await this.contactDetailRepository.save({
          id: this.SINGLE_RECORD_ID,
          email: [],
          phone: [],
          location: [],
          business_hours: [],
        });
      }
      const updatedData: Partial<CompanyContactDetail> = {};
      if (sanitized.email !== undefined) updatedData.email = sanitized.email;
      if (sanitized.phone !== undefined) updatedData.phone = sanitized.phone;
      if (sanitized.location !== undefined) updatedData.location = sanitized.location;
      if (sanitized.business_hours !== undefined) updatedData.business_hours = sanitized.business_hours;

      return await this.contactDetailRepository.save({
        ...contactDetail,
        ...updatedData,
      });
    } catch (error) {
      this.logger.error(`Error updating company contact details: ${error.message}`, error.stack);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update company contact details');
    }
  }

  async remove(): Promise<{ message: string }> {
    try {
      const result = await this.contactDetailRepository.delete({ id: this.SINGLE_RECORD_ID });
      
      if (result.affected === 0) {
        throw new BadRequestException('Company contact details not found');
      }

      return {
        message: 'Company contact detail deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Error deleting company contact details: ${error.message}`, error.stack);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete company contact details');
    }
  }
}

