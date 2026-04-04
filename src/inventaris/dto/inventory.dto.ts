import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsNumber,
  IsEnum,
} from 'class-validator';
import { ItemCondition } from '../entities/inventory-template.entity';

export class CreateInventoryTemplateDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  @IsOptional()
  qty?: number;

  @IsEnum(ItemCondition)
  @IsOptional()
  condition?: ItemCondition;

  @IsNumber()
  @IsOptional()
  purchase_price?: number;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  photo_url?: string;
}

export class UpdateInventoryTemplateDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsNumber()
  @IsOptional()
  qty?: number;

  @IsEnum(ItemCondition)
  @IsOptional()
  condition?: ItemCondition;

  @IsNumber()
  @IsOptional()
  purchase_price?: number;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  photo_url?: string;
}

export class UpdateRoomInventoryItemDto {
  @IsEnum(ItemCondition)
  @IsOptional()
  condition?: ItemCondition;

  @IsNumber()
  @IsOptional()
  qty?: number;

  @IsString()
  @IsOptional()
  notes?: string;
}
