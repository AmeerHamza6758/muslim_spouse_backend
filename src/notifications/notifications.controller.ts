import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { GetUser, PaginationDto } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';

@Controller('notifications')
@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(AuthGuard())
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  findAll(@GetUser() user: User, @Query() query: PaginationDto) {
    return this.notificationsService.findAll(user, query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.notificationsService.findOne(+id);
  }
  @Patch('mark-all-read')
  markAllRead(@GetUser() user: User) {
    return this.notificationsService.markAllAsRead(user);
  }
  @Patch('mark-single-notification-read/:id')
  @ApiProperty({
    description: 'Mark single notification as read',
    type: Number,
    example: 1,
  })
  markRead(@Param('id') id: number, @GetUser() user: User) {
    return this.notificationsService.markAsRead(user, id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateNotificationDto: UpdateNotificationDto,
  ) {
    return this.notificationsService.update(+id, updateNotificationDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.notificationsService.remove(+id);
  }
}
