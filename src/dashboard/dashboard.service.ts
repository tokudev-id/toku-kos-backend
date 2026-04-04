import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Property } from '../properties/entities/property.entity';
import { Room, RoomStatus } from '../rooms/entities/room.entity';
import { Resident } from '../residents/entities/resident.entity';
import { Invoice, InvoiceStatus } from '../finance/entities/invoice.entity';
import { Payment, PaymentStatus } from '../finance/entities/payment.entity';
import { Expense } from '../finance/entities/expense.entity';
import {
  MaintenanceTicket,
  TicketStatus,
} from '../maintenance/entities/maintenance-ticket.entity';

interface RoomStats {
  total: number;
  occupied: number;
}

interface InvoiceStats {
  totalBilled: number;
  paidAmount: number;
  overdueCount: number;
}

export interface PaymentReminderSummary {
  invoice_id: string;
  invoice_number: string;
  due_date: Date;
  total_amount: number;
  status: InvoiceStatus;
  resident_name?: string;
  room_code?: string;
}

export interface OccupancyEntry {
  property_id: string;
  property_name: string;
  total_rooms: number;
  occupied_rooms: number;
  occupancy_rate: number;
}

export interface MonthlyRevenueEntry {
  month: string;
  revenue: number;
}

export interface ExpenseBreakdownEntry {
  category: string;
  total: number;
}

export interface RecentMaintenanceSummary {
  id: string;
  title: string;
  status: TicketStatus;
  priority: string;
  room_code?: string;
  property_name?: string;
  resident_name?: string;
  created_at: Date;
}

