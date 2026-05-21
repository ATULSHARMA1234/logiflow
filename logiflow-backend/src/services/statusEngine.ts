import { SHIPMENT_TRANSITIONS } from '../types';

/**
 * Shipment Status Engine — enforces state-machine transitions.
 * A shipment cannot jump to "delivered" without passing through "in_transit" first.
 */

export class StatusEngine {
  /**
   * Check if a status transition is allowed.
   */
  static isTransitionAllowed(currentStatus: string, nextStatus: string): boolean {
    const allowed = SHIPMENT_TRANSITIONS[currentStatus];
    if (!allowed) return false;
    return allowed.includes(nextStatus);
  }

  /**
   * Get all statuses reachable from the current status.
   */
  static getAllowedTransitions(currentStatus: string): string[] {
    return SHIPMENT_TRANSITIONS[currentStatus] || [];
  }

  /**
   * Validate and return the next status, or throw an error.
   */
  static validateTransition(currentStatus: string, nextStatus: string): string {
    if (!this.isTransitionAllowed(currentStatus, nextStatus)) {
      const allowed = this.getAllowedTransitions(currentStatus);
      throw new Error(
        `Invalid status transition: "${currentStatus}" → "${nextStatus}". ` +
        `Allowed transitions: [${allowed.join(', ')}]`
      );
    }
    return nextStatus;
  }

  /**
   * Check if a status is terminal (no further transitions possible).
   */
  static isTerminal(status: string): boolean {
    const transitions = SHIPMENT_TRANSITIONS[status];
    return !transitions || transitions.length === 0;
  }

  /**
   * Calculate shipment progress percentage based on status.
   */
  static getProgress(status: string): number {
    const progressMap: Record<string, number> = {
      quote_accepted: 10,
      pending_pickup: 20,
      picked_up: 35,
      in_transit: 60,
      delayed: 55,
      out_for_delivery: 85,
      delivered: 100,
      cancelled: 0,
      returned: 100,
      // Legacy
      Pending: 5,
    };
    return progressMap[status] ?? 0;
  }
}
