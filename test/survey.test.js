const test = require("node:test");
const assert = require("node:assert/strict");
const { runSurvey } = require("../lib/run-survey");
const { CAMERA, OVERLAP, LIMITS } = require("../public/camera");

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
  const [missing, three, zero] = await Promise.all([run({}), run({ turnaround_m: 3 }), run({ turnaround_m: 0 })]);
  assert.deepEqual(missing, three);
  assert.notDeepEqual(zero.waypoints, three.waypoints);
});

test("rejects malformed polygon coordinates", () => {
  assert.throws(() => runSurvey({ polygon: [{ lat: 91, lon: 0 }, ...polygon] }), { status: 400 });
});

test("requires valid Home coordinates before generating a survey", () => {
  assert.throws(() => runSurvey({ polygon, altitude_m: 10 }), { status: 400, message: "Home point is required" });
  assert.throws(() => runSurvey({ polygon, home: { lat: "39.1012", lon: 26.4398 } }), { status: 400, message: "Invalid home coordinates" });
  assert.throws(() => runSurvey({ polygon, home: { lat: 91, lon: 26.4398 } }), { status: 400, message: "Invalid home coordinates" });
});
