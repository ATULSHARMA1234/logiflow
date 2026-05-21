import { Router, Response, Request } from 'express';
import { Shipment } from '../models/Shipment';
import { StatusEngine } from '../services/statusEngine';

const router = Router();

// Create a new shipment
router.post('/', async (req: Request, res: Response) => {
  try {
    const shipment = new Shipment(req.body);
    await shipment.save();
    res.status(201).json({ success: true, data: shipment });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// Track a shipment by tracking number (PUBLIC — no auth required)
router.get('/:trackingNumber', async (req: Request, res: Response) => {
  try {
    const { trackingNumber } = req.params;
    const shipment = await Shipment.findOne({ trackingNumber });
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }
    // Public view: limited data
    return res.json({
      success: true,
      data: {
        trackingNumber: shipment.trackingNumber,
        status: shipment.status,
        origin: shipment.origin,
        destination: shipment.destination,
        currentLocation: shipment.currentLocation,
        estimatedDelivery: shipment.estimatedDelivery,
        progress: shipment.progress,
        updates: shipment.updates,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Update shipment status (STATE MACHINE ENFORCED)
router.put('/:trackingNumber/status', async (req: Request, res: Response) => {
  try {
    const { trackingNumber } = req.params;
    const { status: nextStatus, location, notes, updatedBy } = req.body;

    const shipment = await Shipment.findOne({ trackingNumber });
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    // Enforce state machine
    try {
      StatusEngine.validateTransition(shipment.status, nextStatus);
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message,
        allowedTransitions: StatusEngine.getAllowedTransitions(shipment.status),
      });
    }

    // Update
    shipment.status = nextStatus;
    shipment.progress = StatusEngine.getProgress(nextStatus);
    if (location) shipment.currentLocation = location;

    // Add to history
    shipment.updates.push({
      time: new Date(),
      location: location || shipment.currentLocation,
      status: `${nextStatus}${notes ? ': ' + notes : ''}`,
    });

    // If delivered, set actual delivery time
    if (nextStatus === 'delivered') {
      (shipment as any).actualDelivery = new Date();
    }

    await shipment.save();

    return res.json({
      success: true,
      message: `Shipment status updated to "${nextStatus}"`,
      data: shipment,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Get allowed transitions for a shipment
router.get('/:trackingNumber/transitions', async (req: Request, res: Response) => {
  try {
    const shipment = await Shipment.findOne({ trackingNumber: req.params.trackingNumber });
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }
    return res.json({
      success: true,
      data: {
        currentStatus: shipment.status,
        allowedTransitions: StatusEngine.getAllowedTransitions(shipment.status),
        isTerminal: StatusEngine.isTerminal(shipment.status),
        progress: StatusEngine.getProgress(shipment.status),
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Cancel a shipment (Customer — only if pre-pickup)
router.put('/:trackingNumber/cancel', async (req: Request, res: Response) => {
  try {
    const shipment = await Shipment.findOne({ trackingNumber: req.params.trackingNumber });
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    try {
      StatusEngine.validateTransition(shipment.status, 'cancelled');
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel: ' + err.message,
      });
    }

    shipment.status = 'cancelled';
    shipment.progress = 0;
    shipment.updates.push({
      time: new Date(),
      location: shipment.currentLocation,
      status: 'Shipment cancelled by customer',
    });
    await shipment.save();

    return res.json({ success: true, message: 'Shipment cancelled', data: shipment });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// Get all shipments (with optional filters)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, customerId } = req.query;
    const filter: any = {};
    if (status) filter.status = status;
    if (customerId) filter.customerId = customerId;

    const shipments = await Shipment.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: shipments });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get delayed shipments (Admin notification link target)
router.get('/admin/delayed', async (req: Request, res: Response) => {
  try {
    const delayed = await Shipment.find({ status: 'delayed' }).sort({ updatedAt: -1 });
    res.json({
      success: true,
      data: delayed,
      meta: { total: delayed.length },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
