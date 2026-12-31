// Curved-route planner for beaches and other strips: every pass follows the shape of the area.
//
// The route method is V3 of the Beach Lab prototype (geometry.js). What this file adds is the
// planner's own camera, overlap, Home and turnaround, and the same waypoint types as the
// C++ engine, so the exported CSV and the Raspberry Pi need no change.
// Shared by the server (the route) and the browser (the flight-time estimate).
(function (root) {
  const R = 6371000;
  const DEGREE = R * Math.PI / 180;

  // ---- Small vector helpers. Points are [x, y] in metres, x east and y south. ----
  const add = ([x, y], [a, b]) => [x + a, y + b];
  const sub = ([x, y], [a, b]) => [x - a, y - b];
  const mul = ([x, y], s) => [x * s, y * s];
  const dot = ([x, y], [a, b]) => x * a + y * b;
  const cross = ([x, y], [a, b]) => x * b - y * a;
  const len = v => Math.hypot(...v);
  const dist = (a, b) => len(sub(a, b));
  const unit = v => mul(v, 1 / (len(v) || 1));
  const mix = (a, b, t) => add(a, mul(sub(b, a), t));
  const lengthOf = p => p.slice(1).reduce((s, b, i) => s + dist(p[i], b), 0);

  function along(p, d) {
    for (let i = 1; i < p.length; i++) {
      const l = dist(p[i - 1], p[i]);
      if (d <= l && l) return mix(p[i - 1], p[i], d / l);
      d -= l;
    }
    return p.at(-1);
  }
  function inside(p, [x, y]) {
    let yes = false;
    p.forEach(([a, b], i) => {
      const [c, d] = p[(i + 1) % p.length];
      if ((b > y) !== (d > y) && x < a + (y - b) * (c - a) / (d - b)) yes = !yes;
    });
    return yes;
  }
  function hit(a, b, c, d) {
    const u = sub(b, a), v = sub(d, c), w = sub(c, a), k = cross(u, v);
    if (Math.abs(k) < 1e-8) return false;
    const t = cross(w, v) / k, s = cross(w, u) / k;
    return t >= 0 && t <= 1 && s >= 0 && s <= 1;
  }
  const edges = (p, fn) => p.some((a, i) => fn(a, p[(i + 1) % p.length], i));
  const contained = (p, a, b) => inside(p, a) && inside(p, b) && !edges(p, (c, d) => hit(a, b, c, d));
  // At least four corners, no side under 1 m and no sides that cross.
  function valid(p) {
    return p.length >= 4 && !edges(p, (a, b, i) => dist(a, b) < 1 ||
      edges(p, (c, d, j) => j > i + 1 && !(i === 0 && j === p.length - 1) && hit(a, b, c, d)));
  }
  function bend(a, b, c) {
    const u = sub(b, a), v = sub(c, b);
    return Math.atan2(Math.abs(cross(u, v)), dot(u, v)) * 180 / Math.PI;
  }

  // ---- The two long sides of the area ----
  // Treat two non-adjacent edges as ends. Prefer long, matched shores and transverse ends.
  function sides(p) {
    let best = -Infinity, result;
    for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) {
      const a = p.slice(i + 1, j + 1), b = p.slice(j + 1).concat(p.slice(0, i + 1)).reverse();
      if (b.length < 2) continue;
      const la = lengthOf(a), lb = lengthOf(b);
      if (Math.min(la, lb) <= best) continue;   // the cost below is never negative
      const A = t => along(a, t * la), B = t => along(b, t * lb);
      let cost = 0;
      for (let k = 0; k <= 8; k++) {
        const t = k / 8, u = A(t), v = B(t), w = sub(v, u);
        const dir = unit(sub(add(A(Math.min(1, t + .08)), B(Math.min(1, t + .08))), add(A(Math.max(0, t - .08)), B(Math.max(0, t - .08)))));
        cost += len(w) + 2 * Math.abs(dot(w, dir)) + (inside(p, mix(u, v, .5)) || !k || k === 8 ? 0 : 1000);
      }
      const score = Math.min(la, lb) - cost / 9;
      if (score > best) { best = score; result = [A, B, Math.max(la, lb)]; }
    }
    return result;
  }
  // Disregard near-collinear end corners when pairing the sides. Every corner left out must be
  // near the new side, or the many small bends of a densely drawn curve would all be left out.
  function shoreOutline(p, tol) {
    const kept = p.map((_, i) => i);
    for (let i = kept.length - 1; i >= 0 && kept.length > 4; i--) {
      const from = kept[(i + kept.length - 1) % kept.length], to = kept[(i + 1) % kept.length];
      const a = p[from], b = sub(p[to], a);
      let near = true;
      for (let k = (from + 1) % p.length; near && k !== to; k = (k + 1) % p.length) {
        const v = sub(p[k], a);
        near = dot(v, b) > 0 && dot(v, b) < dot(b, b) && Math.abs(cross(v, unit(b))) < tol;
      }
      if (near) kept.splice(i, 1);
    }
    const q = kept.map(i => p[i]);
    return valid(q) ? q : p;
  }

  // ---- One pass: smooth line, few points ----
  function simplify(p, tol) {
    const a = p[0], b = p.at(-1), v = unit(sub(b, a));
    let peak = tol, k = 0;
    for (let i = 1; i < p.length - 1; i++) {
      const d = Math.abs(cross(v, sub(p[i], a)));
      if (d > peak) { peak = d; k = i; }
    }
    return k ? simplify(p.slice(0, k + 1), tol).slice(0, -1).concat(simplify(p.slice(k), tol)) : [a, b];
  }
  // How far a simplified line may move sideways: a part of the shared footprint and of the spacing.
  const tolerance = (width, sideOverlap) =>
    Math.max(.05, Math.min(1, width * sideOverlap / 400, width * (1 - sideOverlap / 100) / 5));
  // Smooth short saw-tooth deviations before fitting arcs. Both end points stay.
  function soften(points, step) {
    const distances = [0];
    for (let k = 1; k < points.length; k++) distances.push(distances[k - 1] + dist(points[k - 1], points[k]));
    return points.map((point, i) => {
      const radius = Math.min(step * 1.35, distances[i], distances.at(-1) - distances[i]);
      if (radius < 1) return point;
      let sum = [0, 0], weight = 0;
      for (let k = i; k >= 0 && distances[i] - distances[k] <= radius; k--) {
        const w = 1 - (distances[i] - distances[k]) / radius;
        sum = add(sum, mul(points[k], w)); weight += w;
      }
      for (let k = i + 1; k < points.length && distances[k] - distances[i] <= radius; k++) {
        const w = 1 - (distances[k] - distances[i]) / radius;
        sum = add(sum, mul(points[k], w)); weight += w;
      }
      const mean = mul(sum, 1 / weight);
      return mix(point, mean, Math.min(1, step * .22 / (dist(point, mean) || 1)));
    });
  }
  function sharpBends(line) {
    let count = 0;
    for (let k = 1; k + 1 < line.length; k++) if (bend(line[k - 1], line[k], line[k + 1]) >= 30) count++;
    return count;
  }
  // Round a corner only if a tangent arc fits on both neighbouring legs. Otherwise a tight
  // bend ends one photo run and starts the next: the camera is off while the drone turns.
  function roundPass(line, p, radius) {
    const runs = [];
    let run = [line[0]];
    for (let i = 1; i < line.length - 1; i++) {
      const a = line[i - 1], b = line[i], c = line[i + 1], angle = bend(a, b, c);
      if (angle < 5) { run.push(b); continue; }
      const u = unit(sub(b, a)), w = unit(sub(c, b)), sign = Math.sign(cross(u, w));
      const theta = angle * Math.PI / 180, d = radius * Math.tan(theta / 2);
      if (d < .48 * Math.min(dist(a, b), dist(b, c)) && radius * (1 / Math.cos(theta / 2) - 1) < 1.6) {
        const start = sub(b, mul(u, d)), center = add(start, mul([-u[1], u[0]], sign * radius));
        const radial = sub(start, center), num = Math.ceil(angle / 10);
        const arc = Array.from({ length: num + 1 }, (_, k) => {
          const t = sign * theta * k / num;
          return add(center, [radial[0] * Math.cos(t) - radial[1] * Math.sin(t), radial[1] * Math.cos(t) + radial[0] * Math.sin(t)]);
        });
        if (arc.every((v, k) => contained(p, k ? arc[k - 1] : run.at(-1), v))) { run.push(...arc); continue; }
      }
      run.push(b);
      if (angle >= 30 || Math.min(dist(a, b), dist(b, c)) < radius * theta) { runs.push(run); run = [b]; }
    }
    run.push(line.at(-1)); runs.push(run);
    return runs;
  }

  // All passes, side by side from one long side to the other. Each pass is a list of photo runs.
  function passesFor(p, { width, height, step, sideOverlap }) {
    const tol = tolerance(width, sideOverlap), spacing = width * (1 - sideOverlap / 100);
    const [A, B, L] = sides(shoreOutline(p, tol)), n = Math.max(2, Math.ceil(L / Math.min(4, Math.max(.5, step / 4))));
    const sections = Array.from({ length: n + 1 }, (_, k) => [A(k / n), B(k / n)]);
    const widths = sections.map(([a, b]) => dist(a, b));
    const margin = width / 2 - tol * .5;
    // The widest point decides the number of passes, and each one covers the full length.
    const count = Math.max(...widths.map(w => 1 + Math.ceil(Math.max(0, w - width) / spacing)));
    const safe = l => l.slice(1).every((q, i) => contained(p, l[i], q));
    return Array.from({ length: count }, (_, j) => {
      const line = sections.map(([a, b], k) => {
        const w = widths[k];
        const edge = Math.max((w - spacing * (count - 1)) / 2, Math.min(margin, w / (2 * count)));
        return mix(a, b, count === 1 ? .5 : (edge + (w - 2 * edge) * j / (count - 1)) / (w || 1));
      });
      const l = lengthOf(line), trim = Math.min(l * .15, height * .12);
      const points = [along(line, trim)];
      let d = 0;
      for (let k = 1; k < line.length - 1; k++) {
        d += dist(line[k - 1], line[k]);
        if (d > trim && d < l - trim) points.push(line[k]);
      }
      points.push(along(line, l - trim));
      let lane = simplify(points, tol);
      const smooth = simplify(soften(points, step), tol);
      if (safe(smooth) && (!safe(lane) || sharpBends(lane) > sharpBends(smooth))) lane = smooth;
      if (!safe(lane) && safe(points)) lane = points;
      if (j % 2) lane.reverse();
      return roundPass(lane, p, 12);
    });
  }
  const flip = passes => passes.map(runs => runs.slice().reverse().map(run => run.slice().reverse()));

  // ---- Photos ----
  function photosOn(run, step, first = 0) {
    const photos = [];
    let offset = 0, next = first;
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i], l = dist(a, b);
      if (!l) continue;
      while (next <= offset + l) {
        const pos = mix(a, b, (next - offset) / l);
        const v = next - offset < .1 || offset + l - next < .1
          ? unit(sub(along(run, next + .1), along(run, Math.max(0, next - .1)))) : unit(sub(b, a));
        photos.push({ pos, v, at: next }); next += step;
      }
      offset += l;
    }
    return photos;
  }
  // Counts the photos over each spot of the area, on a metric grid.
  function footprintGrid(p, width, height) {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const s = Math.max(.5, Math.max(w, h) / 2400), nx = Math.ceil(w / s), ny = Math.ceil(h / s);
    const grid = new Int32Array(nx * ny).fill(-1);
    let covered = 0;
    for (let j = 0; j < ny; j++) {
      const y = y0 + (j + .5) * s, xx = [];
      edges(p, ([a, b], [c, d]) => { if ((b > y) !== (d > y)) xx.push(a + (c - a) * (y - b) / (d - b)); return false; });
      xx.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xx.length; k += 2) {
        const lo = Math.ceil((xx[k] - x0) / s - .5), hi = Math.ceil((xx[k + 1] - x0) / s - .5);
        grid.fill(0, j * nx + lo, j * nx + hi);
      }
    }
    const radius = Math.ceil(Math.hypot(width, height) / 2 / s) + 1;
    function mark(photos, change) {
      for (const { pos: [x, y], v: [a, b] } of photos) {
        const cx = (x - x0) / s, cy = (y - y0) / s;
        const lo = Math.max(0, Math.floor(cx) - radius), hi = Math.min(nx - 1, Math.floor(cx) + radius);
        for (let j = Math.max(0, Math.floor(cy) - radius); j <= Math.min(ny - 1, cy + radius); j++) {
          const dy = (j + .5 - cy) * s;
          for (let i = lo; i <= hi; i++) {
            const k = j * nx + i;
            if (grid[k] < 0) continue;
            const dx = (i + .5 - cx) * s;
            if (Math.abs(dx * a + dy * b) <= height / 2 && Math.abs(dx * b - dy * a) <= width / 2) {
              if (!grid[k]) covered++;
              grid[k] += change;
              if (!grid[k]) covered--;
            }
          }
        }
      }
      return covered;
    }
    return { mark };
  }
  const placeAtStart = (passes, step) => passes.map(runs => runs.map(line => ({ line, photos: photosOn(line, step) })));
  // Choose how far into each run the first photo is taken (up to a third of the spacing), so
  // that the photos cover the most. The spacing itself never changes. A run with room for only
  // one photo can take it up to the middle.
  const MAX_PLACED = 4000;   // with more photos than this the overlap is so high that it makes no difference
  function placePhotos(p, passes, { width, height, step }) {
    const placed = placeAtStart(passes, step);
    const all = placed.flat();
    if (all.reduce((n, run) => n + run.photos.length, 0) > MAX_PLACED) return placed;
    const grid = footprintGrid(p, width, height);
    all.forEach(run => grid.mark(run.photos, 1));
    for (const run of all) {
      const length = lengthOf(run.line);
      grid.mark(run.photos, -1);
      let best = -1;
      for (const first of length < step ? [0, .1, .2, .3, .4, .5].map(k => k * length) : [0, .08, .16, .24, .32].map(k => k * step)) {
        const photos = photosOn(run.line, step, first);
        const score = grid.mark(photos, 1);
        if (score > best) { best = score; run.photos = photos; }
        grid.mark(photos, -1);
      }
      grid.mark(run.photos, 1);
    }
    return placed;
  }

  // ---- Turns between passes ----
  // Distance from a point in the area to its boundary, straight ahead.
  function toBoundary(p, from, dir) {
    let nearest = Infinity;
    edges(p, (c, d) => {
      const v = sub(d, c), w = sub(c, from), k = cross(dir, v);
      if (Math.abs(k) < 1e-8) return false;
      const t = cross(w, v) / k, s = cross(w, dir) / k;
      if (t >= 0 && s >= 0 && s <= 1) nearest = Math.min(nearest, t);
      return false;
    });
    return nearest;
  }
  // The turning points before and after each photo run, or null where the drone turns on the spot.
  // outside: always fly `metres` past the boundary, also before the first and after the last pass.
  // otherwise: extend the run only where the whole turn fits in the area.
  // A sharp corner inside a pass is turned the same way, `metres` past the corner.
  const SHARP = 45;
  function turnPoints(p, passes, metres, outside, height) {
    const turns = passes.map(runs => runs.map(() => ({ before: null, after: null })));
    if (!(metres > 0)) return turns;
    const start = run => ({ at: run[0], dir: unit(sub(run[0], run[1])) });
    const end = run => ({ at: run.at(-1), dir: unit(sub(run.at(-1), run.at(-2))) });
    const ahead = ({ at, dir }) => add(at, mul(dir, metres));
    const fits = (a, u, v, b) => contained(p, a, u) && contained(p, u, v) && contained(p, v, b);
    passes.forEach((runs, i) => {
      for (let r = 1; r < runs.length; r++) {
        if (bend(runs[r - 1].at(-2), runs[r][0], runs[r][1]) < SHARP) continue;
        const a = end(runs[r - 1]), b = start(runs[r]), u = ahead(a), v = ahead(b);
        if (outside || fits(a.at, u, v, b.at)) { turns[i][r - 1].after = u; turns[i][r].before = v; }
      }
    });
    if (outside) {
      const past = ({ at, dir }) => {
        const edge = toBoundary(p, at, dir);
        return add(at, mul(dir, metres + (edge <= height ? edge : 0)));
      };
      passes.forEach((runs, i) => {
        turns[i][0].before = past(start(runs[0]));
        turns[i].at(-1).after = past(end(runs.at(-1)));
      });
      return turns;
    }
    for (let i = 1; i < passes.length; i++) {
      const a = end(passes[i - 1].at(-1)), b = start(passes[i][0]), u = ahead(a), v = ahead(b);
      if (fits(a.at, u, v, b.at)) { turns[i - 1].at(-1).after = u; turns[i][0].before = v; }
    }
    return turns;
  }

  // The same waypoint types as the C++ engine: Turnaround, SurveyEntry (camera on, first photo),
  // InteriorTrigger (a photo), SurveyExit (camera off). The points that shape a curve are also
  // Turnaround: the Raspberry Pi drops InteriorTrigger, and between a SurveyEntry and its
  // SurveyExit a Turnaround is flown with the camera on.
  function waypointsFor(placed, turns) {
    const out = [];
    const push = (pos, type) => out.push({ pos, type });
    placed.forEach((runs, i) => {
      runs.forEach(({ line, photos }, r) => {
        const { before, after } = turns[i][r];
        if (before) push(before, 'Turnaround');
        else if (photos[0].at > .05) push(line[0], 'Turnaround');
        let next = 0, travelled = 0;
        for (let k = 1; k < line.length; k++) {
          travelled += dist(line[k - 1], line[k]);
          while (next < photos.length && photos[next].at <= travelled + 1e-6) {
            push(photos[next].pos, next ? 'InteriorTrigger' : 'SurveyEntry'); next++;
          }
          // Also where a photo falls on the bend, because the Raspberry Pi drops that InteriorTrigger.
          const last = out.at(-1);
          if (k < line.length - 1 && (last.type === 'InteriorTrigger' || dist(last.pos, line[k]) > .05)) push(line[k], 'Turnaround');
        }
        push(line.at(-1), 'SurveyExit');
        if (after) push(after, 'Turnaround');
      });
    });
    return out;
  }

  // ---- From the planner's values to a route ----
  function photoSize(camera, alt) {
    const width = alt * camera.sensor_width_mm / camera.focal_length_mm;
    const height = alt * camera.sensor_height_mm / camera.focal_length_mm;
    return { width, height, step: height * (1 - camera.front_overlap_pct / 100), sideOverlap: camera.side_overlap_pct };
  }
  function projector(origin) {
    const k = DEGREE * Math.cos(origin.lat * Math.PI / 180);
    return {
      toXY: q => [(q.lon - origin.lon) * k, (origin.lat - q.lat) * DEGREE],
      toLL: ([x, y]) => ({ lat: origin.lat - y / DEGREE, lon: origin.lon + x / k })
    };
  }
  // The area in metres, without corners that are under 1 m apart, or null if it is not usable.
  // A triangle gets a fourth corner in the middle of its shortest side, so that it has two long sides.
  function outline(polygon, toXY) {
    const p = [];
    for (const q of polygon.map(toXY)) if (!p.length || dist(q, p.at(-1)) >= 1) p.push(q);
    while (p.length > 1 && dist(p[0], p.at(-1)) < 1) p.pop();
    if (p.length === 3) {
      const side = i => dist(p[i], p[(i + 1) % 3]);
      const i = [0, 1, 2].reduce((a, b) => side(b) < side(a) ? b : a);
      p.splice(i + 1, 0, mix(p[i], p[(i + 1) % 3], .5));
    }
    return valid(p) ? p : null;
  }
  const isUsable = polygon => Boolean(outline(polygon, projector(polygon[0]).toXY));

  // polygon: [{lat, lon}], home: {lat, lon} or null.
  // opts: { camera, alt, turnaround, outside, photos }. photos: false skips the choice of the
  // first photo, which is enough for a time estimate while the area is being drawn.
  // Returns null for an area this method cannot use (sides that cross, or under 1 m).
  function planCurves(polygon, home, opts) {
    const { toXY, toLL } = projector(polygon[0]);
    const p = outline(polygon, toXY);
    if (!p) return null;
    const size = photoSize(opts.camera, opts.alt);
    const base = passesFor(p, size);
    const start = home ? toXY(home) : p[0];
    // A route can start at either end of the first or the last pass: four starts, same route.
    const options = [];
    for (const passes of [base, flip(base)]) {
      const placed = opts.photos === false ? placeAtStart(passes, size.step) : placePhotos(p, passes, size);
      for (const reverse of [false, true]) {
        const order = list => reverse ? list.slice().reverse() : list;
        const turns = turnPoints(p, order(passes), opts.turnaround, opts.outside, size.height);
        const points = waypointsFor(order(placed), turns);
        const toStart = dist(start, points[0].pos);
        const total = toStart + lengthOf(points.map(q => q.pos)) + dist(points.at(-1).pos, start);
        options.push({ points, toStart, total });
      }
    }
    const shortest = Math.min(...options.map(o => o.total));
    const best = options.filter(o => o.total <= shortest + 1).reduce((a, b) => b.toStart < a.toStart ? b : a);
    return {
      trigger_distance_m: Number(size.step.toFixed(8)),
      passes: base.length,
      waypoints: best.points.map(({ pos, type }) => {
        const { lat, lon } = toLL(pos);
        return { lat: Number(lat.toFixed(8)), lon: Number(lon.toFixed(8)), alt_m: opts.alt, type };
      })
    };
  }

  const api = { planCurves, isUsable, photoSize };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof window !== 'undefined') root.curves = api;
})(typeof window !== 'undefined' ? window : globalThis);
