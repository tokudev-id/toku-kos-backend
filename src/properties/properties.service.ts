import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Property } from './entities/property.entity';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

@Injectable()
export class PropertiesService {
  constructor(
    @InjectRepository(Property)
    private propertiesRepository: Repository<Property>,
  ) {}

  private normalizeProperty(property: Property): Property {
    return {
      ...property,
      description: property.description ?? property.notes ?? undefined,
    };
  }

  async create(
    createPropertyDto: CreatePropertyDto,
    ownerId: string,
  ): Promise<Property> {
    const { description, ...rest } = createPropertyDto;
    const property = this.propertiesRepository.create({
      ...rest,
      notes: rest.notes ?? description,
      description: description ?? rest.notes,
      owner_id: ownerId,
    });
    const saved = await this.propertiesRepository.save(property);
    return this.normalizeProperty(saved);
  }

  async findAll(
    ownerId: string,
    page = 1,
    limit = 10,
    search?: string,
  ): Promise<{ data: Property[]; total: number }> {
    const qb = this.propertiesRepository
      .createQueryBuilder('property')
      .where('property.owner_id = :ownerId', { ownerId })
      .loadRelationCountAndMap('property.total_rooms', 'property.rooms')
      .loadRelationCountAndMap(
        'property.available_rooms',
        'property.rooms',
        'room',
        (queryBuilder) =>
          queryBuilder.where('room.status = :status', { status: 'AVAILABLE' }),
      )
      .orderBy('property.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      qb.andWhere(
        '(property.name ILIKE :query OR property.address ILIKE :query OR property.city ILIKE :query)',
        { query: `%${search}%` },
      );
    }

    const [data, total] = await qb.getManyAndCount();

    return {
      data: data.map((property) => this.normalizeProperty(property)),
      total,
    };
  }

  async findOne(id: string, ownerId: string): Promise<Property> {
    const property = await this.propertiesRepository
      .createQueryBuilder('property')
      .where('property.id = :id', { id })
      .andWhere('property.owner_id = :ownerId', { ownerId })
      .loadRelationCountAndMap('property.total_rooms', 'property.rooms')
      .loadRelationCountAndMap(
        'property.available_rooms',
        'property.rooms',
        'room',
        (queryBuilder) =>
          queryBuilder.where('room.status = :status', { status: 'AVAILABLE' }),
      )
      .getOne();

    if (!property) {
      throw new NotFoundException(`Property with ID ${id} not found.`);
    }
    return this.normalizeProperty(property);
  }

  async update(
    id: string,
    updateDto: UpdatePropertyDto,
    ownerId: string,
  ): Promise<Property> {
    const property = await this.findOne(id, ownerId);
    const { description, ...rest } = updateDto;

    Object.assign(property, rest);
    if (description !== undefined) {
      property.description = description;
      if (rest.notes === undefined) {
        property.notes = description;
      }
    }
    if (rest.notes !== undefined && description === undefined) {
      property.description = rest.notes;
    }

    const saved = await this.propertiesRepository.save(property);
    return this.normalizeProperty(saved);
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const property = await this.findOne(id, ownerId);
    await this.propertiesRepository.softRemove(property);
  }
}
