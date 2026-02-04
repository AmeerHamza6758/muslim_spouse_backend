import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Setting } from './entities/setting.entity';
import { Repository } from 'typeorm';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
  ) {}

  async create(body: CreateSettingDto) {
    return await this.settingRepository.save(body);
  }

  async findAll() {
    return await this.settingRepository.find({});
  }

  async findOne(id: number) {
    return await this.settingRepository.findOne({ where: { id } });
  }

  async update(id: number, body: UpdateSettingDto) {
    const setting = await this.settingRepository.findOne({ where: { id } });
    if (!setting) throw new NotFoundException('Setting not found');
    return await this.settingRepository.save({ ...setting, ...body });
  }

  async remove(id: number) {
    await this.settingRepository.delete({ id });
  }

  async findByName(key: string) {
    console.log(key);
    return await this.settingRepository.findOne({ where: { key } });
  }
}
