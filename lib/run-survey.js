const { spawn } = require("child_process");
const path = require("path");
const { CAMERA, OVERLAP, LIMITS, ALTITUDE, TURNAROUND, parseNumber, parseValue } = require("../public/camera");
const flightTime = require("../public/flight-time");
const { planCurves } = require("../public/curves");

// "lines": the C++ engine, straight parallel lines. "curves": passes that follow the area's shape.
const PLANNERS = ["lines", "curves"];

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function runCurves(corners, home, opts) {
  const estimate = flightTime.estimateCurves(corners, home, opts);
  if (!estimate) throw badRequest("Curved passes need an area whose sides do not cross");
  if (flightTime.isTooLong(estimate)) throw badRequest("Flight is too long");
  const { trigger_distance_m, waypoints } = planCurves(corners, home, opts);
  return Promise.resolve({ trigger_distance_m, waypoints, camera: opts.camera });
}

function runSurvey(body) {
  if (!body || typeof body !== "object") throw badRequest("Invalid request");
  const polygon = body.polygon;
  if (!Array.isArray(polygon) || polygon.length < 3 || polygon.length > 200) {
    throw badRequest("Polygon must have 3 to 200 vertices");
  }
  for (const point of polygon) {
    if (!point || !Number.isFinite(Number(point.lat)) || !Number.isFinite(Number(point.lon)) ||
        Math.abs(Number(point.lat)) > 90 || Math.abs(Number(point.lon)) > 180) {
      throw badRequest("Invalid polygon coordinates");
    }
  }
  if (!body.home) throw badRequest("Home point is required");
  const home = body.home;
  if (typeof home !== "object" || Array.isArray(home) ||
      !Number.isFinite(home.lat) || !Number.isFinite(home.lon) ||
      Math.abs(home.lat) > 90 || Math.abs(home.lon) > 180) {
    throw badRequest("Invalid home coordinates");
  }
  const input = body.camera && typeof body.camera === "object" ? body.camera : {};
  // Missing values use the defaults. A wrong value is an error, never silently replaced.
  const camera = { ...CAMERA, ...OVERLAP };
  for (const name of Object.keys(LIMITS)) {
    if (input[name] === undefined) continue;
    camera[name] = parseValue(name, input[name]);
    if (camera[name] === null) {
      throw badRequest(`Invalid camera value: ${name} must be from ${LIMITS[name][0]} to ${LIMITS[name][1]}`);
    }
  }
  const turnaround = body.turnaround_m === undefined ? TURNAROUND.value : parseNumber(body.turnaround_m, TURNAROUND.limits);
  if (turnaround === null) {
    throw badRequest(`Invalid turnaround value: must be from ${TURNAROUND.limits[0]} to ${TURNAROUND.limits[1]}`);
  }
  const altitude = body.altitude_m === undefined ? ALTITUDE.value : parseNumber(body.altitude_m, ALTITUDE.limits);
  if (altitude === null) {
    throw badRequest(`Invalid altitude value: must be from ${ALTITUDE.limits[0]} to ${ALTITUDE.limits[1]}`);
  }
  const planner = body.planner === undefined ? "lines" : body.planner;
  if (!PLANNERS.includes(planner)) throw badRequest("Invalid planner");
  // Only for curves: turn past the area's boundary, or stay inside it. The C++ engine always turns outside.
  const outside = body.turnaround_outside === undefined ? true : body.turnaround_outside;
  if (typeof outside !== "boolean") throw badRequest("Invalid turnaround_outside value");
  const corners = polygon.map(p => ({ lat: Number(p.lat), lon: Number(p.lon) }));
  if (planner === "curves") return runCurves(corners, home, { camera, alt: altitude, turnaround, outside });
  if (flightTime.isTooLong(flightTime.estimatePolygon(corners, home, { camera, alt: altitude, turnaround }))) {
    throw badRequest("Flight is too long");
  }
  const args = [
    String(altitude),
    "--sensor-width", String(camera.sensor_width_mm),
    "--sensor-height", String(camera.sensor_height_mm),
    "--focal-length", String(camera.focal_length_mm),
    "--image-width", String(camera.image_width_px),
    "--image-height", String(camera.image_height_px),
    "--front-overlap", String(camera.front_overlap_pct),
    "--side-overlap", String(camera.side_overlap_pct),
    "--turnaround", String(turnaround),
  ];
  args.push("--home", String(home.lat), String(home.lon));
  const binName = process.platform === "win32" ? "survey_cli.exe" : "survey_cli";
  const binPath = path.join(__dirname, "..", binName);
  return new Promise((resolve, reject) => {
    const child = spawn(binPath, args, { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const fail = (error) => { if (!settled) { settled = true; reject(error); } };
    const timer = setTimeout(() => child.kill(), 20000);
    child.stdout.on("data", chunk => {
      stdout += chunk;
      if (stdout.length > 8 * 1024 * 1024) child.kill();
    });
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.on("error", fail);
    child.on("close", code => {
      clearTimeout(timer);
      if (settled) return;
      if (code !== 0) return fail(new Error(`Survey engine exited with ${code}: ${stderr.slice(0, 500)}`));
      try {
        const result = JSON.parse(stdout);
        if (!Array.isArray(result.waypoints)) throw new Error("Missing waypoints");
        if (!(result.trigger_distance_m > 0)) throw new Error("Missing photo spacing");
        settled = true;
        resolve({ ...result, camera });
      } catch (error) { fail(error); }
    });
    child.stdin.on("error", fail);
    child.stdin.end(corners.map(p => `${p.lat} ${p.lon}\n`).join(""));
  });
}

module.exports = { runSurvey };
