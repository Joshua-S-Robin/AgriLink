from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
import asyncio
import logging
import uuid
import httpx
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta

from seed_data import TRANSPORTERS, STORAGES, DEMAND, PERISHABILITY, FALLBACK_PRICES, DISTRICT_COORDS

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
DATA_GOV_API_KEY = os.environ.get('DATA_GOV_API_KEY')
DATA_GOV_RESOURCE_ID = os.environ.get('DATA_GOV_RESOURCE_ID')


# ---------- Models ----------
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    farm_lat: Optional[float] = None
    farm_lon: Optional[float] = None


class GuestLogin(BaseModel):
    name: Optional[str] = None
    role: str = "farmer"
    district: Optional[str] = "Ernakulam"
    state: Optional[str] = "Kerala"


class FarmPin(BaseModel):
    lat: float
    lon: float


class RoleUpdate(BaseModel):
    role: str
    district: Optional[str] = "Ernakulam"
    state: Optional[str] = "Kerala"


class LocationUpdate(BaseModel):
    district: str
    state: str


class ListingCreate(BaseModel):
    crop: str
    quantity_quintal: float
    harvest_date: str
    expected_price: Optional[float] = None
    district: Optional[str] = "Ernakulam"
    state: Optional[str] = "Kerala"
    notes: Optional[str] = ""


class Listing(ListingCreate):
    listing_id: str
    farmer_id: str
    farmer_name: str
    status: str = "open"
    created_at: str


class OfferCreate(BaseModel):
    listing_id: str
    price_per_quintal: float
    quantity_quintal: float
    message: Optional[str] = ""


class RecommendRequest(BaseModel):
    crop: str
    quantity_quintal: float
    harvest_date: str
    district: Optional[str] = "Ernakulam"
    state: Optional[str] = "Kerala"


class WatchCreate(BaseModel):
    crop: str
    state: Optional[str] = "Kerala"
    target_price: float


class BookingCreate(BaseModel):
    kind: str
    partner_id: str
    crop: str
    quantity_quintal: float
    days: Optional[int] = 0
    distance_km: Optional[float] = 0


class CalcRequest(BaseModel):
    crop: str
    quantity_quintal: float
    price_per_quintal: float
    distance_km: float = 0
    storage_days: int = 0
    storage_rate: float = 0
    transport_rate_per_km: float = 0
    commission_pct: float = 2.0


# ---------- Auth ----------
async def get_current_user(request: Request) -> User:
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    user_doc = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user_doc)


@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    session_id = request.headers.get("X-Session-ID")
    if not session_id:
        raise HTTPException(status_code=400, detail="Missing X-Session-ID")
    async with httpx.AsyncClient(timeout=20) as hc:
        r = await hc.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session id")
    data = r.json()
    existing = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one({"user_id": user_id}, {"$set": {"name": data["name"], "picture": data.get("picture")}})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id, "email": data["email"], "name": data["name"],
            "picture": data.get("picture"), "role": None,
            "district": "Ernakulam", "state": "Kerala",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": data["session_token"],
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    response.set_cookie("session_token", data["session_token"], httponly=True,
                        secure=True, samesite="none", path="/", max_age=7 * 24 * 3600)
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return User(**user_doc)


