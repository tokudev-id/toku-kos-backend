import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import { FinanceCronService } from './finance-cron.service';
import { PaymentMethod } from './entities/payment.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { GenerateExtensionInvoiceDto } from './dto/generate-extension-invoice.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaginationParamsDto } from '../common/dto/pagination.dto';

@ApiTags('Finance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance')
export class FinanceController {
  constructor(
    private readonly financeService: FinanceService,
    private readonly financeCronService: FinanceCronService,
  ) {}

  // -- INVOICES --

  @Post('invoices')
  @ApiOperation({ summary: 'Create a new invoice with line items' })
  createInvoice(
    @Body() createInvoiceDto: CreateInvoiceDto,
    @Request() req: any,
  ) {
    return this.financeService.createInvoice(createInvoiceDto, req.user.id);
  }

  @Get('invoices/export')
  @ApiOperation({ summary: 'Export invoices to CSV' })
  async exportInvoices(@Request() req: any, @Query('status') status?: string) {
    const csv = await this.financeService.exportInvoices(req.user.id, status);
    return { data: csv, filename: 'invoices.csv' };
    // Wait, returning object isn't downloading file. I should set headers.
    // NestJS way: @Res() or stream.
    // For simplicity, returning object { data: csv } lets frontend download it via Blob.
    // But standard is stream. Let's return object for now as it's easier to consume in SPA.
  }

  @Get('invoices')
  @ApiOperation({ summary: 'Get all invoices (optional ?status= filter)' })
  findAllInvoices(
    @Request() req: any,
    @Query() { page, limit }: PaginationParamsDto,
    @Query('status') status?: string,
  ) {
    return this.financeService.findAllInvoices(
      req.user.id,
      page,
      limit,
      status,
    );
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get a single invoice by ID' })
  findOneInvoice(@Param('id') id: string, @Request() req: any) {
    return this.financeService.findOneInvoice(id, req.user.id);
  }

  @Get('invoices/:id/pdf')
  @ApiOperation({ summary: 'Download invoice PDF' })
  async getInvoicePdf(
    @Param('id') id: string,
    @Request() req: any,
    @Res() res: Response,
  ) {
    const doc = await this.financeService.generateInvoicePdf(id, req.user.id);

    // Determine a filename dynamically based on the invoice ID or return a generic one
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Invoice-${id.substr(0, 5)}.pdf"`,
    });

    doc.pipe(res);
    doc.end();
  }

  @Post('invoices/generate-extension')
  @ApiOperation({
    summary: 'Generate an extension (perpanjangan) invoice for an active contract',
  })
  generateExtensionInvoice(
    @Body() dto: GenerateExtensionInvoiceDto,
    @Request() req: any,
  ) {
    return this.financeService.generateExtensionInvoice(dto, req.user.id);
  }

  @Post('invoices/:id/verify')
  @ApiOperation({ summary: 'Mark invoice as paid (owner verification)' })
  verifyInvoice(@Param('id') id: string, @Request() req: any) {
    return this.financeService.verifyInvoice(id, req.user.id);
  }

  @Post('invoices/:id/mark-as-paid')
  @ApiOperation({ summary: 'Quickly mark invoice as paid (records full payment and verifies)' })
  markAsPaid(
    @Param('id') id: string, 
    @Request() req: any,
    @Body('payment_method') paymentMethod?: PaymentMethod
  ) {
    return this.financeService.markAsPaid(id, req.user.id, paymentMethod);
  }

  @Post('invoices/cron/recurring-run')
  @ApiOperation({
    summary: 'Manually trigger recurring rent invoice generation',
  })
  runRecurringInvoiceCron() {
    return this.financeCronService.runRecurringInvoiceGeneration();
  }

  // -- PAYMENTS --

  @Post('payments')
  @ApiOperation({ summary: 'Record a payment for an invoice' })
  createPayment(
    @Body() createPaymentDto: CreatePaymentDto,
    @Request() req: any,
  ) {
    return this.financeService.createPayment(createPaymentDto, req.user.id);
  }

  @Get('payments')
  @ApiOperation({ summary: 'Get payment history for all invoices' })
  findAllPayments(
    @Request() req: any,
    @Query() { page, limit }: PaginationParamsDto,
  ) {
    return this.financeService.findAllPayments(req.user.id, page, limit);
  }

  @Post('payments/:id/proof')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/proofs',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          return cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  @ApiOperation({ summary: 'Upload payment proof' })
  uploadProof(@Param('id') id: string, @UploadedFile() file: any) {
    return this.financeService.uploadPaymentProof(id, file);
  }

  // -- EXPENSES --

  @Post('expenses')
  @ApiOperation({ summary: 'Record a new expense' })
  createExpense(
    @Body() createExpenseDto: CreateExpenseDto,
    @Request() req: any,
  ) {
    return this.financeService.createExpense(createExpenseDto, req.user.id);
  }

  @Get('expenses')
  @ApiOperation({ summary: 'Get all expenses' })
  findAllExpenses(
    @Request() req: any,
    @Query() { page, limit }: PaginationParamsDto,
  ) {
    return this.financeService.findAllExpenses(req.user.id, page, limit);
  }

  @Delete('expenses/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an expense' })
  removeExpense(@Param('id') id: string, @Request() req: any) {
    return this.financeService.removeExpense(id, req.user.id);
  }

  // -- RESIDENT PORTAL --

  @Get('my-invoices')
  @ApiOperation({ summary: 'Get invoices for the logged-in resident' })
  getMyInvoices(@Request() req: any) {
    return this.financeService.findInvoicesForResident(req.user.id);
  }

  @Get('my-invoices/:id/pdf')
  @ApiOperation({ summary: 'Download resident invoice PDF' })
  async getMyInvoicePdf(
    @Param('id') id: string,
    @Request() req: any,
    @Res() res: Response,
  ) {
    const doc = await this.financeService.generateResidentInvoicePdf(
      id,
      req.user.id,
    );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Invoice-${id.substr(0, 5)}.pdf"`,
    });

    doc.pipe(res);
    doc.end();
  }
}
