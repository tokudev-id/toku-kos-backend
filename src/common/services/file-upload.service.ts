import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import * as streamifier from 'streamifier';

export interface UploadOptions {
  folder: string;
  resource_type?: 'auto' | 'image' | 'video' | 'raw';
  public_id?: string;
  tags?: string[];
}

export interface UploadResult {
  url: string;
  publicId: string;
  folder: string;
}

@Injectable()
export class FileUploadService {
  private cloudinary: any;

  constructor(
    @Inject('CLOUDINARY')
    cloudinaryInstance: any,
  ) {
    this.cloudinary = cloudinaryInstance;
  }

  async uploadFile(
    file: Express.Multer.File,
    options: UploadOptions,
  ): Promise<UploadResult> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    return new Promise((resolve, reject) => {
      const uploadStream = this.cloudinary.uploader.upload_stream(
        {
          folder: options.folder,
          resource_type: options.resource_type || 'auto',
          public_id: options.public_id,
          tags: options.tags || [],
          overwrite: !!options.public_id,
        },
        (error: any, result: any) => {
          if (error) {
            reject(new BadRequestException(`Upload failed: ${error.message}`));
          } else if (result) {
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              folder: options.folder,
            });
          } else {
            reject(
              new BadRequestException('Upload failed: No result returned'),
            );
          }
        },
      );

      streamifier.createReadStream(file.buffer).pipe(uploadStream);
    });
  }

  async deleteFile(publicId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.cloudinary.uploader.destroy(publicId, (error: any, result: any) => {
        if (error) {
          reject(new BadRequestException(`Delete failed: ${error.message}`));
        } else {
          resolve();
        }
      });
    });
  }

  async getFileInfo(publicId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      this.cloudinary.api.resource(publicId, (error: any, result: any) => {
        if (error) {
          reject(new BadRequestException(`Get info failed: ${error.message}`));
        } else {
          resolve(result);
        }
      });
    });
  }
}
