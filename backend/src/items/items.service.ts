
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isObjectIdOrHexString, Model } from 'mongoose';
import { QueryItemsDto } from './dto/query-items.dto.js';
import { CreateItemDto } from './dto/create-item.dto.js';
import { UpdateItemDto } from './dto/update-item.dto.js';
import { Item, ItemStatus } from './schemas/item.schema.js';
import { Claim, ClaimStatus } from '../claims/entities/claim.entity.js';

// CLAIMED is missing on purpose: only approving a claim sets it
const STATUS_TRANSITIONS: Record<ItemStatus, ItemStatus[]> = {
  [ItemStatus.OPEN]: [ItemStatus.RESOLVED],
  [ItemStatus.CLAIMED]: [ItemStatus.RESOLVED, ItemStatus.OPEN],
  [ItemStatus.RESOLVED]: [],
};

const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class ItemsService {
  constructor(
    @InjectModel(Item.name)
    private readonly itemModel: Model<Item>,

    @InjectModel(Claim.name)
    private readonly claimModel: Model<Claim>,
  ) {}

  private validateId(id: string) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException(
        'Invalid item ID. Expected a 24-character MongoDB ObjectId.',
      );
    }
  }

  async create(createItemDto: CreateItemDto, userId: string) {
    const item = new this.itemModel(Object.assign({}, createItemDto, { userId }));
    return item.save();
  }

async findAll(queryItemsDto: QueryItemsDto) {
  const {
    search,
    category,
    location,
    userId,
    type,
    status,
    sort = 'newest',
    page = 1,
    limit = 10,
  } = queryItemsDto;

  const filter: any = {};

  // Search by title or description
  if (search) {
    filter.$or = [
      { title: { $regex: escapeRegex(search), $options: 'i' } },
      { description: { $regex: escapeRegex(search), $options: 'i' } },
    ];
  }

  // Filter by category
  if (category) {
    filter.category = {
      $regex: `^${escapeRegex(category)}$`,
      $options: 'i',
    };
  }

  // Filter by location
  if (location) {
    filter.location = { $regex: escapeRegex(location), $options: 'i' };
  }

  // Filter by owner
  if (userId) {
    filter.userId = userId;
  }

  // Filter by LOST or FOUND
  if (type) {
    filter.type = type;
  }

  // Filter by item status
  if (status) {
    filter.status = status;
  }

  const currentPage = Math.max(1, page);
  const itemsPerPage = Math.min(100, Math.max(1, limit));

  const sortOrder = sort === 'oldest' ? 1 : -1;

  const [items, total] = await Promise.all([
    this.itemModel
      .find(filter)
      .populate('userId', 'fullName')
      .sort({ createdAt: sortOrder })
      .skip((currentPage - 1) * itemsPerPage)
      .limit(itemsPerPage)
      .exec(),

    this.itemModel.countDocuments(filter).exec(),
  ]);

  return {
    data: items,
    pagination: {
      total,
      page: currentPage,
      limit: itemsPerPage,
      totalPages: Math.ceil(total / itemsPerPage),
    },
  };
}


  async findOne(id: string) {
    this.validateId(id);

    const item = await this.itemModel
      .findById(id)
      .populate('userId', 'fullName')
      .exec();

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    return item;
  }

  async update(id: string, updateItemDto: UpdateItemDto, userId: string, role: string) {
    this.validateId(id);

    const existingItem = await this.itemModel.findById(id).exec();
    if (!existingItem) throw new NotFoundException('Item not found');
    if (existingItem.userId.toString() !== userId && role !== 'ADMIN') {
      throw new ForbiddenException('Only the item owner or an admin can update this item');
    }

    const { status } = updateItemDto;
    const changesStatus = status !== undefined && status !== existingItem.status;

    if (changesStatus && !STATUS_TRANSITIONS[existingItem.status].includes(status)) {
      throw new ConflictException(
        `An item cannot go from ${existingItem.status} to ${status}`,
      );
    }

    // Matching the current status keeps a simultaneous claim approval from being overwritten
    const item = await this.itemModel
      .findOneAndUpdate(
        changesStatus ? { _id: id, status: existingItem.status } : { _id: id },
        updateItemDto,
        { returnDocument: 'after', runValidators: true },
      )
      .exec();

    if (!item) {
      if (changesStatus) {
        throw new ConflictException('The item status has just changed; reload it and try again');
      }
      throw new NotFoundException('Item not found');
    }

    if (changesStatus) {
      // Resolving closes pending claims; reopening cancels the approved one
      await this.claimModel
        .updateMany(
          {
            itemId: item._id,
            status: status === ItemStatus.OPEN ? ClaimStatus.APPROVED : ClaimStatus.PENDING,
          },
          { $set: { status: ClaimStatus.REJECTED } },
        )
        .exec();
    }

    return item;
  }

  async remove(id: string, userId: string, role: string) {
    this.validateId(id);

    const existingItem = await this.itemModel.findById(id).exec();
    if (!existingItem) throw new NotFoundException('Item not found');
    if (existingItem.userId.toString() !== userId && role !== 'ADMIN') {
      throw new ForbiddenException('Only the item owner or an admin can delete this item');
    }

    const item = await this.itemModel.findByIdAndDelete(id).exec();

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    await this.claimModel.deleteMany({ itemId: item._id }).exec();

    return { message: 'Item deleted successfully' };
  }
}
