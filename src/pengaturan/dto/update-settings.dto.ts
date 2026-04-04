import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { PenaltyType } from '../entities/owner-settings.entity';

export class UpdateSettingsDto {
  @IsString()
  @IsOptional()
  brand_name?: string;

  @IsString()
  @IsOptional()
  contact_email?: string;

  @IsString()
  @IsOptional()
  whatsapp_number?: string;

  @IsString()
  @IsOptional()
  bank_account?: string;

  @IsInt()
  @Min(1)
  @Max(28)
  @IsOptional()
  billing_date?: number;

  @IsEnum(PenaltyType)
  @IsOptional()
  penalty_type?: PenaltyType;

  @IsNumber()
  @IsOptional()
  penalty_per_day?: number;
}
