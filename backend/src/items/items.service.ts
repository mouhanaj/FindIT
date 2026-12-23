
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { CreateItemDto } from './dto/create-item.dto.js';
import { UpdateItemDto } from './dto/update-item.dto.js';
import { Item, ItemDocument } from './schemas/item.schema.js';

@Injectable()
export class ItemsService {
  constructor(
    @InjectModel(Item.name)
    private readonly itemModel: Model<Item>,
  ) {}

  async create(createItemDto: CreateItemDto) {
    const item = new this.itemModel(createItemDto);
    return item.save();
  }

  async findAll() {
    return this.itemModel
      .find()
      .populate('userId', 'fullName email')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    const item = await this.itemModel
      .findById(id)
      .populate('userId', 'fullName email')
      .exec();

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    return item;
  }

  async update(id: string, updateItemDto: UpdateItemDto) {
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

  async remove(id: string) {
    const item = await this.itemModel.findByIdAndDelete(id).exec();

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    return { message: 'Item deleted successfully' };
  }
}
