
import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { CreateUserDto } from '../users/dto/create-user.dto.js';
import { AdminSetupDto } from './dto/admin-setup.dto.js';

@Controller('auth')
@UseGuards(ThrottlerGuard)
@ApiTags('auth')
@ApiResponse({ status: 429, description: 'Too many attempts; retry in a minute.' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a standard user account' })
  @ApiResponse({ status: 201, description: 'User registered; password is never returned.' })
  @ApiResponse({ status: 409, description: 'Email address is already registered.' })
  register(@Body() createUserDto: CreateUserDto) {
    return this.authService.register(createUserDto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Log in and receive a JWT access token' })
  @ApiResponse({ status: 201, description: 'JWT and safe user profile.' })
  @ApiResponse({ status: 401, description: 'Invalid email or password.' })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('admin/setup')
  @ApiOperation({ summary: 'Create the first admin using ADMIN_SETUP_TOKEN' })
  @ApiResponse({ status: 201, description: 'First admin created.' })
  @ApiResponse({ status: 401, description: 'Setup token is missing or invalid.' })
  @ApiResponse({ status: 409, description: 'An admin already exists or email is registered.' })
  setupAdmin(@Body() dto: AdminSetupDto) {
    return this.authService.setupAdmin(dto);
  }
}
