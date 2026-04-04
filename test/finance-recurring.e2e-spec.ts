import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { FinanceController } from '../src/finance/finance.controller';
import { FinanceService } from '../src/finance/finance.service';
import { FinanceCronService } from '../src/finance/finance-cron.service';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';

describe('Finance recurring trigger (e2e)', () => {
  let app: INestApplication;

  const financeServiceMock = {
    createInvoice: jest.fn(),
    exportInvoices: jest.fn(),
    findAllInvoices: jest.fn(),
    findOneInvoice: jest.fn(),
    generateInvoicePdf: jest.fn(),
    verifyInvoice: jest.fn(),
    createPayment: jest.fn(),
    findAllPayments: jest.fn(),
    uploadPaymentProof: jest.fn(),
    createExpense: jest.fn(),
    findAllExpenses: jest.fn(),
    removeExpense: jest.fn(),
    findInvoicesForResident: jest.fn(),
    generateResidentInvoicePdf: jest.fn(),
  };

  const financeCronServiceMock = {
    runRecurringInvoiceGeneration: jest.fn().mockResolvedValue({
      created: 2,
      skipped: 4,
      failed: 0,
    }),
  };

  beforeAll(async () => {
    const moduleBuilder = Test.createTestingModule({
      controllers: [FinanceController],
      providers: [
        { provide: FinanceService, useValue: financeServiceMock },
        { provide: FinanceCronService, useValue: financeCronServiceMock },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: () => true,
      });

    const moduleFixture: TestingModule = await moduleBuilder.compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /finance/invoices/cron/recurring-run returns summary', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];

    const response = await request(server)
      .post('/finance/invoices/cron/recurring-run')
      .expect(201);

    expect(response.body).toEqual({ created: 2, skipped: 4, failed: 0 });
    expect(
      financeCronServiceMock.runRecurringInvoiceGeneration,
    ).toHaveBeenCalledTimes(1);
  });
});
