# UAV Survey Waypoint Generator

**Live: [survey-planner.nefs.gr](https://survey-planner.nefs.gr)**

A web-based tool for planning UAV mapping surveys. The user draws a survey polygon on an interactive satellite map, selects a Home position, and the application generates an optimized sequence of survey waypoints.

## Preview

![UAV Survey Waypoint Generator](docs/screenshots/survey-example.png)


## Part of an End-to-End UAV Mapping System

This repository contains the mission-planning component of a larger UAV mapping system developed as part of the SciDrones project.

The system is organized into two separate software components:

**1. UAV Survey Waypoint Generator** (this repository)

A web-based mission planner that generates survey routes from user-defined geographic areas, taking into account camera geometry, image overlap, flight altitude, and route efficiency.

**2. [UAV Companion Computer](https://github.com/nickefs/citizen-drone-companion-computer)**

Raspberry Pi software responsible for converting survey waypoints into ArduPilot-compatible missions, communicating with the flight controller via MAVLink, managing camera triggering, and storing geotagged aerial images.

### End-to-End Workflow

1. Define a survey area on the interactive map.
2. Generate and optimize the survey waypoints.
3. Export the mission as a CSV file.
4. Import the mission into the Raspberry Pi companion-computer software.
5. Convert and upload the mission to the flight controller via MAVLink.
6. Execute the autonomous survey and capture geotagged aerial imagery.

## Complete System Architecture
```mermaid
flowchart TD
    subgraph S["Survey Planner"]
        A["Leaflet Web Interface"] --> B["Node.js / Express"]
        B --> C["C++ Survey Generator"]
        C --> D["Waypoint Visualization / CSV"]
    end
    subgraph P["Raspberry Pi Companion Computer"]
        E["Flask Web Portal"] --> F["Mission Conversion"]
        F --> G["MAVLink Mission Upload"]
        K["Vehicle Position Feedback"] --> L["Camera Triggering"]
        L --> M["Geotagged Aerial Images"]
    end
    D -->|"CSV Mission"| E
    G --> H["ArduPilot Flight Controller"]
    H --> I["Autonomous Survey Flight"]
    H -->|"MAVLink Telemetry"| K
  ```


## How to Use

The main button on the map always does the next step.

1. Press **Draw area**, click the map to place the corners, then press **Finish area**. From far away the page asks you to zoom in first.
2. Press **Set takeoff point** and click where the drone will take off.
3. Press **Flight settings ↓** to check the altitude and the other settings.
4. Press **Generate route** and review the route on the map. The black line is the route, with arrows for the direction of flight, and the dashed white line is the area. The thin white outlines show about what each photo covers: where they cross the photos overlap, and a spot outside all of them is not photographed.
5. Press **Download CSV**. If the flight is too long for the battery, the page warns first. Over 60 minutes no route is generated.

The red **Reset** button asks, then clears the area, the home point and the route. The altitude and camera settings stay.

## Two ways to make the route

**Type of route** in the page chooses between them. The page starts with straight lines. Changing it makes the route on the map again, so the two can be compared. The CSV columns and waypoint types are the same for both.

- **Curves (new)**: every pass follows the shape of the area, for beaches and other strips. It covers the area almost fully, but on areas with branches (Τ or Υ shapes) it takes two to two and a half times as long as straight lines and can leave the area with the camera on. **Not flown yet.**
- **Straight lines (old)**: the C++ engine, with parallel lines at the angle that gives the shortest route.

With curves, **Turn outside the area** in the camera and overlap settings chooses where the drone turns. On: the turnaround distance past the edge of the area, as with straight lines. Off: it stays in the area, and where the turn does not fit it turns at the end of the pass.

### Waypoint types in the CSV

| Type | Meaning |
| --- | --- |
| `SurveyEntry` | Start of a photo run. Camera on, first photo |
| `InteriorTrigger` | A photo, `trigger_m` after the previous one |
| `SurveyExit` | End of a photo run. Camera off |
| `Turnaround` | Outside a run: a turning point, camera off. Between a `SurveyEntry` and its `SurveyExit`: a point that shapes the curve, camera on |

The Raspberry Pi drops the `InteriorTrigger` points and uses `trigger_m`, so the points that shape a curve cannot have that type.

## Features

- Interactive satellite map using Leaflet and Leaflet Draw
- Polygon-based survey area definition
- Required UAV Home-position selection before route generation
- Guided steps that highlight the next action, and a Reset button
- Configurable flight altitude, camera, overlap and turnaround distance
- Checks the camera, overlap and turnaround values and marks wrong ones before a route is generated
- Live ground resolution (GSD) and estimated flight time against the battery limit
- Automatic survey-line spacing from camera geometry and image overlap
- Automatic camera-trigger spacing
- Automatic search for an efficient survey grid angle
- Home-aware survey start selection using the actual first waypoint; Home is not exported as a takeoff or return waypoint
- Turnaround and interior trigger waypoints
- Passes that follow a curved area, or straight parallel lines
- The ground covered by each photo, on the map
- CSV waypoint export with the photo spacing and camera values
- English and Greek interface, light and dark themes, phone layout
- Runs on Vercel or with Docker

## Architecture

```text
Browser / Leaflet
       |
       | polygon + altitude + home + camera
       v
Node.js / Express API
       |
       | stdin / process arguments
       v
C++ Survey Generator
       |
       | JSON
       v
Generated Waypoints
       |
       v
Map visualization / CSV export
```

The frontend sends the polygon to `POST /api/survey`. On Vercel a serverless function handles it, and locally the Express server does. Both launch the compiled C++ `survey_cli` program. The C++ engine calculates the survey geometry and returns the generated waypoints as JSON. This is the route with straight lines. Curved routes are calculated in Node.js by `public/curves.js`, which the page also uses for the flight-time estimate.

## Default Survey Configuration

The default camera is set in one place, `public/camera.js`. The page and the server read it from there. The values can be changed for one plan under **Camera and overlap (advanced)**:

| Parameter | Value |
| --- | ---: |
| Front overlap | 25% |
| Side overlap | 25% |
| Sensor width | 3.68 mm |
| Sensor height | 2.76 mm |
| Focal length | 3.04 mm |
| Image width | 3280 px |
| Image height | 2464 px |
| Turnaround distance | 3 m |

Grid spacing and trigger distance are calculated automatically from the camera model, altitude and overlap.

The generator evaluates survey grid angles and selects the route with the lowest cost based on path length and a turn penalty.

## Project Structure

```text
citizen-drone-survey-planner-vercel/
├── api/                  # Vercel functions: /api/survey, /api/ping
├── cpp/                  # C++ survey engine
├── docs/screenshots/
├── lib/run-survey.js     # checks the request and runs the chosen planner
├── public/
│   ├── index.html        # page, map and CSV export
│   ├── interface.js      # drawing, guided steps, waypoint list
│   ├── preferences.js    # English / Greek texts, light / dark theme
│   ├── camera.js         # camera and overlap defaults
│   ├── curves.js         # passes that follow the area (from the Beach Lab prototype)
│   ├── photos.js         # the ground covered by each photo
│   ├── arrows.js         # arrows for the direction of flight
│   ├── flight-time.js    # flight-time estimate
│   ├── gesture.js        # touch handling on the map
│   └── app.css
├── scripts/build-cli.js  # compiles the C++ engine
├── test/                 # automated tests
├── Dockerfile
├── server.js             # Express server for local and Docker use
└── vercel.json
```

## Run with Docker

Build the image:

```bash
docker build -t citizen-drone .
```

Run the container:

```bash
docker run --rm -p 3000:3000 citizen-drone
```

Then open:

```text
http://localhost:3000
```

## Run Locally

Requirements:

- Node.js 20+
- npm
- A C++17-compatible compiler such as `g++`

Install the Node.js dependencies and compile the C++ survey generator:

```bash
npm install
npm run build
```

Start the server:

```bash
npm start
```

Then open `http://localhost:3000`.

Run the tests (after the build):

```bash
npm test
```

## API

### `GET /ping`

Simple health check.

Response:

```text
pong
```

### `POST /api/survey`

Example request body:

```json
{
  "polygon": [
    { "lat": 39.1010, "lon": 26.4395 },
    { "lat": 39.1015, "lon": 26.4405 },
    { "lat": 39.1008, "lon": 26.4410 }
  ],
  "altitude_m": 10,
  "home": {
    "lat": 39.1012,
    "lon": 26.4398
  },
  "turnaround_m": 3
}
```

Home is required. `altitude_m` (default 10), `turnaround_m` (default 3) and `camera` are optional; `camera` takes the same field names as `public/camera.js`. An altitude (1–40 m), camera or turnaround value that is empty or outside the accepted range (in the same file) returns error 400. So does a flight over 60 minutes (`MAX_PLAN_MINUTES` in `public/flight-time.js`).

The response contains an ordered `waypoints` array with latitude, longitude, altitude and waypoint type, and `trigger_distance_m`, the photo spacing in metres. It also contains `camera`, the values used for the route. The CSV export repeats the spacing (`trigger_m`) and the camera (`sensor_w_mm`, `sensor_h_mm`, `focal_mm`, `image_w_px`, `image_h_px`) on every line, so the companion computer needs no camera settings of its own.

## Deployment

The live site is on Vercel. Every push to `main` is built and published, and pull requests get a preview deployment. The build compiles the C++ engine (`npm run build`).

The application can also run as a Docker web service. The Docker build installs the Node.js dependencies, compiles the C++ survey engine, and starts the Express server.

## Future Improvements

- Add mission-format export for common UAV autopilots
- Extend the automated tests for survey geometry
