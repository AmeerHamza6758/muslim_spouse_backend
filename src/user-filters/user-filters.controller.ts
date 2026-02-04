import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { UserFiltersService } from './user-filters.service';
import { CreateUserFilterDto } from './dto/create-user-filter.dto';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';

@Controller('user-filters')
@ApiTags('User Filters')
@UseGuards(AuthGuard())
@ApiBearerAuth()
export class UserFiltersController {
  constructor(private readonly userFiltersService: UserFiltersService) {}

  @Post()
  @ApiOperation({
    summary: 'Create or update user filters',
    description:
      'Create or update user search filters. Static filters (city, age, address) are available to all users. Dynamic filters (interests/questions) require the Advanced Filter subscription feature.',
  })
  @ApiBody({ type: CreateUserFilterDto })
  @ApiResponse({
    status: 201,
    description: 'User filters created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Invalid filter data or missing required fields',
  })
  @ApiResponse({
    status: 403,
    description:
      'Forbidden - Dynamic filters require Advanced Filter subscription feature',
  })
  create(@GetUser() user: User, @Body() body: CreateUserFilterDto) {
    return this.userFiltersService.create(user, body);
  }

  @Get()
  @ApiOperation({
    summary: 'Get current user filters',
    description: 'Retrieve the filters configured by the authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'User filters retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'No filters found for the user',
  })
  findUserFilters(@GetUser() user: User) {
    return this.userFiltersService.findUserFilters(user);
  }

  @Get('top/:userId')
  @ApiOperation({
    summary: 'Get top filter statistics for a user',
    description:
      'Get the most frequently used filter preferences (city, age range, interest) for a specific user',
  })
  @ApiParam({
    name: 'userId',
    type: Number,
    description: 'User ID to get top filter statistics for',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Top filter statistics retrieved successfully',
    schema: {
      example: {
        topCity: {
          city: 'Rahim Yar Khan',
          count: 10,
          percentage: '45.45',
        },
        topAgeRange: {
          ageRange: '25-35',
          count: 8,
          percentage: '36.36',
        },
        topInterest: {
          question: 'What is your favorite hobby?',
          answer: 'Reading',
          count: 5,
          percentage: '22.73',
        },
      },
    },
  })
  async getUserTopFilter(@Param('userId', ParseIntPipe) userId: number) {
    return this.userFiltersService.getUserTopFilter(userId);
  }

  @Delete()
  @ApiOperation({
    summary: 'Reset user filters to default',
    description:
      'Remove custom filters and reset to default filter values based on user profile',
  })
  @ApiResponse({
    status: 200,
    description: 'User filters reset to default successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'No filters found to reset',
  })
  remove(@GetUser() user: User) {
    return this.userFiltersService.removeUserFilter(user);
  }
}
