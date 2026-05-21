import mongoose, { Schema, Document } from 'mongoose';
import { PaymentStatus } from '../types';

export interface IPayment extends Document {
  invoiceId: string;
  shipmentId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  amount: number;
  status: string;
  paymentMethod?: string;
  transactionId?: string;
  dueDate: Date;
  paidAt?: Date;
}

const PaymentSchema: Schema = new Schema(
  {
    invoiceId: { type: String, required: true, unique: true },
    shipmentId: { type: Schema.Types.ObjectId, ref: 'Shipment', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: Object.values(PaymentStatus), default: PaymentStatus.PENDING },
    paymentMethod: { type: String, enum: ['stripe', 'paypal', 'bank', 'cash'], default: null },
    transactionId: { type: String, default: null },
    dueDate: { type: Date, required: true },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

PaymentSchema.index({ customerId: 1 });
PaymentSchema.index({ status: 1 });
PaymentSchema.index({ shipmentId: 1 });

export const Payment = mongoose.model<IPayment>('Payment', PaymentSchema);
