const test = require('node:test');
const assert = require('node:assert/strict');
const ft = require('../public/flight-time');

const camera = { sensor_width_mm: 3.68, sensor_height_mm: 2.76, focal_length_mm: 3.04, image_width_px: 3280, image_height_px: 2474, front_overlap_pct: 25, side_overlap_pct: 25 };
const home = { lat: 39.1010, lon: 26.4396 };
const metresNorth = (p, m) => ({ lat: p.lat + m / 6371000 * 180 / Math.PI, lon: p.lon });
const rect = (w, h) => {
  const k = Math.cos(39.1013 * Math.PI / 180);
  const dLon = w / (6371000 * k) * 180 / Math.PI;
  const dLat = h / 6371000 * 180 / Math.PI;
  return [{ lat: 39.1013, lon: 26.4397 }, { lat: 39.1013, lon: 26.4397 + dLon }, { lat: 39.1013 + dLat, lon: 26.4397 + dLon }, { lat: 39.1013 + dLat, lon: 26.4397 }];
};

test('one straight leg out and back matches the hand calculation', () => {
  // take off to 10 m, fly 100 m north at 2 m/s, RTL (climb to 15 m, 100 m back, loiter, land)
  const r = ft.routeTime([metresNorth(home, 100)], home, 10);
  const leg = 100 / 2 + 2 / 2.5;
  // one corner (the outbound leg); the RTL leg is not a waypoint corner, as in mission_info.py
  const expected = 10 + 10 / 2.5 + leg + 5 / 2.5 + leg + 5 + 5 / 1.5 + 10 / 0.5 + 3;
  assert.ok(Math.abs(r.seconds - expected) < 0.01, `${r.seconds} vs ${expected}`);
  assert.ok(Math.abs(r.distance - 200) < 0.01);
});

test('the estimate grows as the area grows', () => {
  const opts = { camera, alt: 10, turnaround: 3 };
  const times = [[30, 20], [60, 40], [100, 60], [150, 100]].map(([w, h]) => ft.estimatePolygon(rect(w, h), home, opts).seconds);
  for (let i = 1; i < times.length; i++) assert.ok(times[i] > times[i - 1], times.join(' < '));
});

test('flying higher covers the same area faster', () => {
  const low = ft.estimatePolygon(rect(100, 60), home, { camera, alt: 10, turnaround: 3 }).seconds;
  const high = ft.estimatePolygon(rect(100, 60), home, { camera, alt: 30, turnaround: 3 }).seconds;
  assert.ok(high < low, `${high} < ${low}`);
});

test('the meter is red only over 11 minutes', () => {
  assert.equal(ft.budget({ seconds: 11 * 60 }, 13).tone, 'caution');
  assert.equal(ft.budget({ seconds: 11 * 60 + 1 }, 13).tone, 'over');
  assert.equal(ft.budget(null, 13).safeSeconds, 11 * 60);
});

test('meter tones follow the share of the flight time', () => {
  assert.equal(ft.budget({ seconds: 0.5 * 780 }, 13).tone, 'ok');
  assert.equal(ft.budget({ seconds: 0.7 * 780 }, 13).tone, 'caution');
  assert.equal(ft.budget({ seconds: 0.9 * 780 }, 13).tone, 'over');
  assert.equal(ft.budget(null, 13).share, 0);
});

test('the suggested largest area really fills the battery up to the red limit', () => {
  const opts = { camera, alt: 10, turnaround: 3 };
  const poly = rect(60, 40);
  const est = ft.estimatePolygon(poly, home, opts);
  est.fixedSeconds = ft.fixedSeconds(poly, home, 10);
  const { maxAreaM2, safeSeconds } = ft.budget(est, 13);
  const side = Math.sqrt(maxAreaM2 / (60 * 40));
  const big = ft.estimatePolygon(rect(60 * side, 40 * side), home, opts);
  assert.ok(Math.abs(big.seconds - safeSeconds) / safeSeconds < 0.15, `${big.seconds} vs ${safeSeconds}`);
});

test('without Home the first corner is used as the take-off point', () => {
  const est = ft.estimatePolygon(rect(60, 40), null, { camera, alt: 10, turnaround: 3 });
  assert.ok(est.seconds > 0 && est.lines > 0);
  assert.equal(ft.formatMinutes(272.4), '4:32');
});
