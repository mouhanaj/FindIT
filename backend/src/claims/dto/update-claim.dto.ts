
import { IsEnum } from 'class-validator';
import { ClaimStatus } from '../entities/claim.entity.js';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateClaimDto {
  @ApiProperty({ enum: [ClaimStatus.APPROVED, ClaimStatus.REJECTED] })
  @IsEnum(ClaimStatus)
  status: ClaimStatus;
}
