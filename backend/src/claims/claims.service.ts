
import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Item,
  ItemStatus,
} from '../items/schemas/item.schema.js';

import { CreateClaimDto } from './dto/create-claim.dto.js';
import { UpdateClaimDto } from './dto/update-claim.dto.js';

import {
  Claim,
  ClaimStatus,
} from './entities/claim.entity.js';

type Person = { _id: Types.ObjectId; fullName: string; email?: string };

type ClaimWithDetails = Omit<Claim, 'userId' | 'itemId'> & {
  _id: Types.ObjectId;
  userId: Person | null;
  itemId: (Omit<Item, 'userId'> & { userId: Person | null }) | null;
};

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
      throw new ConflictException('You cannot claim your own item');
    }

    if (item.status !== ItemStatus.OPEN) {
      throw new ConflictException('This item is no longer available');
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

    try {
      return await this.claimModel.create(
        Object.assign({}, createClaimDto, {
          userId: new Types.ObjectId(userId),
        }),
      );
    } catch (error) {
      // Unique index on (itemId, userId): two identical requests at once
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('You have already claimed this item');
      }
      throw error;
    }
  }

  // Get all claims visible to the current user
  async findAll(userId: string, role: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    if (role === 'ADMIN') {
      return this.findWithDetails({});
    }

    const userObjectId = new Types.ObjectId(userId);

    const userItems = await this.itemModel
      .find({ userId: userObjectId })
      .select('_id')
      .exec();

    const itemIds = userItems.map((item) => item._id);

    const claims = await this.findWithDetails({
      $or: [
        { userId: userObjectId },
        { itemId: { $in: itemIds } },
      ],
    });

    // The claimant gets the owner's e-mail only once the claim is approved.
    // Copies, because populate shares one owner object between claims.
    return claims.map((claim) => {
      const owner = claim.itemId?.userId;
      if (
        !claim.itemId ||
        !owner ||
        claim.status === ClaimStatus.APPROVED ||
        owner._id.toString() === userId
      ) {
        return claim;
      }

      const { email: _email, ...publicOwner } = owner;
      return { ...claim, itemId: { ...claim.itemId, userId: publicOwner } };
    });
  }

  // Claims with their claimant, item and item owner
  private findWithDetails(filter: Record<string, unknown>) {
    return this.claimModel
      .find(filter)
      .populate('userId', 'fullName email')
      .populate({
        path: 'itemId',
        populate: { path: 'userId', select: 'fullName email' },
      })
      .sort({ createdAt: -1 })
      .lean<ClaimWithDetails[]>()
      .exec();
  }

  // Get one claim
  async findOne(id: string, userId: string, role: string) {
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

  // Approve or reject a claim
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

    if (claim.status !== ClaimStatus.PENDING) {
      throw new ConflictException(
        'This claim has already been processed',
      );
    }

    if (
      updateClaimDto.status !== ClaimStatus.APPROVED &&
      updateClaimDto.status !== ClaimStatus.REJECTED
    ) {
      throw new BadRequestException(
        'You can only approve or reject a claim',
      );
    }

    const isApproval = updateClaimDto.status === ClaimStatus.APPROVED;

    if (isApproval) {
      // Check and change in one operation: only one approval can win
      const claimedItem = await this.itemModel.findOneAndUpdate(
        { _id: item._id, status: ItemStatus.OPEN },
        { $set: { status: ItemStatus.CLAIMED } },
      );

      if (!claimedItem) {
        throw new ConflictException(
          'This item is no longer available',
        );
      }
    }

    const processedClaim = await this.claimModel.findOneAndUpdate(
      { _id: claim._id, status: ClaimStatus.PENDING },
      { $set: { status: updateClaimDto.status } },
      { returnDocument: 'after' },
    );

    if (!processedClaim) {
      // Withdrawn or processed in the meantime: give the item back
      if (isApproval) await this.reopenItem(item._id);
      throw new ConflictException(
        'This claim has already been processed',
      );
    }

    if (isApproval) {
      // Reject all other pending claims for this item
      await this.claimModel
        .updateMany(
          {
            itemId: claim.itemId,
            _id: { $ne: claim._id },
            status: ClaimStatus.PENDING,
          },
          {
            $set: {
              status: ClaimStatus.REJECTED,
            },
          },
        )
        .exec();
    }

    return processedClaim;
  }

  private async reopenItem(itemId: Types.ObjectId) {
    await this.itemModel.updateOne(
      { _id: itemId, status: ItemStatus.CLAIMED },
      { $set: { status: ItemStatus.OPEN } },
    );
  }

  // Delete a claim
  async remove(id: string, userId: string, role: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid claim ID');
    }

    const claim = await this.claimModel.findById(id);

    if (!claim) {
      throw new NotFoundException('Claim not found');
    }

    const item = await this.itemModel.findById(claim.itemId);

    const isAdmin = role === 'ADMIN';
    const isClaimOwner = claim.userId.toString() === userId;
    const isItemOwner = item?.userId.toString() === userId;

    if (!isAdmin && !isClaimOwner && !isItemOwner) {
      throw new ForbiddenException(
        'You are not allowed to delete this claim',
      );
    }

    // Otherwise a rejected user could delete the claim and submit it again
    if (!isAdmin && item && claim.status !== ClaimStatus.PENDING) {
      throw new ConflictException('Only pending claims can be withdrawn');
    }

    await this.claimModel.findByIdAndDelete(id);

    if (item && claim.status === ClaimStatus.APPROVED) {
      await this.reopenItem(item._id);
    }

    return {
      message: 'Claim deleted successfully',
    };
  }
}
