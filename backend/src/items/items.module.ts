
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ItemsController } from './items.controller.js';
import { ItemsService } from './items.service.js';
import { Item, ItemSchema } from './schemas/item.schema.js';
import { Claim, ClaimSchema } from '../claims/entities/claim.entity.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Item.name, schema: ItemSchema },
      { name: Claim.name, schema: ClaimSchema },
    ]),
  ],
  controllers: [ItemsController],
  providers: [ItemsService],
  exports: [ItemsService],
})
export class ItemsModule {}
