import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FileUploadService } from './file-upload.service';
import { cloudinaryProvider } from '../config/cloudinary.config';

@Module({
  imports: [ConfigModule],
  providers: [cloudinaryProvider, FileUploadService],
  exports: [FileUploadService],
})
export class FileUploadModule {}
