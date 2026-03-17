import { IsEnum, IsOptional } from 'class-validator';
import { MediaType } from '../entities/media.entity';

export class CreateMediaDto {
  @IsEnum(MediaType)
  @IsOptional()
  type?: MediaType;
}
