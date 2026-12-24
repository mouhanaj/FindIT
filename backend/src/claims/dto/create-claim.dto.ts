import {
  IsMongoId,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateClaimDto {
  @ApiProperty({ description: 'MongoDB ID of the open item', example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  itemId: string;

  @ApiProperty({ minLength: 10, maxLength: 500, example: 'I can identify the notebook in the backpack.' })
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  description: string;
}
