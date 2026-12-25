
import {
  IsByteLength,
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Trim } from '../../common/trim.decorator.js';

export class CreateUserDto {
  @ApiProperty({ example: 'Amina Ben Salah', maxLength: 100 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName: string;

  @ApiProperty({ example: 'amina@example.com' })
  @Trim()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  // bcrypt silently ignores everything after 72 bytes
  @ApiProperty({ minLength: 8, maxLength: 72, writeOnly: true })
  @IsString()
  @MinLength(8)
  @IsByteLength(0, 72, { message: 'password must not exceed 72 bytes' })
  password: string;
}
