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

  async create(createPropertyDto: CreatePropertyDto, ownerId: string): Promise<Property> {
    const property = this.propertiesRepository.create({
      ...createPropertyDto,
      owner_id: ownerId,
    });
    return await this.propertiesRepository.save(property);
  }

  async findAll(ownerId: string, page = 1, limit = 10): Promise<{ data: Property[], total: number }> {
    const [data, total] = await this.propertiesRepository.findAndCount({
      where: { owner_id: ownerId },
      skip: (page - 1) * limit,
      take: limit,
      order: { created_at: 'DESC' }
    });
    return { data, total };
  }

  async findOne(id: string, ownerId: string): Promise<Property> {
    const property = await this.propertiesRepository.findOne({ where: { id, owner_id: ownerId } });
    if (!property) {
      throw new NotFoundException(`Property with ID ${id} not found.`);
    }
    return property;
  }

  async update(id: string, updateDto: UpdatePropertyDto, ownerId: string): Promise<Property> {
    const property = await this.findOne(id, ownerId);
    Object.assign(property, updateDto);
    return await this.propertiesRepository.save(property);
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const property = await this.findOne(id, ownerId);
    await this.propertiesRepository.remove(property);
  }
}
