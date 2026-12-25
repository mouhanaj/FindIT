
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ItemDocument = HydratedDocument<Item>;

export enum ItemType {
  LOST = 'LOST',
  FOUND = 'FOUND',
}

export enum ItemStatus {
  OPEN = 'OPEN',
  CLAIMED = 'CLAIMED',
  RESOLVED = 'RESOLVED',
}

@Schema({ timestamps: true })
export class Item {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ required: true, trim: true })
  category: string;

  @Prop({ required: true, enum: ItemType })
  type: ItemType;

  @Prop({ required: true, trim: true })
  location: string;

  @Prop()
  image?: string;

  @Prop({
    type: String,
    enum: ItemStatus,
    default: ItemStatus.OPEN,
  })
  status: ItemStatus;

  // Schema.Types.ObjectId, not Types.ObjectId: the latter is compiled to Mixed
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId: Types.ObjectId;
}

export const ItemSchema = SchemaFactory.createForClass(Item);
