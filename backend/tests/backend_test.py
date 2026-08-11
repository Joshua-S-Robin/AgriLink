"""Regression and end-to-end API tests for AgriLink's guest, marketplace, booking, messaging and matching features."""
import base64
import os
import uuid
from pathlib import Path

import pytest
import requests
from dotenv import dotenv_values

FRONTEND_ENV = dotenv_values("/app/frontend/.env")
BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or FRONTEND_ENV.get("REACT_APP_BACKEND_URL", "")).rstrip("/")
if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL is not configured")
API = f"{BASE_URL}/api"
RUN = f"QA_{uuid.uuid4().hex[:8]}"


def assert_ok(response, expected=200):
    assert response.status_code == expected, f"{response.request.method} {response.url}: {response.status_code} {response.text[:500]}"
    return response.json()


@pytest.fixture(scope="module")
def state():
    return {"created": {"listings": [], "waste": [], "seeds": [], "profits": [], "bookings": []}}


@pytest.fixture(scope="module")
def actors():
    sessions = {}
    for role, district, state_name in [
        ("farmer", "Ernakulam", "Kerala"),
        ("buyer", "Coimbatore", "Tamil Nadu"),
        ("farmer2", "Thrissur", "Kerala"),
    ]:
        api_role = "farmer" if role == "farmer2" else role
        session = requests.Session()
        session.headers.update({"Content-Type": "application/json"})
        response = session.post(
            f"{API}/auth/guest",
            json={"name": f"{RUN} {role}", "role": api_role, "district": district, "state": state_name},
            timeout=30,
        )
        data = assert_ok(response)
        assert data["user"]["role"] == api_role
        assert data["user"]["name"] == f"{RUN} {role}"
        assert isinstance(data["session_token"], str) and data["session_token"].startswith("guest_")
        session.headers["Authorization"] = f"Bearer {data['session_token']}"
        sessions[role] = {"session": session, "user": data["user"], "token": data["session_token"]}
    return sessions


def test_guest_login_sessions_for_farmer_and_buyer(actors):
    """Guest login returns a token usable with /auth/me for both supported roles."""
    for role in ("farmer", "buyer"):
        data = assert_ok(actors[role]["session"].get(f"{API}/auth/me", timeout=30))
        assert data["user_id"] == actors[role]["user"]["user_id"]
        assert data["role"] == role
    invalid = requests.post(f"{API}/auth/guest", json={"role": "admin"}, timeout=30)
    assert invalid.status_code == 400
    assert "farmer or buyer" in invalid.json()["detail"]


def test_live_prices_are_stable_and_state_specific():
    """Daily price rows are deterministic for crop+state and differ across states."""
    kerala_1 = assert_ok(requests.get(f"{API}/prices/live", params={"state": "Kerala"}, timeout=30))
    kerala_2 = assert_ok(requests.get(f"{API}/prices/live", params={"state": "Kerala"}, timeout=30))
    tamil_nadu = assert_ok(requests.get(f"{API}/prices/live", params={"state": "Tamil Nadu"}, timeout=30))
    assert kerala_1["count"] == 16
    assert kerala_1["records"] == kerala_2["records"]
    k = {r["crop"]: r for r in kerala_1["records"]}
    t = {r["crop"]: r for r in tamil_nadu["records"]}
    assert all(r["state"] == "Kerala" for r in kerala_1["records"])
    assert k["Banana"]["price"] != t["Banana"]["price"]
    assert k["Banana"]["unit"] == "₹ per quintal"


