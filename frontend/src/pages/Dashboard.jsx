import { useEffect, useState } from "react";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { useI18n } from "@/i18n";
import { Shell } from "@/components/Shell";
import { useNavigate } from "react-router-dom";
import { MatchDialog } from "@/components/MatchDialog";
import { ProfitCalculator } from "@/components/ProfitCalculator";
import { ReputationCard, RateFarmerCard } from "@/components/Reputation";
import { DemandMap } from "@/components/DemandMap";
import { LocationEditor } from "@/components/LocationEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  Sparkles, Loader2, Trash2, Bell, IndianRupee, TrendingUp, Warehouse, Truck, Package, BellPlus, Ticket, MapPinned,
  Users, MessageSquare,
} from "lucide-react";

const CROPS = ["Banana", "Banana - Green", "Coconut", "Rice", "Tomato", "Onion", "Black pepper", "Arecanut(Betelnut/Supari)", "Ragi (Finger Millet)", "Rubber", "Tapioca", "Coffee"];

const DECISION_META = {
  SELL_NOW: { label: "Sell now", icon: TrendingUp, tone: "bg-secondary text-secondary-foreground" },
  STORE: { label: "Store it", icon: Warehouse, tone: "bg-primary text-primary-foreground" },
  TRANSPORT: { label: "Transport", icon: Truck, tone: "bg-accent text-accent-foreground" },
};

