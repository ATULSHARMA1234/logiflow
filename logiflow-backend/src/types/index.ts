import { Request } from 'express';

export interface IUser {
  _id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone: string;
  status: UserAccountStatus;
  profile: {
    avatar?: string;
    department?: string;
    permissions: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  ADMIN = 'admin',
  DISPATCHER = 'dispatcher',
  MANAGER = 'manager',       // legacy alias for dispatcher
  DRIVER = 'driver',
  CUSTOMER = 'customer',
}

export enum UserAccountStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  DELETED = 'deleted',
}

export interface IVehicle {
  _id: string;
  vehicleId: string;
  type: VehicleType;
  licensePlate: string;
  make: string;
  model: string;
  year: number;
  status: VehicleStatus;
  currentLocation: {
    lat: number;
    lng: number;
    address: string;
    timestamp: Date;
  };
  specifications: {
    capacity: number;
    dimensions: {
      length: number;
      width: number;
      height: number;
    };
    fuelType: string;
  };
  assignedDriver?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum VehicleType {
  TRUCK = 'Truck',
  VAN = 'Van',
  AIRCRAFT = 'Aircraft',
  CARGO_SHIP = 'Cargo Ship',
}

export enum VehicleStatus {
  ACTIVE = 'Active',         // parked, ready
  AVAILABLE = 'Available',   // ready to be assigned
  IN_TRANSIT = 'In Transit',
  MAINTENANCE = 'Maintenance',
  RETIRED = 'Retired',
}

// ─── SHIPMENT ──────────────────────────────────────────

export enum ShipmentStatus {
  QUOTE_ACCEPTED = 'quote_accepted',
  PENDING_PICKUP = 'pending_pickup',
  PICKED_UP = 'picked_up',
  IN_TRANSIT = 'in_transit',
  OUT_FOR_DELIVERY = 'out_for_delivery',
  DELIVERED = 'delivered',
  DELAYED = 'delayed',
  CANCELLED = 'cancelled',
  RETURNED = 'returned',
  // Legacy compat
  PENDING = 'Pending',
}

/** State machine: maps current status → allowed next statuses */
export const SHIPMENT_TRANSITIONS: Record<string, string[]> = {
  [ShipmentStatus.QUOTE_ACCEPTED]:    [ShipmentStatus.PENDING_PICKUP, ShipmentStatus.CANCELLED],
  [ShipmentStatus.PENDING_PICKUP]:    [ShipmentStatus.PICKED_UP, ShipmentStatus.CANCELLED],
  [ShipmentStatus.PICKED_UP]:         [ShipmentStatus.IN_TRANSIT],
  [ShipmentStatus.IN_TRANSIT]:        [ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.DELAYED],
  [ShipmentStatus.DELAYED]:           [ShipmentStatus.IN_TRANSIT, ShipmentStatus.CANCELLED],
  [ShipmentStatus.OUT_FOR_DELIVERY]:  [ShipmentStatus.DELIVERED],
  [ShipmentStatus.DELIVERED]:         [ShipmentStatus.RETURNED],
  [ShipmentStatus.CANCELLED]:         [],
  [ShipmentStatus.RETURNED]:          [],
  // Legacy
  [ShipmentStatus.PENDING]:           [ShipmentStatus.PENDING_PICKUP, ShipmentStatus.PICKED_UP, ShipmentStatus.IN_TRANSIT, ShipmentStatus.CANCELLED],
};

export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export const PRIORITY_MULTIPLIER: Record<string, number> = {
  [Priority.LOW]: 0.9,
  [Priority.MEDIUM]: 1.0,
  [Priority.HIGH]: 1.5,
  [Priority.URGENT]: 2.0,
};

// ─── QUOTE ─────────────────────────────────────────────

export enum QuoteStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  EXPIRED = 'expired',
  CONVERTED = 'converted',
}

// ─── ROUTE ─────────────────────────────────────────────

export enum RouteStatus {
  PLANNED = 'planned',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

// ─── PAYMENT ───────────────────────────────────────────

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  OVERDUE = 'overdue',
  REFUNDED = 'refunded',
}

// ─── SUPPORT ───────────────────────────────────────────

export enum TicketStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

export enum TicketPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// ─── SHARED TYPES ──────────────────────────────────────

export interface IShipment {
  _id: string;
  trackingNumber: string;
  customerId: string;
  origin: {
    address: string;
    coordinates: { lat: number; lng: number };
    contact: {
      name: string;
      phone: string;
      email: string;
    };
  };
  destination: {
    address: string;
    coordinates: { lat: number; lng: number };
    contact: {
      name: string;
      phone: string;
      email: string;
    };
  };
  package: {
    weight: number;
    dimensions: {
      length: number;
      width: number;
      height: number;
    };
    description: string;
    value: number;
  };
  status: ShipmentStatus;
  priority: Priority;
  assignedVehicle?: string;
  assignedDriver?: string;
  routeId?: string;
  estimatedDelivery?: Date;
  actualDelivery?: Date;
  cost: number;
  statusHistory: Array<{
    timestamp: Date;
    status: string;
    location: string;
    updatedBy: string;
    notes?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IWarehouse {
  _id: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  capacity: number;
  currentUtilization: number;
  managerId: string;
  zones: Array<{
    name: string;
    capacity: number;
    currentStock: number;
  }>;
  operatingHours: {
    open: string;
    close: string;
    days: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface IActivity {
  _id: string;
  vehicle: string;
  action: string;
  location: string;
  time: string;
}

export interface FleetStats {
  total: number;
  active: number;
  inTransit: number;
  maintenance: number;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  permissions: string[];
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: JWTPayload;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}
