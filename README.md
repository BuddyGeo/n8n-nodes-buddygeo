# `@buddygeo/n8n-nodes-buddygeo`

Official **n8n** community node for **BuddyGeo** — OpenStreetMap geocoding, Cascade AI messy-address repair, Natural Language Spatial Q&A, Valhalla road routing & drive-time isochrones, and workspace credit checks.

Also compatible with **n8n AI Agent** workflows (`usableAsTool: true`).

## Installation (in n8n)

1. Open **Settings → Community Nodes → Install**.
2. Enter `@buddygeo/n8n-nodes-buddygeo` and click **Install**.
3. Create a **BuddyGeo API** credential using a free API key from [www.buddygeo.com/dashboard/keys](https://www.buddygeo.com/dashboard/keys) (2,500 free monthly credits + 250 AI actions, hard cap by default).

## Supported Operations

- **AI Clean & Geocode Messy Address** (`POST /v1/ai/clean-geocode`) — repairs typos, strips buzzer/unit instructions cleanly into structured notes, and verifies coordinates against OpenStreetMap.
- **AI Spatial Q&A** (`POST /v1/ai/ask`) — answers plain-English spatial questions over inline points or addresses with deterministic Valhalla/PostGIS tool calls and GeoJSON.
- **Forward Geocode** (`GET /v1/search`) — address/place → WGS84 coordinates (optional Cascade AI repair on misses).
- **Reverse Geocode** (`GET /v1/reverse`) — `lat`/`lon` → structured street address.
- **Drive-Time Isochrone** (`POST /v1/isochrone`) — real road/cycle/walk travel-time polygons via Valhalla.
- **Calculate Route** (`POST /v1/route`) — distance, ETA, maneuvers, and GeoJSON route line.
- **Check Credit Usage** (`GET /v1/usage`) — inspect workspace allowance and remaining balance (`0` credits).

## Links

- **n8n Guide & Workflow Templates:** https://www.buddygeo.com/docs/n8n-and-automations
- **API Reference:** https://www.buddygeo.com/docs/reference
- **License:** MIT
