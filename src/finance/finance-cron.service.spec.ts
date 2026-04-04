/* eslint-disable @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument */
import { FinanceCronService } from './finance-cron.service';
import { ContractStatus } from '../residents/entities/rent-contract.entity';

describe('FinanceCronService.runRecurringInvoiceGeneration', () => {
  let invoicesRepository: any;
  let invoiceItemsRepository: any;
  let contractsRepository: any;
  let ownerSettingsRepository: any;
  let whatsappService: any;
  let service: FinanceCronService;

  beforeEach(() => {
    invoicesRepository = {
      find: jest.fn(),
      exist: jest.fn(),
      save: jest.fn(),
      create: jest.fn((payload: any) => payload),
    };

    invoiceItemsRepository = {
      save: jest.fn(),
      create: jest.fn((payload: any) => payload),
    };

    contractsRepository = {
      find: jest.fn(),
    };

    ownerSettingsRepository = {
      findOne: jest.fn(),
    };

    whatsappService = {
      sendTextMessage: jest.fn(),
    };

    service = new FinanceCronService(
      invoicesRepository,
      invoiceItemsRepository,
      contractsRepository,
      ownerSettingsRepository,
      whatsappService,
    );
  });

  it('creates recurring invoice for active contract in 7-day buffer when period is absent', async () => {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 5);

    contractsRepository.find.mockResolvedValue([
      {
        id: 'contract-1',
        status: ContractStatus.ACTIVE,
        end_date: endDate,
        agreed_price_per_month: 1200000,
        room: { room_code: 'A-01' },
        resident: { owner_id: 'owner-1', profile: { full_name: 'Resident A' } },
      },
    ]);

    invoicesRepository.exist.mockResolvedValue(false);
    invoicesRepository.save.mockResolvedValue({
      id: 'invoice-1',
      invoice_number: 'INV-202601-1234',
    });

    const summary = await service.runRecurringInvoiceGeneration();

    expect(summary).toEqual({ created: 1, skipped: 0, failed: 0 });
    expect(invoicesRepository.save).toHaveBeenCalledTimes(1);
    expect(invoiceItemsRepository.save).toHaveBeenCalledTimes(1);
  });

  it('skips invoice generation when same contract+period invoice already exists', async () => {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 3);

    contractsRepository.find.mockResolvedValue([
      {
        id: 'contract-2',
        status: ContractStatus.ACTIVE,
        end_date: endDate,
        agreed_price_per_month: 900000,
        room: { room_code: 'B-02' },
        resident: { owner_id: 'owner-1', profile: { full_name: 'Resident B' } },
      },
    ]);

    invoicesRepository.exist.mockResolvedValue(true);

    const summary = await service.runRecurringInvoiceGeneration();

    expect(summary).toEqual({ created: 0, skipped: 1, failed: 0 });
    expect(invoicesRepository.save).not.toHaveBeenCalled();
    expect(invoiceItemsRepository.save).not.toHaveBeenCalled();
  });
});
