const test = require("node:test");
const assert = require("node:assert/strict");
const { runSurvey } = require("../lib/run-survey");
const flightTime = require("../public/flight-time");

// Local metres (x east, y north) around a point, to and from coordinates.
const ORIGIN = { lat: 39.1, lon: 26.44 };
const DEGREE = 6371000 * Math.PI / 180;
const EAST = DEGREE * Math.cos(ORIGIN.lat * Math.PI / 180);
const toLL = ([x, y]) => ({ lat: ORIGIN.lat + y / DEGREE, lon: ORIGIN.lon + x / EAST });
const toXY = p => [(p.lon - ORIGIN.lon) * EAST, (p.lat - ORIGIN.lat) * DEGREE];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function inside(area, [x, y]) {
  let yes = false;
  area.forEach(([a, b], i) => {
    const [c, d] = area[(i + 1) % area.length];
    if ((b > y) !== (d > y) && x < a + (y - b) * (c - a) / (d - b)) yes = !yes;
  });
  return yes;
}

// A narrow curved coastline, the shape this method was made for.
const COAST = [[26.7, 42.5], [56.3, 42.5], [74.2, 46.6], [88, 58.3], [93.8, 66.2], [86.7, 66.9], [81.8, 60.4],
  [74.6, 54.9], [66.2, 50.5], [55.1, 48.2], [43.1, 47.6], [31.6, 47.4], [28.2, 48]];
const BLOCK = [[0, 0], [60, 0], [60, 40], [0, 40]];
const CORNER = [[0, 0], [80, 0], [80, 20], [20, 20], [20, 80], [0, 80]];
const TRIANGLE = [[0, 0], [70, 10], [30, 60]];

const plan = (area, extra = {}) => runSurvey({
  polygon: area.map(toLL), home: toLL([area[0][0] - 10, area[0][1] - 10]), altitude_m: 10, planner: "curves", ...extra
});
// Metres of the route outside the area, all of it and with the camera on.
function metresOutside(area, waypoints) {
  let camera = false, all = 0, withCamera = 0;
  waypoints.slice(0, -1).forEach((point, i) => {
    if (point.type === "SurveyEntry") camera = true;
    if (point.type === "SurveyExit") camera = false;
    const a = toXY(point), b = toXY(waypoints[i + 1]), n = Math.ceil(distance(a, b) / .1);
    for (let k = 0; k < n; k++) {
      const t = (k + .5) / n;
      if (inside(area, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) continue;
      all += distance(a, b) / n;
      if (camera) withCamera += distance(a, b) / n;
    }
  });
  return { all, withCamera };
}
// The share of the area that no photo covers. A photo is taken at each SurveyEntry and
// InteriorTrigger, straight down, with the wide side of the camera across the flight.
function missedPercent(area, waypoints, camera) {
  const xy = waypoints.map(toXY), shapes = [];
  waypoints.forEach((point, i) => {
    if (point.type !== "SurveyEntry" && point.type !== "InteriorTrigger") return;
    let from = i, to = i + 1;
    while (to < xy.length - 1 && distance(xy[i], xy[to]) < .05 && waypoints[to].type !== "SurveyExit") to++;
    if (distance(xy[i], xy[to]) < .05) { to = i; from = i - 1; }
    const d = distance(xy[from], xy[to]), u = [(xy[to][0] - xy[from][0]) / d, (xy[to][1] - xy[from][1]) / d];
    const along = point.alt_m * camera.sensor_height_mm / camera.focal_length_mm / 2;
    const across = point.alt_m * camera.sensor_width_mm / camera.focal_length_mm / 2;
    shapes.push([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) =>
      [xy[i][0] + a * along * u[0] - b * across * u[1], xy[i][1] + a * along * u[1] + b * across * u[0]]));
  });
  let total = 0, missed = 0;
  for (let x = -1; x < 101; x += .5) for (let y = -1; y < 101; y += .5) {
    if (!inside(area, [x, y])) continue;
    total++;
    if (!shapes.some(shape => inside(shape, [x, y]))) missed++;
  }
  return 100 * missed / total;
}

test("one curved pass covers a narrow coastline and leaves it only for the turns", async () => {
  const { waypoints, camera, trigger_distance_m } = await plan(COAST);
  assert.equal(waypoints.filter(p => p.type === "SurveyEntry").length, 1);
  assert.ok(Math.abs(trigger_distance_m - 6.8092) < .001);
  const outside = metresOutside(COAST, waypoints);
  assert.ok(outside.withCamera < .1, `${outside.withCamera}`);
  assert.ok(outside.all < 5, `${outside.all}`);   // 2 m before and 2 m after
  assert.ok(missedPercent(COAST, waypoints, camera) < 2);
});

