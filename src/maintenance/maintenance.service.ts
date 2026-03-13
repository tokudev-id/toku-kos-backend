import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MaintenanceTicket, TicketStatus } from './entities/maintenance-ticket.entity';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { Room } from '../rooms/entities/room.entity';
import { WhatsappService } from '../integrations/whatsapp.service';

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectRepository(MaintenanceTicket)
    private ticketsRepository: Repository<MaintenanceTicket>,
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
    private whatsappService: WhatsappService,
  ) {}

  async createByResident(createTicketDto: CreateTicketDto, residentId: string): Promise<MaintenanceTicket> {
    const room = await this.roomsRepository.findOne({
      where: { id: createTicketDto.room_id },
      relations: ['property', 'property.owner'],
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    const ticket = this.ticketsRepository.create({
      ...createTicketDto,
      resident_id: residentId,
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
        console.error('Failed to send WA notification to owner:', error.message);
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

  async findAllByResident(residentId: string): Promise<MaintenanceTicket[]> {
    return await this.ticketsRepository.find({
      where: { resident_id: residentId },
      relations: ['room', 'property'],
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string, userId: string, role: 'OWNER' | 'RESIDENT'): Promise<MaintenanceTicket> {
    const ticket = await this.ticketsRepository.findOne({
      where: { id },
      relations: ['room', 'property', 'resident'],
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    if (role === 'OWNER' && ticket.owner_id !== userId) {
      throw new ForbiddenException();
    }

    if (role === 'RESIDENT' && ticket.resident_id !== userId) {
      throw new ForbiddenException();
    }

    return ticket;
  }

  async updateByOwner(id: string, updateTicketDto: UpdateTicketDto, ownerId: string): Promise<MaintenanceTicket> {
    const ticket = await this.findOne(id, ownerId, 'OWNER');
    
    Object.assign(ticket, updateTicketDto);
    return await this.ticketsRepository.save(ticket);
  }
}
