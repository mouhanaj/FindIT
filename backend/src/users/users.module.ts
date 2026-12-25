
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { User, UserSchema } from './schemas/user.schema.js';
import { Item, ItemSchema } from '../items/schemas/item.schema.js';
import { Claim, ClaimSchema } from '../claims/entities/claim.entity.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Item.name, schema: ItemSchema },
      { name: Claim.name, schema: ClaimSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService, RolesGuard],
  exports: [UsersService],
})
export class UsersModule {}
