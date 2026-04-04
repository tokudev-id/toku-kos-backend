import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import {
  MaintenanceTicket,
  TicketStatus,
} from './entities/maintenance-ticket.entity';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { Room } from '../rooms/entities/room.entity';
import { WhatsappService } from '../integrations/whatsapp.service';
import {
  ResidentTenancy,
  ResidentStatus,
} from '../residents/entities/resident.entity';

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectRepository(MaintenanceTicket)
    private ticketsRepository: Repository<MaintenanceTicket>,
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
    @InjectRepository(ResidentTenancy)
    private tenanciesRepository: Repository<ResidentTenancy>,
    private whatsappService: WhatsappService,
  ) {}

  async createByResident(
    createTicketDto: CreateTicketDto,
    residentProfileId: string,
  ): Promise<MaintenanceTicket> {
    const room = await this.roomsRepository.findOne({
      where: { id: createTicketDto.room_id },
      relations: ['property', 'property.owner'],
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    const tenancy = await this.tenanciesRepository.findOne({
      where: {
        profile_id: residentProfileId,
        owner_id: room.property.owner_id,
        status: ResidentStatus.ACTIVE,
        deleted_at: IsNull(),
      },
    });

    if (!tenancy) {
      throw new ForbiddenException(
        'Resident tenancy not found for this room owner',
      );
    }

    const ticket = this.ticketsRepository.create({
      ...createTicketDto,
      resident_id: tenancy.id,
      room_id: room.id,
      property_id: room.property_id,
      owner_id: room.property.owner_id,
    });

    const savedTicket = await this.ticketsRepository.save(ticket);

    // Notify Owner via WhatsApp
    if (room.property.owner?.phone_number) {
      try {
        await this.whatsappService.sendTemplateMessage(
          room.property.owner.phone_number,
          'new_maintenance_ticket',
          [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: room.property.name },
                { type: 'text', text: room.room_code },
                { type: 'text', text: savedTicket.title },
              ],
            },
          ],
        );
      } catch (error) {
        console.error(
          'Failed to send WA notification to owner:',
          error.message,
        );
      }
    }

    return savedTicket;
  }

  async findAllByOwner(ownerId: string): Promise<MaintenanceTicket[]> {
    return await this.ticketsRepository.find({
      where: { owner_id: ownerId },
      relations: ['room', 'property', 'resident'],
      order: { created_at: 'DESC' },
    });
  }

  async findAllByResident(
    residentProfileId: string,
  ): Promise<MaintenanceTicket[]> {
    const tenancies = await this.tenanciesRepository.find({
      where: { profile_id: residentProfileId, deleted_at: IsNull() },
      select: ['id'],
    });
    const tenancyIds = tenancies.map((t) => t.id);
    if (tenancyIds.length === 0) return [];

    return await this.ticketsRepository.find({
      where: { resident_id: In(tenancyIds) },
      relations: ['room', 'property'],
      order: { created_at: 'DESC' },
    });
  }

  async findOne(
    id: string,
    userId: string,
    role: 'OWNER' | 'RESIDENT',
  ): Promise<MaintenanceTicket> {
    const ticket = await this.ticketsRepository.findOne({
      where: { id },
      relations: ['room', 'property', 'resident'],
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    const normalizedRole = role.toUpperCase();

    if (normalizedRole === 'OWNER' && ticket.owner_id !== userId) {
      throw new ForbiddenException();
    }

    if (normalizedRole === 'RESIDENT') {
      const tenancy = await this.tenanciesRepository.findOne({
        where: { id: ticket.resident_id },
      });
      if (!tenancy || tenancy.profile_id !== userId) {
        throw new ForbiddenException();
      }
    }

    return ticket;
  }

  async updateByOwner(
    id: string,
    updateTicketDto: UpdateTicketDto,
    ownerId: string,
  ): Promise<MaintenanceTicket> {
    const ticket = await this.findOne(id, ownerId, 'OWNER');

    Object.assign(ticket, updateTicketDto);
    return await this.ticketsRepository.save(ticket);
  }
}
