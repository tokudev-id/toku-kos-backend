import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { FileUploadService } from '../common/services/file-upload.service';
import { Media, MediaType } from './entities/media.entity';

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    private fileUploadService: FileUploadService,
  ) {}

  async uploadFile(
    file: Express.Multer.File,
    type: MediaType,
    ownerId: string,
  ): Promise<Media> {
    const upload = await this.fileUploadService.uploadFile(file, {
      folder: `tokukos/${ownerId}/media`,
      resource_type: 'image',
      tags: ['tokukos', `owner:${ownerId}`, `type:${type}`],
    });

    const media = this.mediaRepository.create({
      owner_id: ownerId,
      url: upload.url,
      public_id: upload.publicId,
      original_name: file.originalname,
      mime_type: file.mimetype,
      file_size: file.size,
      type,
    });

    return this.mediaRepository.save(media);
  }

  async findAll(
    ownerId: string,
    page = 1,
    limit = 20,
    type?: MediaType,
  ): Promise<{ data: Media[]; total: number }> {
    const where: { owner_id: string; type?: MediaType } = { owner_id: ownerId };
    if (type) {
      where.type = type;
    }

    const [data, total] = await this.mediaRepository.findAndCount({
      where,
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total };
  }

  async findByIds(ids: string[], ownerId: string): Promise<Media[]> {
    if (!ids.length) {
      return [];
    }

    return this.mediaRepository.find({
      where: {
        id: In(ids),
        owner_id: ownerId,
      },
      order: { created_at: 'ASC' },
    });
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const media = await this.mediaRepository.findOne({
      where: { id, owner_id: ownerId },
    });
    if (!media) {
      throw new NotFoundException(`Media with ID ${id} not found.`);
    }

    if (media.public_id) {
      await this.fileUploadService.deleteFile(media.public_id);
    }

    await this.mediaRepository.softRemove(media);
  }
}
