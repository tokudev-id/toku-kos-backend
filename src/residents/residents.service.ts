import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Resident, ResidentStatus } from './entities/resident.entity';
import { CreateResidentDto } from './dto/create-resident.dto';
import { UpdateResidentDto } from './dto/update-resident.dto';
import { FileUploadService } from '../common/services/file-upload.service';
import * as bcrypt from 'bcrypt';
import { WhatsappService } from '../integrations/whatsapp.service';

@Injectable()
export class ResidentsService {
  constructor(
    @InjectRepository(Resident)
    private residentsRepository: Repository<Resident>,
    private fileUploadService: FileUploadService,
    private whatsappService: WhatsappService,
  ) {}

  async create(createResidentDto: CreateResidentDto, ownerId: string): Promise<Resident> {
    const resident = this.residentsRepository.create({
      ...createResidentDto,
      owner_id: ownerId,
      check_in_date: createResidentDto.check_in_date ? new Date(createResidentDto.check_in_date) : undefined,
    });
    const savedResident = await this.residentsRepository.save(resident);

    if (savedResident.phone_number) {
      try {
        await this.whatsappService.sendTemplateMessage(
          savedResident.phone_number,
          'welcome_resident',
          [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: savedResident.full_name },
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

  async findAll(ownerId: string, page = 1, limit = 50): Promise<{ data: Resident[], total: number }> {
    const [data, total] = await this.residentsRepository.findAndCount({
      where: { owner_id: ownerId },
      skip: (page - 1) * limit,
      take: limit,
      order: { created_at: 'DESC' }
    });
    return { data, total };
  }

  async findOne(id: string, ownerId: string): Promise<Resident> {
    const resident = await this.residentsRepository.findOne({ where: { id, owner_id: ownerId } });
    if (!resident) {
      throw new NotFoundException(`Resident with ID ${id} not found.`);
    }
    return resident;
  }

  async update(id: string, updateDto: UpdateResidentDto, ownerId: string): Promise<Resident> {
    const resident = await this.findOne(id, ownerId);
    Object.assign(resident, {
      ...updateDto,
      check_in_date: updateDto.check_in_date ? new Date(updateDto.check_in_date) : resident.check_in_date,
    });
    return await this.residentsRepository.save(resident);
  }

  async uploadKtp(id: string, file: any, ownerId: string): Promise<Resident> {
    const resident = await this.findOne(id, ownerId);
    if (file) {
      const uploadResult = await this.fileUploadService.uploadFile(file, {
        folder: 'toku-kos/residents/ktp',
        resource_type: 'image',
        tags: ['ktp', resident.id],
      });
      resident.identity_card_url = uploadResult.url;
    }
    return await this.residentsRepository.save(resident);
  }

  async checkout(id: string, ownerId: string): Promise<Resident> {
    const resident = await this.findOne(id, ownerId);
    resident.status = ResidentStatus.CHECKOUT;
    return await this.residentsRepository.save(resident);
  }

  async updatePassword(id: string, password: string): Promise<void> {
    const salt = await bcrypt.genSalt();
    const password_hash = await bcrypt.hash(password, salt);
    await this.residentsRepository.update(id, { password_hash });
  }

  async getMyProfile(residentId: string): Promise<Resident> {
    const resident = await this.residentsRepository.findOne({ where: { id: residentId } });
    if (!resident) throw new NotFoundException('Resident profile not found.');
    return resident;
  }
}
