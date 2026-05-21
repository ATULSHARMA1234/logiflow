import { Router, Response, Request } from 'express';
import { SupportTicket } from '../models/SupportTicket';
import { TicketStatus } from '../types';

const router = Router();

// Create ticket (Customer)
router.post('/', async (req: Request, res: Response) => {
  try {
    const { customerId, shipmentId, subject, description, priority } = req.body;

    const ticketId = `TKT-${Date.now().toString(36).toUpperCase()}`;
    const ticket = new SupportTicket({
      ticketId,
      customerId: customerId || '000000000000000000000000',
      shipmentId: shipmentId || null,
      subject,
      description,
      priority: priority || 'medium',
      status: TicketStatus.OPEN,
      messages: [
        {
          senderId: customerId || 'customer',
          senderRole: 'customer',
          content: description,
          timestamp: new Date(),
        },
      ],
    });

    await ticket.save();
    res.status(201).json({ success: true, data: ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// List tickets (role-filtered)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { customerId, status, assignedTo } = req.query;
    const filter: any = {};
    if (customerId) filter.customerId = customerId;
    if (status) filter.status = status;
    if (assignedTo) filter.assignedTo = assignedTo;

    const tickets = await SupportTicket.find(filter)
      .populate('shipmentId', 'trackingNumber status')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: tickets });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update ticket status
router.put('/:ticketId', async (req: Request, res: Response) => {
  try {
    const { status, assignedTo } = req.body;
    const update: any = {};
    if (status) update.status = status;
    if (assignedTo) update.assignedTo = assignedTo;

    const ticket = await SupportTicket.findOneAndUpdate(
      { ticketId: req.params.ticketId },
      update,
      { new: true }
    );
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    res.json({ success: true, data: ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Add message to ticket
router.post('/:ticketId/messages', async (req: Request, res: Response) => {
  try {
    const { senderId, senderRole, content } = req.body;
    const ticket = await SupportTicket.findOneAndUpdate(
      { ticketId: req.params.ticketId },
      {
        $push: {
          messages: { senderId, senderRole, content, timestamp: new Date() },
        },
        status: TicketStatus.IN_PROGRESS,
      },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    res.json({ success: true, data: ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
