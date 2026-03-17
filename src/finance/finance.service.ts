import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import PDFDocument from 'pdfkit';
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
        where: { tenancy_id: createInvoiceDto.resident_id, status: 'ACTIVE' as any },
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
      .leftJoinAndSelect('invoice.contract', 'contract')
      .leftJoinAndSelect('contract.resident', 'resident')
      .leftJoinAndSelect('contract.room', 'room')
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

  async exportInvoices(ownerId: string, status?: string): Promise<string> {
    const qb = this.invoicesRepository
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.items', 'items')
      .leftJoinAndSelect('invoice.contract', 'contract')
      .leftJoinAndSelect('contract.resident', 'resident')
      .leftJoinAndSelect('contract.room', 'room')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .orderBy('invoice.created_at', 'DESC');

    if (status === FinanceService.OVERDUE_STATUS) {
      qb
        .andWhere('invoice.status = :status', { status: InvoiceStatus.UNPAID })
        .andWhere('invoice.due_date < CURRENT_DATE');
    } else if (status) {
      const isValidPersistedStatus = Object.values(InvoiceStatus).includes(status as InvoiceStatus);
      if (isValidPersistedStatus) {
        qb.andWhere('invoice.status = :status', { status });
      }
    }

    const invoices = await qb.getMany();
    
    // CSV Header
    const headers = ['Invoice Number', 'Period', 'Resident', 'Room', 'Items', 'Total Amount', 'Status', 'Due Date'];
    const rows = invoices.map(inv => {
      const residentName = inv.contract?.resident?.full_name || 'Unknown';
      const roomCode = inv.contract?.room?.room_code || '-';
      const itemSummary = inv.items?.map(i => `${i.name} (${i.qty}x)`).join('; ') || '';
      const status = inv.status;
      
      return [
        inv.invoice_number,
        inv.period || '',
        residentName,
        roomCode,
        itemSummary,
        inv.total_amount,
        status,
        inv.due_date instanceof Date ? inv.due_date.toISOString().split('T')[0] : inv.due_date,
      ].map(field => `"${String(field || '').replace(/"/g, '""')}"`).join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }

  async findOneInvoice(id: string, ownerId: string): Promise<Invoice> {
    const invoice = await this.invoicesRepository.findOne({
      where: { id, owner_id: ownerId },
      relations: ['items', 'contract', 'contract.resident', 'contract.room', 'contract.room.property'],
    });
    if (!invoice) throw new NotFoundException(`Invoice ${id} not found.`);
    return invoice;
  }

  async generateInvoicePdf(id: string, ownerId: string): Promise<any> {
    const invoice = await this.findOneInvoice(id, ownerId);

    const doc = new PDFDocument({ margin: 50 });

    // Header
    doc
      .fontSize(20)
      .text('INVOICE', { align: 'right' })
      .moveDown();

    doc
      .fontSize(10)
      .text(`Invoice Number: ${invoice.invoice_number}`)
      .text(`Date: ${new Date(invoice.created_at).toLocaleDateString('id-ID')}`)
      .text(`Due Date: ${new Date(invoice.due_date).toLocaleDateString('id-ID')}`)
      .text(`Status: ${invoice.status}`)
      .moveDown();

    // Bill To
    if (invoice.contract && invoice.contract.resident) {
      doc
        .fontSize(12)
        .text('Bill To:')
        .fontSize(10)
        .text(invoice.contract.resident.full_name || '-')
        .text(invoice.contract.resident.phone_number || '-')
        .text(`Room: ${invoice.contract.room?.room_code || 'N/A'}`)
        .text(`Property: ${invoice.contract.room?.property?.name || 'N/A'}`)
        .moveDown();
    }

    // Line Items Table Header
    const tableTop = doc.y + 10;
    doc
      .fontSize(10)
      .text('Item Description', 50, tableTop)
      .text('Category', 250, tableTop)
      .text('Qty', 350, tableTop)
      .text('Unit Price', 400, tableTop)
      .text('Total', 480, tableTop);
    
    doc
      .moveTo(50, tableTop + 15)
      .lineTo(550, tableTop + 15)
      .stroke();

    let y = tableTop + 25;

    invoice.items.forEach((item) => {
      const itemTotal = Number(item.qty) * Number(item.unit_price);
      doc
        .text(item.name, 50, y)
        .text(item.category, 250, y)
        .text(item.qty.toString(), 350, y)
        .text(`Rp ${Number(item.unit_price).toLocaleString('id-ID')}`, 400, y)
        .text(`Rp ${itemTotal.toLocaleString('id-ID')}`, 480, y);
      y += 20;
    });

    doc
      .moveTo(50, y + 10)
      .lineTo(550, y + 10)
      .stroke();

    // Totals
    const discount = Number(invoice.discount || 0);
    const subtotal = invoice.items.reduce((sum, item) => sum + (Number(item.qty) * Number(item.unit_price)), 0);

    y += 25;
    doc.text('Subtotal:', 380, y).text(`Rp ${subtotal.toLocaleString('id-ID')}`, 480, y);
    y += 20;
    doc.text('Discount:', 380, y).text(`Rp ${discount.toLocaleString('id-ID')}`, 480, y);
    y += 20;
    
    doc.fontSize(12).text('Total Amount:', 380, y).text(`Rp ${Number(invoice.total_amount).toLocaleString('id-ID')}`, 480, y);

    return doc;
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
      .leftJoinAndSelect('invoice.contract', 'contract')
      .leftJoinAndSelect('contract.resident', 'resident')
      .leftJoinAndSelect('contract.room', 'room')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .orderBy('payment.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total };
  }

  async uploadPaymentProof(id: string, file: Express.Multer.File): Promise<Payment> {
    const payment = await this.paymentsRepository.findOne({
      where: { id },
    });
    if (!payment) throw new NotFoundException(`Payment ${id} not found.`);

    payment.proof_file = file.path.replace(/\\/g, '/'); // Normalize path
    return await this.paymentsRepository.save(payment);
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
    await this.expensesRepository.softRemove(expense);
  }

  // --- Resident-facing ---

  async findInvoicesForResident(residentId: string): Promise<{ data: Invoice[]; total: number }> {
    const contracts = await this.contractsRepository
      .createQueryBuilder('contract')
      .innerJoin('contract.tenancy', 'tenancy')
      .where('tenancy.profile_id = :residentId', { residentId })
      .getMany();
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

  async generateResidentInvoicePdf(id: string, residentId: string): Promise<any> {
    const contracts = await this.contractsRepository
      .createQueryBuilder('contract')
      .innerJoin('contract.tenancy', 'tenancy')
      .where('tenancy.profile_id = :residentId', { residentId })
      .getMany();
    const contractIds = contracts.map((c) => c.id);
    if (contractIds.length === 0) throw new ForbiddenException('Access denied');

    const invoice = await this.invoicesRepository.findOne({
      where: { id },
      relations: ['items', 'contract', 'contract.resident', 'contract.room', 'contract.room.property'],
    });

    if (!invoice || !contractIds.includes(invoice.contract_id)) {
      throw new NotFoundException(`Invoice ${id} not found.`);
    }

    return this.generateInvoicePdf(id, invoice.owner_id); // Re-use the existing logic by delegating
  }
}

