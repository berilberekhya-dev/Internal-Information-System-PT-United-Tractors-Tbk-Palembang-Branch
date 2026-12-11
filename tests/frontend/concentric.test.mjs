import test from 'node:test';
import assert from 'node:assert/strict';
import {concentricRadius} from '../../design/tokens/concentric.mjs';

// The numbers of the rule as it was explained: a 12px card and a 12px button.
test('step 1: outer radius minus padding', () => {
  assert.equal(concentricRadius({outer: 12, padding: 4, own: 12}), 8);
  assert.equal(concentricRadius({outer: 20, padding: 4, own: 12}), 16);
});
test('step 2: a border counts, because the outer radius starts at the outside edge', () => {
  assert.equal(concentricRadius({outer: 12, border: 1, padding: 4, own: 12}), 7);
});
test('step 3: never below half the outer radius, then ease back to the own radius, fully back at twice the outer radius', () => {
  assert.equal(concentricRadius({outer: 12, padding: 6, own: 12}), 6);
  assert.ok(Math.abs(concentricRadius({outer: 12, padding: 8, own: 12}) - 6.2) < 0.01, 'a plain subtraction would give 4; the floor and the first ease give about 6.2');
  assert.equal(concentricRadius({outer: 12, padding: 24, own: 12}), 12);
  assert.equal(concentricRadius({outer: 12, padding: 80, own: 12}), 12);
  let last = 6;
  for (let padding = 6; padding <= 24; padding += 1) {
    const radius = concentricRadius({outer: 12, padding, own: 12});
    assert.ok(radius >= last - 1e-9, 'the radius never shrinks while the padding grows past the floor');
    last = radius;
  }
});
test('a square parent leaves the child its own radius once there is any gap', () => {
  assert.equal(concentricRadius({outer: 0, padding: 12, own: 8}), 8);
  assert.equal(concentricRadius({outer: 0, own: 8}), 0);
});
test('changing the parent radius or the padding keeps the rule true', () => {
  for (const outer of [8, 12, 16, 24]) for (const padding of [0, 2, 4, 8]) {
    const r = concentricRadius({outer, padding, own: outer});
    assert.ok(r >= outer / 2 && r <= outer, `${outer}/${padding}`);
    if (padding <= outer / 2) assert.equal(r, outer - padding);
  }
});
