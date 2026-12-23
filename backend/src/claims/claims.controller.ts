
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';

import { ClaimsService } from './claims.service.js';
import { CreateClaimDto } from './dto/create-claim.dto.js';
import { UpdateClaimDto } from './dto/update-claim.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@Controller('claims')
@UseGuards(JwtAuthGuard)
export class ClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  // Create a claim
  @Post()
  create(
    @Body() createClaimDto: CreateClaimDto,
    @CurrentUser() user: any,
  ) {
    return this.claimsService.create(
      createClaimDto,
      user.userId,
    );
  }

  // Get one claim
  @Get(':id')
findOne(
  @Param('id') id: string,
  @CurrentUser() user: any,
) {
  return this.claimsService.findOne(
    id,
    user.userId,
    user.role,
  );
}

  // Update a claim
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateClaimDto: UpdateClaimDto,
    @CurrentUser() user: any,
  ) {
    return this.claimsService.update(
      id,
      updateClaimDto,
      user.userId,
      user.role,
    );
  }

  // Delete a claim
  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.claimsService.remove(
      id,
      user.userId,
      user.role,
    );
  }
}
