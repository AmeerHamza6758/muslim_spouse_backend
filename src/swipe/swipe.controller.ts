import { Controller, Get, Post, Body, UseGuards, Query } from '@nestjs/common';
import { SwipeService } from './swipe.service';
import { CreateSwipeDto, CreateVisitedDto } from './dto/create-swipe.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { GetUser, PaginationDto } from '@app/common';
import { User } from 'src/users/entities/user.entity';

@Controller('swipe')
@ApiTags('swipe')
@ApiBearerAuth()
@UseGuards(AuthGuard())
export class SwipeController {
  constructor(private readonly swipeService: SwipeService) {}

  @Post()
  @ApiOperation({
    summary: 'Create user interaction',
    description:
      'Create or update a user interaction (like, pass, or visit) with another user. If an interaction already exists, it will be updated.',
  })
  @ApiBody({ type: CreateSwipeDto })
  @ApiResponse({
    status: 201,
    description: 'Interaction created or updated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Target user not found',
  })
  create(@GetUser() user: User, @Body() body: CreateSwipeDto) {
    return this.swipeService.create(user, body);
  }

  @Get()
  @ApiOperation({
    summary: 'Get user interactions',
    description:
      'Get all interactions (both sent and received) for the authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'User interactions retrieved successfully',
  })
  async getUserInteractions(@GetUser() user: User) {
    return this.swipeService.getUserInteractions(user.id);
  }

  @Get('v2')
  @ApiOperation({ summary: 'Get user interactions with pagination (v2)' })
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
  async getUserInteractionsV2(
    @GetUser() user: User,
    @Query() query: PaginationQueryDto,
  ) {
    return this.swipeService.getUserInteractionsV2(user.id, query);
  }
}
