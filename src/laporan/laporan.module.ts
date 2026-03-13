import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LaporanService } from './laporan.service';
import { LaporanController } from './laporan.controller';
import { Payment } from '../finance/entities/payment.entity';
import { Expense } from '../finance/entities/expense.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Expense])],
  controllers: [LaporanController],
  providers: [LaporanService],
})
export class LaporanModule {}