def test_listing_message_with_image_persists(actors, state):
    """A buyer can message a listing farmer and reload text/image from the conversation."""
    farmer, buyer = actors["farmer"], actors["buyer"]
    listing = assert_ok(farmer["session"].post(f"{API}/listings", json={
        "crop": "Banana", "quantity_quintal": 12, "harvest_date": "2026-08-11",
        "expected_price": 2450, "district": "Ernakulam", "state": "Kerala", "notes": RUN,
    }, timeout=30))
    state["listing"] = listing
    state["created"]["listings"].append((farmer, listing["listing_id"]))
    image = "data:image/png;base64," + base64.b64encode(b"qa-image-content").decode()
    sent = assert_ok(buyer["session"].post(f"{API}/messages", json={
        "to_user_id": farmer["user"]["user_id"], "text": f"{RUN} image message",
        "image": image, "listing_id": listing["listing_id"], "context": "listing",
    }, timeout=30))
    assert sent["image"] == image and sent["listing_id"] == listing["listing_id"]
    history = assert_ok(buyer["session"].get(
        f"{API}/conversations/{farmer['user']['user_id']}/messages", timeout=30))
    persisted = next(m for m in history if m["message_id"] == sent["message_id"])
    assert persisted["text"] == f"{RUN} image message" and persisted["image"] == image
    convs = assert_ok(farmer["session"].get(f"{API}/conversations", timeout=30))
    conv = next(c for c in convs if c["other_user_id"] == buyer["user"]["user_id"])
    assert conv["last_message"] == f"{RUN} image message"


def test_transport_booking_persists_and_cancelled_record_remains(actors, state):
    """Transport booking lifecycle is BOOKED -> CANCELLED without deletion."""
    session = actors["farmer"]["session"]
    options = assert_ok(session.get(f"{API}/transport", params={"quantity_quintal": 10, "distance_km": 50}, timeout=30))
    assert options["count"] > 0
    partner = options["records"][0]
    booking = assert_ok(session.post(f"{API}/bookings", json={
        "kind": "transport", "partner_id": partner["id"], "crop": "Banana",
        "quantity_quintal": 10, "days": 0, "distance_km": 50,
    }, timeout=30))
    state["created"]["bookings"].append(booking["booking_id"])
    assert booking["status"] == "BOOKED" and booking["estimated_cost"] > 0
    rows = assert_ok(session.get(f"{API}/bookings", timeout=30))
    assert any(b["booking_id"] == booking["booking_id"] and b["status"] == "BOOKED" for b in rows)
    cancelled = assert_ok(session.delete(f"{API}/bookings/{booking['booking_id']}", timeout=30))
    assert cancelled["status"] == "CANCELLED" and cancelled.get("cancelled_at")
    rows = assert_ok(session.get(f"{API}/bookings", timeout=30))
    assert any(b["booking_id"] == booking["booking_id"] and b["status"] == "CANCELLED" for b in rows)


def test_storage_booking_capacity_and_cancel_lifecycle(actors, state):
    """Storage booking reserves capacity and cancellation restores it while retaining record."""
    session = actors["farmer"]["session"]
    before = assert_ok(session.get(f"{API}/storage", params={"quantity_quintal": 1}, timeout=30))["records"]
    partner = next(s for s in before if s["id"] == "s1")
    before_free = partner["available_capacity_quintal"]
    booking = assert_ok(session.post(f"{API}/bookings", json={
        "kind": "storage", "partner_id": "s1", "crop": "Banana",
        "quantity_quintal": 7, "days": 3, "distance_km": 0,
    }, timeout=30))
    state["created"]["bookings"].append(booking["booking_id"])
    assert booking["status"] == "BOOKED" and booking["estimated_cost"] == 74
    after = assert_ok(session.get(f"{API}/storage", params={"quantity_quintal": 1}, timeout=30))["records"]
    assert next(s for s in after if s["id"] == "s1")["available_capacity_quintal"] == before_free - 7
    cancelled = assert_ok(session.delete(f"{API}/bookings/{booking['booking_id']}", timeout=30))
    assert cancelled["status"] == "CANCELLED"
    restored = assert_ok(session.get(f"{API}/storage", params={"quantity_quintal": 1}, timeout=30))["records"]
    assert next(s for s in restored if s["id"] == "s1")["available_capacity_quintal"] == before_free
    rows = assert_ok(session.get(f"{API}/bookings", timeout=30))
    assert any(b["booking_id"] == booking["booking_id"] and b["status"] == "CANCELLED" for b in rows)


