import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ClaimDocument = HydratedDocument<Claim>;

export enum ClaimStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Schema({ timestamps: true })
export class Claim {
  // Schema.Types.ObjectId, not Types.ObjectId: the latter is compiled to Mixed
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Item',
    required: true,
  })
  itemId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({
    type: String,
    enum: ClaimStatus,
    default: ClaimStatus.PENDING,
  })
  status: ClaimStatus;
}

export const ClaimSchema = SchemaFactory.createForClass(Claim);

// One claim per user and item, even when requests arrive at the same time
ClaimSchema.index({ itemId: 1, userId: 1 }, { unique: true });