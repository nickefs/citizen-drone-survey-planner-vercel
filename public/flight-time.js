// Flight-time estimate for a survey, shared by the browser and the tests.
//
// The numbers match the companion computer's mission_info.py (taken from the
// drone's ArduPilot parameter file) and the mission it builds: take off at
// Home, fly the survey at 2 m/s, then RTL (climb to 15 m, fly home, land).
// Change them here if the drone's parameters change.
(function (root) {
  const curves = typeof module !== 'undefined' ? require('./curves') : root.curves;
  const FLIGHT = {
    surveySpeed: 2.0,     // DO_CHANGE_SPEED set by the companion converter (m/s)
    climbSpeed: 2.5,      // WPNAV_SPEED_UP
    descentSpeed: 1.5,    // WPNAV_SPEED_DN
    landSpeed: 0.5,       // LAND_SPEED (last 10 m)
    landAltLow: 10,       // LAND_ALT_LOW (m)
    rtlAlt: 15,           // RTL_ALT (m)
    rtlLoiter: 5,         // RTL_LOIT_TIME (s)
    accel: 2.5,           // WPNAV_ACCEL (m/s²)
    cornerExtra: 3,       // slow-down and yaw at each corner (s)
    armTakeoffExtra: 10,  // arming, spool-up, takeoff settling (s)
    straightDeg: 20,      // heading change below this = flies straight through
    turnPenalty: 25       // same route cost as the C++ engine (m per line change)
  };
  // The meter is red for flights over 11 minutes, with the drone's 13-minute battery.
  // If the battery time in the settings changes, the red limit moves with it.
  const RED_MINUTES = 11;
  const BATTERY_MINUTES = 13;
  const SAFE_SHARE = RED_MINUTES / BATTERY_MINUTES;
  // Longer plans are not calculated at all: a huge area would freeze the page and the server.
  const MAX_PLAN_MINUTES = 60;
  const CAUTION_SHARE = 0.6;
  const R = 6371000;
  const rad = deg => deg * Math.PI / 180;

  // Local flat projection around an origin (metres east/north): same as the C++ engine.
  function projector(origin) {
    const k = Math.cos(rad(origin.lat));
    return {
      toXY: p => ({ x: rad(p.lon - origin.lon) * R * k, y: rad(p.lat - origin.lat) * R }),
      toLL: p => ({ lat: origin.lat + p.y / R * 180 / Math.PI, lon: origin.lon + p.x / (R * k) * 180 / Math.PI })
    };
  }

  function legTime(dist, speed) {
    if (dist <= 0) return 0;
    const accelDist = speed * speed / FLIGHT.accel;
    if (dist >= accelDist) return dist / speed + speed / FLIGHT.accel;
    return 2 * Math.sqrt(dist / FLIGHT.accel);
  }

  // Seconds and metres for: take off at Home, fly the points in order, RTL and land.
  // points: [{lat, lon}], home: {lat, lon} (defaults to the first point), alt: survey altitude (m).
  function routeTime(points, home, alt) {
    if (!points.length) return { seconds: 0, distance: 0 };
    const start = home || points[0];
    const proj = projector(start);
    // Without the photo points: the Raspberry Pi drops them, and legs under 0.5 m do not count below.
    const xy = [{ x: 0, y: 0 }, ...points.filter(p => p.type !== 'InteriorTrigger').map(proj.toXY)];
    let seconds = FLIGHT.armTakeoffExtra + alt / FLIGHT.climbSpeed;
    let distance = 0;
    let corners = 0;
    let prevBearing = null;
    for (let i = 1; i < xy.length; i++) {
      const dx = xy[i].x - xy[i - 1].x;
      const dy = xy[i].y - xy[i - 1].y;
      const d = Math.hypot(dx, dy);
      distance += d;
      if (d <= 0.5) continue;
      const bearing = Math.atan2(dx, dy) * 180 / Math.PI;
      const turn = prevBearing === null ? 180 : Math.abs(((bearing - prevBearing + 540) % 360) - 180);
      if (turn < FLIGHT.straightDeg) seconds += d / FLIGHT.surveySpeed;
      else { seconds += legTime(d, FLIGHT.surveySpeed); corners++; }
      prevBearing = bearing;
    }
    // RTL: climb to RTL_ALT, return (assumed at survey speed, on the safe side), loiter, land.
    let a = alt;
    if (a < FLIGHT.rtlAlt) { seconds += (FLIGHT.rtlAlt - a) / FLIGHT.climbSpeed; a = FLIGHT.rtlAlt; }
    const last = xy[xy.length - 1];
    const back = Math.hypot(last.x, last.y);
    distance += back;
    seconds += legTime(back, FLIGHT.surveySpeed) + FLIGHT.rtlLoiter;
    seconds += Math.max(0, a - FLIGHT.landAltLow) / FLIGHT.descentSpeed + Math.min(a, FLIGHT.landAltLow) / FLIGHT.landSpeed;
    seconds += corners * FLIGHT.cornerExtra;
    return { seconds, distance };
  }

  // Survey lines across a polygon (local xy) at one angle: [[A, B], ...] in flight order.
  function linesAtAngle(poly, angleDeg, spacing) {
    const t = rad(angleDeg);
    const dir = { x: Math.sin(t), y: Math.cos(t) };
    const nrm = { x: Math.cos(t), y: -Math.sin(t) };
    const offs = poly.map(p => p.x * nrm.x + p.y * nrm.y);
    const lo = Math.min(...offs);
    const hi = Math.max(...offs);
    const lines = [];
    for (let o = lo + spacing / 2; o < hi; o += spacing) {
      let sMin = Infinity, sMax = -Infinity;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        const na = offs[i], nb = offs[(i + 1) % poly.length];
        if ((na - o) * (nb - o) > 0 || na === nb) continue;
        const k = (o - na) / (nb - na);
        const s = (a.x + k * (b.x - a.x)) * dir.x + (a.y + k * (b.y - a.y)) * dir.y;
        sMin = Math.min(sMin, s); sMax = Math.max(sMax, s);
      }
      if (sMax - sMin > 0.01) {
        const at = s => ({ x: o * nrm.x + s * dir.x, y: o * nrm.y + s * dir.y });
        lines.push([at(sMin), at(sMax), dir]);
      }
    }
    return lines;
  }

  // Key points of the lawn-mower route (turnaround, entry, exit, turnaround per line).
  function lawnMower(lines, turnaround, reverseOrder, flipFirst) {
    const ordered = reverseOrder ? lines.slice().reverse() : lines;
    const out = [];
    ordered.forEach(([a, b, dir], i) => {
      const forward = (i % 2 === 0) !== flipFirst;
      const [p, q] = forward ? [a, b] : [b, a];
      const sx = forward ? dir.x : -dir.x, sy = forward ? dir.y : -dir.y;
      if (turnaround > 0) out.push({ x: p.x - sx * turnaround, y: p.y - sy * turnaround });
      out.push(p, q);
      if (turnaround > 0) out.push({ x: q.x + sx * turnaround, y: q.y + sy * turnaround });
    });
    return out;
  }

  function pathCost(points, home, lineCount) {
    let total = Math.hypot(points[0].x - home.x, points[0].y - home.y);
    for (let i = 1; i < points.length; i++) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    return total + Math.max(0, lineCount - 1) * FLIGHT.turnPenalty;
  }

  function polygonAreaM2(poly) {
    let a = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      a += p.x * q.y - q.x * p.y;
    }
    return Math.abs(a) / 2;
  }

  // Line spacing from the camera, same formula as the C++ engine.
  function lineSpacing(camera, alt) {
    const footprintW = alt * camera.sensor_width_mm / camera.focal_length_mm;
    return Math.max(0.5, footprintW * (1 - camera.side_overlap_pct / 100));
  }

  // Area and line spacing, and for an area far over the limit a rough time instead of a plan.
  function measure(polygon, home, opts) {
    const proj = projector(home || polygon[0]);
    const poly = polygon.map(proj.toXY);
    const spacing = lineSpacing(opts.camera, opts.alt);
    const area = polygonAreaM2(poly);
    const size = axis => Math.max(...poly.map(p => p[axis])) - Math.min(...poly.map(p => p[axis]));
    const distance = Math.max(area / spacing, size('x'), size('y'));
    const seconds = distance / FLIGHT.surveySpeed;
    const rough = seconds > 2 * MAX_PLAN_MINUTES * 60 ? { seconds, distance, area, lines: 0, rough: true } : null;
    return { proj, poly, spacing, area, rough };
  }

  // Estimate for the curved passes: it plans the route itself, without choosing the first photos.
  // null if the area cannot be used for curved passes.
  function estimateCurves(polygon, home, opts) {
    if (!polygon || polygon.length < 3 || !curves.isUsable(polygon)) return null;
    const { area, rough } = measure(polygon, home, opts);
    if (rough) return rough;
    const plan = curves.planCurves(polygon, home, { ...opts, photos: false });
    return { ...routeTime(plan.waypoints, home, opts.alt), area, lines: plan.passes };
  }

  // Estimate for a polygon that has not been sent to the engine yet. Like the engine it
  // tries line angles and start corners and keeps the shortest route from Home.
  // polygon: [{lat, lon}] (3+), home: {lat, lon} or null.
  // For an area far over the limit it returns only a rough time (rough: true), without trying the lines.
  function estimatePolygon(polygon, home, opts) {
    if (!polygon || polygon.length < 3) return null;
    const { proj, poly, spacing, area, rough } = measure(polygon, home, opts);
    if (rough) return rough;
    const homeXY = { x: 0, y: 0 };
    let best = null;
    const tryAngle = angle => {
      const lines = linesAtAngle(poly, angle, spacing);
      if (!lines.length) return;
      for (const reverseOrder of [false, true]) {
        for (const flipFirst of [false, true]) {
          const pts = lawnMower(lines, opts.turnaround, reverseOrder, flipFirst);
          const cost = pathCost(pts, homeXY, lines.length);
          if (!best || cost < best.cost) best = { cost, angle, pts, lines: lines.length };
        }
      }
    };
    for (let a = -90; a <= 90; a += 5) tryAngle(a);
    if (best) for (let a = best.angle - 4; a <= best.angle + 4; a += 1) tryAngle(a);
    if (!best) return { seconds: 0, distance: 0, area, lines: 0 };
    const { seconds, distance } = routeTime(best.pts.map(proj.toLL), home, opts.alt);
    return { seconds, distance, area, lines: best.lines };
  }

  const isTooLong = estimate => Boolean(estimate) && estimate.seconds > MAX_PLAN_MINUTES * 60;

  // Meter state for an estimate against the battery's flight time (minutes).
  function budget(estimate, flightMinutes) {
    const limit = flightMinutes * 60;
    const share = estimate ? estimate.seconds / limit : 0;
    const tone = share <= CAUTION_SHARE ? 'ok' : share <= SAFE_SHARE ? 'caution' : 'over';
    let maxAreaM2 = null;
    // Survey time grows roughly with area; the fixed part (takeoff, trip, RTL, landing)
    // does not. Scale the area to what fits in the safe share of the battery.
    if (estimate && estimate.area > 0 && estimate.fixedSeconds != null && estimate.seconds > estimate.fixedSeconds) {
      const perM2 = (estimate.seconds - estimate.fixedSeconds) / estimate.area;
      maxAreaM2 = Math.max(0, (limit * SAFE_SHARE - estimate.fixedSeconds) / perM2);
    }
    return { share, tone, limitSeconds: limit, safeSeconds: limit * SAFE_SHARE, maxAreaM2 };
  }

  // Time that does not depend on the area: take off, fly to the area and back, land.
  function fixedSeconds(polygon, home, alt) {
    if (!polygon || polygon.length < 3) return 0;
    const origin = home || polygon[0];
    const proj = projector(origin);
    const nearest = polygon.map(proj.toXY).reduce((m, p) => Math.min(m, Math.hypot(p.x, p.y)), Infinity);
    const toArea = proj.toLL({ x: 0, y: nearest });
    return routeTime([toArea], home || origin, alt).seconds;
  }

  function formatMinutes(seconds) {
    const s = Math.max(0, Math.round(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  const api = { FLIGHT, RED_MINUTES, BATTERY_MINUTES, MAX_PLAN_MINUTES, SAFE_SHARE, CAUTION_SHARE, routeTime, estimatePolygon, estimateCurves, isTooLong, fixedSeconds, budget, lineSpacing, formatMinutes };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof window !== 'undefined') root.flightTime = api;
})(typeof window !== 'undefined' ? window : globalThis);
