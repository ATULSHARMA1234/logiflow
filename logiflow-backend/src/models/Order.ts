import mongoose, { Schema, Document } from 'mongoose';

export interface IOrder extends Document {
  orderId: string;
  type: 'last-mile' | 'ocean-freight' | 'warehouse';
  status: string;
  customerEmail: string;
  details: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema: Schema = new Schema(
  {
    orderId: { type: String, required: true, unique: true },
    type: { type: String, required: true, enum: ['last-mile', 'ocean-freight', 'warehouse'] },
    status: { type: String, required: true, default: 'Pending' },
    customerEmail: { type: String, default: 'guest@logiflow.com' },
    details: { type: Schema.Types.Mixed, required: true }
  },
  { timestamps: true }
);

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
