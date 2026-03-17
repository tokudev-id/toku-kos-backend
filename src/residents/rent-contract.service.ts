import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RentContract, ContractStatus } from './entities/rent-contract.entity';
import { Room, RoomStatus } from '../rooms/entities/room.entity';
import { ResidentTenancy } from './entities/resident.entity';
import { CreateContractDto } from './dto/create-contract.dto';

@Injectable()
export class RentContractService {
  constructor(
    @InjectRepository(RentContract)
    private contractRepo: Repository<RentContract>,
    @InjectRepository(Room)
    private roomRepo: Repository<Room>,
    @InjectRepository(ResidentTenancy)
    private tenancyRepo: Repository<ResidentTenancy>,
  ) {}

  async assignRoom(tenancyId: string, ownerId: string, dto: CreateContractDto): Promise<RentContract> {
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
      status: ContractStatus.ACTIVE,
    });

    const savedContract = await this.contractRepo.save(contract);

    // 5. Update room status
    await this.roomRepo.update(dto.room_id, { status: RoomStatus.OCCUPIED });

    return savedContract;
  }

  async getContracts(tenancyId: string, ownerId: string): Promise<RentContract[]> {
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

  async terminateContract(contractId: string, ownerId: string): Promise<RentContract> {
    const contract = await this.contractRepo.findOne({
      where: { id: contractId },
      relations: ['room', 'room.property'],
    });

    if (!contract) {
      throw new NotFoundException(`Contract with ID ${contractId} not found.`);
    }

    // Verify room ownership (since contract is linked to room)
    if (contract.room.property.owner_id !== ownerId) {
      throw new UnauthorizedException('You do not have permission to terminate this contract');
    }

    contract.status = ContractStatus.TERMINATED;
    const savedContract = await this.contractRepo.save(contract);

    // Free the room
    await this.roomRepo.update(contract.room_id, { status: RoomStatus.AVAILABLE });

    return savedContract;
  }
}
