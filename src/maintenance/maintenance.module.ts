import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaintenanceService } from './maintenance.service';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceTicket } from './entities/maintenance-ticket.entity';
import { Room } from '../rooms/entities/room.entity';
import { IntegrationsModule } from '../integrations/integrations.module';
import { ResidentTenancy } from '../residents/entities/resident.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([MaintenanceTicket, Room, ResidentTenancy]),
    IntegrationsModule,
  ],
  controllers: [MaintenanceController],
  providers: [MaintenanceService],
})
export class MaintenanceModule {}
