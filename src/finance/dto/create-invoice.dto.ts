import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsDateString,
  IsOptional,
  IsUUID,
  IsArray,
  ValidateNested,
  IsEnum,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { InvoiceItemCategory } from '../entities/invoice-item.entity';

export class InvoiceItemDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  @Min(1)
  qty: number;

  @IsNumber()
  unit_price: number;

  @IsEnum(InvoiceItemCategory)
  @IsOptional()
  category?: InvoiceItemCategory;
}

export class CreateInvoiceDto {
  @IsUUID()
  @IsOptional()
  contract_id?: string;

  @IsUUID()
  @IsOptional()
  resident_id?: string;

  @IsString()
  @IsOptional()
  period?: string;

  @IsDateString()
  due_date: string;

  @IsNumber()
  @IsOptional()
  discount?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InvoiceItemDto)
  items: InvoiceItemDto[];
}
