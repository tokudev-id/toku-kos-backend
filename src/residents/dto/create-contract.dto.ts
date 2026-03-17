import { IsDateString, IsNumber, IsUUID, Min } from 'class-validator';

export class CreateContractDto {
  @IsUUID()
  room_id: string;

  @IsDateString()
  start_date: string;

  @IsDateString()
  end_date: string;

  @IsNumber()
  @Min(0)
  agreed_price_per_month: number;
}
