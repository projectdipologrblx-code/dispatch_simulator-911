# Dispatch Simulator: 911 — Initial Build

A mobile-friendly, single-player emergency dispatch simulation foundation set in Manila.

## Run it
This is a static web app. Serve the folder from any static host that supports HTTPS (for example GitHub Pages or Cloudflare Pages). Service workers and IndexedDB require a secure context; `file://` is not supported for reliable saving.

## Included
- Satellite imagery with street reference overlay (internet connection required).
- Manila map starting extent and illustrative station/unit locations.
- Incoming call queue and emergency call creation.
- Incident selection and dispatch controls.
- Unit status changes and a basic simulated arrival.
- Radio log and dispatcher transmissions.
- IndexedDB campaign persistence and a persistent-storage request.
- Basic PWA shell caching and app icons.
- Python gameplay simulation starter module and optional Pyodide worker scaffold.

## Important limitations of this initial build
- Satellite imagery is supplied by Esri's World Imagery service and OpenStreetMap raster tiles. Internet access is required; provider terms, attribution, quotas and offline restrictions apply. The map is not cached by this app.
- Units follow roads using the public OSRM demo server (light use only, no uptime guarantee), at 6x speed. If it is unreachable, a labelled straight-line estimate is used. Times ignore traffic.
- Pyodide is scaffolded only: the app does not start the worker or load the Python module yet. The Python module is a starter model, not a validated fire model.
- No online accounts, database, multiplayer or server-side simulation.

## Next development milestones
1. Verify station coordinates and create a sourced Manila station dataset.
2. Add traffic-aware travel times and a production routing service.
3. Implement a complete incident state machine and responder radio events.
4. Connect Pyodide worker calculations to incident state.
5. Add save export/import and stronger recovery handling.

## Stations and resources (v0.3)
- Locations: assets/data/manila-stations.json (map references, not officially confirmed).
- Vehicles and crews are fictional; edit assets/js/fleet.js. Bump FLEET_VERSION to apply changes to an existing campaign; that rebuilds units.
