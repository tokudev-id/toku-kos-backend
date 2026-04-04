import {
  IsNotEmpty,
  IsNumber,
  IsDateString,
  IsOptional,
  IsString,
  IsEnum,
  IsUUID,
} from 'class-validator';
import { ExpenseCategory } from '../entities/expense.entity';

export class CreateExpenseDto {
  @IsUUID()
  @IsOptional()
  property_id?: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsEnum(ExpenseCategory)
  category: ExpenseCategory;

  @IsNumber()
  amount: number;

  @IsDateString()
  expense_date: string;

  @IsString()
  @IsOptional()
  description?: string;
}
