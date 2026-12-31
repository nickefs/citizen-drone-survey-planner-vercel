// The parts of the map that the buttons do not cover, so that a route can be shown as large as
// possible without hiding under them. Used by the page (index.html).
(function (root) {
  const MARGIN = 26;      // free pixels around the route, enough for the home marker
  const SMALLEST = 80;    // an area with a side shorter than this is not used

  // size: the map in pixels, {width, height}. controls, in pixels from the map's top left corner:
  // top: where the controls at the top end, actions: where the buttons at the bottom start,
  // info: {left, top} of the box with the flight time at the bottom right, or null.
  // Returns the padding of each free area: the full width above the box, and left of the box.
  function freeAreas(size, { top, actions, info }) {
    const area = (right, bottom) => ({
      left: MARGIN, top: top + MARGIN,
      right: size.width - right + MARGIN, bottom: size.height - bottom + MARGIN
    });
    const areas = [area(size.width, info ? Math.min(actions, info.top) : actions)];
    if (info) areas.push(area(info.left, actions));
    return areas.filter(a => size.width - a.left - a.right >= SMALLEST && size.height - a.top - a.bottom >= SMALLEST);
  }

  const api = { freeAreas };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof window !== 'undefined') root.mapView = api;
})(typeof window !== 'undefined' ? window : globalThis);
