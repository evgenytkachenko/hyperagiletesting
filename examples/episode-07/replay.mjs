import { runCases, runTimeline } from './examples.mjs';

const dollars = cents => '$' + cents / 100;
const shipping = fee => fee === 0 ? 'Free' : dollars(fee);

function showTests(discount, coupon) {
  const results = runCases(discount, coupon);
  const passed = results.filter(row => row.pass).length;
  const label = discount ? 'After coupon ' : 'Before coupon';
  console.log(label + '   ' + passed + '/' + results.length + ' passed');
  for (const row of results.filter(row => !row.pass)) {
    console.log('FAIL  ' + dollars(row.cart) + ' order, ' + dollars(row.coupon) + ' coupon');
    console.log('Shipping expected ' + shipping(row.expected) + ', got ' + shipping(row.fee));
  }
}

showTests(false, false);
showTests(false, true);
showTests(true, true);

console.log('\nOlder reply arrives last');
console.log('Action          No check   Check version');
for (const remove of [false, true]) {
  const result = runTimeline(3, remove);
  const wrong = result.subtotal + result.naive.fee;
  const fixed = result.subtotal + result.protectedQuote.fee;
  const action = remove ? 'Remove coupon' : 'Apply coupon ';
  console.log(action + '   ' + dollars(wrong) + '        ' + dollars(fixed));
}
