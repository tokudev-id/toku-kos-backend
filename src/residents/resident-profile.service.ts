import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { ResidentProfile } from './entities/resident-profile.entity';
import { CreateResidentDto } from './dto/create-resident.dto';
import { UpdateProfileDto } from './dto/update-resident.dto';
import { FileUploadService } from '../common/services/file-upload.service';

@Injectable()
export class ResidentProfileService {
  constructor(
    @InjectRepository(ResidentProfile)
    private readonly profileRepository: Repository<ResidentProfile>,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async findOrCreate(
    email: string | undefined,
    data: Partial<CreateResidentDto>,
  ): Promise<ResidentProfile> {
    if (!email) {
      throw new ConflictException(
        'Email is required to create resident profile',
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.profileRepository.findOne({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return existing;
    }

    const profile = this.profileRepository.create({
      email: normalizedEmail,
      full_name: data.full_name,
      phone_number: data.phone_number,
      identity_card_url: data.identity_card_url,
    });

    return this.profileRepository.save(profile);
  }

  async findByEmail(email: string): Promise<ResidentProfile | null> {
    return this.profileRepository.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findById(profileId: string): Promise<ResidentProfile | null> {
    return this.profileRepository.findOne({ where: { id: profileId } });
  }

  async findByEmailWithPassword(
    email: string,
  ): Promise<ResidentProfile | null> {
    return this.profileRepository
      .createQueryBuilder('profile')
      .addSelect('profile.password_hash')
      .where('profile.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  async updateProfile(
    profileId: string,
    dto: UpdateProfileDto,
  ): Promise<ResidentProfile> {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
    });
    if (!profile) throw new NotFoundException('Resident profile not found');

    Object.assign(profile, dto);
    return this.profileRepository.save(profile);
  }

  async updatePassword(profileId: string, password: string): Promise<void> {
    const salt = await bcrypt.genSalt();
    const password_hash = await bcrypt.hash(password, salt);
    await this.profileRepository.update(profileId, { password_hash });
  }

  async uploadKtp(profileId: string, file: any): Promise<ResidentProfile> {
    const profile = await this.profileRepository.findOne({
      where: { id: profileId },
    });
    if (!profile) throw new NotFoundException('Resident profile not found');

    if (file) {
      const uploadResult = await this.fileUploadService.uploadFile(file, {
        folder: 'toku-kos/residents/ktp',
        resource_type: 'image',
        tags: ['ktp', profile.id],
      });
      profile.identity_card_url = uploadResult.url;
    }

    return this.profileRepository.save(profile);
  }
}
