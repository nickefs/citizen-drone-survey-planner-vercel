// The ground covered by each photo of a route, for the map. Works for every route the planner
// makes: a photo is taken at each SurveyEntry and at each InteriorTrigger.
// The camera looks straight down, with its wide side across the direction of flight.
(function (root) {
  const DEGREE = 6371000 * Math.PI / 180;
  const isPhoto = point => point.type === 'SurveyEntry' || point.type === 'InteriorTrigger';

  // waypoints: [{lat, lon, alt_m, type}], camera: values from camera.js.
  // Returns the four corners of each photo: [[lat, lon], ...].
  function footprints(waypoints, camera) {
    if (!waypoints.length) return [];
    const k = DEGREE * Math.cos(waypoints[0].lat * Math.PI / 180);
    // Direction of flight between two points, or null if they are the same spot.
    const heading = (from, to) => {
      const x = (to.lon - from.lon) * k, y = (to.lat - from.lat) * DEGREE, d = Math.hypot(x, y);
      return d > .05 ? { x: x / d, y: y / d } : null;
    };
    const result = [];
    waypoints.forEach((point, i) => {
      if (!isPhoto(point)) return;
      let direction = null;
      for (let j = i + 1; j < waypoints.length && !direction; j++) {
        direction = heading(point, waypoints[j]);
        if (waypoints[j].type === 'SurveyExit') break;
      }
      for (let j = i - 1; j >= 0 && !direction; j--) direction = heading(waypoints[j], point);
      if (!direction) return;
      const along = point.alt_m * camera.sensor_height_mm / camera.focal_length_mm / 2;
      const across = point.alt_m * camera.sensor_width_mm / camera.focal_length_mm / 2;
      result.push([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [
        point.lat + (a * along * direction.y - b * across * direction.x) / DEGREE,
        point.lon + (a * along * direction.x + b * across * direction.y) / k
      ]));
    });
    return result;
  }

  const api = { footprints };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof window !== 'undefined') root.surveyPhotos = api;
})(typeof window !== 'undefined' ? window : globalThis);
