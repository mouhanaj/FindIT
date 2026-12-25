
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';

import { ItemsService } from './items.service.js';
import { CreateItemDto } from './dto/create-item.dto.js';
import { UpdateItemDto } from './dto/update-item.dto.js';
import { QueryItemsDto } from './dto/query-items.dto.js';
import { ApiBearerAuth, ApiTags, ApiQuery, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@Controller('items')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
@ApiTags('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Post()
  @ApiOperation({ summary: 'Create an item owned by the authenticated user' })
  @ApiResponse({ status: 201, description: 'Item created.' })
  @ApiResponse({ status: 401, description: 'Authentication required.' })
  create(
    @Body() createItemDto: CreateItemDto,
    @CurrentUser() user: { userId: string; role: string },
  ) {
    return this.itemsService.create(createItemDto, user.userId);
  }

  @ApiQuery({ name: 'search', required: false })
@ApiQuery({ name: 'category', required: false })
@ApiQuery({ name: 'location', required: false })
@ApiQuery({ name: 'userId', required: false })
@ApiQuery({ name: 'type', required: false, enum: ['LOST', 'FOUND'] })
@ApiQuery({ name: 'status', required: false, enum: ['OPEN', 'CLAIMED', 'RESOLVED'] })
@ApiQuery({ name: 'sort', required: false, enum: ['newest', 'oldest'] })
@ApiQuery({ name: 'page', required: false, type: Number })
@ApiQuery({ name: 'limit', required: false, type: Number })
@Get()
@ApiOperation({ summary: 'Search, filter, sort and paginate items' })
@ApiResponse({ status: 200, description: 'Matching items and pagination metadata.' })
@ApiResponse({ status: 401, description: 'Authentication required.' })
findAll(@Query() queryItemsDto: QueryItemsDto) {
  return this.itemsService.findAll(queryItemsDto);
}

  @Get(':id')
  @ApiOperation({ summary: 'Get an item by ID' })
  @ApiResponse({ status: 200, description: 'Item details.' })
  @ApiResponse({ status: 400, description: 'Malformed item ID.' })
  @ApiResponse({ status: 404, description: 'Item not found.' })
  findOne(@Param('id') id: string) {
    return this.itemsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an item as its owner or an admin' })
  @ApiResponse({ status: 200, description: 'Updated item.' })
  @ApiResponse({ status: 403, description: 'Only the owner or an admin can update this item.' })
  @ApiResponse({ status: 409, description: 'Status transition not allowed.' })
  @ApiResponse({ status: 404, description: 'Item not found.' })
  update(
    @Param('id') id: string,
    @Body() updateItemDto: UpdateItemDto,
    @CurrentUser() user: { userId: string; role: string },
  ) {
    return this.itemsService.update(id, updateItemDto, user.userId, user.role);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an item and its claims as its owner or an admin' })
  @ApiResponse({ status: 200, description: 'Deletion confirmation.' })
  @ApiResponse({ status: 403, description: 'Only the owner or an admin can delete this item.' })
  @ApiResponse({ status: 404, description: 'Item not found.' })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string; role: string },
  ) {
    return this.itemsService.remove(id, user.userId, user.role);
  }
}
