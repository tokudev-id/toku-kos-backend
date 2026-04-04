import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OwnerSettings } from './entities/owner-settings.entity';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class PengaturanService {
  constructor(
    @InjectRepository(OwnerSettings)
    private settingsRepository: Repository<OwnerSettings>,
  ) {}

  async getSettings(ownerId: string): Promise<OwnerSettings> {
    let settings = await this.settingsRepository.findOne({
      where: { owner_id: ownerId },
    });
    if (!settings) {
      settings = this.settingsRepository.create({ owner_id: ownerId });
      settings = await this.settingsRepository.save(settings);
    }
    return settings;
  }

  async updateSettings(
    ownerId: string,
    dto: UpdateSettingsDto,
  ): Promise<OwnerSettings> {
    let settings = await this.settingsRepository.findOne({
      where: { owner_id: ownerId },
    });
    if (!settings) {
      settings = this.settingsRepository.create({ owner_id: ownerId, ...dto });
    } else {
      Object.assign(settings, dto);
    }
    return await this.settingsRepository.save(settings);
  }
}
