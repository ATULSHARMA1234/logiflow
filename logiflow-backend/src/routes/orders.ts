import { Router, Response, Request } from 'express';
import { Order } from '../models/Order';

const router = Router();

// Create an order (for all booking types)
router.post('/', async (req: Request, res: Response) => {
  try {
    const { type, details, customerEmail } = req.body;

    const orderId = `ORD-${Date.now().toString(36).toUpperCase()}`;
    const order = new Order({
      orderId,
      type,
      status: 'Pending',
      customerEmail: customerEmail || 'guest@logiflow.com',
      details
    });

    await order.save();

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: order
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Get all orders (optionally filter by type)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { type, customerEmail } = req.query;
    const filter: any = {};
    if (type) filter.type = type;
    if (customerEmail) filter.customerEmail = customerEmail;

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Get single order
router.get('/:orderId', async (req: Request, res: Response) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return res.json({ success: true, data: order });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Update order status
router.put('/:orderId/status', async (req: Request, res: Response) => {
  try {
    const { status, assignment } = req.body;
    
    let updateDoc: any = { status };
    
    // If assignment is provided, update the details object
    if (assignment) {
      updateDoc['details.assignment'] = assignment;
    }

    const order = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      { $set: updateDoc },
      { new: true }
    );
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return res.json({ success: true, data: order });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