def test_offer_accept_rating_rules_and_reputation(actors, state):
    """Only transaction buyer can rate an accepted offer once; reputation reflects the sale/rating."""
    farmer, buyer = actors["farmer"], actors["buyer"]
    listing = state["listing"]
    offer = assert_ok(buyer["session"].post(f"{API}/offers", json={
        "listing_id": listing["listing_id"], "price_per_quintal": 2400,
        "quantity_quintal": 10, "message": RUN,
    }, timeout=30))
    state["offer"] = offer
    premature = buyer["session"].post(f"{API}/ratings", json={"offer_id": offer["offer_id"], "stars": 5}, timeout=30)
    assert premature.status_code == 400
    accepted = assert_ok(farmer["session"].patch(
        f"{API}/offers/{offer['offer_id']}", params={"action": "accept"}, timeout=30))
    assert accepted["status"] == "accepted"
    self_attempt = farmer["session"].post(f"{API}/ratings", json={"offer_id": offer["offer_id"], "stars": 5}, timeout=30)
    assert self_attempt.status_code == 403
    rating = assert_ok(buyer["session"].post(f"{API}/ratings", json={
        "offer_id": offer["offer_id"], "stars": 4, "comment": f"{RUN} good produce",
    }, timeout=30))
    assert rating["stars"] == 4 and rating["farmer_id"] == farmer["user"]["user_id"]
    duplicate = buyer["session"].post(f"{API}/ratings", json={"offer_id": offer["offer_id"], "stars": 5}, timeout=30)
    assert duplicate.status_code == 400 and "already rated" in duplicate.json()["detail"]
    profile = assert_ok(buyer["session"].get(f"{API}/farmers/{farmer['user']['user_id']}/profile", timeout=30))
    assert profile["completed_sales"] >= 1 and profile["listings"] >= 1
    assert profile["average_rating"] == 4 and profile["rating_count"] >= 1
    assert profile["reputation_score"] > 0


def test_crop_waste_market_role_and_persistence(actors, state):
    """Farmer can publish waste, buyer can browse, and buyer create is forbidden."""
    payload = {"produce": f"{RUN} tomato waste", "quantity_quintal": 3, "price_per_quintal": 350,
               "location": "Ernakulam, Kerala", "condition": "Overripe", "intended_use": "Compost",
               "description": RUN, "image": None}
    item = assert_ok(actors["farmer"]["session"].post(f"{API}/waste", json=payload, timeout=30))
    state["created"]["waste"].append((actors["farmer"], item["waste_id"]))
    assert item["status"] == "available" and item["produce"] == payload["produce"]
    rows = assert_ok(actors["buyer"]["session"].get(f"{API}/waste", params={"intended_use": "Compost"}, timeout=30))
    assert any(w["waste_id"] == item["waste_id"] for w in rows)
    forbidden = actors["buyer"]["session"].post(f"{API}/waste", json=payload, timeout=30)
    assert forbidden.status_code == 403


def test_actual_profit_formula_and_reload(actors, state):
    """Actual profit subtracts all nine cost heads and persists."""
    payload = {"crop": f"{RUN} Rice", "season": "Kharif 2026", "revenue": 100000,
               "seeds": 1000, "fertilizer": 2000, "pesticide": 3000, "labour": 4000,
               "electricity": 5000, "irrigation": 6000, "transport": 7000,
               "commission": 8000, "storage": 9000}
    record = assert_ok(actors["farmer"]["session"].post(f"{API}/profit", json=payload, timeout=30))
    state["created"]["profits"].append((actors["farmer"], record["profit_id"]))
    assert record["total_costs"] == 45000 and record["actual_profit"] == 55000
    rows = assert_ok(actors["farmer"]["session"].get(f"{API}/profit", timeout=30))
    persisted = next(r for r in rows if r["profit_id"] == record["profit_id"])
    assert persisted["actual_profit"] == 55000 and all(persisted[k] == payload[k] for k in payload)


