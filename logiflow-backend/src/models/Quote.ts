import mongoose, { Schema, Document } from 'mongoose';
import { QuoteStatus, Priority } from '../types';

export interface IQuote extends Document {
  quoteId: string;
  customerId: mongoose.Types.ObjectId;
  origin: {
    address: string;
    lat: number;
    lng: number;
  };
  destination: {
    address: string;
    lat: number;
    lng: number;
  };
  weight: number;
  dimensions: { length: number; width: number; height: number };
  priority: string;
  distanceKm: number;
  estimatedCost: number;
  breakdown: {
    baseFee: number;
    distanceCharge: number;
    weightSurcharge: number;
    priorityMultiplier: number;
    tax: number;
  };
  status: string;
  convertedShipmentId?: mongoose.Types.ObjectId;
  expiresAt: Date;
}

const QuoteSchema: Schema = new Schema(
  {
    quoteId: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    origin: {
      address: { type: String, required: true },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    destination: {
      address: { type: String, required: true },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    weight: { type: Number, required: true, min: 0 },
    dimensions: {
      length: { type: Number, required: true },
      width: { type: Number, required: true },
      height: { type: Number, required: true },
    },
    priority: { type: String, enum: Object.values(Priority), default: Priority.MEDIUM },
    distanceKm: { type: Number, required: true },
    estimatedCost: { type: Number, required: true },
    breakdown: {
      baseFee: Number,
      distanceCharge: Number,
      weightSurcharge: Number,
      priorityMultiplier: Number,
      tax: Number,
    },
    status: { type: String, enum: Object.values(QuoteStatus), default: QuoteStatus.PENDING },
    convertedShipmentId: { type: Schema.Types.ObjectId, ref: 'Shipment', default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

QuoteSchema.index({ customerId: 1 });
QuoteSchema.index({ status: 1 });
QuoteSchema.index({ expiresAt: 1 });

export const Quote = mongoose.model<IQuote>('Quote', QuoteSchema);
