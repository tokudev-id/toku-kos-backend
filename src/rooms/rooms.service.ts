import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room, RoomStatus, RoomType } from './entities/room.entity';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { PropertiesService } from '../properties/properties.service';
import { SaasService } from '../saas/saas.service';
import { MediaService } from '../media/media.service';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
    private propertiesService: PropertiesService,
    private saasService: SaasService,
    private mediaService: MediaService,
  ) {}

  async create(createRoomDto: CreateRoomDto, ownerId: string): Promise<Room> {
    const usage = await this.saasService.getUsage(ownerId);
    if (
      usage.plan_room_limit !== null &&
      usage.rooms_used >= usage.plan_room_limit
    ) {
      throw new ForbiddenException(
        `Plan limit reached. You can only create up to ${usage.plan_room_limit} rooms.`,
      );
    }

    await this.propertiesService.findOne(createRoomDto.property_id, ownerId);

    const { image_ids, ...roomPayload } = createRoomDto;
    const room = this.roomsRepository.create(roomPayload);

    if (image_ids) {
      room.images = await this.mediaService.findByIds(image_ids, ownerId);
    }

    return await this.roomsRepository.save(room);
  }

  async findAll(
    ownerId: string,
    page = 1,
    limit = 50,
    search?: string,
    type?: RoomType,
    status?: RoomStatus,
  ): Promise<{ data: Room[]; total: number }> {
    const qb = this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.property', 'property')
      .where('property.owner_id = :ownerId', { ownerId })
      .leftJoinAndSelect('room.property', 'prop')
      .leftJoinAndSelect('room.images', 'images')
      .orderBy('room.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search)
      qb.andWhere('room.room_code ILIKE :query', { query: `%${search}%` });
    if (type) qb.andWhere('room.type = :type', { type });
    if (status) qb.andWhere('room.status = :status', { status });

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  async findAllByProperty(
    propertyId: string,
    ownerId: string,
    page = 1,
    limit = 50,
    search?: string,
    type?: RoomType,
    status?: RoomStatus,
  ): Promise<{ data: Room[]; total: number }> {
    await this.propertiesService.findOne(propertyId, ownerId);

    const qb = this.roomsRepository
      .createQueryBuilder('room')
      .where('room.property_id = :propertyId', { propertyId })
      .leftJoinAndSelect('room.images', 'images')
      .orderBy('room.room_code', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search)
      qb.andWhere('room.room_code ILIKE :query', { query: `%${search}%` });
    if (type) qb.andWhere('room.type = :type', { type });
    if (status) qb.andWhere('room.status = :status', { status });

    const [data, total] = await qb.getManyAndCount();

    return { data, total };
  }

  async findOne(id: string, ownerId: string): Promise<Room> {
    const room = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.property', 'property')
      .leftJoinAndSelect('room.images', 'images')
      .where('room.id = :id AND property.owner_id = :ownerId', { id, ownerId })
      .getOne();
    if (!room) throw new NotFoundException(`Room with ID ${id} not found.`);
    return room;
  }

  async update(
    id: string,
    updateDto: UpdateRoomDto,
    ownerId: string,
  ): Promise<Room> {
    const room = await this.findOne(id, ownerId);

    const { image_ids, ...roomPayload } = updateDto;
    Object.assign(room, roomPayload);

    if (image_ids) {
      room.images = await this.mediaService.findByIds(image_ids, ownerId);
    }

    return await this.roomsRepository.save(room);
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const room = await this.findOne(id, ownerId);
    await this.roomsRepository.softRemove(room);
  }
}
