import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, Between } from 'typeorm';
import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import {
  InvoiceItem,
  InvoiceItemCategory,
} from './entities/invoice-item.entity';
import {
  OwnerSettings,
  PenaltyType,
} from '../pengaturan/entities/owner-settings.entity';
import { WhatsappService } from '../integrations/whatsapp.service';
import {
  RentContract,
  ContractStatus,
} from '../residents/entities/rent-contract.entity';

@Injectable()
export class FinanceCronService {
  private readonly logger = new Logger(FinanceCronService.name);

  constructor(
    @InjectRepository(Invoice)
    private readonly invoicesRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private readonly invoiceItemsRepository: Repository<InvoiceItem>,
    @InjectRepository(RentContract)
    private readonly contractsRepository: Repository<RentContract>,
    @InjectRepository(OwnerSettings)
    private readonly ownerSettingsRepository: Repository<OwnerSettings>,
    private readonly whatsappService: WhatsappService,
  ) {}

  private addMonthsSafely(date: Date, months: number): Date {
    const source = new Date(date);
    const sourceYear = source.getUTCFullYear();
    const sourceMonth = source.getUTCMonth();
    const sourceDay = source.getUTCDate();

    const shiftedMonth = sourceMonth + months;
    const targetYear = sourceYear + Math.floor(shiftedMonth / 12);
    const targetMonth = ((shiftedMonth % 12) + 12) % 12;
    const targetLastDay = new Date(
      Date.UTC(targetYear, targetMonth + 1, 0),
    ).getUTCDate();

    return new Date(
      Date.UTC(targetYear, targetMonth, Math.min(sourceDay, targetLastDay)),
    );
  }

  private toPeriod(date: Date): string {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  private isWithinBufferDays(targetDate: Date, bufferDays: number): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const target = new Date(targetDate);
    target.setHours(0, 0, 0, 0);

    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    const daysUntilTarget = Math.floor(
      (target.getTime() - today.getTime()) / ONE_DAY_MS,
    );

    return daysUntilTarget >= 0 && daysUntilTarget <= bufferDays;
  }

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async handleRecurringInvoices() {
    await this.runRecurringInvoiceGeneration();
  }

  async runRecurringInvoiceGeneration(): Promise<{
    created: number;
    skipped: number;
    failed: number;
  }> {
    this.logger.log('Running recurring invoice generation cron...');

    const summary = {
      created: 0,
      skipped: 0,
      failed: 0,
    };

    const activeContracts = await this.contractsRepository.find({
      where: { status: ContractStatus.ACTIVE },
      relations: ['room', 'resident', 'resident.profile'],
    });

    if (!activeContracts.length) {
      this.logger.log(
        'No active rent contracts found for recurring invoice generation.',
      );
      return summary;
    }

    for (const contract of activeContracts) {
      try {
        if (contract.status !== ContractStatus.ACTIVE) {
          summary.skipped += 1;
          continue;
        }

        if (
          !contract.end_date ||
          !this.isWithinBufferDays(contract.end_date, 7)
        ) {
          summary.skipped += 1;
          continue;
        }

        if (!contract.room || !contract.resident) {
          this.logger.warn(
            `Skipping contract ${contract.id} due to missing room/resident relation.`,
          );
          summary.skipped += 1;
          continue;
        }

        const cycleMonths = Math.max(1, Number(contract.billing_cycle_months) || 1);
        const targetPeriodDate = this.addMonthsSafely(contract.end_date, cycleMonths);
        const period = this.toPeriod(targetPeriodDate);

        const alreadyExists = await this.invoicesRepository.exist({
          where: {
            contract_id: contract.id,
            period,
          },
        });

        if (alreadyExists) {
          summary.skipped += 1;
          continue;
        }

        const pricePerMonth = Number(contract.agreed_price_per_month);
        const totalAmount = pricePerMonth * cycleMonths;
        const itemName =
          cycleMonths === 1
            ? `Sewa Kamar ${contract.room.room_code} (Otomatis)`
            : `Sewa Kamar ${contract.room.room_code} (Otomatis - ${cycleMonths} Bln)`;

        const invoice = await this.invoicesRepository.save(
          this.invoicesRepository.create({
            owner_id: contract.resident.owner_id,
            contract_id: contract.id,
            invoice_number: `INV-${period.replace('-', '')}-${String(Math.floor(1000 + Math.random() * 9000))}`,
            period,
            due_date: new Date(contract.end_date),
            total_amount: totalAmount,
            discount: 0,
            status: InvoiceStatus.UNPAID,
          }),
        );

        await this.invoiceItemsRepository.save(
          this.invoiceItemsRepository.create({
            invoice_id: invoice.id,
            name: itemName,
            qty: cycleMonths,
            unit_price: pricePerMonth,
            category: InvoiceItemCategory.RENT,
          }),
        );

        this.logger.log(
          `Created recurring invoice ${invoice.invoice_number} for contract ${contract.id}.`,
        );
        summary.created += 1;
      } catch (error: unknown) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(
          `Recurring invoice failed for contract ${contract.id}: ${errorMessage}`,
        );
        summary.failed += 1;
      }
    }

