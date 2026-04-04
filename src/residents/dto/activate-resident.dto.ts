import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ActivateResidentDto {
  @ApiProperty({ description: 'The UUID of the resident' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({
    description: 'New password for the resident account',
    minLength: 6,
  })
  @IsString()
  @MinLength(6)
  password: string;
}
