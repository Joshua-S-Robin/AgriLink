# AgriLink – Smart Post-Harvest & Market Connect Platform

## Original problem statement
Mobile/web platform connecting farmers, buyers, transporters and storage facilities in real time.
Core: live market prices, direct buyer connection, transport matching, storage discovery, price & buyer alerts,
AI sell/store/transport recommendation, nearby demand mapping, expected income calculator.
Workflow: farmer enters crop + quantity + harvest date → system checks prices, buyers, storage, transport →
AI recommends → farmer sells/stores/transports.

## User choices
- Auth: Emergent-managed Google login (roles: farmer, buyer)
- AI: real LLM (OpenAI gpt-5.5 via EMERGENT_LLM_KEY)
- Market prices: real external API (data.gov.in Agmarknet daily mandi prices)
- Region: South India — Kerala, Tamil Nadu, Karnataka (₹, quintal, local crops/mandis)
- Languages: English, Hindi, Tamil, Malayalam
- Design: agent-decided (Organic & Earthy — Manrope/Figtree, forest green + terracotta + sand)

## Architecture
- Backend: FastAPI single module `/app/backend/server.py`, MongoDB (users, user_sessions, listings, offers, alerts),
  seeded logistics data in `/app/backend/seed_data.py`.
- Frontend: React + React Router + Tailwind/shadcn. Pages: Landing, Onboarding, Dashboard, Market, Marketplace, Logistics.
- Auth: Emergent OAuth → `/api/auth/session` → httpOnly `session_token` cookie (7 days); `/api/auth/me`, `/api/auth/role`, `/api/auth/logout`.

## Implemented (2026-06)
- Google login + role/location onboarding
- Multi-language UI: English, Hindi (हिंदी), Tamil (தமிழ்), Malayalam (മലയാളം) with persisted language switcher
- Coverage limited to Kerala, Tamil Nadu and Karnataka: transporters, cold storage, demand cities, crops and
  the mandi state filter all use South Indian data. Kerala often has no AGMARKNET records for a given day,
  so Kerala shows clearly-labelled demo prices while Tamil Nadu / Karnataka return live data.
- Price rise alerts: farmer sets a target ₹/quintal watch; a background loop checks live AGMARKNET prices every 30 min
  and raises an alert on target hit or a >5% rise
- Booking confirmation: transport and cold-storage bookings with confirmation code, cost estimate, capacity checks
  (storage free capacity decrements) and cancellation
- Demand map: geo-plotted bubble map of city-level crop demand (bubble size = quantity wanted)
- Market insights from AGMARKNET: inter-mandi price spread, within-mandi spread and a hoarding/arbitrage signal
- Farmer dashboard: harvest form, crop listing CRUD, offers received with accept/reject, alerts feed, nearby demand
- AI recommendation (SELL_NOW / STORE / TRANSPORT) with confidence, reasoning, best market, partner, net income;
  deterministic rule-based fallback if the LLM fails
- Live mandi prices page (data.gov.in) with crop/state filters, bar chart and ranked market cards; demo fallback if API is down
- Buyer marketplace: browse open listings, send offers (validated against listing status/quantity)
- Transport matching + storage discovery with cost estimates and free capacity
- Expected income calculator (transport, storage, commission, perishability-based spoilage)
- Mobile responsive; test sessions documented in /app/memory/test_credentials.md

- Location editor: farmer/buyer can change district + state any time from the dashboard (`/api/auth/location`);
  demand map, mandi-price default state and the AI advisor all follow the saved state
- Demand map uses Google Maps JS API (`REACT_APP_GOOGLE_MAPS_API_KEY`), markers sized by demanded quantity,
  filtered to the user's state; shows a clear prompt when the key is absent
- AI advisor is state-scoped: prices, markets, storage, transport and demand are restricted to the user's state
  and the model may only quote market names from that state's live price list

- Farm pin: farmer/buyer taps "Drop farm pin" and clicks the map; the pin is stored on the user
  (`/api/auth/farm-pin`) and every demand/buyer/listing distance is recomputed by haversine from it
- Buyer + listing pins on the map: open farmer listings (green) and registered buyers (blue) with popups
  showing crop, quantity, asked price and distance (`/api/map/points`)
- District-level prices: Mandi Prices has a district filter that puts your district's records first
  and badges them "My district", with a note when your district reported nothing that day

## Backlog
- P0: eNAM inter-mandi trade data and Consumer Affairs (PMD) wholesale-vs-retail spread for a sharper hoarding signal
- P1: multi-year price history / seasonality forecasting (store daily AGMARKNET snapshots), PM Gati Shakti route planning,
  IMD rainfall & diesel price index inputs to the AI advisor
- P2: SMS/WhatsApp delivery of alerts, farmer↔buyer chat, spoilage-risk ML model on transit data

## Notes
- Transporters, storage facilities and nearby-demand records are MOCKED seed data.
