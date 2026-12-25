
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
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { ClaimsService } from './claims.service.js';
import { CreateClaimDto } from './dto/create-claim.dto.js';
import { UpdateClaimDto } from './dto/update-claim.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@Controller('claims')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
@ApiTags('claims')
export class ClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a claim for another user’s open item' })
  @ApiResponse({ status: 201, description: 'Claim created with PENDING status.' })
  @ApiResponse({ status: 401, description: 'Authentication required.' })
  @ApiResponse({ status: 404, description: 'Item not found.' })
  @ApiResponse({ status: 409, description: 'Own item, unavailable item or duplicate claim.' })
  create(
    @Body() createClaimDto: CreateClaimDto,
    @CurrentUser() user: any,
  ) {
    return this.claimsService.create(
      createClaimDto,
      user.userId,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List claims visible to the authenticated user' })
  @ApiResponse({ status: 200, description: 'Claims submitted by the user or made on their items; admins see all.' })
  findAll(@CurrentUser() user: any) {
    return this.claimsService.findAll(
      user.userId,
      user.role,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a claim as its claimant, item owner or an admin' })
  @ApiResponse({ status: 200, description: 'Claim details.' })
  @ApiResponse({ status: 403, description: 'Claim is not visible to this user.' })
  @ApiResponse({ status: 404, description: 'Claim or item not found.' })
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

  @Patch(':id')
  @ApiOperation({ summary: 'Approve or reject a pending claim as the item owner or an admin' })
  @ApiResponse({ status: 200, description: 'Processed claim. Approval marks the item claimed and rejects other pending claims.' })
  @ApiResponse({ status: 400, description: 'Status must be APPROVED or REJECTED.' })
  @ApiResponse({ status: 403, description: 'Only the item owner or an admin can process a claim.' })
  @ApiResponse({ status: 409, description: 'Claim already processed or item unavailable.' })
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

  @Delete(':id')
  @ApiOperation({ summary: 'Withdraw a pending claim; admins can delete any claim' })
  @ApiResponse({ status: 200, description: 'Deletion confirmation.' })
  @ApiResponse({ status: 403, description: 'Claim is not deletable by this user.' })
  @ApiResponse({ status: 404, description: 'Claim not found.' })
  @ApiResponse({ status: 409, description: 'Claim already processed.' })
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
