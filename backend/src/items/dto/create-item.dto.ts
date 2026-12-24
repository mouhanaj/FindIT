
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsUrl,
} from 'class-validator';

import { ItemType } from '../schemas/item.schema.js';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateItemDto {
  @ApiProperty({ example: 'Blue backpack' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Blue backpack with a small notebook inside' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'Bags' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ enum: ItemType })
  @IsEnum(ItemType)
  type: ItemType;

  @ApiProperty({ example: 'Main library' })
  @IsString()
  @IsNotEmpty()
  location: string;

  @ApiPropertyOptional({ format: 'uri' })
  @IsOptional()
  @IsUrl()
  image?: string;
}
