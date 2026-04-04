import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ResidentTenancy, ResidentStatus } from './entities/resident.entity';
import { RentContract, ContractStatus } from './entities/rent-contract.entity';
import { Room, RoomStatus } from '../rooms/entities/room.entity';
import { CreateResidentDto } from './dto/create-resident.dto';
import { UpdateTenancyDto } from './dto/update-resident.dto';
import { WhatsappService } from '../integrations/whatsapp.service';
import { ResidentProfileService } from './resident-profile.service';

@Injectable()
export class ResidentTenancyService {
  constructor(
    @InjectRepository(ResidentTenancy)
    private residentsRepository: Repository<ResidentTenancy>,
    @InjectRepository(RentContract)
    private contractsRepository: Repository<RentContract>,
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
    private profileService: ResidentProfileService,
    private whatsappService: WhatsappService,
  ) {}

  async create(
    createResidentDto: CreateResidentDto,
    ownerId: string,
  ): Promise<ResidentTenancy> {
    const profile = await this.profileService.findOrCreate(
      createResidentDto.email,
      createResidentDto,
    );

    const existing = await this.residentsRepository.findOne({
      where: {
        owner_id: ownerId,
        profile_id: profile.id,
        deleted_at: IsNull(),
      },
    });

    if (existing) {
      throw new ConflictException('Resident already exists for this owner');
    }

    const resident = this.residentsRepository.create({
      owner_id: ownerId,
      profile_id: profile.id,
      notes: createResidentDto.notes,
      emergency_contact: createResidentDto.emergency_contact,
      check_in_date: createResidentDto.check_in_date
        ? new Date(createResidentDto.check_in_date)
        : undefined,
    });
    const savedResident = await this.residentsRepository.save(resident);

    if (profile.phone_number) {
      try {
        await this.whatsappService.sendTemplateMessage(
          profile.phone_number,
          'welcome_resident',
          [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: profile.full_name },
                { type: 'text', text: 'TokuKos Management' },
              ],
            },
          ],
        );
      } catch (error) {
        console.error('Failed to send welcome WA:', error.message);
      }
    }

    return savedResident;
  }

  async findAll(
    ownerId: string,
    page = 1,
    limit = 50,
    search?: string,
  ): Promise<{ data: ResidentTenancy[]; total: number }> {
    const query = this.residentsRepository
      .createQueryBuilder('resident')
      .leftJoinAndSelect('resident.profile', 'profile')
      .leftJoinAndMapOne(
        'resident.room',
        RentContract,
        'active_contract',
        'active_contract.tenancy_id = resident.id AND active_contract.status = :activeStatus',
        { activeStatus: ContractStatus.ACTIVE },
      )
      .leftJoinAndMapOne(
        'resident.room',
        Room,
        'room',
        'room.id = active_contract.room_id',
      )
      .leftJoinAndMapOne('room.property', 'room.property', 'property')
      .where('resident.owner_id = :ownerId', { ownerId });

    if (search) {
      query.andWhere(
        '(profile.full_name ILIKE :search OR profile.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const [data, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy('resident.created_at', 'DESC')
      .getManyAndCount();

    return { data, total };
  }

  async findOne(id: string, ownerId: string): Promise<ResidentTenancy> {
    const resident = await this.residentsRepository.findOne({
      where: { id, owner_id: ownerId },
      relations: [
        'profile',
        'history',
        'history.room',
        'history.room.property',
      ],
    });
    if (!resident) {
      throw new NotFoundException(`Resident with ID ${id} not found.`);
    }
    return resident;
  }

  async update(
    id: string,
    updateDto: UpdateTenancyDto,
    ownerId: string,
  ): Promise<ResidentTenancy> {
    const resident = await this.findOne(id, ownerId);
    Object.assign(resident, {
      ...updateDto,
    });
    return await this.residentsRepository.save(resident);
  }

  async uploadKtpForMyProfile(profileId: string, file: any) {
    return this.profileService.uploadKtp(profileId, file);
  }

  async checkout(id: string, ownerId: string): Promise<ResidentTenancy> {
    const resident = await this.findOne(id, ownerId);
    resident.status = ResidentStatus.CHECKOUT;

    const contract = await this.contractsRepository.findOne({
      where: { tenancy_id: id, status: ContractStatus.ACTIVE },
    });

    if (contract) {
      contract.status = ContractStatus.COMPLETED;
      await this.contractsRepository.save(contract);

      await this.roomsRepository.update(contract.room_id, {
        status: RoomStatus.AVAILABLE,
      });
    }

    return await this.residentsRepository.save(resident);
  }

  async updatePassword(profileId: string, password: string): Promise<void> {
    await this.profileService.updatePassword(profileId, password);
  }

  async getMyProfile(profileId: string): Promise<any> {
    const profile = await this.profileService.findById(profileId);

    const tenancy = await this.residentsRepository.findOne({
      where: { profile_id: profileId, deleted_at: IsNull() },
      relations: ['history', 'history.room', 'history.room.property'],
      order: { created_at: 'DESC' },
    });

    if (!tenancy && !profile)
      throw new NotFoundException('Resident profile not found.');

    const resolvedProfile = profile || tenancy?.profile;

    return {
      ...resolvedProfile,
      emergency_contact: tenancy?.emergency_contact,
      check_in_date: tenancy?.check_in_date,
      notes: tenancy?.notes,
      status: tenancy?.status,
      history: tenancy?.history || [],
    };
  }
}

export { ResidentTenancyService as ResidentsService };
