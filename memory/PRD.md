# AgriLink — PRD

## Problem statement
Platform for Indian post-harvest farmers, buyers, transporters and storage providers (Kerala, Tamil Nadu, Karnataka).
Stack: React + FastAPI + MongoDB. Languages: Malayalam, Tamil, Hindi, English.

## Core (pre-existing, preserved)
Farmer/buyer roles, onboarding, crop listings, buyer marketplace, transport & storage discovery,
market dashboard (data.gov.in / AGMARKNET with fallback), AI sell/store/transport recommendation
(OpenAI GPT-5.5 via Emergent LLM key, rule-based fallback), price watches/alerts, demand map
(Google Maps → OSM fallback since Google billing disabled), expected income calculator,
location editor + farm pin drop, district-first prices.

## Latest scope — 16 items (June 2026) — IMPLEMENTED & TESTED
1. Persistent buyer–seller messaging with image upload/preview/display
2. Guest Login (no other auth provider added)
3. Stable live crop prices per crop + state (shared within state)
4. Transport bookings persistent with BOOKED / CANCELLED (no deletion)
5. Storage bookings same behaviour + capacity reflection
6. Dummy/test farmers and Tijo Tom buyer offer removed (DB audited, no replacements)
7. Farm Reputation Score from activity/transactions/ratings
8. Buyer 1–5 star ratings only after completed transactions; no duplicates (400), no self-rating (403)
9. Crop Waste Marketplace (farmer lists, buyer browses/contacts)
10. Persisted Actual Profit: Revenue − Seeds − Fertilizer − Pesticide − Labour − Electricity − Irrigation − Transport − Commission − Storage
11. Seed Marketplace
12. Plant Growth & Care Guide with external resource links
13. Persistent Buyer Produce Requests with farmer accept/reject
14. Find Another Buyer matching
15. Nearby Storage Matching (distance, capacity, cold-storage need, availability)
16. Nearby Buyer Matching (location, crop, quantity, requirements)

## Testing status
- iteration_1.json: 13/15 backend; 2 defects found.
- Fixed: `POST /api/offers` now 403 for non-buyers; `WasteCreate` positive-value validation; DialogDescription added to all dialogs.
- iteration_2.json: backend 15/15, frontend dialog + guest E2E flows 100%. No open issues.

## Bug-fix pass (June 2026) — see CHANGELOG.md
- Mandi prices now differ per produce/market and are stable per day (deterministic fallback generator).
- All marketplace listings/offers/requests deleted per user request.
- "More" nav dropdown fixed (click-outside instead of mouse-leave); Marketplace card `)}` artifact removed.
- Verified by testing agent: iteration_3 (backend 16/16) and iteration_4 (frontend 100%).

## Data audit (June 2026)
Guest QA data purged. Legacy booking status `confirmed` migrated to `BOOKED`.
Remaining: 2 real users (Joshua Robin farmer, Tijo Tom buyer account), 3 listings, 0 offers.

## Backlog
- P1: atomic storage capacity reservation (current check-then-insert can overbook under concurrency)
- P1: `get_current_user` prefers session cookie over explicit Bearer token
- P2: split `backend/server.py` (~1275 lines) into routers/services
- P2: React exhaustive-deps warnings in Dashboard, Logistics, Requests, WasteMarket
- P2: replace native date inputs with shadcn date picker
- P2: Google Maps tiles require billing enabled in user's Google Cloud project
