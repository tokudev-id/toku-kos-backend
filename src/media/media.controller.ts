import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Request,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaginationParamsDto } from '../common/dto/pagination.dto';
import { MediaType } from './entities/media.entity';
import { MediaService } from './media.service';

@ApiTags('Media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  private getOwnerId(req: { user?: { id?: string } }): string {
    return req.user?.id ?? '';
  }

  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload owner media to Cloudinary' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype?.startsWith('image/')) {
          cb(new BadRequestException('Only image files are allowed'), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Request() req: { user?: { id?: string } },
    @Query('type') type?: MediaType,
  ) {
    return this.mediaService.uploadFile(
      file,
      type ?? MediaType.GENERAL,
      this.getOwnerId(req),
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get owner media library' })
  findAll(
    @Request() req: { user?: { id?: string } },
    @Query() { page, limit }: PaginationParamsDto,
    @Query('type') type?: MediaType,
  ) {
    return this.mediaService.findAll(this.getOwnerId(req), page, limit, type);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete media item' })
  remove(@Param('id') id: string, @Request() req: { user?: { id?: string } }) {
    return this.mediaService.remove(id, this.getOwnerId(req));
  }
}
