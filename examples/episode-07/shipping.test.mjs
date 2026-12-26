import test from 'node:test';
import assert from 'node:assert/strict';
import { beforeCoupon, afterCoupon } from './shipping.mjs';
import { orders } from './examples.mjs';

const calculate = process.argv.includes('--wrong') ? beforeCoupon : afterCoupon;
const sample = process.argv.includes('--three') ? orders.slice(0, 3) : orders;
const dollars = cents => '$' + (cents / 100).toFixed(2);

for (const { cart, coupon, expected } of sample) {
  test(dollars(cart) + ' order, ' + dollars(coupon) + ' coupon', () => {
    const actual = calculate(cart, coupon);
    assert.equal(actual, expected,
      'Shipping expected ' + dollars(expected) + ', got ' + dollars(actual));
  });
}
