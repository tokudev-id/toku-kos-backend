import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsBoolean,
  Min,
  Max,
  IsInt,
} from 'class-validator';

export class UpdateContractDto {
  @IsDateString()
  @IsOptional()
  start_date?: string;

  @IsDateString()
  @IsOptional()
  end_date?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  agreed_price_per_month?: number;

  @IsInt()
  @Min(1)
  @Max(24)
  @IsOptional()
  billing_cycle_months?: number;

  @IsBoolean()
  @IsOptional()
  force?: boolean;
}
