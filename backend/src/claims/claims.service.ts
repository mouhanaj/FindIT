
import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Item } from '../items/schemas/item.schema.js';
import { CreateClaimDto } from './dto/create-claim.dto.js';
import { UpdateClaimDto } from './dto/update-claim.dto.js';
import { Claim } from './entities/claim.entity.js';

@Injectable()
export class ClaimsService {
  constructor(
    @InjectModel(Claim.name)
    private readonly claimModel: Model<Claim>,

    @InjectModel(Item.name)
    private readonly itemModel: Model<Item>,
  ) {}

  // Create a claim
  async create(createClaimDto: CreateClaimDto, userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const item = await this.itemModel.findById(createClaimDto.itemId);

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    if (item.userId.toString() === userId) {
      throw new ConflictException(
        'You cannot claim your own item',
      );
    }

    if (item.status !== 'OPEN') {
      throw new ConflictException(
        'This item is no longer available',
      );
    }

    const existingClaim = await this.claimModel.findOne({
      itemId: new Types.ObjectId(createClaimDto.itemId),
      userId: new Types.ObjectId(userId),
    });

    if (existingClaim) {
      throw new ConflictException(
        'You have already claimed this item',
      );
    }

    return this.claimModel.create({
      ...createClaimDto,
      userId: new Types.ObjectId(userId),
    });
  }

  // Get all claims
  
async findAll(userId: string, role: string) {
  if (role === 'ADMIN') {
    return this.claimModel
      .find()
      .populate('userId', 'fullName email')
      .populate('itemId')
      .sort({ createdAt: -1 })
      .exec();
  }

  const userObjectId = new Types.ObjectId(userId);

  const userItems = await this.itemModel
    .find({ userId: userObjectId })
    .select('_id')
    .exec();

  const itemIds = userItems.map((item) => item._id);

  return this.claimModel
    .find({
      $or: [
        { userId: userObjectId },
        { itemId: { $in: itemIds } },
      ],
    })
    .populate('userId', 'fullName email')
    .populate('itemId')
    .sort({ createdAt: -1 })
    .exec();
}


  // Get one claim
 
async findOne(
  id: string,
  userId: string,
  role: string,
) {
  if (!Types.ObjectId.isValid(id)) {
    throw new BadRequestException('Invalid claim ID');
  }

  const claim = await this.claimModel.findById(id);

  if (!claim) {
    throw new NotFoundException('Claim not found');
  }

  const item = await this.itemModel.findById(claim.itemId);

  if (!item) {
    throw new NotFoundException('Item not found');
  }

  const isAdmin = role === 'ADMIN';
  const isClaimOwner = claim.userId.toString() === userId;
  const isItemOwner = item.userId.toString() === userId;

  if (!isAdmin && !isClaimOwner && !isItemOwner) {
    throw new ForbiddenException(
      'You are not allowed to view this claim',
    );
  }

  return claim;
}


  // Update a claim
  // Only the item owner or an ADMIN can update it
  async update(
    id: string,
    updateClaimDto: UpdateClaimDto,
    userId: string,
    role: string,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid claim ID');
    }

    const claim = await this.claimModel.findById(id);

    if (!claim) {
      throw new NotFoundException('Claim not found');
    }

    const item = await this.itemModel.findById(claim.itemId);

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    const isAdmin = role === 'ADMIN';
    const isItemOwner = item.userId.toString() === userId;

    if (!isAdmin && !isItemOwner) {
      throw new ForbiddenException(
        'Only the item owner or an admin can update this claim',
      );
    }

    return this.claimModel.findByIdAndUpdate(
      id,
      updateClaimDto,
      {
        new: true,
        runValidators: true,
      },
    );
  }

  // Delete a claim
  // The claimant, item owner, or an ADMIN can delete it
  async remove(
    id: string,
    userId: string,
    role: string,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid claim ID');
    }

    const claim = await this.claimModel.findById(id);

    if (!claim) {
      throw new NotFoundException('Claim not found');
    }

    const item = await this.itemModel.findById(claim.itemId);

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    const isAdmin = role === 'ADMIN';
    const isClaimOwner = claim.userId.toString() === userId;
    const isItemOwner = item.userId.toString() === userId;

    if (!isAdmin && !isClaimOwner && !isItemOwner) {
      throw new ForbiddenException(
        'You are not allowed to delete this claim',
      );
    }

    await this.claimModel.findByIdAndDelete(id);

    return {
      message: 'Claim deleted successfully',
    };
  }
}