    return summary;
  }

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
          const formattedAmount = Number(invoice.total_amount).toLocaleString(
            'id-ID',
          );
          const message = `Halo ${invoice.contract.resident.full_name},\n\nPengingat bahwa tagihan sewa kamar ${invoice.contract.room?.room_code || ''} sebesar Rp ${formattedAmount} akan jatuh tempo dalam 3 hari pada tanggal ${new Date(invoice.due_date).toLocaleDateString('id-ID')}.\n\nMohon segera melakukan pembayaran.\nTerima kasih.`;

          await this.whatsappService.sendTextMessage(
            invoice.contract.resident.phone_number,
            message,
          );
          this.logger.log(
            `Sent H-3 reminder to ${invoice.contract.resident.full_name} for invoice ${invoice.invoice_number}`,
          );
        } catch (error: unknown) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';
          this.logger.error(
            `Failed to send H-3 reminder for invoice ${invoice.invoice_number}: ${errorMessage}`,
          );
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
        const settings = await this.ownerSettingsRepository.findOne({
          where: { owner_id: invoice.owner_id },
        });
        ownerSettingsCache.set(invoice.owner_id, settings);
      }

      const settings = ownerSettingsCache.get(invoice.owner_id);

      if (
        !settings ||
        !settings.penalty_per_day ||
        Number(settings.penalty_per_day) === 0
      ) {
        continue;
      }

      const ONE_DAY_MS = 24 * 60 * 60 * 1000;
      const dueDate = new Date(invoice.due_date);
      dueDate.setHours(0, 0, 0, 0);

      const daysOverdue = Math.floor(
        (today.getTime() - dueDate.getTime()) / ONE_DAY_MS,
      );
      if (daysOverdue <= 0) continue;

      let penaltyAmount = 0;
      let penaltyText = '';

      if (settings.penalty_type === PenaltyType.PERCENTAGE) {
        const baseAmount =
          invoice.items
            .filter((item) => !item.name.startsWith('Denda Keterlambatan'))
            .reduce(
              (sum, item) => sum + Number(item.qty) * Number(item.unit_price),
              0,
            ) - Number(invoice.discount || 0);

        const penaltyRate = Number(settings.penalty_per_day) / 100;
        penaltyAmount = baseAmount * penaltyRate * daysOverdue;
        penaltyText = `Denda Keterlambatan (${settings.penalty_per_day}% x ${daysOverdue} hari)`;
      } else {
        penaltyAmount = Number(settings.penalty_per_day) * daysOverdue;
        penaltyText = `Denda Keterlambatan (${daysOverdue} hari)`;
      }

      let penaltyItem = invoice.items.find((item) =>
        item.name.startsWith('Denda Keterlambatan'),
      );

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

      const newTotal =
        invoice.items.reduce(
          (sum, item) => sum + Number(item.qty) * Number(item.unit_price),
          0,
        ) - Number(invoice.discount || 0);
      invoice.total_amount = newTotal;
      await this.invoicesRepository.save(invoice);

      this.logger.log(
        `Updated invoice ${invoice.invoice_number} with late fee: ${penaltyAmount}`,
      );
    }
  }
}
