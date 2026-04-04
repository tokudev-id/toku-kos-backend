import {
  IsUUID,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsDateString,
} from 'class-validator';

export class GenerateExtensionInvoiceDto {
  @IsUUID()
  contract_id: string;

  @IsNumber()
  @Min(1)
  @Max(24)
  qty: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  price_per_month?: number;

  @IsDateString()
  @IsOptional()
  due_date?: string;
}
