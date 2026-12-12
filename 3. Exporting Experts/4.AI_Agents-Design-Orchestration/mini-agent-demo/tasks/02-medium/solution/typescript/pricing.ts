/**
 * Pricing rules for the storefront.
 */

/**
 * Bulk purchase discount.
 *
 * Published rules (inclusive thresholds, highest applicable wins):
 *   10 or more units  -> 5%
 *   50 or more units  -> 10%
 *   100 or more units -> 15%
 *   fewer than 10     -> 0%
 *
 * Examples:
 *   bulkDiscount(9)   -> 0
 *   bulkDiscount(10)  -> 0.05
 *   bulkDiscount(50)  -> 0.10
 *   bulkDiscount(100) -> 0.15
 */
export function bulkDiscount(units: number): number {
  if (units >= 100) return 0.15;
  if (units >= 50) return 0.1;
  if (units >= 10) return 0.05;
  return 0;
}
