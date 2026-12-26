const { spawn } = require("child_process");
const path = require("path");
const { CAMERA, OVERLAP } = require("../public/camera");

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function numberInRange(value, fallback, min, max) {
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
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
  // The values really used. They are returned, so the CSV never disagrees with the route.
  const camera = {
    sensor_width_mm: numberInRange(input.sensor_width_mm, CAMERA.sensor_width_mm, 0.1, 100),
    sensor_height_mm: numberInRange(input.sensor_height_mm, CAMERA.sensor_height_mm, 0.1, 100),
    focal_length_mm: numberInRange(input.focal_length_mm, CAMERA.focal_length_mm, 0.1, 200),
    image_width_px: Math.round(numberInRange(input.image_width_px, CAMERA.image_width_px, 1, 20000)),
    image_height_px: Math.round(numberInRange(input.image_height_px, CAMERA.image_height_px, 1, 20000)),
    front_overlap_pct: numberInRange(input.front_overlap_pct, OVERLAP.front_overlap_pct, 0, 95),
    side_overlap_pct: numberInRange(input.side_overlap_pct, OVERLAP.side_overlap_pct, 0, 95),
  };
  const altitude = numberInRange(body.altitude_m, 10, 1, 500);
  const args = [
    String(altitude),
    "--sensor-width", String(camera.sensor_width_mm),
    "--sensor-height", String(camera.sensor_height_mm),
    "--focal-length", String(camera.focal_length_mm),
    "--image-width", String(camera.image_width_px),
    "--image-height", String(camera.image_height_px),
    "--front-overlap", String(camera.front_overlap_pct),
    "--side-overlap", String(camera.side_overlap_pct),
    "--turnaround", String(numberInRange(body.turnaround_m, 3, 0, 100)),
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
    child.stdin.end(polygon.map(p => `${Number(p.lat)} ${Number(p.lon)}\n`).join(""));
  });
}

module.exports = { runSurvey };
