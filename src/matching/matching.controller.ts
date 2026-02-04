import { Controller, Get, Post, Body, UseGuards, Query, Version } from '@nestjs/common';
import { MatchingService } from './matching.service';
import { CreateMatchingDto } from './dto/create-matching.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';

@Controller('matching')
@ApiTags('matching')
@ApiBearerAuth()
@UseGuards(AuthGuard())
export class MatchingController {
  constructor(private readonly matchingService: MatchingService) {}

  @Get()
  @ApiOperation({
    summary: 'Get matching users',
    description:
      'Get all users that match the authenticated user based on their filters and preferences',
  })
  @ApiResponse({
    status: 200,
    description: 'Matching users retrieved successfully',
  })
  findAll(@GetUser() user: User) {
    return this.matchingService.getMatchingUsers(user);
  }

  @Get('v2')
  @ApiOperation({
    summary: 'Get matching users with pagination (v2)',
    description:
      'Get paginated list of users that match the authenticated user based on their filters and preferences',
  })
  @ApiQuery({
    name: 'page',
    required: true,
    type: Number,
    description: 'Page number (starts from 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'perPage',
    required: true,
    type: Number,
    description: 'Number of items per page (limit)',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Paginated matching users retrieved successfully',
    schema: {
      example: {
        results: [],
        count: 0,
        page: 1,
        perPage: 10,
      },
    },
  })
  findAllV2(@GetUser() user: User, @Query() query: PaginationQueryDto) {
    return this.matchingService.getMatchingUsersV2(user, query);
  }
}
