import test from 'node:test';
import assert from 'node:assert/strict';
import { runTimeline } from './examples.mjs';

for (const example of [
  { action: 'Apply', remove: false, wrong: 4500, correct: 5100 },
  { action: 'Remove', remove: true, wrong: 6100, correct: 5500 }
]) {
  test(example.action + ' coupon, then deliver the older quote last', () => {
    const current = runTimeline(2, example.remove);
    const late = runTimeline(3, example.remove);
    assert.equal(current.naive.revision, 2);
    assert.equal(current.subtotal + current.naive.fee, example.correct);
    assert.equal(late.naive.revision, 1);
    assert.equal(late.protectedQuote.revision, 2);
    assert.equal(late.subtotal + late.naive.fee, example.wrong);
    assert.equal(late.subtotal + late.protectedQuote.fee, example.correct);
  });
}
