import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { Payment } from './entities/payment.entity';
import { Expense } from './entities/expense.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { RentContract } from '../residents/entities/rent-contract.entity';

@Injectable()
export class FinanceService {
  private static readonly OVERDUE_STATUS = 'OVERDUE';

  constructor(
    @InjectRepository(Invoice)
    private invoicesRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private invoiceItemsRepository: Repository<InvoiceItem>,
    @InjectRepository(Payment)
    private paymentsRepository: Repository<Payment>,
    @InjectRepository(Expense)
    private expensesRepository: Repository<Expense>,
    @InjectRepository(RentContract)
    private contractsRepository: Repository<RentContract>,
  ) {}

  private generateInvoiceNumber(period?: string): string {
    const now = new Date();
    const yyyymm = period
      ? period.replace('-', '')
      : `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    return `INV-${yyyymm}-${rand}`;
  }

  async createInvoice(createInvoiceDto: CreateInvoiceDto, ownerId: string): Promise<Invoice> {
    const { items, discount = 0, period, due_date } = createInvoiceDto;

    // Resolve contract_id from resident_id if provided
    let contract_id = createInvoiceDto.contract_id;
    if (!contract_id && createInvoiceDto.resident_id) {
      const contract = await this.contractsRepository.findOne({
        where: { resident_id: createInvoiceDto.resident_id, status: 'ACTIVE' as any },
      });
      if (!contract) throw new NotFoundException(`No active contract found for resident ${createInvoiceDto.resident_id}`);
      contract_id = contract.id;
    }
    if (!contract_id) throw new NotFoundException('Either contract_id or resident_id is required');

    const total_amount = items.reduce((sum, item) => sum + item.qty * item.unit_price, 0) - discount;

    const invoice = this.invoicesRepository.create({
      owner_id: ownerId,
      contract_id,
      invoice_number: this.generateInvoiceNumber(period),
      period,
      due_date: new Date(due_date),
      discount,
      total_amount,
    });
    const savedInvoice = await this.invoicesRepository.save(invoice);

    const invoiceItems = items.map(item =>
      this.invoiceItemsRepository.create({ ...item, invoice_id: savedInvoice.id })
    );
    await this.invoiceItemsRepository.save(invoiceItems);

    return this.findOneInvoice(savedInvoice.id, ownerId);
  }

  async findAllInvoices(
    ownerId: string,
    page = 1,
    limit = 20,
    status?: string,
  ): Promise<{ data: Invoice[]; total: number }> {
    const qb = this.invoicesRepository
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.items', 'items')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .orderBy('invoice.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (status === FinanceService.OVERDUE_STATUS) {
      qb
        .andWhere('invoice.status = :status', { status: InvoiceStatus.UNPAID })
        .andWhere('invoice.due_date < CURRENT_DATE');
    } else if (status) {
      const isValidPersistedStatus = Object.values(InvoiceStatus).includes(status as InvoiceStatus);
      if (!isValidPersistedStatus) {
        throw new BadRequestException(`Invalid invoice status: ${status}`);
      }
      qb.andWhere('invoice.status = :status', { status });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findOneInvoice(id: string, ownerId: string): Promise<Invoice> {
    const invoice = await this.invoicesRepository.findOne({
      where: { id, owner_id: ownerId },
      relations: ['items'],
    });
    if (!invoice) throw new NotFoundException(`Invoice ${id} not found.`);
    return invoice;
  }

  async verifyInvoice(id: string, ownerId: string): Promise<Invoice> {
    const invoice = await this.findOneInvoice(id, ownerId);
    invoice.status = InvoiceStatus.PAID;
    invoice.paid_date = new Date();
    return await this.invoicesRepository.save(invoice);
  }

  // --- Payments ---

  async createPayment(createPaymentDto: CreatePaymentDto, ownerId: string): Promise<Payment> {
    const invoice = await this.findOneInvoice(createPaymentDto.invoice_id, ownerId);
    const payment = this.paymentsRepository.create({
      invoice_id: createPaymentDto.invoice_id,
      amount: createPaymentDto.amount,
      payment_method: createPaymentDto.payment_method,
      payment_date: createPaymentDto.payment_date ? new Date(createPaymentDto.payment_date) : new Date(),
      notes: createPaymentDto.notes,
    });
    const savedPayment = await this.paymentsRepository.save(payment);

    invoice.status = InvoiceStatus.VERIFICATION_PENDING;
    await this.invoicesRepository.save(invoice);

    return savedPayment;
  }

  async findAllPayments(ownerId: string, page = 1, limit = 20): Promise<{ data: Payment[]; total: number }> {
    const [data, total] = await this.paymentsRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.invoice', 'invoice')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .orderBy('payment.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total };
  }

  // --- Expenses ---

  async createExpense(createExpenseDto: CreateExpenseDto, ownerId: string): Promise<Expense> {
    const expense = this.expensesRepository.create({
      ...createExpenseDto,
      owner_id: ownerId,
      expense_date: new Date(createExpenseDto.expense_date),
    });
    return await this.expensesRepository.save(expense);
  }

  async findAllExpenses(ownerId: string, page = 1, limit = 20): Promise<{ data: Expense[]; total: number }> {
    const [data, total] = await this.expensesRepository.findAndCount({
      where: { owner_id: ownerId },
      skip: (page - 1) * limit,
      take: limit,
      order: { expense_date: 'DESC' },
    });
    return { data, total };
  }

  async removeExpense(id: string, ownerId: string): Promise<void> {
    const expense = await this.expensesRepository.findOne({ where: { id, owner_id: ownerId } });
    if (!expense) throw new NotFoundException(`Expense ${id} not found.`);
    await this.expensesRepository.remove(expense);
  }

  // --- Resident-facing ---

  async findInvoicesForResident(residentId: string): Promise<{ data: Invoice[]; total: number }> {
    const contracts = await this.contractsRepository.find({ where: { resident_id: residentId } });
    const contractIds = contracts.map((c) => c.id);
    if (contractIds.length === 0) return { data: [], total: 0 };

    const [data, total] = await this.invoicesRepository
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.items', 'items')
      .where('invoice.contract_id IN (:...contractIds)', { contractIds })
      .orderBy('invoice.created_at', 'DESC')
      .getManyAndCount();
    return { data, total };
  }
}