def test_seed_market_create_and_list(actors, state):
    """Seed listing creation is reflected by the list endpoint."""
    payload = {"name": f"{RUN} certified seed", "crop": "Rice", "variety": "IR64",
               "price": 280, "unit": "per kg", "quantity_available": 40,
               "description": RUN, "image": None}
    seed = assert_ok(actors["farmer"]["session"].post(f"{API}/seeds", json=payload, timeout=30))
    state["created"]["seeds"].append((actors["farmer"], seed["seed_id"]))
    assert seed["seller_id"] == actors["farmer"]["user"]["user_id"] and seed["price"] == 280
    rows = assert_ok(requests.get(f"{API}/seeds", params={"crop": "Rice"}, timeout=30))
    assert any(s["seed_id"] == seed["seed_id"] for s in rows)


def test_only_buyers_can_create_produce_offers(actors, state):
    """A farmer must not be able to submit a buyer offer on another farmer's listing."""
    owner, other_farmer = actors["farmer"], actors["farmer2"]
    listing = assert_ok(owner["session"].post(f"{API}/listings", json={
        "crop": "Rice", "quantity_quintal": 8, "harvest_date": "2026-08-11",
        "expected_price": 2600, "district": "Ernakulam", "state": "Kerala", "notes": RUN,
    }, timeout=30))
    state["created"]["listings"].append((owner, listing["listing_id"]))
    response = other_farmer["session"].post(f"{API}/offers", json={
        "listing_id": listing["listing_id"], "price_per_quintal": 2500,
        "quantity_quintal": 2, "message": f"{RUN} invalid farmer offer",
    }, timeout=30)
    assert response.status_code == 403, f"Farmer offer unexpectedly accepted: {response.status_code} {response.text}"


def test_waste_listing_rejects_invalid_numeric_values(actors):
    """Waste inventory rejects non-positive quantity and negative prices with Pydantic 422 responses."""
    base_payload = {
        "produce": f"{RUN} invalid waste", "quantity_quintal": 5, "price_per_quintal": 100,
        "location": "Ernakulam", "condition": "Unsold", "intended_use": "Compost",
    }
    invalid_cases = [
        ({**base_payload, "quantity_quintal": -5}, "quantity_quintal"),
        ({**base_payload, "quantity_quintal": 0}, "quantity_quintal"),
        ({**base_payload, "price_per_quintal": -1}, "price_per_quintal"),
    ]
    for payload, field in invalid_cases:
        response = actors["farmer"]["session"].post(f"{API}/waste", json=payload, timeout=30)
        assert response.status_code == 422, f"Invalid {field} unexpectedly accepted: {response.status_code} {response.text}"
        detail = response.json()["detail"]
        assert isinstance(detail, list) and any(error["loc"][-1] == field for error in detail)


