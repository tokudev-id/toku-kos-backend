import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PengaturanService } from './pengaturan.service';
import { PengaturanController } from './pengaturan.controller';
import { OwnerSettings } from './entities/owner-settings.entity';

@Module({
  imports: [TypeOrmModule.forFeature([OwnerSettings])],
  controllers: [PengaturanController],
  providers: [PengaturanService],
  exports: [PengaturanService],
})
export class PengaturanModule {}
