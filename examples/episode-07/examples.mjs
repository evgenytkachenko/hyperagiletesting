import { beforeCoupon, afterCoupon, acceptQuote } from './shipping.mjs';

// Set the expected fees independently, from the store's written policy.
export const orders = [
  { cart: 4999, coupon: 0,    expected: 600 },
  { cart: 5000, coupon: 0,    expected: 0 },
  { cart: 5500, coupon: 0,    expected: 0 },
  { cart: 5500, coupon: 1000, expected: 600 }
];

export function runCases(useDiscount, includeCoupon) {
  const calculate = useDiscount ? afterCoupon : beforeCoupon;
  return orders.slice(0, includeCoupon ? 4 : 3).map(order => {
    const fee = calculate(order.cart, order.coupon);
    return { ...order, fee, pass: fee === order.expected };
  });
}

// The same two correct quotes arrive in a deliberately controlled order.
// Index 0 sends request 1, index 1 sends request 2, then reply 2 beats reply 1.
export function runTimeline(step, remove = false) {
  const [first, second] = remove ? [orders[3], orders[2]] : [orders[2], orders[3]];
  const pending = new Map();
  let revision = 0, subtotal, expected, naive, guarded;
  function request(order) {
    revision++;
    subtotal = order.cart - order.coupon;
    expected = order.expected;
    const fee = afterCoupon(order.cart, order.coupon);
    pending.set(revision, { revision, fee });
    naive = null;
    guarded = { revision, quote: null };
  }
  function receive(id) {
    const reply = pending.get(id);
    naive = reply;
    guarded = acceptQuote(guarded, reply);
  }
  const events = [
    () => request(first),
    () => request(second),
    () => receive(2),
    () => receive(1)
  ];
  events.slice(0, step + 1).forEach(run => run());
  return { revision, subtotal, expected, naive, protectedQuote: guarded.quote };
}
