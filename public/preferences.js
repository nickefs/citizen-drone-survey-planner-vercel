(() => {
  const copy = {
    en: {
      title: 'UAV Survey Planner | Plan and export waypoints',
      description: 'Draw a survey area, generate UAV waypoints and export a flight route for review.',
      'aria.controls': 'Survey controls', 'aria.map': 'Interactive survey map',
      'aria.preferences': 'Display preferences', 'aria.language': 'Language', 'aria.appearance': 'Appearance',
      'label.language': 'Language', 'label.appearance': 'Appearance',
      'theme.system': 'Auto', 'theme.light': 'Light', 'theme.dark': 'Dark',
      eyebrow: 'Flight planning', heading: 'Plan your survey',
      introduction: 'Draw an area, choose your flight settings, and review the route before exporting it.',
      'area.title': 'Survey area', 'flight.title': 'Flight settings',
      'altitude.label': 'Altitude above ground', 'altitude.unit': 'metres',
      'home.set': 'Set home point', 'home.pick': 'Select on map', 'home.clear': 'Clear',
      'home.setTitle': 'Choose a takeoff point on the map', 'home.clearTitle': 'Remove the home point',
      'home.required': 'Set Home on the map before generating a route. The CSV contains survey waypoints only.',
      'home.pickHint': 'Choose a point on the map to set home.',
      'home.ready': 'Home set. Drag its marker to move it. The survey starts near Home.', 'home.popup': 'Home',
      'settings.toggle': 'Camera and overlap (advanced)', 'settings.title': 'Camera and overlap',
      'settings.close': 'Close', 'settings.sensor': 'Sensor W/H (mm)',
      'settings.sensorWidth': 'Sensor width in millimetres', 'settings.sensorHeight': 'Sensor height in millimetres',
      'settings.focal': 'Focal length (mm)', 'settings.image': 'Image W/H (px)',
      'settings.imageWidth': 'Image width in pixels', 'settings.imageHeight': 'Image height in pixels',
      'settings.overlap': 'Overlap F/S (%)', 'settings.frontOverlap': 'Front overlap percentage',
      'settings.sideOverlap': 'Side overlap percentage', 'settings.turnaround': 'Turnaround (m)',
      'settings.gsd': 'Estimated ground resolution',
      'settings.hint': 'These settings apply when you generate the route.',
      'route.title': 'Generate route', 'route.generate': 'Generate survey route',
      'route.start': 'Draw an area and set Home to get started.', 'route.changed': 'The area or settings changed. Generate a new route.', 'route.canGenerate': 'Ready. Check the settings, then generate the route.',
      'route.noExport': 'Generate a route before downloading waypoints.',
      'route.noArea': 'Draw a survey area first.', 'route.noHome': 'Set the takeoff point on the map to continue.', 'route.altitude': 'Enter an altitude between 1 and 500 metres.',
      'route.calculating': 'Calculating your survey route…',
      'route.empty': 'No waypoints were generated. Try another area or flight setting.',
      'route.ready': 'Route ready. Review it on the map, then download the waypoints.',
      'camera.range': '{field}: enter a value from {min} to {max}.', 'camera.fix': 'Fix the settings marked in red.',
      'route.failed': 'The route could not be generated. Please try again.',
      'route.waypoints': 'Waypoints', 'route.length': 'Route length',
      'route.csv': 'Download waypoint CSV',
      'route.safety': 'Review the route against terrain, airspace, and aircraft limits before flying.',
      'waypoints.title': 'Waypoints',
      'waypoints.hint': 'Select a waypoint to locate it on the map. The CSV contains the full route.',
      'waypoints.previous': 'Previous', 'waypoints.next': 'Next',
      'waypoints.range': '{start}–{end} of {total}',
      'waypoints.label': 'Waypoint {number}: {type}',
      'waypoints.altitude': '{altitude} m altitude',
      'waypoints.summary': '{count} waypoints · {distance}',
      'type.SurveyEntry': 'Survey entry', 'type.SurveyExit': 'Survey exit',
      'type.Turnaround': 'Turnaround', 'type.InteriorTrigger': 'Photo trigger',
      'type.Waypoint': 'Waypoint',
      'map.locate': 'Show my location', 'map.locateDenied': 'Location access is blocked. Allow it in your browser settings to see where you are.', 'map.locateUnavailable': 'Your location is not available right now.', 'map.you': 'You are here',
      'map.full': 'Full map', 'map.close': 'Close full map', 'map.open': 'Open full map',
      'map.draw': 'Draw area', 'map.undo': 'Undo', 'map.finish': 'Finish area', 'map.cancel': 'Cancel',
      'map.startTouch': 'Tap Draw area to start. Drag the map to look around.',
      'map.startMouse': 'Click Draw area to start. Drag the map to look around.',
      'map.placeTouch': 'Tap the map to place a corner. Drag to move the map.',
      'map.placeMouse': 'Click the map to place a corner. Drag to move the map.',
      'map.drawingTouch': '{count} {corners} placed. Tap the map to add another, or drag a corner to move it.',
      'map.drawingMouse': '{count} {corners} placed. Click the map to add another, or drag a corner to move it.',
      'map.toSettings': 'Flight settings ↓', 'map.reset': 'Reset', 'map.resetTitle': 'Clear the area, home point and route',
      'map.areaReady': 'Area set. Drag a corner to adjust it, then press Set takeoff point.',
      'step.home': 'Set takeoff point', 'step.generate': 'Generate route', 'step.download': 'Download CSV',
      'preferences.button': 'Language and theme',
      'battery.title': 'This flight is too long for the battery',
      'battery.text': 'Estimated flight time: {time}. The drone may not make it back. Make the area smaller, or split it into more flights.',
      'battery.download': 'Download anyway', 'battery.back': 'Go back',
      'next.title': 'CSV downloaded. What next?',
      'next.text': '1. Turn on the drone and join its Wi-Fi: Pi-Upload\n2. Open 192.168.4.1:8000 in your browser\n3. Under 01 Mission, choose the CSV and upload it',
      'next.ok': 'OK',
      'reset.title': 'Clear the plan?', 'reset.text': 'The area, takeoff point and route will be deleted. The settings stay.', 'reset.ok': 'Clear',
      'map.pickHomeTouch': 'Tap the map to set where the drone will take off.',
      'map.pickHomeMouse': 'Click the map to set where the drone will take off.',
      'map.homeReady': 'Takeoff point set. Check the flight settings, then press Generate route.',
      'map.routeReady': 'Route ready. Check it on the map, then press Download CSV.',
      'map.routeOver': 'Route ready, but it is too long for one battery. Make the area smaller.',
      'map.instructionsTouch': 'Tap Draw area, then tap the map to place corners. Drag any corner to adjust it.',
      'map.instructionsMouse': 'Click Draw area, then click the map to place corners. Drag any corner to adjust it.',
      'map.dragCorner': 'Drag corner {number}',
      'map.lockedCorner': 'Corner {number} is locked while the flight plan is active',
      'area.none': 'No area drawn yet', 'area.placed': '{count} {corners} placed',
      'area.selected': '{count} corners selected', 'area.cornerOne': 'corner', 'area.cornerMany': 'corners',
      'gsd.altitude': 'at {altitude} m altitude',
      'meter.label': 'Estimated flight time', 'meter.map': 'FLIGHT', 'settings.flightTime': 'Flight time (min)',
      'meter.value': '{time} of {limit} min',
      'meter.none': 'Draw an area to see how much of the battery the flight needs.',
      'meter.ok': 'Fits in one battery ({pct}%). The line marks the limit of {safe} min (80%).',
      'meter.caution': 'Close to the limit of {safe} min (80%). Keep the area about this size.',
      'meter.over': 'Too big for one battery with a safe reserve. Make the area smaller or fly higher.',
      'meter.max': 'Largest area that fits at these settings: about {max}.',
      'meter.noHome': 'Set Home to include the trip to and from the area.',
      'error.invalidRequest': 'Invalid request',
      'error.polygonCount': 'The area needs between 3 and 200 corners.',
      'error.polygonCoordinates': 'The area contains invalid coordinates.',
      'error.homeCoordinates': 'Home contains invalid coordinates.'
    },
    el: {
      title: 'Σχέδιο πτήσης drone | Survey Planner',
      description: 'Ορίστε την περιοχή πτήσης, δείτε το σχέδιο στον χάρτη και κατεβάστε τα σημεία σε CSV.',
      'aria.controls': 'Στοιχεία σχεδίου πτήσης', 'aria.map': 'Χάρτης σχεδίου πτήσης',
      'aria.preferences': 'Προτιμήσεις προβολής', 'aria.language': 'Γλώσσα', 'aria.appearance': 'Θέμα',
      'label.language': 'Γλώσσα', 'label.appearance': 'Θέμα',
      'theme.system': 'Συσκευή', 'theme.light': 'Φωτεινό', 'theme.dark': 'Σκοτεινό',
      eyebrow: 'ΣΧΕΔΙΟ ΠΤΗΣΗΣ', heading: 'Σχεδιάστε την πτήση σας',
      introduction: 'Σημειώστε την περιοχή στον χάρτη, ορίστε το ύψος πτήσης και ελέγξτε το σχέδιο πριν το κατεβάσετε.',
      'area.title': 'Περιοχή πτήσης', 'flight.title': 'Στοιχεία πτήσης',
      'altitude.label': 'Ύψος πτήσης από το έδαφος', 'altitude.unit': 'μέτρα',
      'home.set': 'Σημείο απογείωσης', 'home.pick': 'Επιλέξτε στον χάρτη', 'home.clear': 'Αφαίρεση',
      'home.setTitle': 'Ορίστε το σημείο απογείωσης στον χάρτη', 'home.clearTitle': 'Αφαιρέστε το σημείο απογείωσης',
      'home.required': 'Ορίστε σημείο απογείωσης στον χάρτη πριν δημιουργήσετε σχέδιο πτήσης. Το CSV περιέχει μόνο τα σημεία αποτύπωσης.',
      'home.pickHint': 'Επιλέξτε το σημείο απογείωσης στον χάρτη.',
      'home.ready': 'Ορίστηκε η απογείωση. Σύρετε το εικονίδιο για αλλαγή. Η αποτύπωση ξεκινά κοντά της.', 'home.popup': 'Απογείωση',
      'settings.toggle': 'Κάμερα και επικάλυψη (για προχωρημένους)', 'settings.title': 'Κάμερα και επικάλυψη',
      'settings.close': 'Κλείσιμο', 'settings.sensor': 'Αισθητήρας Π/Υ (mm)',
      'settings.sensorWidth': 'Πλάτος αισθητήρα (mm)', 'settings.sensorHeight': 'Ύψος αισθητήρα (mm)',
      'settings.focal': 'Εστιακή απόσταση (mm)', 'settings.image': 'Φωτογραφία Π/Υ (px)',
      'settings.imageWidth': 'Πλάτος φωτογραφίας (px)', 'settings.imageHeight': 'Ύψος φωτογραφίας (px)',
      'settings.overlap': 'Επικάλυψη εμπρός/πλάι (%)', 'settings.frontOverlap': 'Επικάλυψη εμπρός (%)',
      'settings.sideOverlap': 'Επικάλυψη στο πλάι (%)', 'settings.turnaround': 'Απόσταση στροφής (m)',
      'settings.gsd': 'Ανάλυση εδάφους (εκτίμηση)',
      'settings.hint': 'Οι ρυθμίσεις ισχύουν όταν δημιουργείτε το σχέδιο πτήσης.',
      'route.title': 'Δημιουργία σχεδίου πτήσης', 'route.generate': 'Δημιουργία σχεδίου πτήσης',
      'route.start': 'Ορίστε περιοχή πτήσης και σημείο απογείωσης για να ξεκινήσετε.',
      'route.changed': 'Η περιοχή ή οι ρυθμίσεις άλλαξαν. Δημιουργήστε νέο σχέδιο πτήσης.', 'route.canGenerate': 'Έτοιμο. Ελέγξτε τις ρυθμίσεις και δημιουργήστε το σχέδιο πτήσης.',
      'route.noExport': 'Δημιουργήστε σχέδιο πτήσης πριν κατεβάσετε τα σημεία.',
      'route.noArea': 'Ορίστε πρώτα την περιοχή πτήσης.',
      'route.noHome': 'Ορίστε το σημείο απογείωσης στον χάρτη για να συνεχίσετε.',
      'route.altitude': 'Το ύψος πτήσης πρέπει να είναι από 1 έως 500 μέτρα.',
      'route.calculating': 'Δημιουργείται το σχέδιο πτήσης…',
      'route.empty': 'Δεν βρέθηκαν σημεία πτήσης. Αλλάξτε την περιοχή ή τις ρυθμίσεις και δοκιμάστε ξανά.',
      'route.ready': 'Το σχέδιο πτήσης είναι έτοιμο. Ελέγξτε τα σημεία στον χάρτη και κατεβάστε το CSV.',
      'camera.range': '{field}: δώστε τιμή από {min} έως {max}.', 'camera.fix': 'Διορθώστε τις ρυθμίσεις με το κόκκινο πλαίσιο.',
      'route.failed': 'Δεν δημιουργήθηκε σχέδιο πτήσης. Δοκιμάστε ξανά.',
      'route.waypoints': 'Σημεία πτήσης', 'route.length': 'Συνολική απόσταση',
      'route.csv': 'Λήψη σημείων σε CSV',
      'route.safety': 'Πριν πετάξετε, ελέγξτε το ανάγλυφο, τον εναέριο χώρο και τα όρια του drone.',
      'waypoints.title': 'Σημεία πτήσης',
      'waypoints.hint': 'Επιλέξτε ένα σημείο για να το δείτε στον χάρτη. Το CSV περιέχει όλα τα σημεία.',
      'waypoints.previous': 'Προηγούμενα', 'waypoints.next': 'Επόμενα',
      'waypoints.range': '{start}–{end} από {total}',
      'waypoints.label': 'Σημείο {number}: {type}',
      'waypoints.altitude': 'Ύψος {altitude} m',
      'waypoints.summary': '{count} σημεία πτήσης · {distance}',
      'type.SurveyEntry': 'Αρχή γραμμής', 'type.SurveyExit': 'Τέλος γραμμής',
      'type.Turnaround': 'Στροφή', 'type.InteriorTrigger': 'Φωτογράφιση',
      'type.Waypoint': 'Σημείο πτήσης',
      'map.locate': 'Εμφάνιση της θέσης μου', 'map.locateDenied': 'Η πρόσβαση στην τοποθεσία είναι αποκλεισμένη. Επιτρέψτε την στις ρυθμίσεις του browser για να δείτε πού βρίσκεστε.', 'map.locateUnavailable': 'Η τοποθεσία σας δεν είναι διαθέσιμη αυτή τη στιγμή.', 'map.you': 'Βρίσκεστε εδώ',
      'map.full': 'Πλήρης χάρτης', 'map.close': 'Κλείσιμο χάρτη', 'map.open': 'Άνοιγμα πλήρους χάρτη',
      'map.draw': 'Ορισμός περιοχής', 'map.undo': 'Αναίρεση', 'map.finish': 'Ολοκλήρωση', 'map.cancel': 'Ακύρωση',
      'map.startTouch': 'Πατήστε «Ορισμός περιοχής» και σημειώστε τα όρια στον χάρτη.',
      'map.startMouse': 'Επιλέξτε «Ορισμός περιοχής» και σημειώστε τα όρια στον χάρτη.',
      'map.placeTouch': 'Πατήστε στον χάρτη για νέα γωνία. Σύρετε τον χάρτη για μετακίνηση.',
      'map.placeMouse': 'Κάντε κλικ για νέα γωνία. Σύρετε τον χάρτη για μετακίνηση.',
      'map.drawingTouch': 'Γωνίες: {count}. Πατήστε για την επόμενη ή σύρετε μια γωνία για διόρθωση.',
      'map.drawingMouse': 'Γωνίες: {count}. Κάντε κλικ για την επόμενη ή σύρετε μια γωνία για διόρθωση.',
      'map.toSettings': 'Στοιχεία πτήσης ↓', 'map.reset': 'Επαναφορά', 'map.resetTitle': 'Διαγραφή περιοχής, απογείωσης και σχεδίου πτήσης',
      'map.areaReady': 'Η περιοχή ορίστηκε. Σύρετε μια γωνία για διόρθωση ή πατήστε «Σημείο απογείωσης».',
      'step.home': 'Σημείο απογείωσης', 'step.generate': 'Δημιουργία σχεδίου', 'step.download': 'Λήψη CSV',
      'preferences.button': 'Γλώσσα και θέμα',
      'battery.title': 'Η πτήση είναι πολύ μεγάλη για την μπαταρία',
      'battery.text': 'Εκτιμώμενος χρόνος πτήσης: {time}. Το drone μπορεί να μην προλάβει να επιστρέψει. Μικρύνετε την περιοχή ή χωρίστε την σε περισσότερες πτήσεις.',
      'battery.download': 'Λήψη ούτως ή άλλως', 'battery.back': 'Πίσω',
      'next.title': 'Το CSV κατέβηκε. Τι ακολουθεί;',
      'next.text': '1. Ανοίξτε το drone και συνδεθείτε στο Wi-Fi του: Pi-Upload\n2. Ανοίξτε στον browser το 192.168.4.1:8000\n3. Στο 01 Mission επιλέξτε το CSV και ανεβάστε το',
      'next.ok': 'Εντάξει',
      'reset.title': 'Διαγραφή του σχεδίου;', 'reset.text': 'Θα διαγραφούν η περιοχή, το σημείο απογείωσης και το σχέδιο πτήσης. Οι ρυθμίσεις μένουν.', 'reset.ok': 'Διαγραφή',
      'map.pickHomeTouch': 'Πατήστε στον χάρτη για να ορίσετε από πού θα απογειωθεί το drone.',
      'map.pickHomeMouse': 'Κάντε κλικ στον χάρτη για να ορίσετε από πού θα απογειωθεί το drone.',
      'map.homeReady': 'Η απογείωση ορίστηκε. Ελέγξτε τα στοιχεία πτήσης και πατήστε «Δημιουργία σχεδίου».',
      'map.routeReady': 'Το σχέδιο πτήσης είναι έτοιμο. Ελέγξτε το στον χάρτη και πατήστε «Λήψη CSV».',
      'map.routeOver': 'Το σχέδιο είναι έτοιμο, αλλά δεν φτάνει μία μπαταρία. Μικρύνετε την περιοχή.',
      'map.instructionsTouch': 'Πατήστε «Ορισμός περιοχής» και σημειώστε τα όρια με αγγίγματα. Σύρετε μια γωνία για διόρθωση.',
      'map.instructionsMouse': 'Επιλέξτε «Ορισμός περιοχής» και σημειώστε τα όρια με κλικ. Σύρετε μια γωνία για διόρθωση.',
      'map.dragCorner': 'Σύρετε τη γωνία {number}',
      'map.lockedCorner': 'Η γωνία {number} είναι κλειδωμένη όσο υπάρχει σχέδιο πτήσης',
      'area.none': 'Δεν έχει οριστεί περιοχή', 'area.placed': 'Γωνίες: {count}',
      'area.selected': 'Περιοχή με {count} γωνίες', 'area.cornerOne': 'γωνία', 'area.cornerMany': 'γωνίες',
      'gsd.altitude': 'Ύψος πτήσης {altitude} m',
      'meter.label': 'Εκτιμώμενος χρόνος πτήσης', 'meter.map': 'ΠΤΗΣΗ', 'settings.flightTime': 'Διάρκεια μπαταρίας (λεπτά)',
      'meter.value': '{time} από {limit} λεπτά',
      'meter.none': 'Ορίστε περιοχή για να δείτε πόση μπαταρία χρειάζεται η πτήση.',
      'meter.ok': 'Χωράει σε μία μπαταρία ({pct}%). Η γραμμή δείχνει το όριο των {safe} λεπτών (80%).',
      'meter.caution': 'Κοντά στο όριο των {safe} λεπτών (80%). Μην μεγαλώσετε άλλο την περιοχή.',
      'meter.over': 'Πολύ μεγάλη για μία μπαταρία με ασφαλές περιθώριο. Μικρύνετε την περιοχή ή πετάξτε ψηλότερα.',
      'meter.max': 'Μέγιστη περιοχή με αυτές τις ρυθμίσεις: περίπου {max}.',
      'meter.noHome': 'Ορίστε σημείο απογείωσης για να μετρήσει και η διαδρομή προς και από την περιοχή.',
      'error.invalidRequest': 'Δεν στάλθηκαν σωστά τα στοιχεία. Δοκιμάστε ξανά.',
      'error.polygonCount': 'Η περιοχή πρέπει να έχει από 3 έως 200 γωνίες.',
      'error.polygonCoordinates': 'Κάποια σημεία της περιοχής δεν είναι έγκυρα.',
      'error.homeCoordinates': 'Το σημείο απογείωσης δεν έχει έγκυρες συντεταγμένες.'
    }
  };
  const saved = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Storage can be disabled. */ } };
  const queryLanguage = new URLSearchParams(location.search).get('lang');
  let language = ['en', 'el'].includes(queryLanguage) ? queryLanguage : (saved('survey-language') || (navigator.language.toLowerCase().startsWith('el') ? 'el' : 'en'));
  if (!copy[language]) language = 'en';
  if (['en', 'el'].includes(queryLanguage)) save('survey-language', language);
  let theme = ['system', 'light', 'dark'].includes(saved('survey-theme')) ? saved('survey-theme') : 'system';
  const deviceDark = matchMedia('(prefers-color-scheme: dark)');
  const applyTheme = () => {
    document.documentElement.dataset.effectiveTheme = theme === 'system' ? (deviceDark.matches ? 'dark' : 'light') : theme;
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme)));
  };
  applyTheme();
  deviceDark.addEventListener('change', () => { if (theme === 'system') applyTheme(); });
  const t = (key, params = {}) => (copy[language][key] || copy.en[key] || key).replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ''));
  const message = (element, key, params = {}) => {
    element.dataset.messageKey = key;
    element.dataset.messageParams = JSON.stringify(params);
    element.textContent = t(key, params);
  };
  const labels = [
    ['.sidebar', 'aria.controls', 'aria-label'], ['.map-pane', 'aria.map', 'aria-label'],
    ['.preferences', 'aria.preferences', 'aria-label'], ['#preferencesBtn', 'preferences.button'], ['#toSettingsBtn', 'map.toSettings'],
    ['.preference-row:first-child .preference-options', 'aria.language', 'aria-label'],
    ['.preference-row:last-child .preference-options', 'aria.appearance', 'aria-label'],
    ['.preference-label.language', 'label.language'], ['.preference-label.appearance', 'label.appearance'],
    ['[data-theme-choice="system"]', 'theme.system'], ['[data-theme-choice="light"]', 'theme.light'], ['[data-theme-choice="dark"]', 'theme.dark'],
    ['.sidebar-heading .eyebrow', 'eyebrow'], ['.sidebar-heading h1', 'heading'], ['.sidebar-heading p', 'introduction'],
    ['#area-title', 'area.title'], ['#flight-title', 'flight.title'], ['#route-title', 'route.title'], ['#waypoints-title', 'waypoints.title'],
    ['.field-label[for="altInput"]', 'altitude.label', 'first'], ['.field-label[for="altInput"] span', 'altitude.unit'],
    ['#setHomeBtn', 'home.setTitle', 'title'], ['#clearHomeBtn', 'home.clear'], ['#clearHomeBtn', 'home.clearTitle', 'title'],
    ['#settingsBtn', 'settings.toggle', 'first'], ['#settingsTitle', 'settings.title'], ['#closeSettingsBtn', 'settings.close'],
    ['#closeSettingsBtn', 'settings.close', 'aria-label'],
    ['label[for="sensorWidthInput"]', 'settings.sensor'], ['#sensorWidthInput', 'settings.sensorWidth', 'aria-label'],
    ['#sensorHeightInput', 'settings.sensorHeight', 'aria-label'], ['label[for="focalLengthInput"]', 'settings.focal'],
    ['label[for="imageWidthInput"]', 'settings.image'], ['#imageWidthInput', 'settings.imageWidth', 'aria-label'],
    ['#imageHeightInput', 'settings.imageHeight', 'aria-label'], ['label[for="frontOverlapInput"]', 'settings.overlap'],
    ['#frontOverlapInput', 'settings.frontOverlap', 'aria-label'], ['#sideOverlapInput', 'settings.sideOverlap', 'aria-label'],
    ['label[for="turnaroundInput"]', 'settings.turnaround'], ['label[for="flightTimeInput"]', 'settings.flightTime'],
    ['#flightMeterLabel', 'meter.label'], ['#mapFlightLabel', 'meter.map'], ['.gsdReadout span', 'settings.gsd'], ['.settingsHint', 'settings.hint'],
    ['#floatingSurveyBtn', 'route.generate', 'first'], ['#routeResult > div:first-child span', 'route.waypoints'],
    ['#routeResult > div:last-child span', 'route.length'], ['#exportCsvBtn', 'route.csv', 'first'], ['.safety-note', 'route.safety'],
    ['#waypointDetails > p', 'waypoints.hint'], ['#waypointPrev', 'waypoints.previous'], ['#waypointNext', 'waypoints.next'],
    ['#waypointPrev', 'waypoints.previous', 'aria-label'], ['#waypointNext', 'waypoints.next', 'aria-label'],
    ['#resetPlanBtn', 'map.reset'], ['#resetPlanBtn', 'map.resetTitle', 'title'], ['#undoCornerBtn', 'map.undo'], ['#finishAreaBtn', 'map.finish'],
    ['#cancelAreaBtn', 'map.cancel']
  ];
  const render = () => {
    document.documentElement.lang = language;
    document.title = t('title');
    document.querySelector('meta[name="description"]').content = t('description');
    for (const [selector, key, property] of labels) {
      const element = document.querySelector(selector);
      if (!element) continue;
      if (property === 'first') element.firstChild.nodeValue = `${t(key)} `;
      else if (property) element.setAttribute(property, t(key));
      else element.textContent = t(key);
    }
    document.querySelectorAll('[data-message-key]').forEach(element => {
      element.textContent = t(element.dataset.messageKey, JSON.parse(element.dataset.messageParams || '{}'));
    });
    document.querySelectorAll('[data-language-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.languageChoice === language)));
    applyTheme();
  };
  const setLanguage = value => {
    if (!copy[value] || language === value) return;
    language = value;
    save('survey-language', language);
    render();
    document.dispatchEvent(new Event('survey:language'));
  };
  const setTheme = value => {
    if (!['system', 'light', 'dark'].includes(value)) return;
    theme = value;
    save('survey-theme', theme);
    applyTheme();
  };
  const init = () => {
    document.querySelectorAll('[data-language-choice]').forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.languageChoice)));
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.addEventListener('click', () => setTheme(button.dataset.themeChoice)));
    render();
  };
  window.ui = { t, message, init, setLanguage, setTheme, get language() { return language; }, get theme() { return theme; } };
})();
