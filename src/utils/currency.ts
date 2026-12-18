import type { BottleSize, Product } from '../types/elixir.ts';

const SIZE_MULTIPLIER: Record<BottleSize, number> = {
  '30ml': 0.72,
  '50ml': 1.0,
  '100ml': 1.48,
};

export const FREE_SHIPPING_THRESHOLD = 15000;
export const STANDARD_SHIPPING_FEE = 650;

export function getSizePrices(product: Product, size: BottleSize) {
  const mult = SIZE_MULTIPLIER[size];
  const original = Math.round((product.originalPrice * mult) / 50) * 50;
  const discounted = Math.round((product.discountedPrice * mult) / 50) * 50;
  return {
    original,
    discounted,
    savings: Math.max(0, original - discounted),
    discountPercent:
      original > discounted ? Math.round(((original - discounted) / original) * 100) : 0,
  };
}

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function calculateShipping(subtotalAfterDiscount: number): number {
  if (subtotalAfterDiscount <= 0) return 0;
  return subtotalAfterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}