def test_buyer_request_accept_permissions_and_persistence(actors, state):
    """Buyer creates request, cannot accept it, and farmer acceptance persists."""
    buyer, farmer = actors["buyer"], actors["farmer2"]
    request_data = assert_ok(buyer["session"].post(f"{API}/requests", json={
        "crop": "Coconut", "quantity_quintal": 15, "budget_per_quintal": 3200,
        "required_date": "2026-09-01", "location": "Coimbatore", "description": RUN,
    }, timeout=30))
    state["request"] = request_data
    assert request_data["status"] == "open"
    forbidden = buyer["session"].patch(f"{API}/requests/{request_data['request_id']}", params={"action": "accept"}, timeout=30)
    assert forbidden.status_code == 403
    accepted = assert_ok(farmer["session"].patch(
        f"{API}/requests/{request_data['request_id']}", params={"action": "accept"}, timeout=30))
    assert accepted["status"] == "accepted" and accepted["responded_by"] == farmer["user"]["user_id"]
    mine = assert_ok(buyer["session"].get(f"{API}/requests", params={"mine": "true"}, timeout=30))
    persisted = next(r for r in mine if r["request_id"] == request_data["request_id"])
    assert persisted["status"] == "accepted"

    reject_request = assert_ok(buyer["session"].post(f"{API}/requests", json={
        "crop": "Rice", "quantity_quintal": 8, "budget_per_quintal": 2700,
        "required_date": "2026-09-02", "location": "Coimbatore", "description": f"{RUN} reject flow",
    }, timeout=30))
    rejected = assert_ok(farmer["session"].patch(
        f"{API}/requests/{reject_request['request_id']}", params={"action": "reject"}, timeout=30))
    assert rejected["status"] == "rejected" and rejected["responded_by"] == farmer["user"]["user_id"]
    mine = assert_ok(buyer["session"].get(f"{API}/requests", params={"mine": "true"}, timeout=30))
    persisted_rejection = next(r for r in mine if r["request_id"] == reject_request["request_id"])
    assert persisted_rejection["status"] == "rejected"


def test_nearby_buyer_and_storage_matching(actors, state):
    """Matching returns eligible buyers and capacity/distance/suitability for storage."""
    farmer, buyer = actors["farmer2"], actors["buyer"]
    listing = assert_ok(farmer["session"].post(f"{API}/listings", json={
        "crop": "Coconut", "quantity_quintal": 10, "harvest_date": "2026-08-11",
        "expected_price": 3000, "district": "Thrissur", "state": "Kerala", "notes": RUN,
    }, timeout=30))
    state["created"]["listings"].append((farmer, listing["listing_id"]))
    match = assert_ok(farmer["session"].get(f"{API}/match/{listing['listing_id']}", timeout=30))
    assert match["listing"]["listing_id"] == listing["listing_id"]
    assert any(b["buyer_id"] == buyer["user"]["user_id"] for b in match["buyers"])
    assert len(match["storages"]) > 0
    for storage in match["storages"]:
        assert isinstance(storage["distance_km"], int)
        assert storage["available_capacity_quintal"] >= listing["quantity_quintal"]
        assert isinstance(storage["suitable"], bool) and isinstance(storage["needs_cold_storage"], bool)


def test_market_prices_distinct_by_crop_market_and_state_with_working_insights():
    """Fallback mandi rows stay deterministic while varying by crop, market, and state."""
    crops = ["Banana", "Coconut", "Black pepper", "Tomato"]
    by_crop = {}
    for crop in crops:
        first = assert_ok(requests.get(
            f"{API}/market/prices", params={"commodity": crop, "state": "Kerala", "limit": 50}, timeout=60))
        second = assert_ok(requests.get(
            f"{API}/market/prices", params={"commodity": crop, "state": "Kerala", "limit": 50}, timeout=60))
        assert first["records"] == second["records"]
        assert first["count"] == len(first["records"]) > 1
        assert all(row["commodity"] == crop for row in first["records"])
        modal_prices = [row["modal_price"] for row in first["records"]]
        assert len(set(modal_prices)) > 1, f"{crop} has identical prices across all markets"
        by_crop[crop] = tuple(sorted(modal_prices))

        insights = assert_ok(requests.get(
            f"{API}/market/insights", params={"commodity": crop, "state": "Kerala"}, timeout=60))
        assert insights["commodity"] == crop
        assert insights["markets_covered"] == len(first["records"])
        assert insights["best"]["modal_price"] >= insights["worst"]["modal_price"]
        assert insights["anomaly_signal"] in {"low", "moderate", "high"}

    assert len(set(by_crop.values())) == len(crops), "Different crops returned identical modal-price sets"

    kerala = assert_ok(requests.get(
        f"{API}/market/prices", params={"commodity": "Banana", "state": "Kerala"}, timeout=60))
    tamil_nadu = assert_ok(requests.get(
        f"{API}/market/prices", params={"commodity": "Banana", "state": "Tamil Nadu"}, timeout=60))
    assert all(row["state"] == "Kerala" for row in kerala["records"])
    assert all(row["state"] == "Tamil Nadu" for row in tamil_nadu["records"])
    assert sorted(row["modal_price"] for row in kerala["records"]) != sorted(
        row["modal_price"] for row in tamil_nadu["records"])


