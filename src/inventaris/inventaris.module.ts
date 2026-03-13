import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventarisService } from './inventaris.service';
import { InventarisController } from './inventaris.controller';
import { InventoryTemplate } from './entities/inventory-template.entity';
import { RoomInventoryItem } from './entities/room-inventory-item.entity';

@Module({
  imports: [TypeOrmModule.forFeature([InventoryTemplate, RoomInventoryItem])],
  controllers: [InventarisController],
  providers: [InventarisService],
})
export class InventarisModule {}
