import { Router, Response, Request } from 'express';
import { Quote } from '../models/Quote';
import { Shipment } from '../models/Shipment';
import { calculateDistanceKm, calculatePrice } from '../services/pricing';
import { QuoteStatus, ShipmentStatus, Priority } from '../types';

const router = Router();

// ─── REQUEST A QUOTE (Customer) ─────────────────────────
router.post('/', async (req: Request, res: Response) => {
  try {
    const { origin, destination, weight, dimensions, priority, customerId } = req.body;

    if (!origin?.address || !destination?.address || !weight) {
      return res.status(400).json({
        success: false,
        message: 'origin (address, lat, lng), destination (address, lat, lng), and weight are required',
      });
    }

    // Calculate distance
    const distanceKm = calculateDistanceKm(
      origin.lat || 19.076, origin.lng || 72.877,
      destination.lat || 28.613, destination.lng || 77.209
    );

    // Calculate price
    const pricing = calculatePrice(distanceKm, weight, priority || Priority.MEDIUM);

    // Create quote
    const quoteId = `QT-${Date.now().toString(36).toUpperCase()}`;
    const quote = new Quote({
      quoteId,
      customerId: customerId || '000000000000000000000000',
      origin: {
        address: origin.address,
        lat: origin.lat || 19.076,
        lng: origin.lng || 72.877,
      },
      destination: {
        address: destination.address,
        lat: destination.lat || 28.613,
        lng: destination.lng || 77.209,
      },
      weight,
      dimensions: dimensions || { length: 0, width: 0, height: 0 },
      priority: priority || Priority.MEDIUM,
      distanceKm,
      estimatedCost: pricing.total,
      breakdown: {
        baseFee: pricing.baseFee,
        distanceCharge: pricing.distanceCharge,
        weightSurcharge: pricing.weightSurcharge,
        priorityMultiplier: pricing.priorityMultiplier,
        tax: pricing.tax,
      },
      status: QuoteStatus.PENDING,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    await quote.save();

    res.status(201).json({
      success: true,
      message: 'Quote generated successfully',
      data: quote,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET MY QUOTES (Customer) ───────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const { customerId, status } = req.query;
    const filter: any = {};
    if (customerId) filter.customerId = customerId;
    if (status) filter.status = status;

    const quotes = await Quote.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: quotes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET SINGLE QUOTE ───────────────────────────────────
router.get('/:quoteId', async (req: Request, res: Response) => {
  try {
    const quote = await Quote.findOne({ quoteId: req.params.quoteId });
    if (!quote) {
      return res.status(404).json({ success: false, message: 'Quote not found' });
    }
    res.json({ success: true, data: quote });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── ACCEPT QUOTE → CREATE SHIPMENT ────────────────────
// This is the "Quote to Order" button workflow:
// Customer clicks "Accept Quote" → auto-creates a Shipment pre-filled from the quote
router.post('/:quoteId/accept', async (req: Request, res: Response) => {
  try {
    const quote = await Quote.findOne({ quoteId: req.params.quoteId });
    if (!quote) {
      return res.status(404).json({ success: false, message: 'Quote not found' });
    }

    if (quote.status !== QuoteStatus.PENDING) {
      return res.status(400).json({
        success: false,
        message: `Quote is already ${quote.status}`,
      });
    }

    // Check expiry
    if (new Date() > quote.expiresAt) {
      quote.status = QuoteStatus.EXPIRED;
      await quote.save();
      return res.status(400).json({ success: false, message: 'Quote has expired' });
    }

    // Create shipment from quote data
    const trackingNumber = `SHP-${Date.now().toString(36).toUpperCase()}`;
    const senderContact = req.body.senderContact || { name: 'Customer', phone: '', email: '' };
    const recipientContact = req.body.recipientContact || { name: 'Recipient', phone: '', email: '' };

    const shipment = new Shipment({
      trackingNumber,
      sender: senderContact.name,
      recipient: recipientContact.name,
      origin: quote.origin.address,
      destination: quote.destination.address,
      currentLocation: quote.origin.address,
      status: ShipmentStatus.QUOTE_ACCEPTED,
      progress: 10,
      estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      updates: [
        {
          time: new Date(),
          location: quote.origin.address,
          status: `Order created from quote ${quote.quoteId}. Cost: ₹${quote.estimatedCost}`,
        },
      ],
    });

    await shipment.save();

    // Update quote status
    quote.status = QuoteStatus.CONVERTED;
    quote.convertedShipmentId = shipment._id;
    await quote.save();

    res.status(201).json({
      success: true,
      message: 'Quote accepted! Shipment created successfully.',
      data: {
        shipment: {
          trackingNumber: shipment.trackingNumber,
          status: shipment.status,
          origin: shipment.origin,
          destination: shipment.destination,
          estimatedDelivery: shipment.estimatedDelivery,
        },
        quote: {
          quoteId: quote.quoteId,
          cost: quote.estimatedCost,
          breakdown: quote.breakdown,
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
