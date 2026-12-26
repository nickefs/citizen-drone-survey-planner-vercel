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

  // CSV column -> camera value. The Pi reads the same names in camera_info.py.
  const CSV_COLUMNS = {
    sensor_w_mm: 'sensor_width_mm',
    sensor_h_mm: 'sensor_height_mm',
    focal_mm: 'focal_length_mm',
    image_w_px: 'image_width_px',
    image_h_px: 'image_height_px'
  };

  const api = { CAMERA, OVERLAP, CSV_COLUMNS };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof window !== 'undefined') root.droneCamera = api;
})(typeof window !== 'undefined' ? window : globalThis);