test("the camera is on only between SurveyEntry and SurveyExit, with even photo spacing", async () => {
  for (const area of [COAST, BLOCK, CORNER, TRIANGLE]) for (const outside of [true, false]) {
    const { waypoints, trigger_distance_m } = await plan(area, { turnaround_outside: outside });
    let sincePhoto = null;
    waypoints.forEach((point, i) => {
      if (sincePhoto !== null) sincePhoto += distance(toXY(waypoints[i - 1]), toXY(point));
      if (point.type === "SurveyEntry") { assert.equal(sincePhoto, null); sincePhoto = 0; }
      else if (point.type === "InteriorTrigger") { assert.ok(Math.abs(sincePhoto - trigger_distance_m) < .02); sincePhoto = 0; }
      else if (point.type === "SurveyExit") { assert.ok(sincePhoto < trigger_distance_m + .02); sincePhoto = null; }
      else assert.equal(point.type, "Turnaround");
    });
    assert.equal(sincePhoto, null);
  }
});

test("the shape is kept when the Raspberry Pi drops the InteriorTrigger points", async () => {
  for (const area of [COAST, CORNER]) for (const altitude_m of [5, 10, 20]) {
    const { waypoints } = await plan(area, { altitude_m });
    const flown = waypoints.filter(p => p.type !== "InteriorTrigger").map(toXY);
    for (const photo of waypoints.filter(p => p.type === "InteriorTrigger").map(toXY)) {
      const nearest = Math.min(...flown.slice(1).map((b, i) => {
        const a = flown[i], l = distance(a, b) || 1;
        const t = Math.max(0, Math.min(1, ((photo[0] - a[0]) * (b[0] - a[0]) + (photo[1] - a[1]) * (b[1] - a[1])) / (l * l)));
        return distance(photo, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }));
      assert.ok(nearest < .05, `${nearest}`);
    }
  }
});

test("the turn goes the chosen metres past the area, or stays in it", async () => {
  const side = value => Math.max(0, -value, value - 60);
  for (const metres of [0, 1, 3, 8]) {
    const { waypoints } = await plan(BLOCK, { turnaround_m: metres });
    const furthest = Math.max(...waypoints.map(p => side(toXY(p)[0])));
    assert.ok(Math.abs(furthest - metres) < .05, `${metres}: ${furthest}`);
  }
  const { waypoints } = await plan(BLOCK, { turnaround_outside: false });
  assert.ok(metresOutside(BLOCK, waypoints).all < .1);
});

test("starts near Home and covers simple areas, also a triangle", async () => {
  for (const area of [BLOCK, CORNER, TRIANGLE]) {
    for (const corner of area.slice(0, 2)) {
      const { waypoints, camera } = await plan(area, { home: toLL(corner) });
      assert.ok(missedPercent(area, waypoints, camera) < 1.5);
      const ends = [waypoints[0], waypoints.at(-1)].map(p => distance(toXY(p), corner));
      assert.ok(ends[0] <= ends[1] + 1);
    }
  }
});

test("a round outline with very many corners keeps its shape", async () => {
  for (const [corners, radius] of [[200, 28], [200, 36], [160, 28]]) {
    const circle = Array.from({ length: corners }, (_, i) => {
      const t = 2 * Math.PI * i / corners;
      return [50 + radius * Math.cos(t), 50 + radius * Math.sin(t)];
    });
    const { waypoints, camera } = await plan(circle);
    assert.ok(missedPercent(circle, waypoints, camera) < 1.5, `${corners} corners, ${radius} m`);
  }
});

test("the time shown before the route is the time of the route", async () => {
  for (const area of [COAST, BLOCK, CORNER]) {
    const home = toLL([0, -10]);
    const { waypoints, camera } = await plan(area, { home });
    const before = flightTime.estimateCurves(area.map(toLL), home, { camera, alt: 10, turnaround: 2, outside: true });
    assert.ok(Math.abs(before.seconds - flightTime.routeTime(waypoints, home, 10).seconds) < 1);
  }
});

test("refuses crossing sides, unknown planners and flights over 60 minutes", () => {
  const status = { status: 400 };
  assert.throws(() => plan([[0, 0], [40, 50], [40, 0], [0, 50]]), { ...status, message: /do not cross/ });
  assert.throws(() => plan(BLOCK, { planner: "other" }), { ...status, message: "Invalid planner" });
  assert.throws(() => plan(BLOCK, { turnaround_outside: "yes" }), { ...status, message: /turnaround_outside/ });
  const started = Date.now();
  for (const side of [400, 3000, 100000]) {
    assert.throws(() => plan([[0, 0], [side, 0], [side, side], [0, side]]), { ...status, message: "Flight is too long" });
  }
  assert.ok(Date.now() - started < 1500);
  // Also when the photos are only a few centimetres apart.
  assert.throws(() => plan([[0, 0], [90, 0], [90, 90], [0, 90]], { altitude_m: 3, camera: { front_overlap_pct: 95, side_overlap_pct: 95 } }), { ...status, message: "Flight is too long" });
});

test("without a choice of planner the server keeps the straight lines", async () => {
  const [missing, lines] = await Promise.all([plan(BLOCK, { planner: undefined }), plan(BLOCK, { planner: "lines" })]);
  assert.deepEqual(missing, lines);
});
