
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isObjectIdOrHexString, Model } from 'mongoose';
import { QueryItemsDto } from './dto/query-items.dto.js';
import { CreateItemDto } from './dto/create-item.dto.js';
import { UpdateItemDto } from './dto/update-item.dto.js';
import { Item } from './schemas/item.schema.js';

@Injectable()
export class ItemsService {
  constructor(
    @InjectModel(Item.name)
    private readonly itemModel: Model<Item>,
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
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  // Filter by category
  if (category) {
    filter.category = {
      $regex: `^${category}$`,
      $options: 'i',
    };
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
      .populate('userId', 'fullName email')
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
      .populate('userId', 'fullName email')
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

    const item = await this.itemModel
      .findByIdAndUpdate(id, updateItemDto, {
        new: true,
        runValidators: true,
      })
      .exec();

    if (!item) {
      throw new NotFoundException('Item not found');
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

    return { message: 'Item deleted successfully' };
  }
}
