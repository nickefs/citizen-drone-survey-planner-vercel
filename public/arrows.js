// Arrows that show the direction of flight, in screen pixels. Used by the map (interface.js).
(function (root) {
  const SPACING = 130;        // about one arrow per this many pixels of a pass
  const SHORTEST_PASS = 26;   // a pass shorter than this has no arrow
  const SHORTEST_LINK = 48;   // the same for the way from one pass to the next
  // Tip, back corner, notch, back corner, for an arrow that points right.
  const SHAPE = [[8, 0], [-6, -6.5], [-3, 0], [-6, 6.5]];

  // points: the waypoints. path: their positions on the screen, [{x, y}].
  // Returns the four corners of every arrow. A pass is from a SurveyEntry to its SurveyExit.
  function place(points, path) {
    const parts = [];
    let part = [0], pass = points[0].type === 'SurveyEntry';
    for (let i = 1; i < points.length; i++) {
      part.push(i);
      const starts = points[i].type === 'SurveyEntry', ends = points[i].type === 'SurveyExit';
      if (!starts && !ends && i < points.length - 1) continue;
      parts.push({ part, pass });
      part = [i];
      pass = starts;
    }
    return parts.flatMap(({ part, pass }) => {
      const legs = part.slice(1).map((to, k) => {
        const a = path[part[k]], b = path[to];
        return { a, b, length: Math.hypot(b.x - a.x, b.y - a.y) };
      });
      const total = legs.reduce((sum, leg) => sum + leg.length, 0);
      if (total < (pass ? SHORTEST_PASS : SHORTEST_LINK)) return [];
      const count = Math.max(1, Math.round(total / SPACING));
      return Array.from({ length: count }, (_, k) => arrowAt(legs, total * (k + .5) / count));
    });
  }
  function arrowAt(legs, distance) {
    let leg = legs[0];
    for (leg of legs) {
      if (distance <= leg.length && leg.length > 0) break;
      distance -= leg.length;
    }
    const { a, b, length } = leg;
    const cos = (b.x - a.x) / length, sin = (b.y - a.y) / length;
    const x = a.x + cos * distance, y = a.y + sin * distance;
    return SHAPE.map(([u, v]) => ({ x: x + u * cos - v * sin, y: y + u * sin + v * cos }));
  }

  const api = { place };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof window !== 'undefined') root.routeArrows = api;
})(typeof window !== 'undefined' ? window : globalThis);
