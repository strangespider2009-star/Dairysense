# DairySense architecture and implementation notes

## Pipeline

`Sensors (MLX90614, AMG8833, DHT22, milk analysis, reader)` → `Arduino/ESP32 if needed` → `Raspberry Pi` → `authenticated MQTT or HTTP ingestion` → `FastAPI schema and RFID association validation` → `PostgreSQL/SQLite` → `demonstration risk scoring` → `WebSocket event notification` → `React / R3F dashboard`.

## Identity and data integrity

Every telemetry packet must contain a registered animal ID, the matching RFID UID and matching farm ID. The server rejects mismatches and duplicates recent timestamps. Data older than seven days is rejected by the real-time ingestion endpoint. Live readings older than ten minutes are considered stale and suppressed from live cards. Avoid universal cattle-temperature clinical thresholds; the initial demo engine is non-validated.

## Model interface

`backend/app/risk.py` is an explicitly limited demonstration engine. Replace with a validated, trained multimodal model incorporating per-animal baselines, supervised ground-truth labels, uncertainty estimation, environmental context and species-specific reference ranges. Retain human veterinary oversight. An animal without sufficient measured signals has `score = null`.

## Visual assets

Current cow meshes are low-poly procedural placeholders and cannot be described as photorealistic livestock. Replace with appropriately licensed rigged Holstein, Jersey, Gir, Sahiwal and Murrah GLB assets. Use R3F's `useGLTF` and compressed textures; retain canvas fallback and list navigation for constrained devices.

## Hardware work still required

- Implement actual sensor bus / analog-conversion drivers for Raspberry Pi or attached Arduino/ESP32.
- Verify ISO 11784/11785 livestock ear tag reader compatibility; generic 13.56 MHz RFID readers are not drop-in livestock readers.
- Store measurement provenance, calibration timestamps, confidence and sensor assignment.
- Add durable broker ACLs, TLS, credential rotation, queue backpressure and idempotent ingestion.
- Add clinician-verified SCC upload, quarter-level result validation, CMT fields, user roles and audit logs.
- Add full telemetry history with selectable time windows, farm comparisons, and immutable event logs.
- Add user login, tenant isolation, permissions, backups, validation and deployment pipeline.

## Important preview limitations

Demo herd history is intentionally synthetic and is never mixed with live backend data. Device list in the preview is a demo mock until live per-device endpoints are added. The thermal toggle adds an illustrative visualization, not pixel-level measured surface imagery. SCC values entered in the frontend are local to the current session; persistent lab record creation requires authenticated backend endpoints.
