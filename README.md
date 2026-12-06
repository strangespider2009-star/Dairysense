# DairySense — Predictive Intelligence for Healthier Herds

Interactive React/Next.js and Three.js dairy cattle digital twins with a Raspberry Pi-ready FastAPI/MQTT gateway. This is a **working engineering prototype**, not a veterinary diagnostic device.

## Features

- Immersive WebGL virtual cattle stable with individually selectable cows, orbit controls and a 2D registry fallback
- Individual 3D digital twins with click-to-inspect ear, udder, milk and RFID hotspots
- Risk screening, milk yield, thermal *illustration*, animal health trends, provisional anomalies and SCC lab-entry fields
- Farm overview, search/filterable cattle registry, alerts, sensor management, CSV export and print-to-PDF
- 5-stage RFID cattle registration wizard, including virtual RFID scans in demo mode
- Clearly distinct **Demo** and **Live** data modes. Live mode does **not** replace missing data with simulation
- Local FastAPI backend with database records, REST ingestion, WebSockets and optional MQTT bridge
- Raspberry Pi publisher sample with offline SQLite queue and explicit `--demo` flag


## Interactive landing portrait

The homepage uses the existing textured dairy-cow GLB as a close-up WebGL portrait, with pastel pink and sage lighting, a compact headline and two actions. The highest-detail available model is requested first; the alternate and stable assets are used if it fails. The model is framed from its detected head direction, and head-bone rotation follows a mouse or pen cursor with bounded, damped motion. Unrigged assets pivot about the portrait center instead. Leaving the page area or enabling reduced motion returns the portrait to neutral. Touch scrolling does not trigger tracking. The full-screen stable and its individual cattle remain available through the stable action.

The visual resolution is device-dependent (renderer DPR is capped at 2 for performance). This is not a verified native 8K asset. Model appearance and rig compatibility should be checked in the deployed browser; if WebGL or all assets are unavailable, the two navigation actions remain usable.

Run the portrait-motion unit tests on Node.js 22 or newer:

```bash
npm run test:portrait
```

## Getting started

Requires Node.js 20.9+ and Python 3.11+. To launch the frontend:

```bash
npm install
npm run dev
# Open http://localhost:3000
```

The app starts in **Demo mode**, preloaded with eight illustrated cattle profiles. Click any animal or select one from the list. Demo registrations are stored locally in the browser. All initial risk scores and data are illustrative.

To run the local backend in another terminal:

```bash
cd backend
python -m venv .venv
# Activate .venv on your platform
pip install -r requirements.txt
export DATABASE_URL=sqlite:///./dairysense.db
export DAIRYSENSE_DEVICE_API_KEY=choose-a-long-random-value
uvicorn app.main:app --reload --port 8000
```

Configure `NEXT_PUBLIC_DAIRYSENSE_API_URL=http://localhost:8000` in `.env.local` at the frontend root, reload Next, and select **Settings → Live hardware**. The backend will initially have zero cattle; use **Add Cattle** to register one. Live data only appears after approved telemetry is ingested.

Example HTTP telemetry request (replace animal ID, UID, timestamp and secret with actual values):

```bash
curl -X POST http://localhost:8000/api/ingest/telemetry \
  -H "X-API-Key: $DAIRYSENSE_DEVICE_API_KEY" -H 'Content-Type: application/json' \
  -d '{"farm_id":"FARM-001","animal_id":"DS-COW-REGISTERED","rfid_uid":"982000123456789","timestamp":"2026-11-28T10:30:00Z","ear_temperature_c":37.4,"udder_temperature_c":38.9,"milk_yield_daily_l":10.8,"milk_turbidity_ntu":18}'
```

## Deploy to Render (public demo)

