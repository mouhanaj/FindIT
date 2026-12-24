import { IsString, MinLength } from 'class-validator';
import { CreateUserDto } from '../../users/dto/create-user.dto.js';
import { ApiProperty } from '@nestjs/swagger';

export class AdminSetupDto extends CreateUserDto {
  @ApiProperty({ minLength: 32, writeOnly: true })
  @IsString()
  @MinLength(32)
  setupToken: string;
}
