// All amounts are in cents. The store checks the price after the coupon.
export function beforeCoupon(subtotal, coupon) {
  return subtotal >= 5000 ? 0 : 600;
}

export function afterCoupon(subtotal, coupon) {
  return subtotal - coupon >= 5000 ? 0 : 600;
}

// Each change to the cart creates a new revision.
export function acceptQuote(cart, reply) {
  if (reply.revision !== cart.revision) return cart;
  return { ...cart, quote: reply };
}