export default function Dashboard() {
  const { user, setUser } = useAuth();
  const { t } = useI18n();
  const [form, setForm] = useState({ crop: "Banana", quantity_quintal: 50, harvest_date: new Date().toISOString().slice(0, 10), expected_price: "" });
  const [listings, setListings] = useState([]);
  const [offers, setOffers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [mapData, setMapData] = useState({ demand: [], buyers: [], listings: [], farm: null });
  const [pinMode, setPinMode] = useState(false);
  const [matchListing, setMatchListing] = useState(null);
  const navigate = useNavigate();
  const [watches, setWatches] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [target, setTarget] = useState(2500);
  const [rec, setRec] = useState(null);
  const [recLoading, setRecLoading] = useState(false);
  const [calc, setCalc] = useState(null);
  const [calcForm, setCalcForm] = useState({ price_per_quintal: 2200, distance_km: 100, storage_days: 0, storage_rate: 3.5, transport_rate_per_km: 34 });

  const isBuyer = user?.role === "buyer";

  const load = async () => {
    const reqs = [
      api.get("/alerts"),
      isBuyer ? api.get("/offers/sent") : api.get("/offers/received"),
      api.get("/watches"), api.get("/bookings"), api.get("/map/points"),
    ];
    if (!isBuyer) reqs.push(api.get("/listings/mine"));
    const res = await Promise.allSettled(reqs);
    if (res[0].status === "fulfilled") setAlerts(res[0].value.data);
    if (res[1].status === "fulfilled") setOffers(res[1].value.data);
    if (res[2].status === "fulfilled") setWatches(res[2].value.data);
    if (res[3].status === "fulfilled") setBookings(res[3].value.data);
    if (res[4].status === "fulfilled") setMapData(res[4].value.data);
    if (!isBuyer && res[5]?.status === "fulfilled") setListings(res[5].value.data);
  };

  const savePin = async (lat, lon) => {
    try {
      const { data } = await api.post("/auth/farm-pin", { lat, lon });
      setUser(data);
      setPinMode(false);
      toast.success("Farm pin saved — distances now measured from your farm");
      load();
    } catch {
      toast.error("Could not save farm pin");
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [isBuyer, user?.state]);

  const createListing = async () => {
    try {
      await api.post("/listings", {
        crop: form.crop,
        quantity_quintal: Number(form.quantity_quintal),
        harvest_date: form.harvest_date,
        expected_price: form.expected_price ? Number(form.expected_price) : null,
        district: user.district, state: user.state,
      });
      toast.success("Produce listed for buyers");
      load();
    } catch {
      toast.error("Could not create listing");
    }
  };

  const getRec = async () => {
    setRecLoading(true);
    setRec(null);
    try {
      const { data } = await api.post("/recommend", {
        crop: form.crop, quantity_quintal: Number(form.quantity_quintal),
        harvest_date: form.harvest_date, district: user.district, state: user.state,
      });
      setRec(data);
    } catch {
      toast.error("Recommendation failed");
    } finally {
      setRecLoading(false);
    }
  };

  const runCalc = async () => {
    const { data } = await api.post("/calculator", {
      crop: form.crop, quantity_quintal: Number(form.quantity_quintal),
      price_per_quintal: Number(calcForm.price_per_quintal),
      distance_km: Number(calcForm.distance_km),
      storage_days: Number(calcForm.storage_days),
      storage_rate: Number(calcForm.storage_rate),
      transport_rate_per_km: Number(calcForm.transport_rate_per_km),
    });
    setCalc(data);
  };

  const addWatch = async () => {
    try {
      await api.post("/watches", { crop: form.crop, state: user.state, target_price: Number(target) });
      toast.success(`Alert set for ${form.crop} above ₹${target}`);
      load();
    } catch {
      toast.error("Could not create alert");
    }
  };

  const removeWatch = async (id) => {
    await api.delete(`/watches/${id}`);
    load();
  };

  const cancelBooking = async (id) => {
    await api.delete(`/bookings/${id}`);
    toast.success("Booking cancelled");
    load();
  };

  const removeListing = async (id) => {
    await api.delete(`/listings/${id}`);
    toast.success("Listing removed");
    load();
  };

  const actOffer = async (id, action) => {
    await api.patch(`/offers/${id}`, null, { params: { action } });
    toast.success(`Offer ${action}ed`);
    load();
  };

  const Meta = DECISION_META[rec?.decision] || DECISION_META.SELL_NOW;

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary" data-testid="dashboard-title">
        {isBuyer ? t("buyerDashboard") : t("farmerDashboard")}
      </h1>
      <LocationEditor />

      {!isBuyer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-8">
          <div className="lg:col-span-5 bg-card border border-border rounded-xl p-6" data-testid="harvest-form">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2"><Package className="w-5 h-5 text-accent" /> {t("yourHarvest")}</h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label>{t("crop")}</Label>
                <Select value={form.crop} onValueChange={(v) => setForm({ ...form, crop: v })}>
                  <SelectTrigger className="mt-1.5" data-testid="crop-select"><SelectValue /></SelectTrigger>
                  <SelectContent>{CROPS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("quantity")}</Label>
                  <Input type="number" data-testid="quantity-input" className="mt-1.5" value={form.quantity_quintal}
                    onChange={(e) => setForm({ ...form, quantity_quintal: e.target.value })} />
                </div>
                <div>
                  <Label>{t("harvestDate")}</Label>
                  <Input type="date" data-testid="harvest-date-input" className="mt-1.5" value={form.harvest_date}
                    onChange={(e) => setForm({ ...form, harvest_date: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>{t("expectedPrice")}</Label>
                <Input type="number" data-testid="expected-price-input" className="mt-1.5" value={form.expected_price}
                  onChange={(e) => setForm({ ...form, expected_price: e.target.value })} />
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button onClick={getRec} data-testid="get-recommendation-btn" className="rounded-lg transition-transform hover:-translate-y-[1px]">
                  {recLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
                  {t("askAi")}
                </Button>
                <Button variant="outline" onClick={createListing} data-testid="create-listing-btn" className="rounded-lg">{t("listForBuyers")}</Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-primary/20 bg-gradient-to-br from-[#86B049]/10 to-transparent p-6" data-testid="ai-recommendation-card">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent" /> {t("aiRecommendation")}
            </h2>
            {!rec && !recLoading && <p className="mt-4 text-muted-foreground">{t("aiEmpty")}</p>}
            {recLoading && <p className="mt-4 text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t("analysing")}</p>}
            {rec && (
              <div className="mt-4 rise" data-testid="recommendation-result">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${Meta.tone}`} data-testid="recommendation-decision">
                    <Meta.icon className="w-4 h-4" /> {Meta.label}
                  </span>
                  <span className="text-sm text-muted-foreground">{t("confidence")} {rec.confidence}% · {rec.ai ? "AI" : "rule-based"}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">{rec.headline}</h3>
                <ul className="mt-3 space-y-1.5 text-sm text-foreground/90">
                  {(rec.reasoning || []).map((r, i) => <li key={i} className="flex gap-2"><span className="text-accent">•</span>{r}</li>)}
                </ul>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
                  <Stat label={t("bestPrice")} value={`₹${Math.round(rec.expected_price_per_quintal || 0).toLocaleString("en-IN")}`} />
                  <Stat label={t("netIncome")} value={`₹${Math.round(rec.estimated_net_income || 0).toLocaleString("en-IN")}`} />
                  <Stat label={t("marketLabel")} value={rec.recommended_market || "—"} />
                  <Stat label={t("partner")} value={rec.recommended_partner || "—"} />
                </div>
                <p className="mt-4 text-sm text-muted-foreground">{t("risk")}: {rec.risk}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("prices")}: {rec.price_source} · {rec.price_state || user?.state}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {!isBuyer && (
        <div className="mt-8">
          <ReputationCard farmerId={user?.user_id} />
        </div>
      )}
      {isBuyer && (
        <div className="mt-8">
          <RateFarmerCard onRated={load} />
        </div>
      )}

      {!isBuyer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
          <div className="lg:col-span-5 bg-card border border-border rounded-xl p-6" data-testid="calculator-card">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2"><IndianRupee className="w-5 h-5 text-accent" /> {t("expectedIncome")}</h2>
            <div className="grid grid-cols-2 gap-3 mt-4">
              {[["price_per_quintal", "₹/qtl"], ["distance_km", t("distanceKm")], ["storage_days", t("days")], ["transport_rate_per_km", "₹/km"]].map(([k, l]) => (
                <div key={k}>
                  <Label>{l}</Label>
                  <Input type="number" className="mt-1.5" data-testid={`calc-${k}`} value={calcForm[k]}
                    onChange={(e) => setCalcForm({ ...calcForm, [k]: e.target.value })} />
                </div>
              ))}
            </div>
            <Button onClick={runCalc} variant="outline" className="mt-4 rounded-lg" data-testid="calculate-btn">{t("calculate")}</Button>
            {calc && (
              <div className="mt-5 space-y-2 text-sm" data-testid="calc-result">
                <Row l={t("grossIncome")} v={calc.gross_income} />
                <Row l={t("transport")} v={-calc.transport_cost} />
                <Row l={t("storage")} v={-calc.storage_cost} />
                <Row l={t("commission")} v={-calc.mandi_commission} />
                <Row l={`${t("spoilage")} (${calc.spoilage_pct}%)`} v={-calc.spoilage_loss} />
                <div className="pt-2 border-t border-border flex justify-between font-bold text-base">
                  <span>{t("netIncomeTotal")}</span>
                  <span className="text-primary" data-testid="calc-net">₹{calc.net_income.toLocaleString("en-IN")}</span>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-card border border-border rounded-xl p-6" data-testid="my-listings">
            <h2 className="text-xl font-bold tracking-tight">{t("myListings")} ({listings.length})</h2>
            <div className="mt-4 space-y-3">
              {listings.length === 0 && <p className="text-muted-foreground text-sm">{t("noListings")}</p>}
              {listings.map((l) => (
                <div key={l.listing_id} className="flex flex-wrap items-center justify-between gap-2 border border-border rounded-lg p-4" data-testid={`listing-${l.listing_id}`}>
                  <div>
                    <p className="font-semibold">{l.crop} · {l.quantity_quintal} qtl</p>
                    <p className="text-sm text-muted-foreground">{l.harvest_date} · {l.status}
                      {l.expected_price ? ` · ₹${l.expected_price}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" className="rounded-lg" onClick={() => setMatchListing(l)}
                      data-testid={`find-buyer-${l.listing_id}`}>
                      <Users className="w-4 h-4 mr-2" /> Find another buyer
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => removeListing(l.listing_id)} data-testid={`delete-listing-${l.listing_id}`}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-card border border-border rounded-xl p-6" data-testid="offers-card">
            <h2 className="text-xl font-bold tracking-tight">{isBuyer ? t("offersSent") : t("offersReceived")} ({offers.length})</h2>
            <div className="mt-4 space-y-3">
              {offers.length === 0 && <p className="text-muted-foreground text-sm">{t("nothingYet")}</p>}
              {offers.map((o) => (
                <div key={o.offer_id} className="border border-border rounded-lg p-4 flex flex-wrap gap-3 items-center justify-between" data-testid={`offer-${o.offer_id}`}>
                  <div>
                    <p className="font-semibold">{o.crop} · ₹{o.price_per_quintal}/qtl × {o.quantity_quintal} qtl</p>
                    <p className="text-sm text-muted-foreground">{isBuyer ? o.status : `${o.buyer_name} · ${o.status}`}</p>
                    {o.message && <p className="text-sm text-muted-foreground mt-1">“{o.message}”</p>}
                  </div>
                  {!isBuyer && o.status === "pending" && (
                    <div className="flex gap-2">
                      <Button size="sm" className="rounded-lg" onClick={() => actOffer(o.offer_id, "accept")} data-testid={`accept-${o.offer_id}`}>{t("accept")}</Button>
                      <Button size="sm" variant="outline" className="rounded-lg" onClick={() => actOffer(o.offer_id, "reject")} data-testid={`reject-${o.offer_id}`}>{t("reject")}</Button>
                    </div>
                  )}
                  <Button size="sm" variant="ghost" className="rounded-lg" data-testid={`chat-offer-${o.offer_id}`}
                    onClick={() => navigate("/messages", { state: { peer: { user_id: isBuyer ? o.farmer_id : o.buyer_id, name: isBuyer ? o.crop + " farmer" : o.buyer_name } } })}>
                    <MessageSquare className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6" data-testid="demand-map-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight">{t("demandMap")}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {user?.state} · <span className="text-secondary font-medium">demand</span> ·{" "}
                  <span className="text-accent font-medium">farmer listings</span> ·{" "}
                  <span className="text-[#3D5A80] font-medium">buyers</span>
                </p>
              </div>
              <Button variant={pinMode ? "default" : "outline"} size="sm" className="rounded-lg"
                data-testid="drop-pin-btn" onClick={() => setPinMode(!pinMode)}>
                <MapPinned className="w-4 h-4 mr-2" />
                {pinMode ? "Tap the map…" : (user?.farm_lat ? (isBuyer ? "Move my pin" : "Move farm pin") : (isBuyer ? "Drop my pin" : "Drop farm pin"))}
              </Button>
            </div>
            <div className="mt-4">
              <DemandMap demand={mapData.demand} buyers={mapData.buyers} listings={mapData.listings}
                farm={mapData.farm} pinMode={pinMode} onPin={savePin} />
            </div>
            {user?.farm_lat && (
              <p className="mt-2 text-xs text-muted-foreground" data-testid="farm-pin-coords">
                Farm pin: {user.farm_lat.toFixed(4)}, {user.farm_lon.toFixed(4)} — distances are measured from here.
              </p>
            )}
          </div>

          <div className="bg-card border border-border rounded-xl p-6" data-testid="bookings-card">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2"><Ticket className="w-5 h-5 text-accent" /> {t("bookings")} ({bookings.length})</h2>
            <div className="mt-4 space-y-3">
              {bookings.length === 0 && <p className="text-muted-foreground text-sm">{t("noBookings")}</p>}
              {bookings.map((b) => (
                <div key={b.booking_id} className="border border-border rounded-lg p-4 flex flex-wrap items-center justify-between gap-3" data-testid={`booking-${b.booking_id}`}>
                  <div>
                    <p className="font-semibold">{b.partner_name} · {b.kind}</p>
                    <p className="text-sm text-muted-foreground">
                      {t("bookingCode")} {b.code} · {b.crop} · {b.quantity_quintal} qtl · ₹{b.estimated_cost.toLocaleString("en-IN")}
                      <span className={`ml-2 text-xs px-2 py-0.5 rounded-full font-semibold ${
                        b.status === "BOOKED" ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground"}`}
                        data-testid={`booking-status-${b.booking_id}`}>{b.status}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{b.partner_phone}</p>
                  </div>
                  {b.status === "BOOKED" && (
                    <Button size="sm" variant="outline" className="rounded-lg" onClick={() => cancelBooking(b.booking_id)} data-testid={`cancel-booking-${b.booking_id}`}>{t("cancel")}</Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-card border border-border rounded-xl p-6" data-testid="alerts-card">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2"><Bell className="w-5 h-5 text-secondary" /> {t("alerts")}</h2>
            <div className="mt-4 space-y-3 max-h-72 overflow-y-auto">
              {alerts.length === 0 && <p className="text-muted-foreground text-sm">{t("noAlerts")}</p>}
              {alerts.map((a) => (
                <div key={a.alert_id} className="border-l-2 border-secondary pl-3" data-testid={`alert-${a.alert_id}`}>
                  <p className="font-medium text-sm">{a.title}</p>
                  <p className="text-sm text-muted-foreground">{a.body}</p>
                </div>
              ))}
            </div>
          </div>

          {!isBuyer && (
            <div className="bg-card border border-border rounded-xl p-6" data-testid="watch-card">
              <h2 className="text-xl font-bold tracking-tight flex items-center gap-2"><BellPlus className="w-5 h-5 text-accent" /> {t("priceWatch")}</h2>
              <div className="mt-4">
                <Label>{t("targetPrice")}</Label>
                <div className="flex gap-2 mt-1.5">
                  <Input type="number" value={target} data-testid="watch-target-input" onChange={(e) => setTarget(e.target.value)} />
                  <Button onClick={addWatch} className="rounded-lg shrink-0" data-testid="add-watch-btn">{t("addWatch")}</Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">{form.crop} · {user?.state} · checked against live AGMARKNET prices every 30 min</p>
              </div>
              <div className="mt-4 space-y-2">
                {watches.length === 0 && <p className="text-muted-foreground text-sm">{t("noWatches")}</p>}
                {watches.map((w) => (
                  <div key={w.watch_id} className="flex items-center justify-between text-sm border border-border rounded-lg px-3 py-2" data-testid={`watch-${w.watch_id}`}>
                    <span>{w.crop} · {w.state} · ≥ ₹{w.target_price}
                      {w.last_price ? <span className="text-muted-foreground"> (now ₹{Math.round(w.last_price)})</span> : null}</span>
                    <Button variant="ghost" size="icon" onClick={() => removeWatch(w.watch_id)} data-testid={`delete-watch-${w.watch_id}`}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-card border border-border rounded-xl p-6" data-testid="demand-card">
            <h2 className="text-xl font-bold tracking-tight">{t("nearbyDemand")}</h2>
            <div className="mt-4 space-y-3">
              {mapData.demand.map((d) => (
                <div key={d.id} className="flex items-center justify-between text-sm" data-testid={`demand-${d.id}`}>
                  <div>
                    <p className="font-medium">{d.crop} · {d.city}</p>
                    <p className="text-muted-foreground">{d.demand_quintal.toLocaleString("en-IN")} qtl · {d.distance_km} km</p>
                  </div>
                  <span className="font-semibold text-primary">₹{d.offer_price}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {!isBuyer && <div className="mt-4"><ProfitCalculator /></div>}
      <MatchDialog listing={matchListing} onClose={() => setMatchListing(null)} />
    </Shell>
  );
}

const Stat = ({ label, value }) => (
  <div>
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-base font-semibold mt-0.5 break-words line-clamp-3" title={String(value)}>{value}</p>
  </div>
);

const Row = ({ l, v }) => (
  <div className="flex justify-between">
    <span className="text-muted-foreground">{l}</span>
    <span>{v < 0 ? "−" : ""}₹{Math.abs(v).toLocaleString("en-IN")}</span>
  </div>
);
