import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CompanyContactDetailsService } from './company-contact-details.service';
import { CreateCompanyContactDetailDto } from './dto/create-company-contact-detail.dto';
import { UpdateCompanyContactDetailDto } from './dto/update-company-contact-detail.dto';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';

@Controller('company-contact-details')
@ApiTags('Company Contact Details')
export class CompanyContactDetailsController {
  constructor(
    private readonly companyContactDetailsService: CompanyContactDetailsService,
  ) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @ApiOperation({
    summary: 'Create or update company contact details (admin only)',
    description: 'Creates or updates the company contact details. Only one record exists (id=1).',
  })
  @ApiResponse({
    status: 201,
    description: 'Company contact details created/updated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid input data',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authentication required',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  create(@Body() createDto: CreateCompanyContactDetailDto) {
    return this.companyContactDetailsService.create(createDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get company contact details (public)',
    description: 'Returns all company contact details (email, phone, location, business_hours)',
  })
  @ApiResponse({
    status: 200,
    description: 'Company contact details retrieved successfully',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  findAll() {
    return this.companyContactDetailsService.findAll();
  }

  @Patch()
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update company contact details (admin only)',
    description: 'Updates the single company contact details record. At least one field must be provided.',
  })
  @ApiBody({
    description: 'Update contact details (at least one field must be provided)',
    type: UpdateCompanyContactDetailDto,
  })
  @ApiResponse({
    status: 200,
    description: 'Company contact details updated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid input data or no fields provided',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authentication required',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  update(@Body() updateDto: UpdateCompanyContactDetailDto) {
    return this.companyContactDetailsService.update(updateDto);
  }

  @Post('reset')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset company contact details (admin only)',
    description: 'Deletes the single company contact details record',
  })
  @ApiResponse({
    status: 200,
    description: 'Contact details reset successfully',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Company contact detail deleted successfully',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Company contact details not found',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - authentication required',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  reset() {
    return this.companyContactDetailsService.remove();
  }
}

