import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Property } from '../properties/entities/property.entity';
import { Room, RoomStatus } from '../rooms/entities/room.entity';
import { Resident } from '../residents/entities/resident.entity';
import { Invoice, InvoiceStatus } from '../finance/entities/invoice.entity';
import { Payment } from '../finance/entities/payment.entity';
import { Expense } from '../finance/entities/expense.entity';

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
  ) {}

  async getOwnerSummary(ownerId: string) {
    const [totalProperties, totalResidents] = await Promise.all([
      this.propertiesRepository.count({ where: { owner_id: ownerId } }),
      this.residentsRepository.count({ where: { owner_id: ownerId } }),
    ]);

    const roomStats = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.property', 'property')
      .where('property.owner_id = :ownerId', { ownerId })
      .select('COUNT(room.id)', 'total')
      .addSelect(`SUM(CASE WHEN room.status = '${RoomStatus.OCCUPIED}' THEN 1 ELSE 0 END)`, 'occupied')
      .getRawOne();

    const invoiceStats = await this.invoicesRepository
      .createQueryBuilder('invoice')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .select('COALESCE(SUM(invoice.total_amount), 0)', 'totalBilled')
      .addSelect(`COALESCE(SUM(CASE WHEN invoice.status = '${InvoiceStatus.PAID}' THEN invoice.total_amount ELSE 0 END), 0)`, 'paid')
      .addSelect(`COUNT(CASE WHEN invoice.status = '${InvoiceStatus.UNPAID}' AND invoice.due_date < NOW() THEN 1 END)`, 'overdueCount')
      .getRawOne();

    const activeExpensesCount = await this.expensesRepository.count({ where: { owner_id: ownerId } });

    // Payment reminders: unpaid invoices near/past due
    const reminders = await this.invoicesRepository
      .createQueryBuilder('invoice')
      .innerJoinAndSelect('invoice.contract', 'contract')
      .innerJoinAndSelect('contract.resident', 'resident')
      .innerJoinAndSelect('contract.room', 'room')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .andWhere(`invoice.status IN ('${InvoiceStatus.UNPAID}', '${InvoiceStatus.VERIFICATION_PENDING}')`)
      .orderBy('invoice.due_date', 'ASC')
      .take(10)
      .getMany();

    // Occupancy per property
    const properties = await this.propertiesRepository.find({ where: { owner_id: ownerId } });
    const occupancyPerProperty = await Promise.all(
      properties.map(async (p) => {
        const stats = await this.roomsRepository
          .createQueryBuilder('room')
          .where('room.property_id = :pid', { pid: p.id })
          .select('COUNT(room.id)', 'total')
          .addSelect(`SUM(CASE WHEN room.status = '${RoomStatus.OCCUPIED}' THEN 1 ELSE 0 END)`, 'occupied')
          .getRawOne();
        const total = parseInt(stats.total, 10) || 0;
        const occupied = parseInt(stats.occupied, 10) || 0;
        return {
          property_id: p.id,
          property_name: p.name,
          total_rooms: total,
          occupied_rooms: occupied,
          occupancy_rate: total > 0 ? Math.round((occupied / total) * 100) : 0,
        };
      }),
    );

    return {
      properties: totalProperties,
      rooms: {
        total: parseInt(roomStats.total, 10) || 0,
        occupied: parseInt(roomStats.occupied, 10) || 0,
      },
      residents: totalResidents,
      finance: {
        totalBilled: parseFloat(invoiceStats.totalBilled) || 0,
        paidAmount: parseFloat(invoiceStats.paid) || 0,
        overdueCount: parseInt(invoiceStats.overdueCount, 10) || 0,
        activeExpensesCount,
      },
      paymentReminders: reminders.map(inv => ({
        invoice_id: inv.id,
        invoice_number: inv.invoice_number,
        due_date: inv.due_date,
        total_amount: inv.total_amount,
        status: inv.status,
        resident_name: inv.contract?.resident?.full_name,
        room_code: inv.contract?.room?.room_code,
      })),
      occupancyPerProperty,
    };
  }
}
