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
- Region: India (₹, quintal, Indian crops/mandis)
- Design: agent-decided (Organic & Earthy — Manrope/Figtree, forest green + terracotta + sand)

## Architecture
- Backend: FastAPI single module `/app/backend/server.py`, MongoDB (users, user_sessions, listings, offers, alerts),
  seeded logistics data in `/app/backend/seed_data.py`.
- Frontend: React + React Router + Tailwind/shadcn. Pages: Landing, Onboarding, Dashboard, Market, Marketplace, Logistics.
- Auth: Emergent OAuth → `/api/auth/session` → httpOnly `session_token` cookie (7 days); `/api/auth/me`, `/api/auth/role`, `/api/auth/logout`.

## Implemented (2026-06)
- Google login + role/location onboarding
- Farmer dashboard: harvest form, crop listing CRUD, offers received with accept/reject, alerts feed, nearby demand
- AI recommendation (SELL_NOW / STORE / TRANSPORT) with confidence, reasoning, best market, partner, net income;
  deterministic rule-based fallback if the LLM fails
- Live mandi prices page (data.gov.in) with crop/state filters, bar chart and ranked market cards; demo fallback if API is down
- Buyer marketplace: browse open listings, send offers (validated against listing status/quantity)
- Transport matching + storage discovery with cost estimates and free capacity
- Expected income calculator (transport, storage, commission, perishability-based spoilage)
- Mobile responsive; test sessions documented in /app/memory/test_credentials.md

## Backlog
- P0: price-rise alerts via background job (currently only buyer-offer alerts are generated)
- P1: real map view for nearby demand; chat between farmer and buyer; multi-language (Hindi/Marathi)
- P2: booking flow for transport/storage; price history trend charts; SMS/WhatsApp notifications

## Notes
- Transporters, storage facilities and nearby-demand records are MOCKED seed data.
