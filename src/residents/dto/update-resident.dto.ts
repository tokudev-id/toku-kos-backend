import { IsOptional, IsString } from 'class-validator';

export class UpdateTenancyDto {
  @IsString()
  @IsOptional()
  emergency_contact?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateProfileDto {
  @IsString()
  @IsOptional()
  full_name?: string;

  @IsString()
  @IsOptional()
  phone_number?: string;
}

export { UpdateTenancyDto as UpdateResidentDto };
