import { Router, Response, Request } from 'express';
import { User } from '../models/User';
import { Shipment } from '../models/Shipment';
import { Vehicle } from '../models/Vehicle';
import { Route } from '../models/Route';
import { Payment } from '../models/Payment';
import { SupportTicket } from '../models/SupportTicket';
import { UserRole, UserAccountStatus } from '../types';

const router = Router();

// ─── ANALYTICS DASHBOARD ────────────────────────────────
router.get('/analytics', async (req: Request, res: Response) => {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalDispatchers,
      totalDrivers,
      totalShipments,
      deliveredShipments,
      delayedShipments,
      activeRoutes,
      totalVehicles,
      openTickets,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: UserRole.CUSTOMER }),
      User.countDocuments({ role: { $in: [UserRole.DISPATCHER, UserRole.MANAGER] } }),
      User.countDocuments({ role: UserRole.DRIVER }),
      Shipment.countDocuments(),
      Shipment.countDocuments({ status: 'delivered' }),
      Shipment.countDocuments({ status: 'delayed' }),
      Route.countDocuments({ status: 'active' }),
      Vehicle.countDocuments(),
      SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
    ]);

    const deliveryRate = totalShipments > 0
      ? Math.round((deliveredShipments / totalShipments) * 100)
      : 0;

    res.json({
      success: true,
      data: {
        users: { total: totalUsers, customers: totalCustomers, dispatchers: totalDispatchers, drivers: totalDrivers },
        shipments: { total: totalShipments, delivered: deliveredShipments, delayed: delayedShipments, deliveryRate },
        fleet: { totalVehicles, activeRoutes },
        support: { openTickets },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── FINANCIALS ─────────────────────────────────────────
router.get('/financials', async (req: Request, res: Response) => {
  try {
    const payments = await Payment.find();

    const totalRevenue = payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
    const pendingPayments = payments.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0);
    const overduePayments = payments.filter(p => p.status === 'overdue').reduce((sum, p) => sum + p.amount, 0);

    res.json({
      success: true,
      data: {
        totalRevenue,
        pendingPayments,
        overduePayments,
        totalInvoices: payments.length,
        paidInvoices: payments.filter(p => p.status === 'paid').length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── USER MANAGEMENT ────────────────────────────────────
router.get('/users', async (req: Request, res: Response) => {
  try {
    const { role, status } = req.query;
    const filter: any = {};
    if (role) filter.role = role;
    if (status) filter.status = status;

    const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/users/:id/suspend', async (req: Request, res: Response) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: UserAccountStatus.SUSPENDED },
      { new: true }
    ).select('-passwordHash');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User suspended', data: user });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/users/:id/activate', async (req: Request, res: Response) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: UserAccountStatus.ACTIVE },
      { new: true }
    ).select('-passwordHash');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User activated', data: user });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/users/:id', async (req: Request, res: Response) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── DELAYED SHIPMENTS (Actionable Notifications) ───────
router.get('/delayed-shipments', async (req: Request, res: Response) => {
  try {
    const delayed = await Shipment.find({ status: 'delayed' }).sort({ updatedAt: -1 });
    res.json({ success: true, data: delayed, meta: { total: delayed.length } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
