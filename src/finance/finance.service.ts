import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import PDFDocument from 'pdfkit';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import {
  InvoiceItem,
  InvoiceItemCategory,
} from './entities/invoice-item.entity';
import {
  Payment,
  PaymentStatus,
  PaymentMethod,
} from './entities/payment.entity';
import { Expense } from './entities/expense.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import {
  RentContract,
  ContractStatus,
} from '../residents/entities/rent-contract.entity';
import { GenerateExtensionInvoiceDto } from './dto/generate-extension-invoice.dto';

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
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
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

  private generateInvoiceNumber(period?: string): string {
    const now = new Date();
    const yyyymm = period
      ? period.replace('-', '')
      : `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    return `INV-${yyyymm}-${rand}`;
  }

  async createInvoice(
    createInvoiceDto: CreateInvoiceDto,
    ownerId: string,
  ): Promise<Invoice> {
    const { items, discount = 0, period, due_date } = createInvoiceDto;

    // Resolve contract_id from resident_id if provided
    let contract_id = createInvoiceDto.contract_id;
    if (!contract_id && createInvoiceDto.resident_id) {
      const contract = await this.contractsRepository.findOne({
        where: {
          tenancy_id: createInvoiceDto.resident_id,
          status: 'ACTIVE' as any,
        },
      });
      if (!contract)
        throw new NotFoundException(
          `No active contract found for resident ${createInvoiceDto.resident_id}`,
        );
      contract_id = contract.id;
    }
    if (!contract_id)
      throw new NotFoundException(
        'Either contract_id or resident_id is required',
      );

    const total_amount =
      items.reduce((sum, item) => sum + item.qty * item.unit_price, 0) -
      discount;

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

    const invoiceItems = items.map((item) =>
      this.invoiceItemsRepository.create({
        ...item,
        invoice_id: savedInvoice.id,
      }),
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
      .leftJoinAndSelect('invoice.payments', 'payments')
      .where('invoice.owner_id = :ownerId', { ownerId })
      .orderBy('invoice.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (status === FinanceService.OVERDUE_STATUS) {
      qb.andWhere('invoice.status = :status', {
        status: InvoiceStatus.UNPAID,
      }).andWhere('invoice.due_date < CURRENT_DATE');
    } else if (status) {
      const isValidPersistedStatus = Object.values(InvoiceStatus).includes(
        status as InvoiceStatus,
      );
      if (!isValidPersistedStatus) {
        throw new BadRequestException(`Invalid invoice status: ${status}`);
      }
      qb.andWhere('invoice.status = :status', { status });
    }

    const [data, total] = await qb.getManyAndCount();
    const mappedData = data.map((inv) => this.mapInvoiceWithPayments(inv));
    return { data: mappedData as any, total };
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
      qb.andWhere('invoice.status = :status', {
        status: InvoiceStatus.UNPAID,
      }).andWhere('invoice.due_date < CURRENT_DATE');
    } else if (status) {
      const isValidPersistedStatus = Object.values(InvoiceStatus).includes(
        status as InvoiceStatus,
      );
      if (isValidPersistedStatus) {
        qb.andWhere('invoice.status = :status', { status });
      }
    }

    const invoices = await qb.getMany();

    // CSV Header
    const headers = [
      'Invoice Number',
      'Period',
      'Resident',
      'Room',
      'Items',
      'Total Amount',
      'Status',
      'Due Date',
    ];
    const rows = invoices.map((inv) => {
      const residentName = inv.contract?.resident?.full_name || 'Unknown';
      const roomCode = inv.contract?.room?.room_code || '-';
      const itemSummary =
        inv.items?.map((i) => `${i.name} (${i.qty}x)`).join('; ') || '';
      const status = inv.status;

      return [
        inv.invoice_number,
        inv.period || '',
        residentName,
        roomCode,
        itemSummary,
        inv.total_amount,
        status,
        inv.due_date instanceof Date
          ? inv.due_date.toISOString().split('T')[0]
          : inv.due_date,
      ]
        .map((field) => `"${String(field || '').replace(/"/g, '""')}"`)
        .join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }

  async findOneInvoice(id: string, ownerId: string): Promise<Invoice> {
    const invoice = await this.invoicesRepository.findOne({
      where: { id, owner_id: ownerId },
      relations: [
        'items',
        'payments',
        'contract',
        'contract.resident',
        'contract.room',
        'contract.room.property',
      ],
    });
    if (!invoice) throw new NotFoundException(`Invoice ${id} not found.`);
    return this.mapInvoiceWithPayments(invoice) as any;
  }

  async generateInvoicePdf(id: string, ownerId: string): Promise<any> {
    const invoice = await this.findOneInvoice(id, ownerId);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    // Design Tokens
    const appName = this.configService.get<string>('APP_NAME') || 'KOSANPRO';
    const primaryColor = '#1E40AF'; // Deep Blue
    const secondaryColor = '#4B5563'; // Slate
    const borderColor = '#E5E7EB';
    const headerBg = '#F3F4F6';

    // 1. Header Section
    doc
      .fillColor(primaryColor)
      .fontSize(20)
      .font('Helvetica-Bold')
      .text(appName.toUpperCase(), 50, 50, { characterSpacing: 1 });
    doc
      .fillColor('#000000')
      .fontSize(24)
      .font('Helvetica-Bold')
      .text('INVOICE', 0, 50, { align: 'right' });
    doc.moveDown();

    // Horizontal line
    doc.moveTo(50, 85).lineTo(550, 85).strokeColor(borderColor).stroke();

    // 2. Metadata Info
    const infoY = 105;
    doc.fontSize(8).font('Helvetica-Bold').fillColor(secondaryColor);
    doc.text('NOMOR INVOICE', 50, infoY);
    doc.text('TANGGAL', 180, infoY);
    doc.text('JATUH TEMPO', 310, infoY);
    doc.text('STATUS', 440, infoY);

    doc.fontSize(10).fillColor('#000000').font('Helvetica-Bold');
    doc.text(invoice.invoice_number, 50, infoY + 15);
    doc.text(
      new Date(invoice.created_at).toLocaleDateString('id-ID'),
      180,
      infoY + 15,
    );
    doc.text(
      new Date(invoice.due_date).toLocaleDateString('id-ID'),
      310,
      infoY + 15,
    );

    // Status Badge
    let statusColor = primaryColor;
    let statusLabel = 'BELUM BAYAR';

    const isOverdue =
      (invoice.status === InvoiceStatus.UNPAID ||
        invoice.status === InvoiceStatus.PARTIAL) &&
      new Date(invoice.due_date) < new Date();

    if (invoice.status === InvoiceStatus.PAID) {
      statusColor = '#10B981';
      statusLabel = 'LUNAS';
    } else if (isOverdue) {
      statusColor = '#EF4444';
      statusLabel = 'TERLAMBAT';
    } else if (invoice.status === InvoiceStatus.PARTIAL) {
      statusColor = '#F59E0B';
      statusLabel = 'DICICIL';
    } else if (invoice.status === InvoiceStatus.VERIFICATION_PENDING) {
      statusColor = '#6366F1';
      statusLabel = 'PENGECEKAN';
    }

    doc.rect(440, infoY + 12, 85, 18).fill(statusColor);
    doc
      .fillColor('#FFFFFF')
      .fontSize(8)
      .text(statusLabel, 440, infoY + 18, { width: 85, align: 'center' });

    doc.font('Helvetica').fillColor('#000000');
    doc.moveDown(4);

    // 3. Billing & Property Info
    const columnY = doc.y + 20;

    // Left Column: Bill To
    doc.fontSize(9).font('Helvetica-Bold').fillColor(secondaryColor);
    doc.text('TAGIHAN UNTUK', 50, columnY);
    doc
      .fontSize(11)
      .font('Helvetica-Bold')
      .fillColor('#000000')
      .text(invoice.contract?.resident?.full_name || '-', 50, columnY + 15);
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(secondaryColor)
      .text(invoice.contract?.resident?.phone_number || '-', 50, columnY + 30);

    // Right Column: Property Details
    doc.fontSize(9).font('Helvetica-Bold').fillColor(secondaryColor);
    doc.text('DETAIL PROPERTI', 300, columnY);
    doc
      .fontSize(11)
      .font('Helvetica-Bold')
      .fillColor('#000000')
      .text(
        invoice.contract?.room?.property?.name || 'Properti Kos',
        300,
        columnY + 15,
      );
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(secondaryColor)
      .text(
        `Kamar: ${invoice.contract?.room?.room_code || '-'}`,
        300,
        columnY + 30,
      );

    doc.moveDown(4);

    // 4. Line Items Table
    const tableTop = doc.y + 20;

    // Table Header Background
    doc.rect(50, tableTop - 5, 500, 20).fill(headerBg);
    doc.fillColor(secondaryColor).fontSize(8).font('Helvetica-Bold');
    doc.text('DESKRIPSI', 60, tableTop);
    doc.text('KATEGORI', 250, tableTop);
    doc.text('QTY', 350, tableTop, { width: 30, align: 'center' });
    doc.text('HARGA SATUAN', 390, tableTop, { width: 80, align: 'right' });
    doc.text('TOTAL', 480, tableTop, { width: 60, align: 'right' });

    doc
      .moveTo(50, tableTop + 15)
      .lineTo(550, tableTop + 15)
      .strokeColor(borderColor)
      .stroke();

    let itemY = tableTop + 25;
    doc.fontSize(9).font('Helvetica').fillColor('#000000');

    invoice.items.forEach((item) => {
      const itemTotal = Number(item.qty) * Number(item.unit_price);
      doc.text(item.name, 60, itemY);
      doc.text(item.category, 250, itemY);
      doc.text(item.qty.toString(), 350, itemY, { width: 30, align: 'center' });
      doc.text(
        `Rp ${Number(item.unit_price).toLocaleString('id-ID')}`,
        390,
        itemY,
        { width: 80, align: 'right' },
      );
      doc.text(`Rp ${itemTotal.toLocaleString('id-ID')}`, 480, itemY, {
        width: 60,
        align: 'right',
      });

      itemY += 22;
      // Line separator
      doc
        .moveTo(50, itemY - 5)
        .lineTo(550, itemY - 5)
        .dash(1, { space: 1 })
        .strokeColor(borderColor)
        .stroke()
        .undash();
    });

    // 5. Totals
    let totalY = itemY + 15;
    const discount = Number(invoice.discount || 0);
    const subtotal = invoice.items.reduce(
      (sum, item) => sum + Number(item.qty) * Number(item.unit_price),
      0,
    );

    doc.fontSize(9).fillColor(secondaryColor);
    doc.text('Subtotal', 380, totalY);
    doc
      .fillColor('#000000')
      .text(`Rp ${subtotal.toLocaleString('id-ID')}`, 480, totalY, {
        width: 60,
        align: 'right',
      });

    totalY += 20;
    doc.fillColor(secondaryColor).text('Diskon', 380, totalY);
    doc
      .fillColor('#000000')
      .text(`- Rp ${discount.toLocaleString('id-ID')}`, 480, totalY, {
        width: 60,
        align: 'right',
      });

    totalY += 25;
    // Highlight Total Box
    doc.rect(370, totalY - 8, 185, 30).fill(primaryColor);
    doc.fillColor('#FFFFFF').fontSize(11).font('Helvetica-Bold');
    doc.text('TOTAL TAGIHAN', 380, totalY + 2);
    doc.text(
      `Rp ${Number(invoice.total_amount).toLocaleString('id-ID')}`,
      440,
      totalY + 2,
      { width: 105, align: 'right' },
    );

    // 6. Footer section
    const footerY = Math.max(totalY + 60, 700);
    doc
      .moveTo(50, footerY)
      .lineTo(550, footerY)
      .strokeColor(borderColor)
      .stroke();
    doc
      .fontSize(8)
      .font('Helvetica')
      .fillColor(secondaryColor)
      .text(
        'Terima kasih telah menggunakan layanan kami. Mohon lakukan pembayaran sebelum jatuh tempo.',
        50,
        footerY + 15,
        { align: 'center', width: 500 },
      )
      .text(`Invoice ini dihasilkan secara otomatis oleh ${appName}.`, 50, footerY + 28, {
        align: 'center',
        width: 500,
      });

    return doc;
  }

  async generateExtensionInvoice(
    dto: GenerateExtensionInvoiceDto,
    ownerId: string,
  ): Promise<Invoice> {
    const contract = await this.contractsRepository.findOne({
      where: { id: dto.contract_id },
      relations: ['room', 'room.property'],
    });

    if (!contract) {
      throw new NotFoundException(`Contract ${dto.contract_id} not found.`);
    }

    if (contract.room?.property?.owner_id !== ownerId) {
      throw new ForbiddenException(
        'You do not have permission to access this contract.',
      );
    }

    if (contract.status !== ContractStatus.ACTIVE) {
      throw new BadRequestException(
        'Can only generate extension invoice for ACTIVE contracts.',
      );
    }

    const nextPeriodDate = this.addMonthsSafely(contract.end_date, 1);
    const period = `${nextPeriodDate.getUTCFullYear()}-${String(nextPeriodDate.getUTCMonth() + 1).padStart(2, '0')}`;

    const alreadyExists = await this.invoicesRepository.findOne({
      where: { contract_id: contract.id, period },
    });
    if (alreadyExists) {
      throw new ConflictException(
        `An invoice for period ${period} already exists for this contract. Invoice: ${alreadyExists.invoice_number}`,
      );
    }

    const pricePerMonth =
      dto.price_per_month ?? Number(contract.agreed_price_per_month);
    const dueDate = dto.due_date
      ? new Date(dto.due_date)
      : new Date(contract.end_date);
    const totalAmount = pricePerMonth * dto.qty;

    const roomCode = contract.room?.room_code || 'Kamar';
    const monthName = nextPeriodDate.toLocaleString('id-ID', {
      month: 'long',
      timeZone: 'UTC',
    });
    const yearLabel = nextPeriodDate.getUTCFullYear();
    const itemLabel =
      dto.qty === 1
        ? `Sewa Kamar ${roomCode} (${monthName} ${yearLabel})`
        : `Sewa Kamar ${roomCode} (${dto.qty} Bln - ${monthName} ${yearLabel})`;

    const invoice = await this.invoicesRepository.save(
      this.invoicesRepository.create({
        owner_id: ownerId,
        contract_id: contract.id,
        invoice_number: this.generateInvoiceNumber(period),
        period,
        due_date: dueDate,
        discount: 0,
        total_amount: totalAmount,
        status: InvoiceStatus.UNPAID,
      }),
    );

    await this.invoiceItemsRepository.save(
      this.invoiceItemsRepository.create({
        invoice_id: invoice.id,
        name: itemLabel,
        qty: dto.qty,
        unit_price: pricePerMonth,
        category: InvoiceItemCategory.RENT,
      }),
    );

    return this.findOneInvoice(invoice.id, ownerId);
  }

  async verifyInvoice(id: string, ownerId: string): Promise<Invoice> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const invoiceRepo = queryRunner.manager.getRepository(Invoice);
      const paymentRepo = queryRunner.manager.getRepository(Payment);
      const contractRepo = queryRunner.manager.getRepository(RentContract);

      const invoice = await invoiceRepo.findOne({
        where: { id, owner_id: ownerId },
        relations: ['items'],
      });

      if (!invoice) {
        throw new NotFoundException(`Invoice ${id} not found.`);
      }

      if (invoice.paid_date || invoice.status === InvoiceStatus.PAID) {
        await queryRunner.commitTransaction();
        return this.findOneInvoice(id, ownerId);
      }

      const payments = await paymentRepo.find({
        where: { invoice_id: invoice.id },
      });
      const totalPaid = payments.reduce(
        (sum, payment) => sum + Number(payment.amount),
        0,
      );
      const totalAmount = Number(invoice.total_amount);

      if (totalPaid < totalAmount) {
        throw new BadRequestException(
          'Pembayaran belum memenuhi total tagihan. Verifikasi ditolak.',
        );
      }

      await invoiceRepo.update(id, {
        status: InvoiceStatus.PAID,
        paid_date: new Date(),
      });

      if (payments.length > 0) {
        for (const payment of payments) {
          payment.status = PaymentStatus.VERIFIED;
        }
        await paymentRepo.save(payments);
      }

      const rentExtensionMonths = invoice.items
        .filter((item) => item.category === InvoiceItemCategory.RENT)
        .reduce((sum, item) => sum + Math.max(1, Number(item.qty) || 1), 0);

      if (rentExtensionMonths > 0) {
        const contract = await contractRepo.findOne({
          where: { id: invoice.contract_id },
        });
        if (contract) {
          contract.end_date = this.addMonthsSafely(
            contract.end_date,
            rentExtensionMonths,
          );
          await contractRepo.save(contract);
        }
      }

      await queryRunner.commitTransaction();
      return this.findOneInvoice(id, ownerId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async markAsPaid(
    id: string,
    ownerId: string,
    paymentMethod: PaymentMethod = PaymentMethod.CASH,
  ): Promise<Invoice> {
    const invoice = await this.findOneInvoice(id, ownerId);

    if (invoice.status === InvoiceStatus.PAID) {
      return invoice;
    }

    // Calculate current total paid
    const payments = await this.paymentsRepository.find({
      where: { invoice_id: invoice.id },
    });
    const totalPaid = payments.reduce(
      (sum, p) => sum + Number(p.amount),
      0,
    );
    const remaining = Number(invoice.total_amount) - totalPaid;

    if (remaining > 0) {
      // Create a payment for the remaining balance
      await this.createPayment(
        {
          invoice_id: invoice.id,
          amount: remaining,
          payment_method: paymentMethod,
          payment_date: new Date().toISOString(),
          notes: 'Marked as paid by owner',
        },
        ownerId,
      );
    }

    // Verify the invoice immediately
    return this.verifyInvoice(id, ownerId);
  }

  // --- Payments ---

  async createPayment(
    createPaymentDto: CreatePaymentDto,
    ownerId: string,
  ): Promise<Payment> {
    const invoice = await this.findOneInvoice(
      createPaymentDto.invoice_id,
      ownerId,
    );
    const payment = this.paymentsRepository.create({
      invoice_id: createPaymentDto.invoice_id,
      amount: createPaymentDto.amount,
      payment_method: createPaymentDto.payment_method,
      payment_date: createPaymentDto.payment_date
        ? new Date(createPaymentDto.payment_date)
        : new Date(),
      notes: createPaymentDto.notes,
    });
    const savedPayment = await this.paymentsRepository.save(payment);

    // Calculate total paid across all payments for this invoice
    const allPayments = await this.paymentsRepository.find({
      where: { invoice_id: createPaymentDto.invoice_id },
    });
    const totalPaid = allPayments.reduce(
      (sum, p) => sum + Number(p.amount),
      0,
    );

    if (totalPaid >= Number(invoice.total_amount)) {
      invoice.status = InvoiceStatus.VERIFICATION_PENDING;
    } else {
      invoice.status = InvoiceStatus.PARTIAL;
    }
    await this.invoicesRepository.update(invoice.id, {
      status: invoice.status,
    });

    return savedPayment;
  }

  async findAllPayments(
    ownerId: string,
    page = 1,
    limit = 20,
  ): Promise<{ data: Payment[]; total: number }> {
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

  async uploadPaymentProof(
    id: string,
    file: Express.Multer.File,
  ): Promise<Payment> {
    const payment = await this.paymentsRepository.findOne({
      where: { id },
    });
    if (!payment) throw new NotFoundException(`Payment ${id} not found.`);

    payment.proof_file = file.path.replace(/\\/g, '/'); // Normalize path
    return await this.paymentsRepository.save(payment);
  }

  // --- Expenses ---

  async createExpense(
    createExpenseDto: CreateExpenseDto,
    ownerId: string,
  ): Promise<Expense> {
    const expense = this.expensesRepository.create({
      ...createExpenseDto,
      owner_id: ownerId,
      expense_date: new Date(createExpenseDto.expense_date),
    });
    return await this.expensesRepository.save(expense);
  }

  async findAllExpenses(
    ownerId: string,
    page = 1,
    limit = 20,
  ): Promise<{ data: Expense[]; total: number }> {
    const [data, total] = await this.expensesRepository.findAndCount({
      where: { owner_id: ownerId },
      skip: (page - 1) * limit,
      take: limit,
      order: { expense_date: 'DESC' },
    });
    return { data, total };
  }

  async removeExpense(id: string, ownerId: string): Promise<void> {
    const expense = await this.expensesRepository.findOne({
      where: { id, owner_id: ownerId },
    });
    if (!expense) throw new NotFoundException(`Expense ${id} not found.`);
    await this.expensesRepository.softRemove(expense);
  }

  // --- Resident-facing ---

  async findInvoicesForResident(
    residentId: string,
  ): Promise<{ data: Invoice[]; total: number }> {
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
      .leftJoinAndSelect('invoice.payments', 'payments')
      .where('invoice.contract_id IN (:...contractIds)', { contractIds })
      .orderBy('invoice.created_at', 'DESC')
      .getManyAndCount();

    const mappedData = data.map((inv) => this.mapInvoiceWithPayments(inv));
    return { data: mappedData as any, total };
  }

  async generateResidentInvoicePdf(
    id: string,
    residentId: string,
  ): Promise<any> {
    const contracts = await this.contractsRepository
      .createQueryBuilder('contract')
      .innerJoin('contract.tenancy', 'tenancy')
      .where('tenancy.profile_id = :residentId', { residentId })
      .getMany();
    const contractIds = contracts.map((c) => c.id);
    if (contractIds.length === 0) throw new ForbiddenException('Access denied');

    const invoice = await this.invoicesRepository.findOne({
      where: { id },
      relations: [
        'items',
        'contract',
        'contract.resident',
        'contract.room',
        'contract.room.property',
      ],
    });

    if (!invoice || !contractIds.includes(invoice.contract_id)) {
      throw new NotFoundException(`Invoice ${id} not found.`);
    }

    return this.generateInvoicePdf(id, invoice.owner_id); // Re-use the existing logic by delegating
  }

  private mapInvoiceWithPayments(invoice: Invoice) {
    const total_paid = (invoice.payments || [])
      .filter((p: any) => p.status === 'VERIFIED')
      .reduce((sum, p) => sum + Number(p.amount), 0);

    (invoice as any).total_paid = total_paid;
    (invoice as any).remaining_balance =
      Number(invoice.total_amount) - total_paid;
    return invoice;
  }
}
