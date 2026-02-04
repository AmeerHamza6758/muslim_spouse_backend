import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { SettingsService } from './settings.service';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@Controller('settings')
@ApiTags('Settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  create(@GetUser() user: User, @Body() body: CreateSettingDto) {
    console.log(user.isAdmin);
    if (!user.isAdmin) throw new ForbiddenException();
    return this.settingsService.create(body);
  }

  @Get()
  findAll() {
    return this.settingsService.findAll();
  }

  @Get(':name')
  findByName(@Param('name') key: string) {
    return this.settingsService.findByName(key);
  }

  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.settingsService.findOne(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  update(@Param('id') id: number, @Body() body: UpdateSettingDto) {
    return this.settingsService.update(id, body);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  remove(@Param('id') id: number) {
    return this.settingsService.remove(id);
  }
}
