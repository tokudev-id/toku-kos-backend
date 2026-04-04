import { Module } from '@nestjs/common';
import { FinanceService } from './finance.service';
import { FinanceController } from './finance.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { Payment } from './entities/payment.entity';
import { Expense } from './entities/expense.entity';
import { RentContract } from '../residents/entities/rent-contract.entity';
import { OwnerSettings } from '../pengaturan/entities/owner-settings.entity';
import { IntegrationsModule } from '../integrations/integrations.module';
import { FinanceCronService } from './finance-cron.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Invoice,
      InvoiceItem,
      Payment,
      Expense,
      RentContract,
      OwnerSettings,
    ]),
    IntegrationsModule,
  ],
  controllers: [FinanceController],
  providers: [FinanceService, FinanceCronService],
  exports: [FinanceService],
})
export class FinanceModule {}
