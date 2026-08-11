# AgriLink Changelog

## June 2026 — Bug fix pass
- Mandi Prices: fallback price generator rewritten (`_fallback_rows` + `_norm_crop` in backend/server.py).
  Prices are now derived from `BASE_PRICES` per commodity with a deterministic per-market, per-day swing,
  so every produce and every mandi shows a different price, stable within the same day/state.
- Removed all current marketplace data per user request: listings, offers and requests collections cleared.
- Header "More" dropdown fixed: replaced `onMouseLeave` close with click-outside detection (`moreRef`) and
  auto-close on route change, so menu items are now clickable.
- Marketplace listing card: removed stray `)}` artifact rendered under the action buttons.
- Earlier in the same session: `POST /api/offers` now 403 for non-buyers; `WasteCreate` positive-value
  validation; DialogDescription added to all dialogs; legacy booking status `confirmed` migrated to `BOOKED`.

Test reports: /app/test_reports/iteration_1..4.json
