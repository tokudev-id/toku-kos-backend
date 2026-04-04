import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationParamsDto } from '../../common/dto/pagination.dto';

export class QueryPropertyDto extends PaginationParamsDto {
  @ApiPropertyOptional({ description: 'Search by name, address, or city' })
  @IsOptional()
  @IsString()
  search?: string;
}
