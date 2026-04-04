import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../finance/entities/payment.entity';
import { Expense } from '../finance/entities/expense.entity';

@Injectable()
export class LaporanService {
  constructor(
    @InjectRepository(Payment)
    private paymentsRepository: Repository<Payment>,
    @InjectRepository(Expense)
    private expensesRepository: Repository<Expense>,
  ) {}

  async getSummary(ownerId: string) {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const totalPemasukan = await this.paymentsRepository
      .createQueryBuilder('payment')
      .leftJoin('payment.invoice', 'invoice')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .andWhere('payment.created_at >= :from', { from: sixMonthsAgo })
      .select('SUM(payment.amount)', 'total')
      .getRawOne();

    const totalPengeluaran = await this.expensesRepository
      .createQueryBuilder('expense')
      .where('expense.owner_id = :ownerId', { ownerId })
      .andWhere('expense.expense_date >= :from', { from: sixMonthsAgo })
      .select('SUM(expense.amount)', 'total')
      .getRawOne();

    const pemasukan = parseFloat(totalPemasukan.total) || 0;
    const pengeluaran = parseFloat(totalPengeluaran.total) || 0;

    return {
      totalPemasukan: pemasukan,
      totalPengeluaran: pengeluaran,
      labaBersih: pemasukan - pengeluaran,
      period: '6 bulan terakhir',
    };
  }

  async getCashflow(ownerId: string, monthsCount = 6) {
    const months = [];
    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const from = new Date(d.getFullYear(), d.getMonth(), 1);
      const to = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const label = from.toLocaleString('id-ID', {
        month: 'short',
        year: '2-digit',
      });
      months.push({ label, from, to });
    }

    const cashflow = await Promise.all(
      months.map(async ({ label, from, to }) => {
        const pemasukan = await this.paymentsRepository
          .createQueryBuilder('payment')
          .leftJoin('payment.invoice', 'invoice')
          .where('invoice.owner_id = :ownerId', { ownerId })
          .andWhere('payment.created_at BETWEEN :from AND :to', { from, to })
          .select('COALESCE(SUM(payment.amount), 0)', 'total')
          .getRawOne();

        const pengeluaran = await this.expensesRepository
          .createQueryBuilder('expense')
          .where('expense.owner_id = :ownerId', { ownerId })
          .andWhere('expense.expense_date BETWEEN :from AND :to', { from, to })
          .select('COALESCE(SUM(expense.amount), 0)', 'total')
          .getRawOne();

        return {
          month: label,
          income: parseFloat(pemasukan.total) || 0,
          expense: parseFloat(pengeluaran.total) || 0,
        };
      }),
    );
    return cashflow;
  }

  async exportReport(ownerId: string): Promise<string> {
    const data = await this.getCashflow(ownerId, 12); // Export last 12 months
    const header = ['Bulan', 'Pemasukan', 'Pengeluaran', 'Laba Bersih'].join(
      ',',
    );
    const rows = data.map((d) =>
      [d.month, d.income, d.expense, d.income - d.expense].join(','),
    );
    return [header, ...rows].join('\n');
  }
}
