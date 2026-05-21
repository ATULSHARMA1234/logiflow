import { Router } from 'express';
import authRoutes from './auth';
import fleetRoutes from './fleet';
import warehouseRoutes from './warehouse';
import shipmentRoutes from './shipment';
import orderRoutes from './orders';
import dispatchRoutes from './dispatch';
import quoteRoutes from './quotes';
import adminRoutes from './admin';
import ticketRoutes from './tickets';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is healthy',
    timestamp: new Date().toISOString(),
  });
});

// API routes
router.use('/auth', authRoutes);
router.use('/fleet', fleetRoutes);
router.use('/warehouse', warehouseRoutes);
router.use('/shipments', shipmentRoutes);
router.use('/orders', orderRoutes);
router.use('/dispatch', dispatchRoutes);
router.use('/quotes', quoteRoutes);
router.use('/admin', adminRoutes);
router.use('/tickets', ticketRoutes);

export default router;
