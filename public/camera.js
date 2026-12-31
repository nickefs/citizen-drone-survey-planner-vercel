// The drone's camera. This is the only place its values are kept.
// The page and the survey engine read them from here, and the exported CSV carries
// them to the Raspberry Pi. For a new camera, change the numbers below.
(function (root) {
  const CAMERA = {
    sensor_width_mm: 3.68,    // Raspberry Pi Camera v2 (IMX219)
    sensor_height_mm: 2.76,
    focal_length_mm: 3.04,    // real focal length, not the 35 mm equivalent
    image_width_px: 3280,     // photo size the Pi will take
    image_height_px: 2464
  };
  const OVERLAP = { front_overlap_pct: 25, side_overlap_pct: 25 };

  // Accepted range of each value. The page and the server both check with these.
  const LIMITS = {
    sensor_width_mm: [0.1, 100],
    sensor_height_mm: [0.1, 100],
    focal_length_mm: [0.1, 200],
    image_width_px: [1, 20000],
    image_height_px: [1, 20000],
    front_overlap_pct: [0, 95],
    side_overlap_pct: [0, 95]
  };
  // Flight altitude above the ground, in metres.
  const ALTITUDE = { value: 10, limits: [1, 40] };
  // Extra distance flown past the area before turning, in metres.
  const TURNAROUND = { value: 2, limits: [0, 100] };

  // The value as a number, or null if it is empty, not a number or out of range.
  function parseNumber(value, [min, max]) {
    if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) return null;
    const n = Number(value);
    return n >= min && n <= max ? n : null;
  }
  function parseValue(name, value) {
    const n = parseNumber(value, LIMITS[name]);
    return n !== null && name.endsWith('_px') ? Math.round(n) : n;
  }

  // CSV column -> camera value. The Pi reads the same names in camera_info.py.
  const CSV_COLUMNS = {
    sensor_w_mm: 'sensor_width_mm',
    sensor_h_mm: 'sensor_height_mm',
    focal_mm: 'focal_length_mm',
    image_w_px: 'image_width_px',
    image_h_px: 'image_height_px'
  };

  const api = { CAMERA, OVERLAP, LIMITS, ALTITUDE, TURNAROUND, CSV_COLUMNS, parseNumber, parseValue };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof window !== 'undefined') root.droneCamera = api;
})(typeof window !== 'undefined' ? window : globalThis);
