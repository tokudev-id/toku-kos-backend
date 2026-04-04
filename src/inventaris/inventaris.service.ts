import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryTemplate } from './entities/inventory-template.entity';
import { RoomInventoryItem } from './entities/room-inventory-item.entity';
import {
  CreateInventoryTemplateDto,
  UpdateInventoryTemplateDto,
  UpdateRoomInventoryItemDto,
} from './dto/inventory.dto';

@Injectable()
export class InventarisService {
  constructor(
    @InjectRepository(InventoryTemplate)
    private templatesRepository: Repository<InventoryTemplate>,
    @InjectRepository(RoomInventoryItem)
    private roomItemsRepository: Repository<RoomInventoryItem>,
  ) {}

  async createTemplate(
    dto: CreateInventoryTemplateDto,
    ownerId: string,
  ): Promise<InventoryTemplate> {
    const template = this.templatesRepository.create({
      ...dto,
      owner_id: ownerId,
    });
    return await this.templatesRepository.save(template);
  }

  async findAllTemplates(ownerId: string): Promise<InventoryTemplate[]> {
    return this.templatesRepository.find({
      where: { owner_id: ownerId },
      order: { created_at: 'DESC' },
    });
  }

  async updateTemplate(
    id: string,
    dto: UpdateInventoryTemplateDto,
    ownerId: string,
  ): Promise<InventoryTemplate> {
    const template = await this.templatesRepository.findOne({
      where: { id, owner_id: ownerId },
    });
    if (!template)
      throw new NotFoundException(`Inventory template ${id} not found.`);
    Object.assign(template, dto);
    return await this.templatesRepository.save(template);
  }

  async removeTemplate(id: string, ownerId: string): Promise<void> {
    const template = await this.templatesRepository.findOne({
      where: { id, owner_id: ownerId },
    });
    if (!template)
      throw new NotFoundException(`Inventory template ${id} not found.`);
    await this.templatesRepository.softRemove(template);
  }

  async getRoomInventory(roomId: string): Promise<RoomInventoryItem[]> {
    return this.roomItemsRepository.find({
      where: { room_id: roomId },
      order: { created_at: 'DESC' },
    });
  }

  async updateRoomInventoryItem(
    itemId: string,
    dto: UpdateRoomInventoryItemDto,
  ): Promise<RoomInventoryItem> {
    const item = await this.roomItemsRepository.findOne({
      where: { id: itemId },
    });
    if (!item)
      throw new NotFoundException(`Room inventory item ${itemId} not found.`);
    Object.assign(item, dto);
    return await this.roomItemsRepository.save(item);
  }
}
