import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaginationParamsDto } from '../common/dto/pagination.dto';

@ApiTags('Finance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  // -- INVOICES --

  @Post('invoices')
  @ApiOperation({ summary: 'Create a new invoice with line items' })
  createInvoice(@Body() createInvoiceDto: CreateInvoiceDto, @Request() req: any) {
    return this.financeService.createInvoice(createInvoiceDto, req.user.id);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'Get all invoices (optional ?status= filter)' })
  findAllInvoices(
    @Request() req: any,
    @Query() { page, limit }: PaginationParamsDto,
    @Query('status') status?: string,
  ) {
    return this.financeService.findAllInvoices(req.user.id, page, limit, status);
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get a single invoice by ID' })
  findOneInvoice(@Param('id') id: string, @Request() req: any) {
    return this.financeService.findOneInvoice(id, req.user.id);
  }

  @Post('invoices/:id/verify')
  @ApiOperation({ summary: 'Mark invoice as paid (owner verification)' })
  verifyInvoice(@Param('id') id: string, @Request() req: any) {
    return this.financeService.verifyInvoice(id, req.user.id);
  }

  // -- PAYMENTS --

  @Post('payments')
  @ApiOperation({ summary: 'Record a payment for an invoice' })
  createPayment(@Body() createPaymentDto: CreatePaymentDto, @Request() req: any) {
    return this.financeService.createPayment(createPaymentDto, req.user.id);
  }

  @Get('payments')
  @ApiOperation({ summary: 'Get payment history for all invoices' })
  findAllPayments(@Request() req: any, @Query() { page, limit }: PaginationParamsDto) {
    return this.financeService.findAllPayments(req.user.id, page, limit);
  }

  // -- EXPENSES --

  @Post('expenses')
  @ApiOperation({ summary: 'Record a new expense' })
  createExpense(@Body() createExpenseDto: CreateExpenseDto, @Request() req: any) {
    return this.financeService.createExpense(createExpenseDto, req.user.id);
  }

  @Get('expenses')
  @ApiOperation({ summary: 'Get all expenses' })
  findAllExpenses(@Request() req: any, @Query() { page, limit }: PaginationParamsDto) {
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
}
