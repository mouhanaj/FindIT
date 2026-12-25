import {
  IsMongoId,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Trim } from '../../common/trim.decorator.js';

export class CreateClaimDto {
  @ApiProperty({ description: 'MongoDB ID of the open item', example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  itemId: string;

  @ApiProperty({ minLength: 10, maxLength: 500, example: 'I can identify the notebook in the backpack.' })
  @Trim()
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  description: string;
}
