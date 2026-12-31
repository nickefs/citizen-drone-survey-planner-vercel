const test = require("node:test");
const assert = require("node:assert/strict");
const { runSurvey } = require("../lib/run-survey");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { CAMERA, OVERLAP, LIMITS, ALTITUDE, TURNAROUND } = require("../public/camera");

const polygon = [
  { lat: 39.1010, lon: 26.4395 },
  { lat: 39.1015, lon: 26.4405 },
  { lat: 39.1008, lon: 26.4410 },
];

test("generates survey waypoints with the original C++ engine", async () => {
  const result = await runSurvey({ polygon, altitude_m: 10, home: { lat: 39.1012, lon: 26.4398 } });
  assert.ok(result.waypoints.length > 0);
  assert.equal(result.waypoints[0].type, "Turnaround");
  assert.ok(result.waypoints[0].lat > 39.1005 && result.waypoints[0].lat < 39.102);
  assert.equal(result.waypoints[0].alt_m, 10);
});

test("home selects a survey start near takeoff without exporting a home waypoint", async () => {
  const southwestHome = { lat: 39.1, lon: 26.439 };
  const southeastHome = { lat: 39.1, lon: 26.442 };
  const [southwest, southeast] = await Promise.all([
    runSurvey({ polygon, altitude_m: 30, home: southwestHome }),
    runSurvey({ polygon, altitude_m: 30, home: southeastHome }),
  ]);
  assert.ok(southwest.waypoints[0].lon < 26.44, "southwest Home should start on the nearby side");
  assert.ok(southeast.waypoints[0].lon > 26.44, "southeast Home should start on the nearby side");
  assert.ok(southwest.waypoints.every(point => point.type !== "Home"));
  assert.ok(southeast.waypoints.every(point => point.type !== "Home"));
});

test("returns the photo spacing for the chosen camera and overlap", async () => {
  const home = { lat: 39.1012, lon: 26.4398 };
  const spacing = async camera => (await runSurvey({ polygon, altitude_m: 10, home, camera })).trigger_distance_m;
  assert.ok(Math.abs(await spacing({}) - 6.8092) < 0.001);
  assert.ok(Math.abs(await spacing({ front_overlap_pct: 75 }) - 2.2697) < 0.001);
  assert.ok(Math.abs(await spacing({ focal_length_mm: 6 }) - 3.45) < 0.001);
});

test("returns the camera used for the route, with camera.js as the default", async () => {
  const home = { lat: 39.1012, lon: 26.4398 };
  const used = async camera => (await runSurvey({ polygon, altitude_m: 10, home, camera })).camera;
  assert.deepEqual(await used(undefined), { ...CAMERA, ...OVERLAP });
  assert.equal((await used({ focal_length_mm: 6 })).focal_length_mm, 6);
});

test("rejects wrong camera values instead of using the defaults", async () => {
  const home = { lat: 39.1012, lon: 26.4398 };
  const run = camera => runSurvey({ polygon, altitude_m: 10, home, camera });
  for (const [name, [min, max]] of Object.entries(LIMITS)) {
    for (const value of [min - 1, max + 1, "", "abc", null, NaN]) {
      assert.throws(() => run({ [name]: value }), { status: 400, message: new RegExp(`Invalid camera value: ${name}`) });
    }
  }
  assert.equal((await run({ front_overlap_pct: 0 })).camera.front_overlap_pct, 0);
  assert.equal((await run({ focal_length_mm: "6" })).camera.focal_length_mm, 6);
});

test("rejects a wrong turnaround, and uses the default only when it is missing", async () => {
  const run = extra => runSurvey({ polygon, altitude_m: 10, home: { lat: 39.1012, lon: 26.4398 }, ...extra });
  for (const turnaround_m of ["", "abc", null, NaN, -1, 101]) {
    assert.throws(() => run({ turnaround_m }), { status: 400, message: /Invalid turnaround value/ });
  }
  assert.equal(TURNAROUND.value, 2);
  const [missing, two, zero] = await Promise.all([run({}), run({ turnaround_m: 2 }), run({ turnaround_m: 0 })]);
  assert.deepEqual(missing, two);
  assert.notDeepEqual(zero.waypoints, two.waypoints);
});

test("never plans above 40 m, and uses the default altitude only when it is missing", async () => {
  const run = extra => runSurvey({ polygon, home: { lat: 39.1012, lon: 26.4398 }, ...extra });
  assert.deepEqual(ALTITUDE.limits, [1, 40]);
  for (const altitude_m of ["", "abc", null, NaN, 0, 40.1, 500]) {
    assert.throws(() => run({ altitude_m }), { status: 400, message: /Invalid altitude value/ });
  }
  const [missing, top] = await Promise.all([run({}), run({ altitude_m: 40 })]);
  assert.ok(missing.waypoints.every(point => point.alt_m === 10));
  assert.ok(top.waypoints.every(point => point.alt_m === 40));
});

test("the page shows the same altitude limit", () => {
  const page = name => readFileSync(path.join(__dirname, "../public", name), "utf8");
  assert.match(page("index.html"), /id="altInput"[^>]* min="1" max="40"/);
  assert.match(page("index.html"), new RegExp(`const DEFAULT_ALT = ${ALTITUDE.value};`));
  for (const text of ["metres, up to 40", "between 1 and 40 metres", "μέτρα, έως 40", "από 1 έως 40 μέτρα"]) {
    assert.ok(page("preferences.js").includes(text), text);
  }
});

// A square with sides of the given metres, starting at Home.
const home = { lat: 39.1, lon: 26.4 };
const square = side => {
  const lat = home.lat + side / 111195, lon = home.lon + side / (111195 * Math.cos(39.1 * Math.PI / 180));
  return [home, { lat: home.lat, lon }, { lat, lon }, { lat, lon: home.lon }];
};

test("a flight over 60 minutes is refused at once, however big the area", () => {
  const started = Date.now();
  for (const side of [300, 1000, 5000, 100000, 3000000]) {
    assert.throws(() => runSurvey({ polygon: square(side), home, altitude_m: 10 }), { status: 400, message: "Flight is too long" });
  }
  const farHome = { lat: 40.1, lon: 26.4 };
  assert.throws(() => runSurvey({ polygon: square(50), home: farHome }), { status: 400, message: "Flight is too long" });
  assert.ok(Date.now() - started < 1000);
});

test("a flight between the red limit and 60 minutes still gets a route", async () => {
  const { estimatePolygon } = require("../public/flight-time");
  const { seconds } = estimatePolygon(square(180), home, { camera: { ...CAMERA, ...OVERLAP }, alt: 10, turnaround: 3 });
  assert.ok(seconds > 11 * 60 && seconds < 60 * 60, `${seconds}`);
  assert.ok((await runSurvey({ polygon: square(180), home, altitude_m: 10 })).waypoints.length > 0);
});

test("rejects malformed polygon coordinates", () => {
  assert.throws(() => runSurvey({ polygon: [{ lat: 91, lon: 0 }, ...polygon] }), { status: 400 });
});

test("requires valid Home coordinates before generating a survey", () => {
  assert.throws(() => runSurvey({ polygon, altitude_m: 10 }), { status: 400, message: "Home point is required" });
  assert.throws(() => runSurvey({ polygon, home: { lat: "39.1012", lon: 26.4398 } }), { status: 400, message: "Invalid home coordinates" });
  assert.throws(() => runSurvey({ polygon, home: { lat: 91, lon: 26.4398 } }), { status: 400, message: "Invalid home coordinates" });
});
