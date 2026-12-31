const test = require("node:test");
const assert = require("node:assert/strict");
const { freeAreas } = require("../public/map-view");

// The free rectangle of each area, in pixels.
const boxes = (size, controls) => freeAreas(size, controls).map(a => [a.left, a.top, size.width - a.right, size.height - a.bottom]);

test("the route can use the space above the flight time or left of it", () => {
  assert.deepEqual(boxes({ width: 375, height: 568 }, { top: 107, actions: 458, info: { left: 187, top: 375 } }),
    [[26, 133, 349, 349], [26, 133, 161, 432]]);
});

test("without the flight time there is one area, down to the buttons", () => {
  assert.deepEqual(boxes({ width: 1070, height: 900 }, { top: 60, actions: 836, info: null }), [[26, 86, 1044, 810]]);
});

test("areas that are too small are left out", () => {
  assert.equal(freeAreas({ width: 442, height: 375 }, { top: 106, actions: 311, info: { left: 248, top: 227 } }).length, 1);
  assert.equal(freeAreas({ width: 300, height: 220 }, { top: 90, actions: 150, info: { left: 110, top: 100 } }).length, 0);
});
