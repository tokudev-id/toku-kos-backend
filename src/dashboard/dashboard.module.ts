import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Property } from '../properties/entities/property.entity';
import { Room } from '../rooms/entities/room.entity';
import { Resident } from '../residents/entities/resident.entity';
import { Invoice } from '../finance/entities/invoice.entity';
import { Payment } from '../finance/entities/payment.entity';
import { Expense } from '../finance/entities/expense.entity';
import { MaintenanceTicket } from '../maintenance/entities/maintenance-ticket.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Property,
      Room,
      Resident,
      Invoice,
      Payment,
      Expense,
      MaintenanceTicket,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
