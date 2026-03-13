import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './entities/room.entity';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { PropertiesService } from '../properties/properties.service';
import { SaasService } from '../saas/saas.service';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
    private propertiesService: PropertiesService,
    private saasService: SaasService,
  ) {}

  async create(createRoomDto: CreateRoomDto, ownerId: string): Promise<Room> {
    const usage = await this.saasService.getUsage(ownerId);
    if (usage.plan_room_limit !== null && usage.rooms_used >= usage.plan_room_limit) {
      throw new ForbiddenException(`Plan limit reached. You can only create up to ${usage.plan_room_limit} rooms.`);
    }

    await this.propertiesService.findOne(createRoomDto.property_id, ownerId);
    const room = this.roomsRepository.create(createRoomDto);
    return await this.roomsRepository.save(room);
  }

  async findAll(ownerId: string, page = 1, limit = 50): Promise<{ data: Room[], total: number }> {
    const [data, total] = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.property', 'property')
      .where('property.owner_id = :ownerId', { ownerId })
      .leftJoinAndSelect('room.property', 'prop')
      .orderBy('room.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total };
  }

  async findAllByProperty(propertyId: string, ownerId: string, page = 1, limit = 50): Promise<{ data: Room[], total: number }> {
    await this.propertiesService.findOne(propertyId, ownerId);
    const [data, total] = await this.roomsRepository.findAndCount({
      where: { property_id: propertyId },
      skip: (page - 1) * limit,
      take: limit,
      order: { room_code: 'ASC' }
    });
    return { data, total };
  }

  async findOne(id: string, ownerId: string): Promise<Room> {
    const room = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.property', 'property')
      .where('room.id = :id AND property.owner_id = :ownerId', { id, ownerId })
      .getOne();
    if (!room) throw new NotFoundException(`Room with ID ${id} not found.`);
    return room;
  }

  async update(id: string, updateDto: UpdateRoomDto, ownerId: string): Promise<Room> {
    const room = await this.findOne(id, ownerId);
    Object.assign(room, updateDto);
    return await this.roomsRepository.save(room);
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const room = await this.findOne(id, ownerId);
    await this.roomsRepository.remove(room);
  }
}