export interface OwnerDashboardSummary {
  properties: number;
  rooms: {
    total: number;
    occupied: number;
    available: number;
  };
  residents: number;
  finance: {
    totalBilled: number;
    paidAmount: number;
    pendingAmount: number;
    overdueCount: number;
    activeExpensesCount: number;
  };
  paymentReminders: PaymentReminderSummary[];
  occupancyPerProperty: OccupancyEntry[];
  monthlyRevenue: MonthlyRevenueEntry[];
  expenseBreakdown: ExpenseBreakdownEntry[];
  recentMaintenance: RecentMaintenanceSummary[];
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Property)
    private propertiesRepository: Repository<Property>,
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
    @InjectRepository(Resident)
    private residentsRepository: Repository<Resident>,
    @InjectRepository(Invoice)
    private invoicesRepository: Repository<Invoice>,
    @InjectRepository(Payment)
    private paymentsRepository: Repository<Payment>,
    @InjectRepository(Expense)
    private expensesRepository: Repository<Expense>,
    @InjectRepository(MaintenanceTicket)
    private maintenanceRepository: Repository<MaintenanceTicket>,
  ) {}

  async getOwnerSummary(ownerId: string): Promise<OwnerDashboardSummary> {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [
      totalProperties,
      totalResidents,
      roomStats,
      invoiceStats,
      activeExpensesCount,
      paymentReminders,
      occupancyPerProperty,
      monthlyRevenue,
      expenseBreakdown,
      recentMaintenance,
    ] = await Promise.all([
      this.propertiesRepository.count({ where: { owner_id: ownerId } }),
      this.residentsRepository.count({ where: { owner_id: ownerId } }),
      this.getRoomStats(ownerId),
      this.getInvoiceStats(ownerId),
      this.expensesRepository.count({ where: { owner_id: ownerId } }),
      this.getPaymentReminders(ownerId),
      this.getOccupancyPerProperty(ownerId),
      this.getMonthlyRevenue(ownerId, sixMonthsAgo),
      this.getExpenseBreakdown(ownerId),
      this.getRecentMaintenance(ownerId),
    ]);

    return {
      properties: totalProperties,
      rooms: {
        total: roomStats.total,
        occupied: roomStats.occupied,
        available: roomStats.total - roomStats.occupied,
      },
      residents: totalResidents,
      finance: {
        totalBilled: invoiceStats.totalBilled,
        paidAmount: invoiceStats.paidAmount,
        pendingAmount: invoiceStats.totalBilled - invoiceStats.paidAmount,
        overdueCount: invoiceStats.overdueCount,
        activeExpensesCount,
      },
      paymentReminders,
      occupancyPerProperty,
      monthlyRevenue,
      expenseBreakdown,
      recentMaintenance,
    };
  }

  private async getRoomStats(ownerId: string): Promise<RoomStats> {
    const roomStats = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.property', 'property')
      .where('property.owner_id = :ownerId', { ownerId })
      .select('COUNT(room.id)', 'total')
      .addSelect(
        `SUM(CASE WHEN room.status = '${RoomStatus.OCCUPIED}' THEN 1 ELSE 0 END)`,
        'occupied',
      )
      .getRawOne<{ total: string; occupied: string }>();

    return {
      total: parseInt(roomStats?.total ?? '0', 10) || 0,
      occupied: parseInt(roomStats?.occupied ?? '0', 10) || 0,
    };
  }

  private async getInvoiceStats(ownerId: string): Promise<InvoiceStats> {
    const invoiceStats = await this.invoicesRepository
      .createQueryBuilder('invoice')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .select('COALESCE(SUM(invoice.total_amount), 0)', 'totalBilled')
      .addSelect(
        `COALESCE(SUM(CASE WHEN invoice.status = '${InvoiceStatus.PAID}' THEN invoice.total_amount ELSE 0 END), 0)`,
        'paidAmount',
      )
      .addSelect(
        `COUNT(CASE WHEN invoice.status = '${InvoiceStatus.UNPAID}' AND invoice.due_date < NOW() THEN 1 END)`,
        'overdueCount',
      )
      .getRawOne<{
        totalBilled: string;
        paidAmount: string;
        overdueCount: string;
      }>();

    return {
      totalBilled: parseFloat(invoiceStats?.totalBilled ?? '0') || 0,
      paidAmount: parseFloat(invoiceStats?.paidAmount ?? '0') || 0,
      overdueCount: parseInt(invoiceStats?.overdueCount ?? '0', 10) || 0,
    };
  }

  private async getPaymentReminders(
    ownerId: string,
  ): Promise<PaymentReminderSummary[]> {
    const reminders = await this.invoicesRepository
      .createQueryBuilder('invoice')
      .innerJoinAndSelect('invoice.contract', 'contract')
      .innerJoinAndSelect('contract.resident', 'resident')
      .innerJoinAndSelect('contract.room', 'room')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .andWhere(
        `invoice.status IN ('${InvoiceStatus.UNPAID}', '${InvoiceStatus.VERIFICATION_PENDING}')`,
      )
      .orderBy('invoice.due_date', 'ASC')
      .take(10)
      .getMany();

    return reminders.map((inv) => ({
      invoice_id: inv.id,
      invoice_number: inv.invoice_number,
      due_date: inv.due_date,
      total_amount: inv.total_amount,
      status: inv.status,
      resident_name: inv.contract?.resident?.full_name,
      room_code: inv.contract?.room?.room_code,
    }));
  }

  private async getOccupancyPerProperty(
    ownerId: string,
  ): Promise<OccupancyEntry[]> {
    const rows = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.property', 'property')
      .where('property.owner_id = :ownerId', { ownerId })
      .select('property.id', 'property_id')
      .addSelect('property.name', 'property_name')
      .addSelect('COUNT(room.id)', 'total')
      .addSelect(
        `SUM(CASE WHEN room.status = '${RoomStatus.OCCUPIED}' THEN 1 ELSE 0 END)`,
        'occupied',
      )
      .groupBy('property.id')
      .addGroupBy('property.name')
      .orderBy('property.name', 'ASC')
      .getRawMany<{
        property_id: string;
        property_name: string;
        total: string;
        occupied: string;
      }>();

    return rows.map((row) => {
      const totalRooms = parseInt(row.total, 10) || 0;
      const occupiedRooms = parseInt(row.occupied, 10) || 0;

      return {
        property_id: row.property_id,
        property_name: row.property_name,
        total_rooms: totalRooms,
        occupied_rooms: occupiedRooms,
        occupancy_rate:
          totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0,
      };
    });
  }

  private async getMonthlyRevenue(
    ownerId: string,
    since: Date,
  ): Promise<MonthlyRevenueEntry[]> {
    const rows = await this.paymentsRepository
      .createQueryBuilder('payment')
      .innerJoin('payment.invoice', 'invoice')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .andWhere('payment.status = :status', { status: PaymentStatus.VERIFIED })
      .andWhere(
        'COALESCE(payment.payment_date, payment.created_at) >= :since',
        { since },
      )
      .select(
        `TO_CHAR(COALESCE(payment.payment_date, payment.created_at), 'Mon')`,
        'month',
      )
      .addSelect(
        `TO_CHAR(COALESCE(payment.payment_date, payment.created_at), 'YYYY-MM')`,
        'month_key',
      )
      .addSelect('COALESCE(SUM(payment.amount), 0)', 'revenue')
      .groupBy(
        `TO_CHAR(COALESCE(payment.payment_date, payment.created_at), 'Mon')`,
      )
      .addGroupBy(
        `TO_CHAR(COALESCE(payment.payment_date, payment.created_at), 'YYYY-MM')`,
      )
      .orderBy('month_key', 'ASC')
      .getRawMany<{ month: string; month_key: string; revenue: string }>();

    return rows.map((row) => ({
      month: row.month,
      revenue: parseFloat(row.revenue) || 0,
    }));
  }

  private async getExpenseBreakdown(
    ownerId: string,
  ): Promise<ExpenseBreakdownEntry[]> {
    const rows = await this.expensesRepository
      .createQueryBuilder('expense')
      .where('expense.owner_id = :ownerId', { ownerId })
      .select('expense.category', 'category')
      .addSelect('COALESCE(SUM(expense.amount), 0)', 'total')
      .groupBy('expense.category')
      .orderBy('total', 'DESC')
      .getRawMany<{ category: string; total: string }>();

    return rows.map((row) => ({
      category: row.category,
      total: parseFloat(row.total) || 0,
    }));
  }

  private async getRecentMaintenance(
    ownerId: string,
  ): Promise<RecentMaintenanceSummary[]> {
    const tickets = await this.maintenanceRepository
      .createQueryBuilder('ticket')
      .innerJoinAndSelect('ticket.room', 'room')
      .innerJoinAndSelect('ticket.property', 'property')
      .innerJoinAndSelect('ticket.resident', 'resident')
      .where('ticket.owner_id = :ownerId', { ownerId })
      .andWhere('ticket.status IN (:...statuses)', {
        statuses: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS],
      })
      .orderBy('ticket.created_at', 'DESC')
      .take(5)
      .getMany();

    return tickets.map((ticket) => ({
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      room_code: ticket.room?.room_code,
      property_name: ticket.property?.name,
      resident_name: ticket.resident?.full_name,
      created_at: ticket.created_at,
    }));
  }
}
