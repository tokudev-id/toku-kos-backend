/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument */
import { BadRequestException } from '@nestjs/common';
import { FinanceService } from './finance.service';
import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import { InvoiceItemCategory } from './entities/invoice-item.entity';
import { Payment } from './entities/payment.entity';

describe('FinanceService.verifyInvoice', () => {
  const invoicesRepository = {} as any;
  const invoiceItemsRepository = {} as any;
  const paymentsRepository = {} as any;
  const expensesRepository = {} as any;
  const contractsRepository = {} as any;

  let invoiceRepoMock: any;
  let paymentRepoMock: any;
  let contractRepoMock: any;
  let queryRunnerMock: any;
  let dataSourceMock: any;
  let service: FinanceService;

  beforeEach(() => {
    invoiceRepoMock = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    paymentRepoMock = {
      find: jest.fn(),
      save: jest.fn(),
    };

    contractRepoMock = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    queryRunnerMock = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        getRepository: jest.fn((entity: any) => {
          if (entity === Invoice) return invoiceRepoMock;
          if (entity === Payment) return paymentRepoMock;
          return contractRepoMock;
        }),
      },
    };

    dataSourceMock = {
      createQueryRunner: jest.fn(() => queryRunnerMock),
    };

    service = new FinanceService(
      invoicesRepository,
      invoiceItemsRepository,
      paymentsRepository,
      expensesRepository,
      contractsRepository,
      dataSourceMock,
    );
  });

  it('returns early when invoice already paid (idempotent)', async () => {
    const invoice = {
      id: 'inv-1',
      owner_id: 'owner-1',
      contract_id: 'contract-1',
      status: InvoiceStatus.PAID,
      paid_date: new Date('2026-03-01'),
      total_amount: 1000000,
      items: [],
    } as unknown as Invoice;

    invoiceRepoMock.findOne.mockResolvedValue(invoice);
    const expected = { ...invoice } as Invoice;
    jest.spyOn(service, 'findOneInvoice').mockResolvedValue(expected);

    const result = await service.verifyInvoice('inv-1', 'owner-1');

    expect(result).toEqual(expected);
    expect(queryRunnerMock.commitTransaction).toHaveBeenCalledTimes(1);
    expect(invoiceRepoMock.save).not.toHaveBeenCalled();
    expect(contractRepoMock.save).not.toHaveBeenCalled();
  });

  it('throws when total verified payment is below invoice total', async () => {
    const invoice = {
      id: 'inv-2',
      owner_id: 'owner-1',
      contract_id: 'contract-1',
      status: InvoiceStatus.VERIFICATION_PENDING,
      paid_date: null,
      total_amount: 1000000,
      items: [{ category: InvoiceItemCategory.RENT, qty: 1 }],
    } as unknown as Invoice;

    invoiceRepoMock.findOne.mockResolvedValue(invoice);
    paymentRepoMock.find.mockResolvedValue([{ amount: 500000 }]);

    await expect(
      service.verifyInvoice('inv-2', 'owner-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(queryRunnerMock.rollbackTransaction).toHaveBeenCalledTimes(1);
  });

  it('marks invoice paid and extends contract end_date based on RENT qty', async () => {
    const invoice = {
      id: 'inv-3',
      owner_id: 'owner-1',
      contract_id: 'contract-1',
      status: InvoiceStatus.VERIFICATION_PENDING,
      paid_date: null,
      total_amount: 1000000,
      items: [
        { category: InvoiceItemCategory.RENT, qty: 2 },
        { category: InvoiceItemCategory.WATER, qty: 1 },
      ],
    } as unknown as Invoice;

    const contract = {
      id: 'contract-1',
      end_date: new Date('2026-01-31T00:00:00.000Z'),
    } as any;

    invoiceRepoMock.findOne.mockResolvedValue(invoice);
    paymentRepoMock.find.mockResolvedValue([
      { id: 'pay-1', amount: 700000 },
      { id: 'pay-2', amount: 300000 },
    ]);
    contractRepoMock.findOne.mockResolvedValue(contract);
    invoiceRepoMock.save.mockResolvedValue({
      ...invoice,
      status: InvoiceStatus.PAID,
      paid_date: new Date(),
    });
    paymentRepoMock.save.mockResolvedValue([]);
    contractRepoMock.save.mockImplementation((payload: any) => payload);

    const expected = {
      ...invoice,
      status: InvoiceStatus.PAID,
      paid_date: new Date('2026-03-17T00:00:00.000Z'),
    } as Invoice;
    jest.spyOn(service, 'findOneInvoice').mockResolvedValue(expected);

    await service.verifyInvoice('inv-3', 'owner-1');

    expect(invoiceRepoMock.save).toHaveBeenCalled();
    expect(paymentRepoMock.save).toHaveBeenCalled();
    expect(contractRepoMock.save).toHaveBeenCalled();

    const savedContract = contractRepoMock.save.mock.calls[0][0];
    expect(savedContract.end_date.toISOString().slice(0, 10)).toBe(
      '2026-03-31',
    );
    expect(queryRunnerMock.commitTransaction).toHaveBeenCalledTimes(1);
  });
});
