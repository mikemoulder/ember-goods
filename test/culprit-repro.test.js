import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkout } from '../src/checkout.js';
import { quote } from '../src/pricing.js';

test('quote returns totalCents as a positive integer in minor units (percent discount + tax)', async () => {
  const input = { items: [{ sku: 'CAP-FLARE', qty: 1 }], discountCode: 'WELCOME10', region: 'US-NY' };
  const q = quote(input);
  assert.ok(Number.isInteger(q.totalCents), `totalCents must be an integer, got ${q.totalCents}`);
  assert.ok(q.totalCents > 0, `totalCents must be positive, got ${q.totalCents}`);

  // Real gateway path: charge() rejects non-integer amounts (production failure).
  const order = await checkout(input);
  assert.equal(order.payment.status, 'succeeded');
  assert.equal(order.payment.amountCents, q.totalCents);
});
