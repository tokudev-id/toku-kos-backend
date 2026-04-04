import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateResidentDto {
  @IsString()
  @IsNotEmpty()
  full_name: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone_number?: string;

  @IsString()
  @IsOptional()
  identity_card_url?: string;

  @IsString()
  @IsOptional()
  emergency_contact?: string;

  @IsDateString()
  @IsOptional()
  check_in_date?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsUUID()
  @IsOptional()
  room_id?: string;
}
