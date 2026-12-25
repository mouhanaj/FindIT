
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ForbiddenException,
  ConflictException,
  Query,
} from '@nestjs/common';

import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { QueryUsersDto } from './dto/query-users.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from './schemas/user.schema.js';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ADMIN only
  @Post()
  @ApiOperation({ summary: 'Create a user as an admin' })
  @ApiResponse({ status: 201, description: 'User created without returning its password.' })
  @ApiResponse({ status: 403, description: 'Admin role required.' })
  @Roles(UserRole.ADMIN)
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  // ADMIN only
  @Get()
  @ApiOperation({ summary: 'List users as an admin' })
  @ApiResponse({ status: 200, description: 'Paginated user list.' })
  @ApiResponse({ status: 403, description: 'Admin role required.' })
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: QueryUsersDto) {
    return this.usersService.findAll(query.page, query.limit);
  }

  
@Get(':id')
@ApiOperation({ summary: 'Get own user profile or any profile as an admin' })
@ApiResponse({ status: 200, description: 'User profile without password.' })
@ApiResponse({ status: 403, description: 'Users can only view their own profile.' })
@ApiResponse({ status: 404, description: 'User not found.' })
findOne(
  @Param('id') id: string,
  @CurrentUser() user: { userId: string; role: string },
) {
  if (user.userId !== id && user.role !== 'ADMIN') {
    throw new ForbiddenException(
      'You can only view your own profile',
    );
  }

  return this.usersService.findOne(id);
}

@Patch(':id')
@ApiOperation({ summary: 'Update own user profile or any profile as an admin' })
@ApiResponse({ status: 200, description: 'Updated user profile.' })
@ApiResponse({ status: 403, description: 'Users can only update their own profile.' })
@ApiResponse({ status: 404, description: 'User not found.' })
update(
  @Param('id') id: string,
  @Body() updateUserDto: UpdateUserDto,
  @CurrentUser() user: { userId: string; role: string },
) {
  if (user.userId !== id && user.role !== 'ADMIN') {
    throw new ForbiddenException(
      'You can only update your own profile',
    );
  }

  return this.usersService.update(id, updateUserDto);
}


  // ADMIN only
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a user with their items and claims as an admin' })
  @ApiResponse({ status: 200, description: 'Deletion confirmation.' })
  @ApiResponse({ status: 403, description: 'Admin role required.' })
  @ApiResponse({ status: 409, description: 'Admins cannot delete their own account.' })
  @Roles(UserRole.ADMIN)
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string; role: string },
  ) {
    // Without this, deleting the only admin would reopen /auth/admin/setup
    if (user.userId === id) {
      throw new ConflictException('You cannot delete your own admin account');
    }

    return this.usersService.remove(id);
  }
}
