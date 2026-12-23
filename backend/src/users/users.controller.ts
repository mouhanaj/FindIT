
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
} from '@nestjs/common';

import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from './schemas/user.schema.js';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ADMIN only
  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  // ADMIN only
  @Get()
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.usersService.findAll();
  }

  
@Get(':id')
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
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
