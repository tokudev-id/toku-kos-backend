import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, Between } from 'typeorm';
import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import { InvoiceItem, InvoiceItemCategory } from './entities/invoice-item.entity';
import { OwnerSettings, PenaltyType } from '../pengaturan/entities/owner-settings.entity';
import { WhatsappService } from '../integrations/whatsapp.service';

@Injectable()
export class FinanceCronService {
  private readonly logger = new Logger(FinanceCronService.name);

  constructor(
    @InjectRepository(Invoice)
    private readonly invoicesRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private readonly invoiceItemsRepository: Repository<InvoiceItem>,
    @InjectRepository(OwnerSettings)
    private readonly ownerSettingsRepository: Repository<OwnerSettings>,
    private readonly whatsappService: WhatsappService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async handleH3PaymentReminders() {
    this.logger.log('Running H-3 payment reminder cron...');
    
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
    const startOfThreeDaysFromNow = new Date(threeDaysFromNow);
    startOfThreeDaysFromNow.setHours(0, 0, 0, 0);
    const endOfThreeDaysFromNow = new Date(threeDaysFromNow);
    endOfThreeDaysFromNow.setHours(23, 59, 59, 999);

    const invoices = await this.invoicesRepository.find({
      where: {
        status: InvoiceStatus.UNPAID,
        due_date: Between(startOfThreeDaysFromNow, endOfThreeDaysFromNow),
      },
      relations: ['contract', 'contract.resident', 'contract.room'],
    });

    for (const invoice of invoices) {
      if (invoice.contract?.resident?.phone_number) {
        try {
          const formattedAmount = Number(invoice.total_amount).toLocaleString('id-ID');
          const message = `Halo ${invoice.contract.resident.full_name},\n\nPengingat bahwa tagihan sewa kamar ${invoice.contract.room?.room_code || ''} sebesar Rp ${formattedAmount} akan jatuh tempo dalam 3 hari pada tanggal ${new Date(invoice.due_date).toLocaleDateString('id-ID')}.\n\nMohon segera melakukan pembayaran.\nTerima kasih.`;
          
          await this.whatsappService.sendTextMessage(
            invoice.contract.resident.phone_number,
            message,
          );
          this.logger.log(`Sent H-3 reminder to ${invoice.contract.resident.full_name} for invoice ${invoice.invoice_number}`);
        } catch (error: any) {
          this.logger.error(`Failed to send H-3 reminder for invoice ${invoice.invoice_number}: ${error.message}`);
        }
      }
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleLateFeeAutoCalculation() {
    this.logger.log('Running late fee auto-calculation cron...');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueInvoices = await this.invoicesRepository.find({
      where: {
        status: InvoiceStatus.UNPAID,
        due_date: LessThan(today),
      },
      relations: ['items'],
    });

    if (!overdueInvoices.length) {
      this.logger.log('No overdue invoices found.');
      return;
    }

    const ownerSettingsCache = new Map<string, OwnerSettings | null>();

    for (const invoice of overdueInvoices) {
      if (!ownerSettingsCache.has(invoice.owner_id)) {
        const settings = await this.ownerSettingsRepository.findOne({ where: { owner_id: invoice.owner_id } });
        ownerSettingsCache.set(invoice.owner_id, settings);
      }

      const settings = ownerSettingsCache.get(invoice.owner_id);

      if (!settings || !settings.penalty_per_day || Number(settings.penalty_per_day) === 0) {
        continue;
      }

      const ONE_DAY_MS = 24 * 60 * 60 * 1000;
      const dueDate = new Date(invoice.due_date);
      dueDate.setHours(0, 0, 0, 0);

      const daysOverdue = Math.floor((today.getTime() - dueDate.getTime()) / ONE_DAY_MS);
      if (daysOverdue <= 0) continue;

      let penaltyAmount = 0;
      let penaltyText = '';

      if (settings.penalty_type === PenaltyType.PERCENTAGE) {
        const baseAmount = invoice.items
          .filter(item => !item.name.startsWith('Denda Keterlambatan'))
          .reduce((sum, item) => sum + (Number(item.qty) * Number(item.unit_price)), 0) - Number(invoice.discount || 0);
          
        const penaltyRate = Number(settings.penalty_per_day) / 100;
        penaltyAmount = baseAmount * penaltyRate * daysOverdue;
        penaltyText = `Denda Keterlambatan (${settings.penalty_per_day}% x ${daysOverdue} hari)`;
      } else {
        penaltyAmount = Number(settings.penalty_per_day) * daysOverdue;
        penaltyText = `Denda Keterlambatan (${daysOverdue} hari)`;
      }

      let penaltyItem = invoice.items.find(item => item.name.startsWith('Denda Keterlambatan'));

      if (penaltyItem) {
        penaltyItem.unit_price = penaltyAmount;
        penaltyItem.name = penaltyText;
        await this.invoiceItemsRepository.save(penaltyItem);
      } else {
        penaltyItem = this.invoiceItemsRepository.create({
          invoice_id: invoice.id,
          name: penaltyText,
          qty: 1,
          unit_price: penaltyAmount,
          category: InvoiceItemCategory.OTHER,
        });
        await this.invoiceItemsRepository.save(penaltyItem);
        invoice.items.push(penaltyItem);
      }

      const newTotal = invoice.items.reduce((sum, item) => sum + (Number(item.qty) * Number(item.unit_price)), 0) - Number(invoice.discount || 0);
      invoice.total_amount = newTotal;
      await this.invoicesRepository.save(invoice);
      
      this.logger.log(`Updated invoice ${invoice.invoice_number} with late fee: ${penaltyAmount}`);
    }
  }
}
