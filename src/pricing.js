import { config } from './config.js';
import { findProduct } from './catalog.js';
import { lookupDiscount } from './discounts.js';
import { HttpError } from './errors.js';

// All money values are integer cents. Rounding happens once per component.

export function resolveLines(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, 'empty_cart', 'Cart is empty');
  }
  return items.map(({ sku, qty }) => {
    const product = findProduct(sku);
    if (!product) throw new HttpError(400, 'unknown_sku', `Unknown SKU ${sku}`);
    if (!Number.isInteger(qty) || qty < 1) throw new HttpError(400, 'bad_qty', `Bad quantity for ${sku}`);
    if (qty > product.stock) throw new HttpError(409, 'out_of_stock', `Only ${product.stock} left of ${sku}`);
    return { sku, qty, unitCents: product.priceCents, lineCents: product.priceCents * qty };
  });
}

export function taxRate(region) {
  const rate = config.taxRates[region];
  if (rate === undefined) throw new HttpError(400, 'unsupported_region', `We don't ship to ${region} yet`);
  return rate;
}

const toDollars = (cents) => cents / 100;
const toCents = (dollars) => dollars * 100;

export function quote({ items, discountCode, region }) {
  const lines = resolveLines(items);
  const discount = lookupDiscount(discountCode);
  const subtotal = lines.reduce((sum, l) => sum + toDollars(l.lineCents), 0);

  let discountAmount = 0;
  if (discount?.kind === 'percent') discountAmount = subtotal * (discount.percent / 100);
  if (discount?.kind === 'fixed') discountAmount = Math.min(toDollars(discount.amountCents), subtotal);

  const taxable = subtotal - discountAmount;
  const tax = taxable * taxRate(region);

  const freeShipping = discount?.kind === 'free_shipping' || toCents(taxable) >= config.freeShippingThresholdCents;
  const shipping = freeShipping ? 0 : toDollars(config.shippingFlatCents);

  const total = taxable + tax + shipping;
  return {
    lines,
    discount,
    subtotalCents: toCents(subtotal),
    discountCents: toCents(discountAmount),
    taxCents: toCents(tax),
    shippingCents: toCents(shipping),
    totalCents: toCents(total),
    currency: config.currency,
  };
}
