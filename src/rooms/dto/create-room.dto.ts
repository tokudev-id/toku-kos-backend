import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsArray,
  IsBoolean,
  IsUUID,
  Min,
} from 'class-validator';
import { RoomType, RoomStatus } from '../entities/room.entity';

export class CreateRoomDto {
  @IsUUID()
  @IsNotEmpty()
  property_id: string;

  @IsString()
  @IsNotEmpty()
  room_code: string;

  @IsEnum(RoomType)
  @IsOptional()
  type?: RoomType;

  @IsString()
  @IsOptional()
  floor?: string;

  @IsString()
  @IsOptional()
  size?: string;

  @IsNumber()
  @Min(1)
  price_per_month: number;

  @IsNumber()
  @IsOptional()
  price_per_year?: number;

  @IsNumber()
  @IsOptional()
  deposit?: number;

  @IsBoolean()
  @IsOptional()
  electricity_included?: boolean;

  @IsBoolean()
  @IsOptional()
  water_included?: boolean;

  @IsString()
  @IsOptional()
  photo_url?: string;

  @IsEnum(RoomStatus)
  @IsOptional()
  status?: RoomStatus;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  facilities?: string[];

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  image_ids?: string[];
}
