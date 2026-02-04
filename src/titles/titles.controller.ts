import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { TitlesService } from './titles.service';
import { CreateTitleDto } from './dto/create-title.dto';
import { UpdateTitleDto } from './dto/update-title.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';

@Controller('titles')
@ApiTags('Titles')
@ApiBearerAuth()
@UseGuards(AuthGuard())
export class TitlesController {
  constructor(private readonly titlesService: TitlesService) {}

  @Post()
  create(@Body() body: CreateTitleDto) {
    return this.titlesService.create(body);
  }

  @Get()
  findAll() {
    return this.titlesService.findAll();
  }

  @Patch(':id')
  update(@Param('id') id: number, @Body() body: UpdateTitleDto) {
    return this.titlesService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.titlesService.remove(id);
  }
}
