import mongoose, { Schema, Document } from 'mongoose';
import { TicketStatus, TicketPriority } from '../types';

export interface ISupportTicket extends Document {
  ticketId: string;
  customerId: mongoose.Types.ObjectId;
  shipmentId?: mongoose.Types.ObjectId;
  subject: string;
  description: string;
  priority: string;
  status: string;
  assignedTo?: mongoose.Types.ObjectId;
  messages: Array<{
    senderId: string;
    senderRole: string;
    content: string;
    timestamp: Date;
  }>;
}

const SupportTicketSchema: Schema = new Schema(
  {
    ticketId: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    shipmentId: { type: Schema.Types.ObjectId, ref: 'Shipment', default: null },
    subject: { type: String, required: true, maxlength: 200 },
    description: { type: String, required: true },
    priority: { type: String, enum: Object.values(TicketPriority), default: TicketPriority.MEDIUM },
    status: { type: String, enum: Object.values(TicketStatus), default: TicketStatus.OPEN },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    messages: [
      {
        senderId: String,
        senderRole: String,
        content: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

SupportTicketSchema.index({ customerId: 1 });
SupportTicketSchema.index({ status: 1 });
SupportTicketSchema.index({ assignedTo: 1 });

export const SupportTicket = mongoose.model<ISupportTicket>('SupportTicket', SupportTicketSchema);
