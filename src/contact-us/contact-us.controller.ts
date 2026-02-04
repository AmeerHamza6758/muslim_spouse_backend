import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { ContactUsService } from './contact-us.service';
import { CreateContactUsDto } from './dto/create-contact-us.dto';
import { UpdateContactUsDto } from './dto/update-contact-us.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';

@Controller('contact-us')
@ApiTags('Contact Us')
export class ContactUsController {
  constructor(private readonly contactUsService: ContactUsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a contact form (public endpoint)' })
  create(@Body() createContactUsDto: CreateContactUsDto) {
    return this.contactUsService.create(createContactUsDto);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @ApiOperation({ summary: 'Get all contact submissions with pagination (admin only)' })
  @ApiQuery({
    name: 'page',
    required: true,
    type: Number,
    description: 'Page number (starts from 1)',
  })
  @ApiQuery({
    name: 'perPage',
    required: true,
    type: Number,
    description: 'Number of items per page (limit)',
  })
  findAll(@Query() query: PaginationQueryDto) {
    return this.contactUsService.findAllPaginated(query);
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @ApiOperation({ summary: 'Get a contact submission by ID (admin only)' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.contactUsService.findOne(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @ApiOperation({ summary: 'Update a contact submission (admin only)' })
  @ApiBody({
    description: 'Update contact submission data (all fields are optional)',
    type: UpdateContactUsDto,
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateContactUsDto: UpdateContactUsDto,
  ) {
    return this.contactUsService.update(id, updateContactUsDto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a contact submission (soft delete, admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Contact submission deleted successfully',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Contact Us entry deleted successfully',
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Contact submission not found',
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.contactUsService.remove(id);
  }
}

