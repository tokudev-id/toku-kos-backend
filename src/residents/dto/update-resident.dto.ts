import { IsDateString, IsEmail, IsOptional, IsString } from 'class-validator';

export class UpdateResidentDto {
  @IsString()
  @IsOptional()
  full_name?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone_number?: string;

  @IsString()
  @IsOptional()
  emergency_contact?: string;

  @IsDateString()
  @IsOptional()
  check_in_date?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
