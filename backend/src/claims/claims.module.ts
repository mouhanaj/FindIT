import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ClaimsService } from './claims.service.js';
import { ClaimsController } from './claims.controller.js';
import { Claim, ClaimSchema } from './entities/claim.entity.js';
import { Item, ItemSchema } from '../items/schemas/item.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Claim.name, schema: ClaimSchema },
      { name: Item.name, schema: ItemSchema },
    ]),
  ],
  controllers: [ClaimsController],
  providers: [ClaimsService],
})
export class ClaimsModule {}