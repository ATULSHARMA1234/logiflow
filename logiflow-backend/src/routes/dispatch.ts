import { Router, Response, Request } from 'express';
import { Route } from '../models/Route';
import { Shipment } from '../models/Shipment';
import { Vehicle } from '../models/Vehicle';
import { User } from '../models/User';
import { StatusEngine } from '../services/statusEngine';
import { ShipmentStatus, RouteStatus, VehicleStatus, UserRole } from '../types';

const router = Router();

// ─── GET AVAILABLE DRIVERS & VEHICLES FOR ASSIGNMENT ────
// Dispatcher clicks "Assign Driver" → gets filtered list of ONLY available resources
router.get('/available-resources', async (req: Request, res: Response) => {
  try {
    // Find drivers not currently on an active route
    const activeRouteDriverIds = await Route.find({
      status: { $in: [RouteStatus.PLANNED, RouteStatus.ACTIVE] },
    }).distinct('driverId');

    const availableDrivers = await User.find({
      role: { $in: [UserRole.DRIVER] },
      _id: { $nin: activeRouteDriverIds },
    }).select('firstName lastName phone email');

    // Find vehicles not currently assigned to active routes
    const activeRouteVehicleIds = await Route.find({
      status: { $in: [RouteStatus.PLANNED, RouteStatus.ACTIVE] },
    }).distinct('vehicleId');

    const availableVehicles = await Vehicle.find({
      status: { $in: [VehicleStatus.ACTIVE, VehicleStatus.AVAILABLE] },
      _id: { $nin: activeRouteVehicleIds },
    }).select('vehicleId type licensePlate specifications.capacity currentLocation');

    res.json({
      success: true,
      data: {
        drivers: availableDrivers,
        vehicles: availableVehicles,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET COMPATIBLE VEHICLES FOR A SPECIFIC SHIPMENT ────
// Filters vehicles whose capacity ≥ shipment weight and dimensions fit
router.get('/compatible-vehicles/:shipmentId', async (req: Request, res: Response) => {
  try {
    const shipment = await Shipment.findById(req.params.shipmentId);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    // Get package specs from the shipment (handle both old and new schema)
    const weight = (shipment as any).package?.weight || 0;
    const dims = (shipment as any).package?.dimensions || { length: 0, width: 0, height: 0 };

    const activeRouteVehicleIds = await Route.find({
      status: { $in: [RouteStatus.PLANNED, RouteStatus.ACTIVE] },
    }).distinct('vehicleId');

    // Find vehicles that:
    // 1. Are available (not on active routes)
    // 2. Have enough capacity for the shipment weight
    // 3. Dimensions can fit the package
    const compatibleVehicles = await Vehicle.find({
      status: { $in: [VehicleStatus.ACTIVE, VehicleStatus.AVAILABLE] },
      _id: { $nin: activeRouteVehicleIds },
      'specifications.capacity': { $gte: weight },
      'specifications.dimensions.length': { $gte: dims.length || 0 },
      'specifications.dimensions.width': { $gte: dims.width || 0 },
      'specifications.dimensions.height': { $gte: dims.height || 0 },
    }).select('vehicleId type licensePlate specifications currentLocation make vehicleModel');

    res.json({
      success: true,
      data: compatibleVehicles,
      meta: {
        shipmentWeight: weight,
        shipmentDimensions: dims,
        totalCompatible: compatibleVehicles.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET PENDING SHIPMENTS (unassigned, awaiting route) ─
router.get('/pending-shipments', async (req: Request, res: Response) => {
  try {
    const pendingShipments = await Shipment.find({
      status: { $in: [ShipmentStatus.QUOTE_ACCEPTED, ShipmentStatus.PENDING_PICKUP, ShipmentStatus.PENDING] },
    }).sort({ createdAt: 1 }); // oldest first

    res.json({
      success: true,
      data: pendingShipments,
      meta: { total: pendingShipments.length },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── CREATE & ASSIGN ROUTE ──────────────────────────────
// The core Dispatcher workflow: select shipments → assign driver + vehicle → create route
router.post('/', async (req: Request, res: Response) => {
  try {
    const { driverId, vehicleId, shipmentIds, startTime, dispatcherId } = req.body;

    // ── Validation ──────────────────────────────────────
    if (!driverId || !vehicleId || !shipmentIds?.length) {
      return res.status(400).json({
        success: false,
        message: 'driverId, vehicleId, and at least one shipmentId are required',
      });
    }

    // 1. Verify driver exists and is a driver role
    const driver = await User.findById(driverId);
    if (!driver || driver.role !== UserRole.DRIVER) {
      return res.status(400).json({ success: false, message: 'Invalid driver' });
    }

    // 2. Check driver is not already on an active route
    const existingDriverRoute = await Route.findOne({
      driverId,
      status: { $in: [RouteStatus.PLANNED, RouteStatus.ACTIVE] },
    });
    if (existingDriverRoute) {
      return res.status(409).json({
        success: false,
        message: `Driver is already assigned to route ${existingDriverRoute.routeId}`,
      });
    }

    // 3. Verify vehicle exists and is available
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || ![VehicleStatus.ACTIVE, VehicleStatus.AVAILABLE].includes(vehicle.status as VehicleStatus)) {
      return res.status(400).json({ success: false, message: 'Vehicle is not available' });
    }

    // 4. Verify all shipments exist and are in a valid state for assignment
    const shipments = await Shipment.find({ _id: { $in: shipmentIds } });
    if (shipments.length !== shipmentIds.length) {
      return res.status(400).json({ success: false, message: 'One or more shipments not found' });
    }

    const assignableStatuses = [ShipmentStatus.QUOTE_ACCEPTED, ShipmentStatus.PENDING_PICKUP, ShipmentStatus.PENDING];
    const invalidShipments = shipments.filter(s => !assignableStatuses.includes(s.status as ShipmentStatus));
    if (invalidShipments.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Shipments not in assignable state: ${invalidShipments.map(s => s.trackingNumber).join(', ')}`,
      });
    }

    // 5. Check total weight doesn't exceed vehicle capacity
    const totalWeight = shipments.reduce((sum, s) => {
      const w = (s as any).package?.weight || 0;
      return sum + w;
    }, 0);
    if (totalWeight > vehicle.specifications.capacity) {
      return res.status(400).json({
        success: false,
        message: `Total weight (${totalWeight}kg) exceeds vehicle capacity (${vehicle.specifications.capacity}kg)`,
      });
    }

    // ── Build Waypoints ─────────────────────────────────
    // Create pickup and delivery waypoints from each shipment
    const waypoints: any[] = [];
    let waypointOrder = 0;

    // All pickups first, then all deliveries (simple ordering)
    for (const shipment of shipments) {
      const origin = (shipment as any).origin || {};
      waypoints.push({
        order: waypointOrder++,
        shipmentId: shipment._id,
        address: origin.address || origin || shipment.origin,
        lat: origin.coordinates?.lat || origin.lat || 19.076,
        lng: origin.coordinates?.lng || origin.lng || 72.877,
        type: 'pickup',
        completed: false,
      });
    }

    for (const shipment of shipments) {
      const dest = (shipment as any).destination || {};
      waypoints.push({
        order: waypointOrder++,
        shipmentId: shipment._id,
        address: dest.address || dest || shipment.destination,
        lat: dest.coordinates?.lat || dest.lat || 28.613,
        lng: dest.coordinates?.lng || dest.lng || 77.209,
        type: 'delivery',
        completed: false,
      });
    }

    // ── Calculate Route Metrics ─────────────────────────
    // Simple distance estimation between first pickup and last delivery
    let totalDistanceKm = 0;
    for (let i = 1; i < waypoints.length; i++) {
      const prev = waypoints[i - 1];
      const curr = waypoints[i];
      totalDistanceKm += haversineKm(prev.lat, prev.lng, curr.lat, curr.lng);
    }
    totalDistanceKm = Math.round(totalDistanceKm * 1.3); // road factor
    const estimatedDurationMin = Math.round(totalDistanceKm / 50 * 60); // avg 50km/h

    // ── Create Route ────────────────────────────────────
    const routeId = `RT-${Date.now().toString(36).toUpperCase()}`;
    const route = new Route({
      routeId,
      dispatcherId: dispatcherId || driverId, // fallback
      driverId,
      vehicleId,
      shipmentIds: shipments.map(s => s._id),
      waypoints,
      totalDistanceKm,
      estimatedDurationMin,
      status: RouteStatus.PLANNED,
      startTime: startTime || new Date(),
    });

    await route.save();

    // ── Update Shipments ────────────────────────────────
    // Move all shipments to "pending_pickup" and assign vehicle/driver
    for (const shipment of shipments) {
      const currentStatus = shipment.status;
      let nextStatus = ShipmentStatus.PENDING_PICKUP;

      // Use state machine — if current status can't transition, keep it
      try {
        StatusEngine.validateTransition(currentStatus, nextStatus);
      } catch {
        nextStatus = currentStatus as ShipmentStatus; // keep current if transition not valid
      }

      await Shipment.findByIdAndUpdate(shipment._id, {
        status: nextStatus,
        assignedVehicle: vehicleId,
        assignedDriver: driverId,
        routeId: route._id,
        $push: {
          updates: {
            time: new Date(),
            location: 'Dispatch Center',
            status: `Route assigned: ${routeId} | Driver: ${driver.firstName} ${driver.lastName}`,
          },
        },
      });
    }

    // ── Update Vehicle Status ───────────────────────────
    await Vehicle.findByIdAndUpdate(vehicleId, {
      status: VehicleStatus.IN_TRANSIT,
      assignedDriver: driverId,
    });

    res.status(201).json({
      success: true,
      message: 'Route created and shipments assigned successfully',
      data: {
        route: {
          routeId: route.routeId,
          driverName: `${driver.firstName} ${driver.lastName}`,
          vehicleId: vehicle.vehicleId,
          vehicleType: vehicle.type,
          shipmentCount: shipments.length,
          totalDistanceKm,
          estimatedDurationMin,
          waypointCount: waypoints.length,
          status: route.status,
        },
        assignedShipments: shipments.map(s => s.trackingNumber),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── UPDATE ROUTE STATUS (Driver) ───────────────────────
router.put('/:routeId/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const route = await Route.findOne({ routeId: req.params.routeId });
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found' });
    }

    route.status = status;
    if (status === RouteStatus.COMPLETED) {
      route.completedAt = new Date();
      // Free up the vehicle
      await Vehicle.findByIdAndUpdate(route.vehicleId, {
        status: VehicleStatus.AVAILABLE,
      });
    }
    await route.save();

    res.json({ success: true, data: route });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── COMPLETE A WAYPOINT ────────────────────────────────
router.put('/:routeId/waypoints/:waypointIndex/complete', async (req: Request, res: Response) => {
  try {
    const route = await Route.findOne({ routeId: req.params.routeId });
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found' });
    }

    const wpIndex = parseInt(req.params.waypointIndex as string, 10);
    if (wpIndex < 0 || wpIndex >= route.waypoints.length) {
      return res.status(400).json({ success: false, message: 'Invalid waypoint index' });
    }

    route.waypoints[wpIndex].completed = true;
    route.waypoints[wpIndex].actualArrival = new Date();

    // If it's a delivery waypoint, update the shipment status
    const wp = route.waypoints[wpIndex];
    if (wp.type === 'delivery' && wp.shipmentId) {
      const shipment = await Shipment.findById(wp.shipmentId);
      if (shipment) {
        try {
          const nextStatus = ShipmentStatus.DELIVERED;
          StatusEngine.validateTransition(shipment.status, nextStatus);
          shipment.status = nextStatus;
          shipment.progress = 100;
          await shipment.save();
        } catch {
          // Status transition not valid — might already be delivered
        }
      }
    }

    // If it's a pickup waypoint, move shipment to picked_up
    if (wp.type === 'pickup' && wp.shipmentId) {
      const shipment = await Shipment.findById(wp.shipmentId);
      if (shipment) {
        try {
          StatusEngine.validateTransition(shipment.status, ShipmentStatus.PICKED_UP);
          shipment.status = ShipmentStatus.PICKED_UP;
          shipment.progress = 35;
          await shipment.save();
        } catch {
          // Already picked up or invalid transition
        }
      }
    }

    // Check if all waypoints completed → mark route as completed
    const allDone = route.waypoints.every(w => w.completed);
    if (allDone) {
      route.status = RouteStatus.COMPLETED;
      route.completedAt = new Date();
      await Vehicle.findByIdAndUpdate(route.vehicleId, { status: VehicleStatus.AVAILABLE });
    }

    await route.save();
    res.json({ success: true, data: route });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── LIST ALL ROUTES ────────────────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    const filter: any = {};
    if (status) filter.status = status;

    const routes = await Route.find(filter)
      .populate('driverId', 'firstName lastName phone')
      .populate('vehicleId', 'vehicleId type licensePlate')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: routes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET SINGLE ROUTE ───────────────────────────────────
router.get('/:routeId', async (req: Request, res: Response) => {
  try {
    const route = await Route.findOne({ routeId: req.params.routeId })
      .populate('driverId', 'firstName lastName phone email')
      .populate('vehicleId', 'vehicleId type licensePlate specifications')
      .populate('shipmentIds', 'trackingNumber status origin destination');

    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found' });
    }
    res.json({ success: true, data: route });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── HELPER: Haversine formula ──────────────────────────
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default router;
