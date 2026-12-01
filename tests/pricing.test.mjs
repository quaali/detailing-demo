import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEstimate } from '../pricing.js';

test('standalone catalogue quotes remain unchanged for each body size', () => {
  for (const factor of [1, 1.2, 1.4]) {
    for (const [service, price] of Object.entries({ wash: 3500, polish: 18000, ceramic: 25000, interior: 12000 })) {
      assert.equal(calculateEstimate([service], factor).amount, price * factor);
    }
  }
});
test('adding an included wash never increases any body-treatment quote', () => {
  for (const factor of [1, 1.2, 1.4]) {
    for (const selection of [['polish'], ['ceramic'], ['polish', 'ceramic'], ['polish', 'interior'], ['ceramic', 'interior'], ['polish', 'ceramic', 'interior']]) {
      assert.equal(calculateEstimate([...selection, 'wash'], factor).amount, calculateEstimate(selection, factor).amount);
    }
  }
});
test('combined polish and ceramic charge preparation once, including SUV and interior', () => {
  assert.equal(calculateEstimate(['polish', 'ceramic']).amount, 39500);
  assert.equal(calculateEstimate(['wash', 'polish', 'ceramic', 'interior'], 1.4).amount, 72100);
});
test('all selections reconcile displayed breakdown with total and no duplicated prep', () => {
  const keys = ['wash', 'polish', 'ceramic', 'interior'];
  for (let mask = 0; mask < 16; mask++) {
    const selection = keys.filter((_, i) => mask & (1 << i));
    for (const factor of [1, 1.2, 1.4]) {
      const quote = calculateEstimate(selection, factor);
      assert.equal(quote.amount, quote.lines.reduce((sum, line) => sum + line.amount, 0));
      assert.ok(quote.lines.every(line => Number.isSafeInteger(line.amount) && line.amount >= 0));
      assert.ok(quote.lines.filter(line => line.label.includes('подготовка')).length <= 1);
    }
  }
});
test('empty, duplicate and invalid selections do not invent charges', () => {
  assert.equal(calculateEstimate([]).amount, 0);
  assert.equal(calculateEstimate(['polish', 'polish', '__proto__', 'unknown'], 'invalid').amount, 18000);
});