The root `render.yaml` defines a free Node.js web service in Singapore. In [Render](https://dashboard.render.com/), choose **New → Blueprint**, connect this GitHub repository, select branch `main` and Blueprint path `render.yaml`, then deploy. No additional environment variables are required for demo mode. Render will install dependencies, build Next.js, and bind the server to its assigned port. The actual public URL appears in the service dashboard after the deployment succeeds.

The public deployment deliberately uses a non-resolving API address to prevent accidental connections to a local or unprotected gateway. Demo data remains browser-local. Do not deploy the prototype FastAPI service publicly until its authentication and authorization gaps are resolved. To connect a secured backend later, replace `NEXT_PUBLIC_DAIRYSENSE_API_URL` with its HTTPS endpoint and rebuild the frontend. Free services may sleep when inactive.

## MQTT with Raspberry Pi

Optional topic architecture:

- `dairysense/farm01/cattle/DS-COW-001/telemetry`
- `dairysense/farm01/rfid/scan`
- `dairysense/farm01/gateway/status`

Run Mosquitto locally (`docker compose up -d mqtt db`), set `MQTT_ENABLED=true` in backend and broker credentials, then run:

```bash
cd backend
python scripts/pi_gateway.py --demo --once
```

The `--demo` flag generates synthetic example readings; omitting it sends heartbeats only until real sensor adapters are implemented. Provide correct `ANIMAL_ID` and `RFID_UID` of a registered animal, otherwise identity validation rejects the telemetry. On deployment, replace the demo broker settings with authenticated MQTT, ACLs, and TLS before connecting hardware.

## Hardware mapping

| Measurement | Hardware interface | Notes |
|---|---|---|
| Ear / udder surface temp | MLX90614 | Calibrate and capture animal-specific sampling location |
| Thermal array | AMG8833 | Low-resolution array; not whole-body thermal photography |
| Environment | DHT22 | Ambient °C and relative humidity |
| Animal identity | ISO 11784/11785 compatible reader | Verify reader/ear tag standards and antenna |
| Behaviour | ESP32-CAM | Future privacy-conscious activity classification |
| Milk yield / quality | Validated flow / turbidity probes | Milk conductivity and pH optional, not assumed |
| SCC | Verified laboratory / testing device | Never inferred directly from turbidity |

## Safety and production gaps

This is a preview—not a clinically validated mastitis diagnostic or medical decision system. Sample risk scores are provisional, not probabilities. Thermal mode is an illustrative visual overlay, **not measured full-body thermal data**. The cattle scene uses CC0 textured GLB assets. Models are generic dairy cattle, not validated individual or breed-specific anatomical scans. A missing model is explicitly labelled instead of being substituted with cartoon geometry. A dedicated buffalo asset is not included; buffalo records use the textured generic cow model as an explicitly labelled visual stand-in, without changing their breed or identity. Thermal colors and sensor hotspot positions are illustrative.

**Do not expose the backend publicly as-is.** It does not yet implement farmer/vet/admin login, per-farm authorization, audited SCC persistence, rate limiting, device-level MQTT ACLs, production monitoring, or validated ML inference. HTTP device endpoints use a server-side API key. The sample MQTT broker allows anonymous connections **only for localhost development**. Add authentication, permissions, HTTPS/WSS, broker TLS, backup strategy, and security tests before production usage.

## 3D models and navigation refresh

- The three-line menu at the top-left reveals standalone animated grass-bunch page choices, without a sidebar, drawer, opaque panel or backdrop. Press Escape, select an item, or click outside to close it.
- The updated palette uses forest, sage, warm ivory, and muted straw tones. Reduced-motion preferences are honored for navigation transitions.
- `npm run assets:models` downloads the pinned CC0 GLB models to `public/models/`. This runs automatically before development and production builds. The build also copies the matching Three.js Basis/KTX2 texture decoder into public/basis. If the primary model fails, a second textured GLB is attempted. If both fail, a clear unavailable message preserves access to the animal dashboard without a cartoon replacement.
- Standing dairy cow, high and medium detail: [Tevy Dairy Cow v2](https://tevy.dev/models/dairy-cow), CC0 1.0. Stable animals use a lighter version with idle animation; the digital twin uses the high-detail version.
- Resting dairy cow: [Innerscene Dairy cow lying down](https://www.innerscene.com/tools/library/3d-parts/dairy-cow-lying-down-17c03fd3), CC0 1.0.
- Alternative standing cow: [Innerscene Dairy Cow](https://www.innerscene.com/tools/library/3d-parts/dairy-cow-cfd4017e), CC0 1.0.
- These models are generic visual assets. Breed appearance, resting posture and sensor markers are illustrative and do not represent verified live animal observations.

## Indian dairy shed visualization

The landing scene and virtual stable share a textured, open-sided Indian dairy-shed design: corrugated metal roofing, steel roof trusses, concrete posts, low brick walls, grooved concrete flooring, a central service aisle, raised side mangers with fodder, drainage details, water troughs, ceiling fans, milk cans and a shaded outdoor yard. These are illustrative visual features, inspired by [TNAU housing guidance](https://agritech.tnau.ac.in/animal_husbandry/animhus_cattle_housing.html) and [ICAR-CCARI cattle housing guidance](https://ccari.res.in/dss/cow.html), not an engineered building plan or an assessment of an actual farm.

Materials use deterministic local canvas textures, repeated texture sampling, anisotropic filtering and subtle surface bump mapping. Repeated structural details are instanced to reduce draw calls; device pixel ratio is capped at 2 for balance between sharpness and performance. Cattle remain individually selectable with existing RFID data and digital twin dashboards. Generic cow models are not exact breed-specific anatomical replicas; the buffalo stand-in is labelled as such.

## Validation

```bash
npm run typecheck
npm run build
cd backend && python -m pytest -q
```

## Structure

- `src/app/`: Next.js App Router app shell and theme
- `src/components/`: Dashboard, 3D stable and cattle digital twins
- `src/lib/`: Typed data, risk labels and frontend demo/live state management
- `backend/app/`: FastAPI, telemetry schemas, SQLAlchemy database, MQTT bridge, demo risk engine
- `backend/scripts/pi_gateway.py`: Example MQTT publisher with buffering
- `backend/tests/`: Backend validation tests
- `docs/architecture.md`: Data flow, limitations and expansion roadmap
