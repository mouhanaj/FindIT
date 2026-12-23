import {
  IsMongoId,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateClaimDto {
  @IsMongoId()
  itemId: string;

  @IsString()
  @MinLength(10)
  @MaxLength(500)
  description: string;
}