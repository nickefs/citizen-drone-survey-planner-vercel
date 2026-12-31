(() => {
  const workspace = document.querySelector('.workspace');
  const expandButton = document.getElementById('expandMapBtn');
  const expandLabel = document.getElementById('expandMapLabel');
  const expandIcon = document.getElementById('expandMapIcon');
  const mapHint = document.getElementById('mapHint');
  const startAreaButton = document.getElementById('startAreaBtn');
  const cornerControls = document.getElementById('cornerControls');
  const undoButton = document.getElementById('undoCornerBtn');
  const finishButton = document.getElementById('finishAreaBtn');
  const cancelButton = document.getElementById('cancelAreaBtn');
  const mapSummary = document.getElementById('mapRouteSummary');
  const mapSummaryText = document.getElementById('mapRouteSummaryText');
  const waypointPanel = document.getElementById('waypointPanel');
  const waypointList = document.getElementById('waypointList');
  const selectedWaypoint = document.getElementById('selectedWaypoint');
  const prevButton = document.getElementById('waypointPrev');
  const nextButton = document.getElementById('waypointNext');
  const waypointRange = document.getElementById('waypointRange');
  const resetButton = document.getElementById('resetPlanBtn');
  const toSettingsButton = document.getElementById('toSettingsBtn');
  const planDialog = document.getElementById('planDialog');
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  const embedded = window.self !== window.top;
  const settingIds = ['altInput', 'sensorWidthInput', 'sensorHeightInput', 'focalLengthInput', 'imageWidthInput', 'imageHeightInput', 'frontOverlapInput', 'sideOverlapInput', 'turnaroundInput', 'flightTimeInput'];

  function planForNewTab() {
    const polygon = getMainPolygonLatLngs();
    return {
      polygon: polygon?.map(point => [Number(point.lat.toFixed(7)), Number(point.lon.toFixed(7))]) || null,
      home: homeLatLng ? [Number(homeLatLng.lat.toFixed(7)), Number(homeLatLng.lng.toFixed(7))] : null,
      settings: settingIds.map(id => document.getElementById(id).value),
      planner,
      outside: outsideInput.checked,
      routeReady: lastWaypoints.length > 0,
      center: [map.getCenter().lat, map.getCenter().lng],
      zoom: map.getZoom()
    };
  }
  let restoredView = false;
  function restorePlan(raw) {
    if (!raw || raw.length > 20000) return;
    try {
      const plan = JSON.parse(raw);
      // Links made before the flight-time setting have one value fewer; they still restore.
      if (!Array.isArray(plan.settings) || plan.settings.length < settingIds.length - 1 || plan.settings.length > settingIds.length) return;
      settingIds.forEach((id, index) => {
        const value = Number(plan.settings[index]);
        if (index < plan.settings.length && Number.isFinite(value)) document.getElementById(id).value = String(value);
      });
      updateGsdReadout();
      if (typeof plan.outside === 'boolean') outsideInput.checked = plan.outside;
      // Links made before the choice of planner had straight lines.
      planner = plan.planner === 'curves' ? 'curves' : 'lines';
      showPlanner();
      if (Array.isArray(plan.polygon) && plan.polygon.length >= 3 && plan.polygon.length <= 200 && plan.polygon.every(point => Array.isArray(point) && point.length === 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]) && Math.abs(point[0]) <= 90 && Math.abs(point[1]) <= 180)) {
        map.fire(L.Draw.Event.CREATED, { layer: L.polygon(plan.polygon) });
      }
      if (Array.isArray(plan.home) && plan.home.length === 2 && Number.isFinite(plan.home[0]) && Number.isFinite(plan.home[1]) && Math.abs(plan.home[0]) <= 90 && Math.abs(plan.home[1]) <= 180) {
        setHome(L.latLng(plan.home[0], plan.home[1]));
        clearHomeBtn.disabled = false;
        ui.message(homeStatus, 'home.ready');
      }
      if (Array.isArray(plan.center) && plan.center.length === 2 && Number.isFinite(plan.center[0]) && Number.isFinite(plan.center[1]) && Number.isFinite(plan.zoom)) { map.setView(plan.center, plan.zoom); restoredView = true; }
      if (plan.routeReady && drawnItems.getLayers().length) setTimeout(() => sendPolygonToServer(), 200);
    } catch (error) {
      console.warn('Could not restore the map plan:', error);
    }
  }

  function setFullMap(expanded) {
    workspace.classList.toggle('map-expanded', expanded);
    document.body.classList.toggle('map-expanded', expanded);
    expandButton.setAttribute('aria-pressed', String(expanded));
    ui.message(expandLabel, expanded ? 'map.close' : 'map.full');
    expandIcon.textContent = expanded ? '×' : '⤢';
    requestAnimationFrame(() => map.invalidateSize());
    setTimeout(() => {
      map.invalidateSize();
      if (expanded && lastWaypoints.length) map.fitBounds(routeViewBounds(lastWaypoints), mapPadding());
      else if (expanded && drawnItems.getLayers().length) map.fitBounds(drawnItems.getBounds(), mapPadding());
    }, 150);
  }
  ui.message(expandLabel, embedded ? 'map.open' : 'map.full');
  if (embedded) expandIcon.textContent = '↗';
  expandButton.addEventListener('click', () => {
    if (embedded) {
      const plan = encodeURIComponent(JSON.stringify(planForNewTab()));
      window.open(`${location.origin}${location.pathname}?map=full&plan=${plan}`, '_blank', 'noopener');
      return;
    }
    setFullMap(!workspace.classList.contains('map-expanded'));
  });
  const params = new URLSearchParams(location.search);
  if (params.get('map') === 'full' && !embedded) setFullMap(true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !planDialog.open && workspace.classList.contains('map-expanded')) setFullMap(false);
  });

  const preferencesButton = document.getElementById('preferencesBtn');
  preferencesButton.addEventListener('click', () => {
    const open = document.getElementById('preferences').classList.toggle('open');
    preferencesButton.setAttribute('aria-expanded', String(open));
  });

  // Ask in the page's own dialog. Resolves to true only for the OK button.
  function ask({ title, text, ok, cancel, danger = false }) {
    const okButton = document.getElementById('planDialogOk');
    const cancelButton = document.getElementById('planDialogCancel');
    document.getElementById('planDialogTitle').textContent = title;
    document.getElementById('planDialogText').textContent = text;
    okButton.textContent = ok;
    okButton.className = `map-button ${danger ? 'map-danger' : 'map-primary'}`;
    cancelButton.textContent = cancel || '';
    cancelButton.hidden = !cancel;
    return new Promise(resolve => {
      planDialog.returnValue = '';
      okButton.onclick = () => planDialog.close('ok');
      cancelButton.onclick = () => planDialog.close('');
      planDialog.onclose = () => resolve(planDialog.returnValue === 'ok');
      planDialog.showModal();
      (cancel ? cancelButton : okButton).focus();
    });
  }

  // Guided steps: draw area -> set home -> generate -> download. The main map button
  // always does the next step, and the same step is highlighted in the sidebar.
  function scrollToElement(element) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }
  const scrollToMap = () => scrollToElement(document.querySelector('.map-pane'));
  function scrollToSettings() {
    if (workspace.classList.contains('map-expanded')) setFullMap(false);
    scrollToElement(document.getElementById('flight-title').closest('.control-section'));
  }
  function refreshSteps() {
    const hasArea = !drawing && drawnItems.getLayers().length > 0;
    const hasHome = Boolean(homeLatLng);
    const hasRoute = lastWaypoints.length > 0;
    setHomeBtn.classList.toggle('is-next', !hasHome);
    generateBtn.classList.toggle('is-next', hasArea && hasHome && !hasRoute);
    exportBtn.classList.toggle('is-next', hasRoute);
    const calculating = generateBtn.disabled && !hasRoute;
    ui.message(startAreaButton, !hasArea ? 'map.draw' : pickHomeMode ? 'map.cancel' : !hasHome ? 'step.home' : !hasRoute ? 'step.generate' : 'step.download');
    startAreaButton.disabled = calculating;
    toSettingsButton.hidden = resetButton.hidden = !hasArea;
    workspace.classList.toggle('has-area', hasArea);
    if (drawing) return;   // updateDraft() owns the hint while corners are placed
    if (routeStatus.classList.contains('error')) ui.message(mapHint, routeStatus.dataset.messageKey);
    else if (calculating) ui.message(mapHint, 'route.calculating');
    else if (pickHomeMode) ui.message(mapHint, mobile ? 'map.pickHomeTouch' : 'map.pickHomeMouse');
    else if (hasRoute) ui.message(mapHint, overBattery ? 'map.routeOver' : 'map.routeReady');
    else if (hasArea) ui.message(mapHint, hasHome ? 'map.homeReady' : 'map.areaReady');
    else ui.message(mapHint, mobile ? 'map.startTouch' : 'map.startMouse');
  }

  // Use the same drawing controls on mouse and touch. A point is added only
  // after a short stationary press, so panning never creates corners.
  // Corners are placed only from this close (a phone then shows about 700 m), so nobody draws a whole region by mistake.
  const MIN_DRAW_ZOOM = 16;
  const tooFarToDraw = () => map.getZoom() < MIN_DRAW_ZOOM;
  let drawing = false;
  let overBattery = false;   // the flight needs more than the safe share of the battery
  let flightTimeText = '';
  let corners = [];
  let pointerStart = null;
  const draftLayers = L.layerGroup().addTo(map);
  const draftShapes = L.layerGroup().addTo(draftLayers);
  const draftHandles = L.layerGroup().addTo(draftLayers);
  const areaHandles = L.layerGroup().addTo(map);
  let areaCornersLocked = false;
  function setAreaCornersLocked(locked) {
    areaCornersLocked = locked;
    drawnItems.eachLayer(layer => layer.setStyle(locked ? AREA_STYLE_WITH_ROUTE : AREA_STYLE));
    areaHandles.eachLayer(marker => {
      if (locked) marker.dragging.disable();
      else marker.dragging.enable();
      marker.getElement()?.classList.toggle('is-locked', locked);
      const title = ui.t(locked ? 'map.lockedCorner' : 'map.dragCorner', { number: marker.cornerIndex + 1 });
      marker.options.title = title;
      marker.getElement()?.setAttribute('title', title);
    });
  }
  function cornerHandle(corner, index, onMove) {
    const marker = L.marker(corner, {
      draggable: true,
      keyboard: false,
      title: ui.t('map.dragCorner', { number: index + 1 }),
      icon: L.divIcon({ className: 'area-corner-marker', html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 14] })
    });
    marker.cornerIndex = index;
    marker.on('drag', () => { onMove(marker.getLatLng(), index); refreshFlightMeterSoon(); });
    return marker;
  }

  // Flight-time meter: updates while corners are placed or dragged, and uses the
  // generated route once there is one.
  const meter = document.getElementById('flightMeter');
  const meterValue = document.getElementById('flightMeterValue');
  const meterBar = document.getElementById('flightMeterBar');
  const meterFill = document.getElementById('flightMeterFill');
  const meterHint = document.getElementById('flightMeterHint');
  const mapMeter = document.getElementById('mapFlightMeter');
  const mapMeterValue = document.getElementById('mapFlightValue');
  const mapMeterFill = document.getElementById('mapFlightFill');
  document.querySelectorAll('.flight-meter-limit').forEach(mark => { mark.style.left = `${flightTime.SAFE_SHARE * 100}%`; });
  function formatArea(m2) {
    const locale = ui.language === 'el' ? 'el-GR' : 'en-US';
    if (m2 < 10000) return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(m2 / 10) * 10)} m²`;
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(m2 / 10000)} ha`;
  }
  function meterPolygon() {
    if (drawing) return corners.length >= 3 ? corners.map(point => ({ lat: point.lat, lon: point.lng })) : null;
    return getMainPolygonLatLngs();
  }
  function refreshFlightMeter() {
    const minutes = readRangeNumber('flightTimeInput', 13, 1, 120);
    const alt = readRangeNumber('altInput', DEFAULT_ALT, MIN_ALT, MAX_ALT);
    const home = homeLatLng ? { lat: homeLatLng.lat, lon: homeLatLng.lng } : null;
    const polygon = meterPolygon();
    const camera = readCameraSettings();   // null while a value is wrong, like turnaround
    const turnaround = readTurnaround();
    const settingsOk = camera && turnaround !== null;
    let estimate = null;
    if (polygon && settingsOk) {
      const options = { camera, alt, turnaround, outside: outsideInput.checked };
      if (planner === 'curves') estimate = flightTime.estimateCurves(polygon, home, options);
      if (!estimate) estimate = flightTime.estimatePolygon(polygon, home, options);
    }
    if (estimate && points.length) {
      const exact = flightTime.routeTime(points, home, Number(points[0].alt_m) || alt);
      estimate = { ...estimate, seconds: exact.seconds, distance: exact.distance };
    }
    if (estimate && !estimate.rough) estimate.fixedSeconds = flightTime.fixedSeconds(polygon, home, alt);
    const state = flightTime.budget(estimate, minutes);
    const tone = estimate ? state.tone : 'idle';
    if (overBattery !== (tone === 'over')) {
      overBattery = tone === 'over';
      if (lastWaypoints.length) refreshSteps();
    }
    const pct = Math.min(999, Math.round(state.share * 100));
    const tooLong = flightTime.isTooLong(estimate);
    const time = tooLong ? `${flightTime.MAX_PLAN_MINUTES}+` : flightTime.formatMinutes(estimate ? estimate.seconds : 0);
    const value = ui.t('meter.value', { time, limit: minutes });
    flightTimeText = value;
    meter.className = `flight-meter tone-${tone}`;
    mapMeter.className = `map-flight-meter tone-${tone}`;
    meterValue.textContent = value;
    mapMeterValue.textContent = value;
    meterFill.style.width = mapMeterFill.style.width = `${Math.min(100, pct)}%`;
    meterBar.setAttribute('aria-valuenow', String(Math.min(100, pct)));
    meterBar.setAttribute('aria-valuetext', `${value} (${pct}%)`);
    mapMeter.hidden = !estimate;
    if (!estimate) {
      meterHint.textContent = ui.t(polygon && !settingsOk ? 'camera.fix' : 'meter.none');
      return;
    }
    const safe = Math.round(state.safeSeconds / 6) / 10;
    const parts = [ui.t(tooLong ? 'route.tooLong' : `meter.${state.tone}`, { safe, limit: minutes, pct })];
    if (state.maxAreaM2 != null) parts.push(ui.t('meter.max', { max: formatArea(state.maxAreaM2) }));
    if (!home) parts.push(ui.t('meter.noHome'));
    meterHint.textContent = parts.join(' ');
  }
  let meterFrame = 0;
  function refreshFlightMeterSoon() {
    if (meterFrame) return;
    meterFrame = requestAnimationFrame(() => { meterFrame = 0; refreshFlightMeter(); });
  }
  settingIds.forEach(id => document.getElementById(id).addEventListener('input', refreshFlightMeterSoon));
  ['survey:home', 'survey:route', 'survey:clear', 'survey:language', 'survey:planner'].forEach(name => document.addEventListener(name, refreshFlightMeterSoon));
  map.on(L.Draw.Event.CREATED, refreshFlightMeterSoon);
  map.on(L.Draw.Event.DELETED, refreshFlightMeterSoon);
  refreshFlightMeterSoon();
  function renderDraftShape() {
    draftShapes.clearLayers();
    if (corners.length >= 3) {
      L.polygon(corners, { color: '#fff', weight: 5, fillOpacity: 0, interactive: false }).addTo(draftShapes);
      L.polygon(corners, { color: '#111113', weight: 2.5, fillColor: '#fff', fillOpacity: .12, interactive: false }).addTo(draftShapes);
    } else if (corners.length === 2) {
      L.polyline(corners, { color: '#fff', weight: 5, interactive: false }).addTo(draftShapes);
      L.polyline(corners, { color: '#111113', weight: 2.5, interactive: false }).addTo(draftShapes);
    }
  }
  function updateDraft() {
    renderDraftShape();
    draftHandles.clearLayers();
    corners.forEach((corner, index) => cornerHandle(corner, index, (latlng, movedIndex) => {
      corners[movedIndex] = latlng;
      renderDraftShape();
    }).addTo(draftHandles));
    undoButton.disabled = corners.length === 0;
    finishButton.disabled = corners.length < 3;
    if (drawing) {
      const count = corners.length;
      const cornersLabel = ui.t(count === 1 ? 'area.cornerOne' : 'area.cornerMany');
      ui.message(mapHint, tooFarToDraw() ? 'map.zoomIn' : count ? (mobile ? 'map.drawingTouch' : 'map.drawingMouse') : (mobile ? 'map.placeTouch' : 'map.placeMouse'), { count, corners: cornersLabel });
      mapHint.classList.toggle('is-warning', tooFarToDraw());
      ui.message(areaStatus, 'area.placed', { count, corners: cornersLabel });
      areaStatus.classList.toggle('ready', count >= 3);
    }
    refreshFlightMeterSoon();
  }
  map.on('zoomend', () => { if (drawing) updateDraft(); });
  function stopDrawing() {
    drawing = false;
    mapHint.classList.remove('is-warning');
    pointerStart = null;
    corners = [];
    draftShapes.clearLayers();
    draftHandles.clearLayers();
    map.doubleClickZoom.enable();
    startAreaButton.hidden = false;
    cornerControls.hidden = true;
    map.getContainer().classList.remove('is-drawing');
    setHomeBtn.disabled = false;
    refreshSteps();
    refreshFlightMeterSoon();
  }
  function updateAreaHandles(layer) {
    areaHandles.clearLayers();
    if (!layer) return;
    const vertices = layer.getLatLngs()[0];
    vertices.forEach((corner, index) => {
      const handle = cornerHandle(corner, index, (latlng, movedIndex) => {
        const updated = layer.getLatLngs()[0].slice();
        updated[movedIndex] = latlng;
        layer.setLatLngs(updated);
      }).addTo(areaHandles);
      handle.on('dragend', () => {
        ui.message(areaStatus, 'area.selected', { count: layer.getLatLngs()[0].length });
      });
    });
    setAreaCornersLocked(areaCornersLocked);
  }
  map.on(L.Draw.Event.CREATED, event => updateAreaHandles(event.layer));
  map.on(L.Draw.Event.DELETED, () => areaHandles.clearLayers());
  ui.message(document.getElementById('areaInstructions'), mobile ? 'map.instructionsTouch' : 'map.instructionsMouse');
  refreshSteps();
  ['survey:home', 'survey:route', 'survey:clear', 'survey:calculating', 'survey:status'].forEach(name => document.addEventListener(name, refreshSteps));
  document.addEventListener('survey:settings-error', () => {
    if (workspace.classList.contains('map-expanded')) setFullMap(false);
  });
  document.addEventListener('survey:route', scrollToMap);
  setHomeBtn.addEventListener('click', () => {
    refreshSteps();
    if (pickHomeMode) scrollToMap();
  });
  toSettingsButton.addEventListener('click', scrollToSettings);
  // Warn before downloading a flight the battery cannot safely do, then say what to do with the file.
  async function downloadPlan() {
    if (!lastWaypoints.length) return exportCSV();   // shows why there is nothing to download
    refreshFlightMeter();
    if (overBattery && !await ask({
      title: ui.t('battery.title'), text: ui.t('battery.text', { time: flightTimeText }),
      ok: ui.t('battery.download'), cancel: ui.t('battery.back'), danger: true
    })) return;
    if (!lastWaypoints.length) return;
    exportCSV();
    ask({ title: ui.t('next.title'), text: ui.t('next.text'), ok: ui.t('next.ok') });
  }
  exportBtn.addEventListener('click', downloadPlan);
  resetButton.addEventListener('click', async () => {
    if (!await ask({ title: ui.t('reset.title'), text: ui.t('reset.text'), ok: ui.t('reset.ok'), cancel: ui.t('map.cancel'), danger: true })) return;
    clearHome();
    drawnItems.clearLayers();
    map.fire(L.Draw.Event.DELETED);
    showStatus('route.start');
  });
  startAreaButton.addEventListener('click', () => {
    if (drawnItems.getLayers().length) {
      if (pickHomeMode || !homeLatLng) setHomeBtn.click();
      else if (!lastWaypoints.length) sendPolygonToServer();
      else downloadPlan();
      return;
    }
    drawing = true;
    map.doubleClickZoom.disable();
    pickHomeMode = false;
    setHomeBtn.classList.remove('active');
    ui.message(setHomeBtn, 'home.set');
    corners = [];
    drawnItems.clearLayers();
    areaHandles.clearLayers();
    clearRoute();
    startAreaButton.hidden = true;
    cornerControls.hidden = false;
    map.getContainer().classList.add('is-drawing');
    setHomeBtn.disabled = true;
    updateDraft();
  });
  undoButton.addEventListener('click', () => { corners.pop(); updateDraft(); });
  finishButton.addEventListener('click', () => {
    if (corners.length < 3) return;
    const polygon = L.polygon(corners, { color: '#111113', weight: 3, fillColor: '#fff', fillOpacity: .18 });
    stopDrawing();
    map.fire(L.Draw.Event.CREATED, { layer: polygon });
    map.stop();
    map.fitBounds(polygon.getBounds(), { ...mapPadding(), animate: false });
  });
  cancelButton.addEventListener('click', () => {
    stopDrawing();
    ui.message(areaStatus, 'area.none');
    areaStatus.classList.remove('ready');
  });
  const container = map.getContainer();
  container.addEventListener('pointerdown', event => {
    if (!drawing || event.target.closest('.leaflet-control, .area-corner-marker')) return;
    pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now(), scrollY: window.scrollY, moved: false };
  }, { passive: true });
  container.addEventListener('pointermove', event => {
    if (pointerStart && event.pointerId === pointerStart.id && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 8) pointerStart.moved = true;
  }, { passive: true });
  container.addEventListener('pointerup', event => {
    if (!drawing || !pointerStart || event.pointerId !== pointerStart.id) return;
    const tapped = window.isStationaryTap(pointerStart, event, performance.now() - pointerStart.time, window.scrollY);
    pointerStart = null;
    if (!tapped || tooFarToDraw()) return;   // the hint already asks to zoom in
    const point = map.mouseEventToLatLng(event);
    if (corners.length && map.distance(corners[corners.length - 1], point) < .5) return;
    corners.push(point);
    updateDraft();
  }, { passive: true });
  container.addEventListener('pointercancel', () => { pointerStart = null; }, { passive: true });
  if (!embedded) restorePlan(params.get('plan'));

  // Live user location: centre on the first fix (unless a shared plan set the view) and keep a dot updated.
  const locateButton = document.getElementById('locateBtn');
  let userMarker = null;
  let userAccuracy = null;
  let userLatLng = null;
  let followPending = !restoredView;
  let locationWatch = null;
  let locationHintShown = false;
  let locationAsked = false;   // the user pressed the button; otherwise a failure stays silent
  function onLocation(position) {
    const { latitude, longitude, accuracy } = position.coords;
    userLatLng = L.latLng(latitude, longitude);
    if (!userMarker) {
      userAccuracy = L.circle(userLatLng, { radius: accuracy, color: '#1a73e8', weight: 1, fillColor: '#1a73e8', fillOpacity: .12, interactive: false }).addTo(map);
      userMarker = L.marker(userLatLng, {
        icon: L.divIcon({ className: 'user-location-marker', html: '<span></span>', iconSize: [18, 18], iconAnchor: [9, 9] }),
        keyboard: false, zIndexOffset: -100
      }).addTo(map).bindTooltip(ui.t('map.you'));
    } else {
      userMarker.setLatLng(userLatLng);
      userAccuracy.setLatLng(userLatLng).setRadius(accuracy);
    }
    locateButton.classList.add('active');
    if (locationHintShown) {
      locationHintShown = false;
      refreshSteps();
    }
    if (followPending) {
      followPending = false;
      map.setView(userLatLng, Math.max(map.getZoom(), 17));
    }
  }
  function onLocationError(error) {
    locateButton.classList.remove('active');
    if (error.code === error.PERMISSION_DENIED) {
      stopLocation();
      if (followPending && locationAsked) { ui.message(mapHint, 'map.locateDenied'); locationHintShown = true; }
      followPending = false;
    } else if (followPending) {
      followPending = false;
      if (locationAsked) { ui.message(mapHint, 'map.locateUnavailable'); locationHintShown = true; }
    }
  }
  function stopLocation() {
    if (locationWatch !== null) navigator.geolocation.clearWatch(locationWatch);
    locationWatch = null;
  }
  function startLocation() {
    if (!('geolocation' in navigator) || locationWatch !== null) return;
    locationWatch = navigator.geolocation.watchPosition(onLocation, onLocationError, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }
  if (locateButton) {
    locateButton.setAttribute('aria-label', ui.t('map.locate'));
    locateButton.title = ui.t('map.locate');
    if (!('geolocation' in navigator)) locateButton.hidden = true;
    locateButton.addEventListener('click', () => {
      if (userLatLng) map.setView(userLatLng, Math.max(map.getZoom(), 17));
      else { locationAsked = true; followPending = true; startLocation(); }
    });
  }
  startLocation();

  let points = [];
  let markers = [];
  let selectedMarker = null;
  let selectedIndex = 0;
  let pageIndex = 0;
  const PAGE_SIZE = 20;
  // Points that only shape a curve: exported as Turnaround, but inside a pass and with the camera on.
  let curvePoints = new Set();
  function findCurvePoints(waypoints) {
    const found = new Set();
    let inPass = false;
    waypoints.forEach(point => {
      if (point.type === 'SurveyEntry') inPass = true;
      else if (point.type === 'SurveyExit') inPass = false;
      else if (inPass && point.type === 'Turnaround') found.add(point);
    });
    return found;
  }
  function waypointType(point) {
    const value = curvePoints.has(point) ? 'CurvePoint' : String(point.type || 'Waypoint');
    const key = `type.${value}`;
    return ui.t(key) === key ? value.replace(/([a-z])([A-Z])/g, '$1 $2') : ui.t(key);
  }
  function routeDistance(waypoints) {
    let metres = 0;
    for (let index = 1; index < waypoints.length; index++) {
      metres += map.distance([waypoints[index - 1].lat, waypoints[index - 1].lon], [waypoints[index].lat, waypoints[index].lon]);
    }
    return metres >= 1000 ? `${(metres / 1000).toFixed(2)} km` : `${Math.round(metres)} m`;
  }
  function renderList() {
    waypointList.replaceChildren();
    const start = pageIndex * PAGE_SIZE;
    const end = Math.min(start + PAGE_SIZE, points.length);
    for (let index = start; index < end; index++) {
      const waypoint = points[index];
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-current', String(index === selectedIndex));
      button.setAttribute('aria-label', ui.t('waypoints.label', { number: index + 1, type: waypointType(waypoint) }));
      const number = document.createElement('span');
      number.className = 'waypoint-index';
      number.textContent = String(index + 1).padStart(2, '0');
      const type = document.createElement('span');
      type.className = 'waypoint-type';
      type.textContent = waypointType(waypoint);
      const altitude = document.createElement('span');
      altitude.className = 'waypoint-alt';
      altitude.textContent = `${waypoint.alt_m} m`;
      button.append(number, type, altitude);
      button.addEventListener('click', () => selectWaypoint(index, true));
      item.append(button);
      waypointList.append(item);
    }
    waypointRange.textContent = ui.t('waypoints.range', { start: start + 1, end, total: points.length });
    prevButton.disabled = pageIndex === 0;
    nextButton.disabled = end >= points.length;
  }
  function selectWaypoint(index, moveMap = false) {
    selectedIndex = index;
    const point = points[index];
    selectedWaypoint.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = `#${index + 1} ${waypointType(point)}`;
    const altitude = document.createElement('span');
    altitude.textContent = ui.t('waypoints.altitude', { altitude: point.alt_m });
    const coordinates = document.createElement('small');
    coordinates.textContent = `${Number(point.lat).toFixed(6)}, ${Number(point.lon).toFixed(6)}`;
    selectedWaypoint.append(title, altitude, coordinates);
    if (selectedMarker && selectedMarker !== markers[index]) {
      const previousIndex = markers.indexOf(selectedMarker);
      if (!isKeyWaypoint(points[previousIndex], previousIndex)) surveyLayer.removeLayer(selectedMarker);
      else selectedMarker.setStyle({ radius: 3.5, color: '#fff', fillColor: '#111113' });
    }
    selectedMarker = markers[index];
    if (!surveyLayer.hasLayer(selectedMarker)) selectedMarker.addTo(surveyLayer);
    selectedMarker.setStyle({ radius: 7, color: '#111113', fillColor: '#fff' });
    selectedMarker.bringToFront();
    if (moveMap) {
      map.panTo(markers[index].getLatLng());
      markers[index].openPopup();
    }
    pageIndex = Math.floor(index / PAGE_SIZE);
    renderList();
  }
  prevButton.addEventListener('click', () => { pageIndex--; renderList(); });
  nextButton.addEventListener('click', () => { pageIndex++; renderList(); });
  // The ground each photo covers, as a soft white outline under the route, so that the ground
  // stays visible. Drawn on a canvas, because a route can have over 1000 photos.
  map.createPane('photos').style.zIndex = 390;
  map.getPane('photos').style.pointerEvents = 'none';
  const photoCanvas = L.canvas({ pane: 'photos' });
  const photoLayer = L.layerGroup().addTo(map);
  function showPhotos(waypoints, camera) {
    photoLayer.clearLayers();
    surveyPhotos.footprints(waypoints, camera).forEach(corners => {
      L.polygon(corners, {
        renderer: photoCanvas, interactive: false, smoothFactor: 0,
        color: '#fff', weight: 1, opacity: .6, fill: false
      }).addTo(photoLayer);
    });
  }
  // Small arrows on the route that show the direction of flight. Their size and distance are in
  // pixels, so they are placed again after every zoom.
  map.createPane('arrows').style.zIndex = 405;
  map.getPane('arrows').style.pointerEvents = 'none';
  const arrowCanvas = L.canvas({ pane: 'arrows' });
  const arrowLayer = L.layerGroup().addTo(map);
  function showArrows() {
    arrowLayer.clearLayers();
    if (points.length < 2) return;
    const zoom = map.getZoom();
    const path = points.map(point => map.project([point.lat, point.lon], zoom));
    routeArrows.place(points, path).forEach(shape => {
      L.polygon(shape.map(point => map.unproject(point, zoom)), {
        renderer: arrowCanvas, interactive: false, smoothFactor: 0,
        color: '#fff', weight: 1.25, fillColor: '#111113', fillOpacity: 1
      }).addTo(arrowLayer);
    });
  }
  map.on('zoomend', showArrows);
  document.addEventListener('survey:clear', () => {
    photoLayer.clearLayers();
    arrowLayer.clearLayers();
    setAreaCornersLocked(false);
    points = [];
    markers = [];
    selectedMarker = null;
    waypointPanel.hidden = true;
    mapSummary.hidden = true;
    waypointList.replaceChildren();
    selectedWaypoint.replaceChildren();
    document.getElementById('routeDistance').textContent = '0 m';
  });
  function isKeyWaypoint(point, index) {
    return index === 0 || index === points.length - 1 || point.type === 'SurveyEntry' || (point.type === 'Turnaround' && !curvePoints.has(point));
  }
  document.addEventListener('survey:route', event => {
    setAreaCornersLocked(true);
    points = event.detail.waypoints;
    curvePoints = findCurvePoints(points);
    showPhotos(points, event.detail.camera);
    selectedMarker = null;
    selectedIndex = 0;
    pageIndex = 0;
    const latlngs = points.map(point => [point.lat, point.lon]);
    L.polyline(latlngs, { color: '#fff', weight: 6, opacity: .95 }).addTo(surveyLayer);
    L.polyline(latlngs, { color: '#111113', weight: 3, opacity: .95 }).addTo(surveyLayer);
    markers = points.map((point, index) => {
      const marker = L.circleMarker([point.lat, point.lon], { radius: 3.5, color: '#fff', fillColor: '#111113', fillOpacity: 1, weight: 1.5 });
      if (isKeyWaypoint(point, index)) marker.addTo(surveyLayer);
      const popup = document.createElement('div');
      popup.textContent = `#${index + 1} ${waypointType(point)} · ${point.alt_m} m`;
      marker.bindPopup(popup);
      marker.on('click', () => selectWaypoint(index));
      return marker;
    });
    showArrows();
    const distance = routeDistance(points);
    document.getElementById('routeDistance').textContent = distance;
    mapSummaryText.textContent = ui.t('waypoints.summary', { count: points.length, distance });
    mapSummary.hidden = false;
    waypointPanel.hidden = false;
    selectWaypoint(0);
  });
  document.addEventListener('survey:calculating', () => setAreaCornersLocked(true));
  document.addEventListener('survey:language', () => {
    if (drawing) updateDraft();
    [draftHandles, areaHandles].forEach(group => group.eachLayer(marker => {
      const title = ui.t(group === areaHandles && areaCornersLocked ? 'map.lockedCorner' : 'map.dragCorner', { number: marker.cornerIndex + 1 });
      marker.options.title = title;
      marker.getElement()?.setAttribute('title', title);
    }));
    if (!points.length) return;
    markers.forEach((marker, index) => marker.setPopupContent(`#${index + 1} ${waypointType(points[index])} · ${points[index].alt_m} m`));
    mapSummaryText.textContent = ui.t('waypoints.summary', { count: points.length, distance: routeDistance(points) });
    selectWaypoint(selectedIndex);
  });
})();
