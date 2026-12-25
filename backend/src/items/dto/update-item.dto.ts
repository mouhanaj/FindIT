import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum, ValidateIf } from 'class-validator';
import { CreateItemDto } from './create-item.dto.js';
import { ItemStatus } from '../schemas/item.schema.js';

export class UpdateItemDto extends PartialType(CreateItemDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({
    enum: ItemStatus,
    description:
      'OPEN → RESOLVED, CLAIMED → RESOLVED or CLAIMED → OPEN. An item becomes CLAIMED only by approving a claim.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(ItemStatus)
  status?: ItemStatus;
}
