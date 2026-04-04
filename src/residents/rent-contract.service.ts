import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RentContract, ContractStatus } from './entities/rent-contract.entity';
import { Room, RoomStatus } from '../rooms/entities/room.entity';
import { ResidentTenancy } from './entities/resident.entity';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { FinanceService } from '../finance/finance.service';
import { InvoiceItemCategory } from '../finance/entities/invoice-item.entity';

@Injectable()
export class RentContractService {
  constructor(
    @InjectRepository(RentContract)
    private contractRepo: Repository<RentContract>,
    @InjectRepository(Room)
    private roomRepo: Repository<Room>,
    @InjectRepository(ResidentTenancy)
    private tenancyRepo: Repository<ResidentTenancy>,
    private financeService: FinanceService,
  ) {}

  async assignRoom(
    tenancyId: string,
    ownerId: string,
    dto: CreateContractDto,
  ): Promise<RentContract> {
    // 1. Verify tenancy belongs to owner
    const tenancy = await this.tenancyRepo.findOne({
      where: { id: tenancyId, owner_id: ownerId },
    });
    if (!tenancy) {
      throw new NotFoundException(`Resident with ID ${tenancyId} not found.`);
    }

    // 2. Verify no active contract already
    const hasActive = await this.contractRepo.findOne({
      where: { tenancy_id: tenancyId, status: ContractStatus.ACTIVE },
    });
    if (hasActive) {
      throw new ConflictException('Resident already has an active contract');
    }

    // 3. Verify room is available
    const room = await this.roomRepo.findOne({
      where: { id: dto.room_id },
      relations: ['property'],
    });
    if (!room || room.property.owner_id !== ownerId) {
      throw new NotFoundException(`Room with ID ${dto.room_id} not found.`);
    }
    if (room.status !== RoomStatus.AVAILABLE) {
      throw new ConflictException('Room is not available');
    }

    // 4. Create contract
    const contract = this.contractRepo.create({
      tenancy_id: tenancyId,
      room_id: dto.room_id,
      start_date: new Date(dto.start_date),
      end_date: new Date(dto.end_date),
      agreed_price_per_month: dto.agreed_price_per_month,
      billing_cycle_months: dto.billing_cycle_months || 1,
      deposit_amount: dto.deposit_amount ?? (Number(room.deposit) || 0),
      status: ContractStatus.ACTIVE,
    });

    const savedContract = await this.contractRepo.save(contract);

    // 5. Update room status
    await this.roomRepo.update(dto.room_id, { status: RoomStatus.OCCUPIED });

    // 6. Generate first invoice
    try {
      const startDate = new Date(dto.start_date);
      const period = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`;
      const cycle = Number(savedContract.billing_cycle_months) || 1;
      const deposit = Number(savedContract.deposit_amount) || 0;

      const items = [
        {
          name: cycle === 1 
            ? `Sewa Kamar ${room.room_code} (Bulan Pertama)`
            : `Sewa Kamar ${room.room_code} (${cycle} Bulan)`,
          qty: cycle,
          unit_price: dto.agreed_price_per_month,
          category: InvoiceItemCategory.RENT,
        },
      ];

      if (deposit > 0) {
        items.push({
          name: `Deposit Kamar ${room.room_code}`,
          qty: 1,
          unit_price: deposit,
          category: InvoiceItemCategory.DEPOSIT,
        });
      }

      await this.financeService.createInvoice(
        {
          contract_id: savedContract.id,
          period,
          due_date: dto.start_date, // Due on start date
          items,
          discount: 0,
        },
        ownerId,
      );
    } catch (error) {
      // We don't want to fail the whole assignment if invoice generation fails,
      // but we should log it.
      console.error(
        `Failed to generate first invoice for contract ${savedContract.id}:`,
        error,
      );
    }

    return savedContract;
  }

  async getContracts(
    tenancyId: string,
    ownerId: string,
  ): Promise<RentContract[]> {
    // Verify ownership via tenant
    const tenancy = await this.tenancyRepo.findOne({
      where: { id: tenancyId, owner_id: ownerId },
    });
    if (!tenancy) {
      throw new NotFoundException(`Resident with ID ${tenancyId} not found.`);
    }

    return this.contractRepo.find({
      where: { tenancy_id: tenancyId },
      relations: ['room', 'room.property'],
      order: { created_at: 'DESC' },
    });
  }

  async terminateContract(
    contractId: string,
    ownerId: string,
  ): Promise<RentContract> {
    const contract = await this.contractRepo.findOne({
      where: { id: contractId },
      relations: ['room', 'room.property'],
    });

    if (!contract) {
      throw new NotFoundException(`Contract with ID ${contractId} not found.`);
    }

    // Verify room ownership (since contract is linked to room)
    if (contract.room.property.owner_id !== ownerId) {
      throw new UnauthorizedException(
        'You do not have permission to terminate this contract',
      );
    }

    contract.status = ContractStatus.TERMINATED;
    const savedContract = await this.contractRepo.save(contract);

    // Free the room
    await this.roomRepo.update(contract.room_id, {
      status: RoomStatus.AVAILABLE,
    });

    return savedContract;
  }

  async updateContract(
    tenancyId: string,
    contractId: string,
    ownerId: string,
    dto: UpdateContractDto,
  ): Promise<RentContract> {
    const contract = await this.contractRepo.findOne({
      where: { id: contractId, tenancy_id: tenancyId },
      relations: ['room', 'room.property'],
    });

    if (!contract) {
      throw new NotFoundException(`Contract with ID ${contractId} not found.`);
    }

    if (contract.room.property.owner_id !== ownerId) {
      throw new UnauthorizedException(
        'You do not have permission to update this contract.',
      );
    }

    const newStartDate = dto.start_date
      ? new Date(dto.start_date)
      : contract.start_date;
    const newEndDate = dto.end_date
      ? new Date(dto.end_date)
      : contract.end_date;

    if (newEndDate <= newStartDate) {
      throw new BadRequestException('end_date must be after start_date.');
    }

    if (dto.end_date) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const normalizedEndDate = new Date(dto.end_date);
      normalizedEndDate.setHours(0, 0, 0, 0);
      if (normalizedEndDate < today && !dto.force) {
        throw new BadRequestException(
          'Moving end_date to before today requires force=true to confirm the backward adjustment.',
        );
      }
    }

    if (dto.start_date) contract.start_date = new Date(dto.start_date);
    if (dto.end_date) contract.end_date = new Date(dto.end_date);
    if (dto.agreed_price_per_month !== undefined) {
      contract.agreed_price_per_month = dto.agreed_price_per_month;
    }
    if (dto.billing_cycle_months !== undefined) {
      contract.billing_cycle_months = dto.billing_cycle_months;
    }

    return this.contractRepo.save(contract);
  }
}
