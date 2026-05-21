import { Priority, PRIORITY_MULTIPLIER } from '../types';

// ─── PRICING CONSTANTS ───────────────────────────────────
const BASE_FEE = 500;              // ₹500 flat
const RATE_PER_KM = 10;            // ₹10/km
const WEIGHT_SURCHARGE_PER_KG = 5; // ₹5/kg above threshold
const WEIGHT_THRESHOLD_KG = 50;    // free up to 50kg
const GST_RATE = 0.18;             // 18% GST

// ─── DISTANCE CALCULATION (Haversine) ────────────────────
export function calculateDistanceKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Road distance ≈ 1.3× straight-line distance
  return Math.round(R * c * 1.3);
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

// ─── PRICING ALGORITHM ──────────────────────────────────
export interface PricingBreakdown {
  baseFee: number;
  distanceCharge: number;
  weightSurcharge: number;
  priorityMultiplier: number;
  subtotal: number;
  tax: number;
  total: number;
}

export function calculatePrice(
  distanceKm: number,
  weightKg: number,
  priority: string = Priority.MEDIUM
): PricingBreakdown {
  const baseFee = BASE_FEE;
  const distanceCharge = distanceKm * RATE_PER_KM;

  // Weight surcharge only for weight above threshold
  const chargeableWeight = Math.max(0, weightKg - WEIGHT_THRESHOLD_KG);
  const weightSurcharge = chargeableWeight * WEIGHT_SURCHARGE_PER_KG;

  const multiplier = PRIORITY_MULTIPLIER[priority] || 1.0;

  const subtotal = (baseFee + distanceCharge + weightSurcharge) * multiplier;
  const tax = Math.round(subtotal * GST_RATE);
  const total = Math.round(subtotal + tax);

  return {
    baseFee,
    distanceCharge,
    weightSurcharge,
    priorityMultiplier: multiplier,
    subtotal: Math.round(subtotal),
    tax,
    total,
  };
}