def test_regression_market_demand_calculator_alerts_and_recommendation(actors):
    """Existing market, demand, calculator, alerts and recommendation APIs remain functional."""
    market = assert_ok(requests.get(f"{API}/market/prices", params={"commodity": "Banana", "state": "Kerala", "limit": 5}, timeout=60))
    assert market["count"] > 0 and len(market["records"]) > 0 and market["source"]
    demand = assert_ok(requests.get(f"{API}/demand", params={"state": "Kerala"}, timeout=30))
    assert demand["count"] > 0 and all(d["state"] == "Kerala" for d in demand["records"])
    calc = assert_ok(requests.post(f"{API}/calculator", json={
        "crop": "Banana", "quantity_quintal": 10, "price_per_quintal": 2000,
        "distance_km": 50, "storage_days": 2, "storage_rate": 3,
        "transport_rate_per_km": 30, "commission_pct": 2,
    }, timeout=30))
    assert calc["gross_income"] == 20000 and calc["net_income"] < calc["gross_income"]
    watch = assert_ok(actors["farmer"]["session"].post(f"{API}/watches", json={
        "crop": "Banana", "state": "Kerala", "target_price": 1,
    }, timeout=60))
    watches = assert_ok(actors["farmer"]["session"].get(f"{API}/watches", timeout=30))
    assert any(w["watch_id"] == watch["watch_id"] for w in watches)
    assert_ok(actors["farmer"]["session"].delete(f"{API}/watches/{watch['watch_id']}", timeout=30))
    recommendation = assert_ok(actors["farmer"]["session"].post(f"{API}/recommend", json={
        "crop": "Banana", "quantity_quintal": 10, "harvest_date": "2026-08-11",
        "district": "Ernakulam", "state": "Kerala",
    }, timeout=90))
    assert recommendation["decision"] in {"SELL_NOW", "STORE", "TRANSPORT"}
    assert isinstance(recommendation["reasoning"], list) and recommendation["price_state"] == "Kerala"
    alerts = assert_ok(actors["farmer"]["session"].get(f"{API}/alerts", timeout=30))
    assert isinstance(alerts, list) and any(a["type"] in {"buyer", "booking", "price", "message", "rating"} for a in alerts)


def test_no_tijo_tom_or_dummy_test_farmer_in_public_market_data():
    """Forbidden legacy seeded identities do not appear in public marketplace payloads."""
    payloads = [
        assert_ok(requests.get(f"{API}/listings", timeout=30)),
        assert_ok(requests.get(f"{API}/waste", timeout=30)),
        assert_ok(requests.get(f"{API}/seeds", timeout=30)),
    ]
    text = str(payloads).lower()
    assert "tijo tom" not in text
    assert "dummy farmer" not in text


@pytest.fixture(scope="module", autouse=True)
def cleanup_test_resources(request, state, actors):
    """Delete resources with supported delete endpoints after module execution."""
    yield
    for actor, resource_id in state["created"]["profits"]:
        actor["session"].delete(f"{API}/profit/{resource_id}", timeout=30)
    for actor, resource_id in state["created"]["seeds"]:
        actor["session"].delete(f"{API}/seeds/{resource_id}", timeout=30)
    for actor, resource_id in state["created"]["waste"]:
        actor["session"].delete(f"{API}/waste/{resource_id}", timeout=30)
    for actor, resource_id in state["created"]["listings"]:
        actor["session"].delete(f"{API}/listings/{resource_id}", timeout=30)