@api_router.post("/auth/guest")
async def guest_login(payload: GuestLogin, response: Response):
    if payload.role not in ("farmer", "buyer"):
        raise HTTPException(status_code=400, detail="role must be farmer or buyer")
    user_id = f"guest_{uuid.uuid4().hex[:12]}"
    token = f"guest_{uuid.uuid4().hex}"
    name = (payload.name or "").strip() or f"Guest {payload.role.title()}"
    await db.users.insert_one({
        "user_id": user_id, "email": f"{user_id}@guest.agrilink", "name": name,
        "picture": None, "role": payload.role, "guest": True,
        "district": payload.district, "state": payload.state,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    await db.user_sessions.insert_one({
        "user_id": user_id, "session_token": token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    response.set_cookie("session_token", token, httponly=True, secure=True,
                        samesite="none", path="/", max_age=30 * 24 * 3600)
    doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"user": User(**doc), "session_token": token}


@api_router.get("/auth/me", response_model=User)
async def auth_me(user: User = Depends(get_current_user)):
    return user


@api_router.post("/auth/role", response_model=User)
async def set_role(payload: RoleUpdate, user: User = Depends(get_current_user)):
    if payload.role not in ("farmer", "buyer"):
        raise HTTPException(status_code=400, detail="role must be farmer or buyer")
    await db.users.update_one({"user_id": user.user_id}, {"$set": {
        "role": payload.role, "district": payload.district, "state": payload.state}})
    doc = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    return User(**doc)


@api_router.post("/auth/location", response_model=User)
async def set_location(payload: LocationUpdate, user: User = Depends(get_current_user)):
    await db.users.update_one({"user_id": user.user_id},
                              {"$set": {"district": payload.district, "state": payload.state}})
    doc = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    return User(**doc)


@api_router.post("/auth/farm-pin", response_model=User)
async def set_farm_pin(pin: FarmPin, user: User = Depends(get_current_user)):
    await db.users.update_one({"user_id": user.user_id},
                              {"$set": {"farm_lat": pin.lat, "farm_lon": pin.lon}})
    doc = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    return User(**doc)


@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_many({"session_token": token})
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"ok": True}


# ---------- Market prices (data.gov.in) ----------
_price_cache = {}
_CACHE_TTL = 900


def _norm_crop(commodity: str) -> str:
    name = (commodity or "").split(" - ")[0].split("(")[0].strip()
    return name


def _fallback_rows(commodity: Optional[str], state: Optional[str]):
    """Deterministic per-day mandi prices, distinct for every produce and market."""
    import hashlib
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    crop = commodity or "Banana"
    base = BASE_PRICES.get(_norm_crop(crop), 2200)
    markets = [f for f in FALLBACK_PRICES if not state or f["state"] == state] or FALLBACK_PRICES
    rows = []
    for f in markets:
        h = int(hashlib.sha256(f"{_norm_crop(crop)}|{f['market']}|{day}".encode()).hexdigest()[:8], 16)
        swing = ((h % 2201) - 1100) / 10000  # deterministic +/-11% per market per day
        modal = round(base * STATE_FACTOR.get(f["state"], 1.0) * (1 + swing))
        rows.append({"market": f["market"], "district": f["district"], "state": f["state"],
                     "commodity": crop, "variety": "",
                     "min_price": round(modal * 0.88), "max_price": round(modal * 1.14),
                     "modal_price": modal, "arrival_date": day})
    return rows


async def fetch_prices(commodity: Optional[str], state: Optional[str], limit: int = 40, district: Optional[str] = None):
    key = (commodity or "", state or "", district or "", limit)
    hit = _price_cache.get(key)
    now = datetime.now(timezone.utc).timestamp()
    if hit and now - hit[0] < _CACHE_TTL:
        return [dict(r) for r in hit[1]], hit[2]
    params = {"api-key": DATA_GOV_API_KEY, "format": "json", "limit": str(limit)}
    if commodity:
        params["filters[commodity]"] = commodity
    if state:
        params["filters[state]"] = state
    if district:
        params["filters[district]"] = district
    url = f"https://api.data.gov.in/resource/{DATA_GOV_RESOURCE_ID}"
    recs = []
    try:
        async with httpx.AsyncClient(timeout=45, headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"}) as hc:
            r = await hc.get(url, params=params)
        body = r.json() if r.status_code == 200 else {}
        recs = body.get("records", []) or []
        if body.get("error"):
            logger.warning(f"data.gov.in error: {body['error']}")
    except Exception as e:
        logger.warning(f"data.gov.in failed: {e}")
    out = []
    for rec in recs:
        try:
            out.append({
                "market": rec.get("market", ""),
                "district": rec.get("district", ""),
                "state": rec.get("state", ""),
                "commodity": rec.get("commodity", ""),
                "variety": rec.get("variety", ""),
                "min_price": float(rec.get("min_price") or 0),
                "max_price": float(rec.get("max_price") or 0),
                "modal_price": float(rec.get("modal_price") or 0),
                "arrival_date": rec.get("arrival_date", ""),
            })
        except (TypeError, ValueError):
            continue
    out = [o for o in out if o["modal_price"] > 0]
    if not out:
        return _fallback_rows(commodity, state), True
    _price_cache[key] = (now, [dict(r) for r in out], False)
    return out, False


@api_router.get("/market/prices")
async def market_prices(commodity: Optional[str] = None, state: Optional[str] = None,
                        district: Optional[str] = None, limit: int = 40):
    rows, is_demo = await fetch_prices(commodity, state, limit)
    if district:
        mine = [r for r in rows if r["district"].lower() == district.lower()]
        others = [r for r in rows if r["district"].lower() != district.lower()]
        mine.sort(key=lambda r: r["modal_price"], reverse=True)
        others.sort(key=lambda r: r["modal_price"], reverse=True)
        rows = mine + others
        return {"source": "demo-fallback" if is_demo else "data.gov.in (Agmarknet)",
                "count": len(rows), "district": district, "district_count": len(mine), "records": rows}
    rows.sort(key=lambda r: r["modal_price"], reverse=True)
    return {"source": "demo-fallback" if is_demo else "data.gov.in (Agmarknet)", "count": len(rows), "records": rows}


def _haversine(lat1, lon1, lat2, lon2):
    from math import radians, sin, cos, asin, sqrt
    dlat, dlon = radians(lat2 - lat1), radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    return round(2 * 6371 * asin(sqrt(a)))


@api_router.get("/map/points")
async def map_points(user: User = Depends(get_current_user)):
    farm = {"lat": user.farm_lat, "lon": user.farm_lon} if user.farm_lat else None
    if not farm and user.district in DISTRICT_COORDS:
        lat, lon = DISTRICT_COORDS[user.district]
        farm = {"lat": lat, "lon": lon, "approx": True}

    def dist(lat, lon):
        return _haversine(farm["lat"], farm["lon"], lat, lon) if farm else None

    demand = [{**d, "distance_km": dist(d["lat"], d["lon"]) if farm else d["distance_km"]}
              for d in DEMAND if not user.state or d["state"] == user.state]

    buyers = []
    async for b in db.users.find({"role": "buyer"}, {"_id": 0}):
        lat, lon = (b.get("farm_lat"), b.get("farm_lon"))
        if not lat:
            coords = DISTRICT_COORDS.get(b.get("district", ""))
            if not coords:
                continue
            lat, lon = coords
        offers = await db.offers.count_documents({"buyer_id": b["user_id"]})
        buyers.append({"id": b["user_id"], "name": b["name"], "district": b.get("district"),
                       "state": b.get("state"), "lat": lat, "lon": lon, "offers": offers,
                       "distance_km": dist(lat, lon)})

    listings = []
    async for l in db.listings.find({"status": "open"}, {"_id": 0}):
        coords = DISTRICT_COORDS.get(l.get("district", ""))
        if not coords:
            continue
        lat, lon = coords
        listings.append({"id": l["listing_id"], "crop": l["crop"], "farmer_name": l["farmer_name"],
                         "quantity_quintal": l["quantity_quintal"], "expected_price": l.get("expected_price"),
                         "district": l.get("district"), "state": l.get("state"),
                         "lat": lat, "lon": lon, "distance_km": dist(lat, lon)})

    return {"farm": farm, "demand": demand, "buyers": buyers, "listings": listings}


@api_router.get("/market/commodities")
async def commodities():
    return {"commodities": ["Banana", "Banana - Green", "Coconut", "Rice", "Tomato", "Onion",
                            "Black pepper", "Arecanut(Betelnut/Supari)", "Ragi (Finger Millet)",
                            "Rubber", "Tapioca", "Coffee", "Turmeric", "Groundnut", "Maize", "Brinjal", "Mango"]}


# ---------- Listings & Offers ----------
@api_router.post("/listings", response_model=Listing)
async def create_listing(payload: ListingCreate, user: User = Depends(get_current_user)):
    if user.role == "buyer":
        raise HTTPException(status_code=403, detail="Only farmers can list produce")
    if payload.quantity_quintal <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than 0")
    listing = Listing(
        listing_id=f"lst_{uuid.uuid4().hex[:10]}",
        farmer_id=user.user_id, farmer_name=user.name,
        created_at=datetime.now(timezone.utc).isoformat(), **payload.model_dump())
    await db.listings.insert_one(listing.model_dump())
    return listing


@api_router.get("/listings", response_model=List[Listing])
async def all_listings(crop: Optional[str] = None):
    q = {"status": "open"}
    if crop:
        q["crop"] = crop
    docs = await db.listings.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs


@api_router.get("/listings/mine", response_model=List[Listing])
async def my_listings(user: User = Depends(get_current_user)):
    docs = await db.listings.find({"farmer_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs


@api_router.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, user: User = Depends(get_current_user)):
    res = await db.listings.delete_one({"listing_id": listing_id, "farmer_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Listing not found")
    await db.offers.delete_many({"listing_id": listing_id})
    return {"ok": True}


@api_router.post("/offers")
async def create_offer(payload: OfferCreate, user: User = Depends(get_current_user)):
    listing = await db.listings.find_one({"listing_id": payload.listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing["status"] != "open":
        raise HTTPException(status_code=400, detail="Listing is no longer open")
    if listing["farmer_id"] == user.user_id:
        raise HTTPException(status_code=400, detail="You cannot bid on your own listing")
    if user.role != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can make offers")
    if payload.price_per_quintal <= 0 or payload.quantity_quintal <= 0:
        raise HTTPException(status_code=400, detail="Price and quantity must be greater than 0")
    if payload.quantity_quintal > listing["quantity_quintal"]:
        raise HTTPException(status_code=400, detail="Quantity exceeds the listed quantity")
    offer = {
        "offer_id": f"off_{uuid.uuid4().hex[:10]}",
        "listing_id": payload.listing_id,
        "crop": listing["crop"],
        "farmer_id": listing["farmer_id"],
        "buyer_id": user.user_id,
        "buyer_name": user.name,
        "price_per_quintal": payload.price_per_quintal,
        "quantity_quintal": payload.quantity_quintal,
        "message": payload.message,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.offers.insert_one(dict(offer))
    await db.alerts.insert_one({
        "alert_id": f"alr_{uuid.uuid4().hex[:8]}", "user_id": listing["farmer_id"],
        "type": "buyer", "title": f"New buyer offer on {listing['crop']}",
        "body": f"{user.name} offered ₹{payload.price_per_quintal:.0f}/quintal for {payload.quantity_quintal} quintal.",
        "created_at": datetime.now(timezone.utc).isoformat(), "read": False,
    })
    return offer


@api_router.get("/offers/received")
async def offers_received(user: User = Depends(get_current_user)):
    return await db.offers.find({"farmer_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(200)


@api_router.get("/offers/sent")
async def offers_sent(user: User = Depends(get_current_user)):
    return await db.offers.find({"buyer_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(200)


@api_router.patch("/offers/{offer_id}")
async def update_offer(offer_id: str, action: str, user: User = Depends(get_current_user)):
    if action not in ("accept", "reject"):
        raise HTTPException(status_code=400, detail="action must be accept or reject")
    offer = await db.offers.find_one({"offer_id": offer_id, "farmer_id": user.user_id}, {"_id": 0})
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    status = "accepted" if action == "accept" else "rejected"
    await db.offers.update_one({"offer_id": offer_id}, {"$set": {"status": status}})
    if status == "accepted":
        await db.listings.update_one({"listing_id": offer["listing_id"]}, {"$set": {"status": "sold"}})
        await db.offers.update_many(
            {"listing_id": offer["listing_id"], "offer_id": {"$ne": offer_id}, "status": "pending"},
            {"$set": {"status": "rejected"}})
    return {"ok": True, "status": status}


# ---------- Transport / Storage / Demand ----------
@api_router.get("/transport")
async def transport(quantity_quintal: float = 10, refrigerated: Optional[bool] = None, distance_km: float = 100):
    rows = []
    for t in TRANSPORTERS:
        if t["capacity_quintal"] < quantity_quintal:
            continue
        if refrigerated is True and not t["refrigerated"]:
            continue
        trips = max(1, -(-quantity_quintal // t["capacity_quintal"]))
        rows.append({**t, "estimated_cost": round(t["rate_per_km"] * distance_km * trips), "trips": int(trips)})
    rows.sort(key=lambda r: r["estimated_cost"])
    return {"count": len(rows), "records": rows}


@api_router.get("/storage")
async def storage(quantity_quintal: float = 10, district: Optional[str] = None):
    booked = {}
    async for b in db.bookings.find({"kind": "storage", "status": "BOOKED"}, {"_id": 0}):
        booked[b["partner_id"]] = booked.get(b["partner_id"], 0) + b["quantity_quintal"]
    rows = []
    for s in STORAGES:
        free = max(0, s["available_capacity_quintal"] - booked.get(s["id"], 0))
        if free >= quantity_quintal:
            rows.append({**s, "available_capacity_quintal": free})
    if district:
        rows.sort(key=lambda s: (s["district"].lower() != district.lower(), s["distance_km"]))
    else:
        rows.sort(key=lambda s: s["distance_km"])
    return {"count": len(rows), "records": rows}


# ---------- Bookings ----------
@api_router.post("/bookings")
async def create_booking(payload: BookingCreate, user: User = Depends(get_current_user)):
    if payload.kind not in ("transport", "storage"):
        raise HTTPException(status_code=400, detail="kind must be transport or storage")
    pool = TRANSPORTERS if payload.kind == "transport" else STORAGES
    partner = next((p for p in pool if p["id"] == payload.partner_id), None)
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")
    if payload.quantity_quintal <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than 0")
    if payload.kind == "storage":
        free = (await storage(0))["records"]
        current = next((s for s in free if s["id"] == partner["id"]), None)
        if not current or current["available_capacity_quintal"] < payload.quantity_quintal:
            raise HTTPException(status_code=400, detail="Not enough free capacity left")
        cost = partner["rate_per_quintal_per_day"] * payload.quantity_quintal * max(1, payload.days)
    else:
        trips = max(1, -(-payload.quantity_quintal // partner["capacity_quintal"]))
        cost = partner["rate_per_km"] * max(1, payload.distance_km) * trips
    booking = {
        "booking_id": f"bkg_{uuid.uuid4().hex[:8]}",
        "code": f"AGL-{uuid.uuid4().hex[:6].upper()}",
        "user_id": user.user_id,
        "kind": payload.kind,
        "partner_id": partner["id"],
        "partner_name": partner["name"],
        "partner_phone": partner["phone"],
        "crop": payload.crop,
        "quantity_quintal": payload.quantity_quintal,
        "days": payload.days,
        "distance_km": payload.distance_km,
        "estimated_cost": round(cost),
        "status": "BOOKED",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.bookings.insert_one(dict(booking))
    await db.alerts.insert_one({
        "alert_id": f"alr_{uuid.uuid4().hex[:8]}", "user_id": user.user_id, "type": "booking",
        "title": f"{payload.kind.title()} BOOKED · {booking['code']}",
        "body": f"{partner['name']} · {payload.quantity_quintal} quintal · ₹{booking['estimated_cost']:,} estimated.",
        "created_at": datetime.now(timezone.utc).isoformat(), "read": False,
    })
    return booking


@api_router.get("/bookings")
async def my_bookings(user: User = Depends(get_current_user)):
    return await db.bookings.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)


@api_router.delete("/bookings/{booking_id}")
async def cancel_booking(booking_id: str, user: User = Depends(get_current_user)):
    res = await db.bookings.update_one(
        {"booking_id": booking_id, "user_id": user.user_id},
        {"$set": {"status": "CANCELLED", "cancelled_at": datetime.now(timezone.utc).isoformat()}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    booking = await db.bookings.find_one({"booking_id": booking_id}, {"_id": 0})
    await db.alerts.insert_one({
        "alert_id": f"alr_{uuid.uuid4().hex[:8]}", "user_id": user.user_id, "type": "booking",
        "title": f"{booking['kind'].title()} booking CANCELLED · {booking['code']}",
        "body": f"{booking['partner_name']} · {booking['quantity_quintal']} quintal.",
        "created_at": datetime.now(timezone.utc).isoformat(), "read": False,
    })
    return booking


# ---------- Price watches & rise alerts ----------
@api_router.post("/watches")
async def create_watch(payload: WatchCreate, user: User = Depends(get_current_user)):
    watch = {
        "watch_id": f"wch_{uuid.uuid4().hex[:8]}",
        "user_id": user.user_id,
        "crop": payload.crop,
        "state": payload.state,
        "target_price": payload.target_price,
        "last_price": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.watches.insert_one(dict(watch))
    await check_watches()
    return watch


@api_router.get("/watches")
async def my_watches(user: User = Depends(get_current_user)):
    return await db.watches.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)


@api_router.delete("/watches/{watch_id}")
async def delete_watch(watch_id: str, user: User = Depends(get_current_user)):
    res = await db.watches.delete_one({"watch_id": watch_id, "user_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Watch not found")
    return {"ok": True}


async def check_watches():
    """Compare live AGMARKNET prices against each watch and raise alerts on target hit / price rise."""
    watches = await db.watches.find({}, {"_id": 0}).to_list(500)
    cache = {}
    for w in watches:
        key = (w["crop"], w["state"])
        if key not in cache:
            rows, _ = await fetch_prices(w["crop"], w["state"], 40)
            cache[key] = max([r["modal_price"] for r in rows], default=0)
        best = cache[key]
        if not best:
            continue
        prev = w.get("last_price")
        reason = None
        if best >= w["target_price"] and (prev is None or prev < w["target_price"]):
            reason = f"{w['crop']} hit your target — best mandi price is ₹{best:.0f}/quintal in {w['state']}."
        elif prev and best > prev * 1.05:
            reason = f"{w['crop']} price rose {((best / prev) - 1) * 100:.1f}% to ₹{best:.0f}/quintal in {w['state']}."
        await db.watches.update_one({"watch_id": w["watch_id"]},
                                    {"$set": {"last_price": best, "checked_at": datetime.now(timezone.utc).isoformat()}})
        if reason:
            await db.alerts.insert_one({
                "alert_id": f"alr_{uuid.uuid4().hex[:8]}", "user_id": w["user_id"], "type": "price",
                "title": f"Price alert · {w['crop']}", "body": reason,
                "created_at": datetime.now(timezone.utc).isoformat(), "read": False,
            })


async def watch_loop():
    while True:
        await asyncio.sleep(1800)
        try:
            await check_watches()
        except Exception as e:
            logger.warning(f"watch loop failed: {e}")


@app.on_event("startup")
async def start_watch_loop():
    asyncio.create_task(watch_loop())


# ---------- Market insights (price spread / hoarding signal) ----------
@api_router.get("/market/insights")
async def market_insights(commodity: str, state: Optional[str] = None):
    rows, is_demo = await fetch_prices(commodity, state, 60)
    rows.sort(key=lambda r: r["modal_price"], reverse=True)
    prices = [r["modal_price"] for r in rows]
    avg = sum(prices) / len(prices)
    best, worst = rows[0], rows[-1]
    spread_pct = ((best["modal_price"] - worst["modal_price"]) / worst["modal_price"] * 100) if worst["modal_price"] else 0
    intra = [((r["max_price"] - r["min_price"]) / r["min_price"] * 100) for r in rows if r["min_price"]]
    intra_avg = sum(intra) / len(intra) if intra else 0
    if spread_pct > 40:
        signal, note = "high", "Wide gap between mandis — possible hoarding or artificial scarcity. Compare before selling."
    elif spread_pct > 20:
        signal, note = "moderate", "Meaningful arbitrage between mandis — moving stock can pay for the freight."
    else:
        signal, note = "low", "Prices are aligned across mandis — sell at the nearest one to save freight."
    return {
        "source": "demo-fallback" if is_demo else "data.gov.in (AGMARKNET)",
        "commodity": commodity, "state": state, "markets_covered": len(rows),
        "avg_modal_price": round(avg), "best": best, "worst": worst,
        "spread_pct": round(spread_pct, 1), "intra_market_spread_pct": round(intra_avg, 1),
        "anomaly_signal": signal, "note": note,
    }


@api_router.get("/demand")
async def demand(crop: Optional[str] = None, state: Optional[str] = None):
    rows = [d for d in DEMAND
            if (not crop or d["crop"].lower() == crop.lower())
            and (not state or d["state"].lower() == state.lower())]
    return {"count": len(rows), "records": rows}


@api_router.get("/alerts")
async def alerts(user: User = Depends(get_current_user)):
    return await db.alerts.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)


# ---------- Income calculator ----------
@api_router.post("/calculator")
async def calculator(p: CalcRequest):
    gross = p.quantity_quintal * p.price_per_quintal
    transport_cost = p.distance_km * p.transport_rate_per_km
    storage_cost = p.storage_days * p.storage_rate * p.quantity_quintal
    commission = gross * (p.commission_pct / 100)
    shelf = PERISHABILITY.get(p.crop.lower(), 30)
    spoilage_pct = min(35.0, max(0.0, (p.storage_days / shelf) * 12)) if p.storage_days else 0.0
    spoilage_loss = gross * (spoilage_pct / 100)
    net = gross - transport_cost - storage_cost - commission - spoilage_loss
    return {
        "gross_income": round(gross), "transport_cost": round(transport_cost),
        "storage_cost": round(storage_cost), "mandi_commission": round(commission),
        "spoilage_pct": round(spoilage_pct, 1), "spoilage_loss": round(spoilage_loss),
        "net_income": round(net), "net_per_quintal": round(net / p.quantity_quintal) if p.quantity_quintal else 0,
    }


# ---------- AI recommendation ----------
@api_router.post("/recommend")
async def recommend(payload: RecommendRequest, user: User = Depends(get_current_user)):
    prices, is_demo = await fetch_prices(payload.crop, payload.state, 30)
    prices.sort(key=lambda r: r["modal_price"], reverse=True)
    top = prices[:6]
    modal_values = [p["modal_price"] for p in top] or [0]
    best = top[0] if top else None
    avg = sum(modal_values) / len(modal_values)
    shelf = PERISHABILITY.get(payload.crop.lower(), 30)
    stores = [s for s in STORAGES if s["available_capacity_quintal"] >= payload.quantity_quintal]
    stores = ([s for s in stores if s["state"] == payload.state] or stores)[:3]
    trans = (await transport(payload.quantity_quintal, None, 100))["records"]
    trans = ([t for t in trans if t["state"] == payload.state] or trans)[:3]
    dem = [d for d in DEMAND if d["crop"].lower() == payload.crop.lower()]
    dem = ([d for d in dem if d["state"] == payload.state] or dem)[:3]
    farm = (user.farm_lat, user.farm_lon) if user.farm_lat else DISTRICT_COORDS.get(payload.district)
    if farm:
        dem = [{**d, "distance_km": _haversine(farm[0], farm[1], d["lat"], d["lon"])} for d in dem]

    context = {
        "crop": payload.crop, "quantity_quintal": payload.quantity_quintal,
        "harvest_date": payload.harvest_date, "location": f"{payload.district}, {payload.state}",
        "state": payload.state, "district": payload.district,
        "farm_pin_set": bool(user.farm_lat),
        "price_state": payload.state,
        "price_data_available_for_state": not is_demo,
        "shelf_life_days": shelf,
        "markets": [{"market": p["market"], "district": p["district"], "state": p["state"],
                      "modal_price": p["modal_price"], "min": p["min_price"], "max": p["max_price"]} for p in top],
        "avg_modal_price": round(avg),
        "storage_options": [{"name": s["name"], "type": s["type"], "district": s["district"], "state": s["state"], "rate_per_quintal_per_day": s["rate_per_quintal_per_day"], "distance_km": s["distance_km"]} for s in stores],
        "transport_options": [{"name": t["name"], "vehicle": t["vehicle"], "state": t["state"], "rate_per_km": t["rate_per_km"], "estimated_cost_100km": t["estimated_cost"]} for t in trans],
        "nearby_demand": dem,
    }

    fallback = _rule_based(context)
    if not EMERGENT_LLM_KEY:
        return {**fallback, "ai": False, "context": context, "price_source": "demo" if is_demo else "data.gov.in"}

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"rec_{user.user_id}_{uuid.uuid4().hex[:6]}",
            system_message=(
                "You are AgriLink's post-harvest advisor for farmers in South India. Given mandi prices, "
                "perishability, storage and transport data, decide the best action. "
                f"The farmer is in {payload.district}, {payload.state}. Only quote prices and recommend mandis "
                f"inside {payload.state} — every price you mention must come from the 'markets' list provided, "
                "and recommended_market must be one of those market names. "
                "If price_data_available_for_state is false, say prices are indicative in the risk field. "
                "Reply with ONLY valid JSON, no markdown, with keys: "
                "decision (one of SELL_NOW, STORE, TRANSPORT), confidence (0-100 integer), "
                "headline (<=12 words), reasoning (array of 3 short strings), "
                "expected_price_per_quintal (number), estimated_net_income (number), "
                "recommended_market (string), recommended_partner (string), risk (short string)."
            ),
        ).with_model("openai", "gpt-5.5")
        msg = UserMessage(text=json.dumps(context))
        raw = ""
        async for ev in chat.stream_message(msg):
            if isinstance(ev, TextDelta):
                raw += ev.content
        start, end = raw.find("{"), raw.rfind("}")
        parsed = json.loads(raw[start:end + 1])
        return {**fallback, **parsed, "ai": True, "context": context,
                "price_state": payload.state,
                "price_source": "demo" if is_demo else "data.gov.in"}
    except Exception as e:
        logger.warning(f"AI recommend failed, using rules: {e}")
        return {**fallback, "ai": False, "context": context,
                "price_state": payload.state,
                "price_source": "demo" if is_demo else "data.gov.in"}


def _rule_based(ctx):
    shelf = ctx["shelf_life_days"]
    markets = ctx["markets"]
    best = markets[0] if markets else {"market": "N/A", "modal_price": 0, "district": ""}
    avg = ctx["avg_modal_price"] or 1
    spread = (best["modal_price"] - avg) / avg * 100 if avg else 0
    qty = ctx["quantity_quintal"]
    if shelf <= 7:
        decision, why = "SELL_NOW", f"{ctx['crop']} spoils in ~{shelf} days — storage is risky."
    elif spread > 8:
        decision, why = "TRANSPORT", f"{best['market']} pays {spread:.0f}% above average — worth moving stock."
    else:
        decision, why = "STORE", "Prices are flat and the crop holds well; wait for an upswing."
    price = best["modal_price"]
    cost = ctx["transport_options"][0]["estimated_cost_100km"] if decision == "TRANSPORT" and ctx["transport_options"] else 0
    store_cost = (ctx["storage_options"][0]["rate_per_quintal_per_day"] * qty * 7) if decision == "STORE" and ctx["storage_options"] else 0
    net = qty * price - cost - store_cost
    return {
        "decision": decision,
        "confidence": 72,
        "headline": why,
        "reasoning": [why,
                      f"Best mandi: {best['market']} at ₹{price:.0f}/quintal vs avg ₹{avg:.0f}.",
                      f"Shelf life ~{shelf} days for {qty} quintal."],
        "expected_price_per_quintal": price,
        "estimated_net_income": round(net),
        "recommended_market": best["market"],
        "recommended_partner": (ctx["transport_options"][0]["name"] if decision == "TRANSPORT" and ctx["transport_options"]
                                 else (ctx["storage_options"][0]["name"] if ctx["storage_options"] else "Local mandi")),
        "risk": "Prices can swing daily; recheck before dispatch.",
    }


# ---------- Messaging ----------
class MessageCreate(BaseModel):
    to_user_id: str
    text: Optional[str] = ""
    image: Optional[str] = None
    listing_id: Optional[str] = None
    context: Optional[str] = None


def _conv_id(a: str, b: str):
    return "conv_" + "_".join(sorted([a, b]))


@api_router.post("/messages")
async def send_message(payload: MessageCreate, user: User = Depends(get_current_user)):
    if payload.to_user_id == user.user_id:
        raise HTTPException(status_code=400, detail="Cannot message yourself")
    if not (payload.text or "").strip() and not payload.image:
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    if payload.image and len(payload.image) > 4_000_000:
        raise HTTPException(status_code=400, detail="Image too large (max ~3 MB)")
    other = await db.users.find_one({"user_id": payload.to_user_id}, {"_id": 0})
    if not other:
        raise HTTPException(status_code=404, detail="Recipient not found")
    cid = _conv_id(user.user_id, payload.to_user_id)
    now = datetime.now(timezone.utc).isoformat()
    msg = {
        "message_id": f"msg_{uuid.uuid4().hex[:10]}", "conversation_id": cid,
        "from_user_id": user.user_id, "from_name": user.name,
        "to_user_id": payload.to_user_id, "text": (payload.text or "").strip(),
        "image": payload.image, "listing_id": payload.listing_id, "created_at": now,
    }
    await db.messages.insert_one(dict(msg))
    await db.conversations.update_one(
        {"conversation_id": cid},
        {"$set": {"conversation_id": cid, "participants": sorted([user.user_id, payload.to_user_id]),
                  "last_message": msg["text"] or "📷 Photo", "last_at": now,
                  "context": payload.context, "listing_id": payload.listing_id,
                  f"names.{user.user_id}": user.name, f"names.{payload.to_user_id}": other["name"],
                  f"roles.{user.user_id}": user.role, f"roles.{payload.to_user_id}": other.get("role")}},
        upsert=True)
    await db.alerts.insert_one({
        "alert_id": f"alr_{uuid.uuid4().hex[:8]}", "user_id": payload.to_user_id, "type": "message",
        "title": f"New message from {user.name}",
        "body": msg["text"][:120] or "Sent a photo", "created_at": now, "read": False,
    })
    return msg


@api_router.get("/conversations")
async def conversations(user: User = Depends(get_current_user)):
    convs = await db.conversations.find({"participants": user.user_id}, {"_id": 0}).sort("last_at", -1).to_list(100)
    out = []
    for c in convs:
        other_id = next((p for p in c["participants"] if p != user.user_id), None)
        out.append({**c, "other_user_id": other_id,
                    "other_name": (c.get("names") or {}).get(other_id, "User"),
                    "other_role": (c.get("roles") or {}).get(other_id)})
    return out


@api_router.get("/conversations/{other_user_id}/messages")
async def conversation_messages(other_user_id: str, user: User = Depends(get_current_user)):
    cid = _conv_id(user.user_id, other_user_id)
    return await db.messages.find({"conversation_id": cid}, {"_id": 0}).sort("created_at", 1).to_list(500)


# ---------- Live crop prices (deterministic, shared by all users) ----------
BASE_PRICES = {
    "Banana": 2400, "Coconut": 3100, "Rice": 2550, "Tomato": 1900, "Onion": 2300,
    "Black pepper": 62000, "Arecanut": 41000, "Ragi": 3450, "Rubber": 18500,
    "Tapioca": 1450, "Coffee": 26500, "Turmeric": 14200, "Groundnut": 6300,
    "Maize": 2150, "Brinjal": 1750, "Mango": 4800,
}
STATE_FACTOR = {"Kerala": 1.06, "Tamil Nadu": 0.98, "Karnataka": 1.0}


async def live_price(crop: str, state: str):
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    key = f"{crop}|{state}|{day}"
    cached = await db.price_board.find_one({"key": key}, {"_id": 0})
    if cached:
        return cached
    import hashlib
    base = BASE_PRICES.get(crop, 2200)
    h = int(hashlib.sha256(key.encode()).hexdigest()[:8], 16)
    swing = ((h % 1601) - 800) / 10000  # deterministic ±8%
    price = round(base * STATE_FACTOR.get(state, 1.0) * (1 + swing))
    doc = {"key": key, "crop": crop, "state": state, "price": price,
           "unit": "₹ per quintal", "date": day,
           "updated_at": datetime.now(timezone.utc).isoformat()}
    await db.price_board.update_one({"key": key}, {"$setOnInsert": doc}, upsert=True)
    return await db.price_board.find_one({"key": key}, {"_id": 0})


@api_router.get("/prices/live")
async def prices_live(state: Optional[str] = None):
    states = [state] if state else list(STATE_FACTOR)
    rows = []
    for st in states:
        for crop in BASE_PRICES:
            rows.append(await live_price(crop, st))
    rows.sort(key=lambda r: (r["state"], r["crop"]))
    return {"count": len(rows), "records": rows}


# ---------- Ratings & farm reputation ----------
class RatingCreate(BaseModel):
    offer_id: str
    stars: int
    comment: Optional[str] = ""


@api_router.post("/ratings")
async def rate_farmer(payload: RatingCreate, user: User = Depends(get_current_user)):
    if not 1 <= payload.stars <= 5:
        raise HTTPException(status_code=400, detail="stars must be 1-5")
    offer = await db.offers.find_one({"offer_id": payload.offer_id}, {"_id": 0})
    if not offer:
        raise HTTPException(status_code=404, detail="Transaction not found")
    if offer["buyer_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Only the buyer of this transaction can rate")
    if offer["farmer_id"] == user.user_id:
        raise HTTPException(status_code=400, detail="Farmers cannot rate themselves")
    if offer["status"] != "accepted":
        raise HTTPException(status_code=400, detail="Rate only after the transaction is completed")
    if await db.ratings.find_one({"offer_id": payload.offer_id}):
        raise HTTPException(status_code=400, detail="This transaction is already rated")
    rating = {
        "rating_id": f"rat_{uuid.uuid4().hex[:8]}", "offer_id": payload.offer_id,
        "farmer_id": offer["farmer_id"], "buyer_id": user.user_id, "buyer_name": user.name,
        "stars": payload.stars, "comment": (payload.comment or "").strip(),
        "crop": offer["crop"], "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.ratings.insert_one(dict(rating))
    await db.alerts.insert_one({
        "alert_id": f"alr_{uuid.uuid4().hex[:8]}", "user_id": offer["farmer_id"], "type": "rating",
        "title": f"{user.name} rated you {payload.stars}★",
        "body": rating["comment"] or f"For {offer['crop']}.",
        "created_at": rating["created_at"], "read": False,
    })
    return rating


async def farmer_stats(farmer_id: str):
    ratings = await db.ratings.find({"farmer_id": farmer_id}, {"_id": 0}).sort("created_at", -1).to_list(200)
    stars = [r["stars"] for r in ratings]
    avg = round(sum(stars) / len(stars), 2) if stars else None
    listings = await db.listings.count_documents({"farmer_id": farmer_id})
    sold = await db.offers.count_documents({"farmer_id": farmer_id, "status": "accepted"})
    offers = await db.offers.count_documents({"farmer_id": farmer_id})
    answered = await db.offers.count_documents({"farmer_id": farmer_id, "status": {"$in": ["accepted", "rejected"]}})
    # Reputation: ratings 50, completed sales 25, listing activity 15, responsiveness 10
    rating_pts = ((avg - 1) / 4) * 50 if avg else 0
    sales_pts = min(sold / 5, 1) * 25
    listing_pts = min(listings / 6, 1) * 15
    resp_pts = (answered / offers if offers else 0) * 10
    score = round(rating_pts + sales_pts + listing_pts + resp_pts)
    band = "Excellent" if score >= 80 else "Good" if score >= 60 else "Fair" if score >= 35 else "New seller"
    return {
        "farmer_id": farmer_id, "average_rating": avg, "rating_count": len(stars),
        "listings": listings, "completed_sales": sold, "offers_received": offers,
        "response_rate": round((answered / offers * 100) if offers else 0),
        "reputation_score": score, "reputation_band": band,
        "breakdown": {"ratings": round(rating_pts), "sales": round(sales_pts),
                      "activity": round(listing_pts), "responsiveness": round(resp_pts)},
        "recent_ratings": ratings[:5],
    }


@api_router.get("/farmers/{farmer_id}/profile")
async def farmer_profile(farmer_id: str, user: User = Depends(get_current_user)):
    doc = await db.users.find_one({"user_id": farmer_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Farmer not found")
    stats = await farmer_stats(farmer_id)
    return {"name": doc["name"], "district": doc.get("district"), "state": doc.get("state"), **stats}


@api_router.get("/ratings/pending")
async def pending_ratings(user: User = Depends(get_current_user)):
    offers = await db.offers.find({"buyer_id": user.user_id, "status": "accepted"}, {"_id": 0}).to_list(100)
    rated = {r["offer_id"] async for r in db.ratings.find({"buyer_id": user.user_id}, {"_id": 0, "offer_id": 1})}
    return [o for o in offers if o["offer_id"] not in rated]


# ---------- Crop waste marketplace ----------
class WasteCreate(BaseModel):
    produce: str
    quantity_quintal: float = Field(gt=0)
    price_per_quintal: float = Field(ge=0)
    location: str
    condition: str
    intended_use: str
    description: Optional[str] = ""
    image: Optional[str] = None


@api_router.post("/waste")
async def create_waste(payload: WasteCreate, user: User = Depends(get_current_user)):
    if user.role == "buyer":
        raise HTTPException(status_code=403, detail="Only farmers can list waste produce")
    item = {"waste_id": f"wst_{uuid.uuid4().hex[:10]}", "farmer_id": user.user_id,
            "farmer_name": user.name, "status": "available",
            "created_at": datetime.now(timezone.utc).isoformat(), **payload.model_dump()}
    await db.waste.insert_one(dict(item))
    return item


@api_router.get("/waste")
async def list_waste(intended_use: Optional[str] = None):
    q = {"status": "available"}
    if intended_use:
        q["intended_use"] = intended_use
    return await db.waste.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)


@api_router.delete("/waste/{waste_id}")
async def delete_waste(waste_id: str, user: User = Depends(get_current_user)):
    res = await db.waste.delete_one({"waste_id": waste_id, "farmer_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Listing not found")
    return {"ok": True}


# ---------- Seed marketplace ----------
class SeedCreate(BaseModel):
    name: str
    crop: str
    variety: str
    price: float
    unit: Optional[str] = "per kg"
    quantity_available: float
    description: Optional[str] = ""
    image: Optional[str] = None


@api_router.post("/seeds")
async def create_seed(payload: SeedCreate, user: User = Depends(get_current_user)):
    item = {"seed_id": f"sed_{uuid.uuid4().hex[:10]}", "seller_id": user.user_id,
            "seller_name": user.name, "seller_district": user.district, "seller_state": user.state,
            "created_at": datetime.now(timezone.utc).isoformat(), **payload.model_dump()}
    await db.seeds.insert_one(dict(item))
    return item


@api_router.get("/seeds")
async def list_seeds(crop: Optional[str] = None):
    q = {}
    if crop:
        q["crop"] = crop
    return await db.seeds.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)


@api_router.delete("/seeds/{seed_id}")
async def delete_seed(seed_id: str, user: User = Depends(get_current_user)):
    res = await db.seeds.delete_one({"seed_id": seed_id, "seller_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Seed listing not found")
    return {"ok": True}


# ---------- Buyer produce requests ----------
class RequestCreate(BaseModel):
    crop: str
    quantity_quintal: float
    budget_per_quintal: float
    required_date: str
    location: str
    description: Optional[str] = ""


@api_router.post("/requests")
async def create_request(payload: RequestCreate, user: User = Depends(get_current_user)):
    if user.role != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can create produce requests")
    req = {"request_id": f"req_{uuid.uuid4().hex[:10]}", "buyer_id": user.user_id,
           "buyer_name": user.name, "buyer_district": user.district, "buyer_state": user.state,
           "status": "open", "created_at": datetime.now(timezone.utc).isoformat(),
           **payload.model_dump()}
    await db.requests.insert_one(dict(req))
    return req


@api_router.get("/requests")
async def list_requests(crop: Optional[str] = None, mine: bool = False,
                        user: User = Depends(get_current_user)):
    q = {}
    if mine:
        q["buyer_id"] = user.user_id
    else:
        q["status"] = {"$in": ["open", "accepted"]}
    if crop:
        q["crop"] = crop
    return await db.requests.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)


@api_router.patch("/requests/{request_id}")
async def act_request(request_id: str, action: str, user: User = Depends(get_current_user)):
    if action not in ("accept", "reject"):
        raise HTTPException(status_code=400, detail="action must be accept or reject")
    req = await db.requests.find_one({"request_id": request_id}, {"_id": 0})
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if user.role != "farmer":
        raise HTTPException(status_code=403, detail="Only farmers can respond to requests")
    status = "accepted" if action == "accept" else "rejected"
    await db.requests.update_one({"request_id": request_id}, {"$set": {
        "status": status, "responded_by": user.user_id, "responded_by_name": user.name,
        "responded_at": datetime.now(timezone.utc).isoformat()}})
    await db.alerts.insert_one({
        "alert_id": f"alr_{uuid.uuid4().hex[:8]}", "user_id": req["buyer_id"], "type": "request",
        "title": f"Request {status} · {req['crop']}",
        "body": f"{user.name} {status} your request for {req['quantity_quintal']} quintal.",
        "created_at": datetime.now(timezone.utc).isoformat(), "read": False,
    })
    return await db.requests.find_one({"request_id": request_id}, {"_id": 0})


# ---------- Matching: nearby buyers / storage / find another buyer ----------
def _user_point(u):
    if u.farm_lat:
        return (u.farm_lat, u.farm_lon)
    return DISTRICT_COORDS.get(u.district or "")


@api_router.get("/match/{listing_id}")
async def match_listing(listing_id: str, user: User = Depends(get_current_user)):
    listing = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    origin = _user_point(user) or DISTRICT_COORDS.get(listing.get("district", ""))

    def km(lat, lon):
        return _haversine(origin[0], origin[1], lat, lon) if origin and lat else None

    reqs = await db.requests.find({"status": "open", "crop": listing["crop"]}, {"_id": 0}).to_list(200)
    buyers = []
    for r in reqs:
        coords = DISTRICT_COORDS.get(r.get("buyer_district", ""))
        buyers.append({
            "type": "request", "request_id": r["request_id"], "buyer_id": r["buyer_id"],
            "buyer_name": r["buyer_name"], "district": r.get("buyer_district"), "state": r.get("buyer_state"),
            "crop": r["crop"], "wants_quintal": r["quantity_quintal"], "budget": r["budget_per_quintal"],
            "required_date": r.get("required_date"),
            "distance_km": km(*coords) if coords else None,
            "covers_quantity": r["quantity_quintal"] >= listing["quantity_quintal"],
        })
    async for b in db.users.find({"role": "buyer"}, {"_id": 0}):
        if b["user_id"] == user.user_id:
            continue
        coords = (b.get("farm_lat"), b.get("farm_lon")) if b.get("farm_lat") else DISTRICT_COORDS.get(b.get("district", ""))
        if not coords:
            continue
        if any(x["buyer_id"] == b["user_id"] for x in buyers):
            continue
        buyers.append({
            "type": "buyer", "buyer_id": b["user_id"], "buyer_name": b["name"],
            "district": b.get("district"), "state": b.get("state"), "crop": listing["crop"],
            "distance_km": km(coords[0], coords[1]),
        })
    buyers.sort(key=lambda x: (x["type"] != "request", x["distance_km"] if x["distance_km"] is not None else 10 ** 6))

    booked = {}
    async for b in db.bookings.find({"kind": "storage", "status": "BOOKED"}, {"_id": 0}):
        booked[b["partner_id"]] = booked.get(b["partner_id"], 0) + b["quantity_quintal"]
    shelf = PERISHABILITY.get(listing["crop"].lower(), 30)
    storages = []
    for s in STORAGES:
        free = max(0, s["available_capacity_quintal"] - booked.get(s["id"], 0))
        if free < listing["quantity_quintal"]:
            continue
        coords = DISTRICT_COORDS.get(s["district"])
        needs_cold = shelf <= 30
        storages.append({**s, "available_capacity_quintal": free,
                         "distance_km": km(*coords) if coords else s["distance_km"],
                         "suitable": (s["type"] == "Cold Storage") if needs_cold else True,
                         "needs_cold_storage": needs_cold})
    storages.sort(key=lambda s: (not s["suitable"], s["distance_km"] if s["distance_km"] is not None else 10 ** 6))

    return {"listing": listing, "shelf_life_days": shelf, "buyers": buyers[:12], "storages": storages[:6]}


# ---------- Actual profit ----------
class ProfitCreate(BaseModel):
    crop: str
    season: Optional[str] = ""
    revenue: float = 0
    seeds: float = 0
    fertilizer: float = 0
    pesticide: float = 0
    labour: float = 0
    electricity: float = 0
    irrigation: float = 0
    transport: float = 0
    commission: float = 0
    storage: float = 0


COST_FIELDS = ["seeds", "fertilizer", "pesticide", "labour", "electricity",
               "irrigation", "transport", "commission", "storage"]


@api_router.post("/profit")
async def save_profit(payload: ProfitCreate, user: User = Depends(get_current_user)):
    data = payload.model_dump()
    total_costs = sum(data[f] for f in COST_FIELDS)
    record = {"profit_id": f"prf_{uuid.uuid4().hex[:8]}", "user_id": user.user_id,
              "total_costs": round(total_costs, 2),
              "actual_profit": round(data["revenue"] - total_costs, 2),
              "created_at": datetime.now(timezone.utc).isoformat(), **data}
    await db.profits.insert_one(dict(record))
    return record


@api_router.get("/profit")
async def my_profits(user: User = Depends(get_current_user)):
    return await db.profits.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)


@api_router.delete("/profit/{profit_id}")
async def delete_profit(profit_id: str, user: User = Depends(get_current_user)):
    res = await db.profits.delete_one({"profit_id": profit_id, "user_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"ok": True}


@api_router.get("/")
async def root():
    return {"message": "AgriLink API"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
