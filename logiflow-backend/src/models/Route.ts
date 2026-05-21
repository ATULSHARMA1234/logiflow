import mongoose, { Schema, Document } from 'mongoose';
import { RouteStatus } from '../types';

export interface IRoute extends Document {
  routeId: string;
  dispatcherId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  vehicleId: mongoose.Types.ObjectId;
  shipmentIds: mongoose.Types.ObjectId[];
  waypoints: Array<{
    order: number;
    shipmentId: mongoose.Types.ObjectId;
    address: string;
    lat: number;
    lng: number;
    type: 'pickup' | 'delivery';
    estimatedArrival?: Date;
    actualArrival?: Date;
    completed: boolean;
  }>;
  totalDistanceKm: number;
  estimatedDurationMin: number;
  status: string;
  startTime?: Date;
  endTime?: Date;
  completedAt?: Date;
}

const RouteSchema: Schema = new Schema(
  {
    routeId: { type: String, required: true, unique: true },
    dispatcherId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    shipmentIds: [{ type: Schema.Types.ObjectId, ref: 'Shipment' }],
    waypoints: [
      {
        order: { type: Number, required: true },
        shipmentId: { type: Schema.Types.ObjectId, ref: 'Shipment' },
        address: { type: String, required: true },
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
        type: { type: String, enum: ['pickup', 'delivery'], required: true },
        estimatedArrival: Date,
        actualArrival: Date,
        completed: { type: Boolean, default: false },
      },
    ],
    totalDistanceKm: { type: Number, required: true, default: 0 },
    estimatedDurationMin: { type: Number, required: true, default: 0 },
    status: { type: String, enum: Object.values(RouteStatus), default: RouteStatus.PLANNED },
    startTime: Date,
    endTime: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

RouteSchema.index({ dispatcherId: 1 });
RouteSchema.index({ driverId: 1 });
RouteSchema.index({ status: 1 });

export const Route = mongoose.model<IRoute>('Route', RouteSchema);
