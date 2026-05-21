import mongoose, { Schema, Document } from 'mongoose';

export interface IShipment extends Document {
  trackingNumber: string;
  sender: string;
  recipient: string;
  status: string;
  origin: string;
  destination: string;
  currentLocation: string;
  estimatedDelivery: Date;
  progress: number;
  updates: Array<{
    time: Date;
    location: string;
    status: string;
  }>;
}

const ShipmentSchema: Schema = new Schema(
  {
    trackingNumber: { type: String, required: true, unique: true },
    sender: { type: String, required: true },
    recipient: { type: String, required: true },
    status: { type: String, required: true, default: 'Pending' },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    currentLocation: { type: String, required: true },
    estimatedDelivery: { type: Date, required: true },
    progress: { type: Number, required: true, default: 0 },
    updates: [
      {
        time: { type: Date, default: Date.now },
        location: { type: String, required: true },
        status: { type: String, required: true }
      }
    ]
  },
  { timestamps: true }
);

export const Shipment = mongoose.model<IShipment>('Shipment', ShipmentSchema);
