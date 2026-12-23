
import { IsEnum } from 'class-validator';
import { ClaimStatus } from '../entities/claim.entity.js';

export class UpdateClaimDto {
  @IsEnum(ClaimStatus)
  status: ClaimStatus;
}
