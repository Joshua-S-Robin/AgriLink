import { useEffect, useState } from "react";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  Sparkles, Loader2, Trash2, Bell, MapPin, IndianRupee, TrendingUp, Warehouse, Truck, Package,
} from "lucide-react";

const CROPS = ["Onion", "Tomato", "Potato", "Wheat", "Soyabean", "Banana", "Rice", "Maize", "Grapes", "Cabbage", "Chilli", "Apple"];

const DECISION_META = {
  SELL_NOW: { label: "Sell now", icon: TrendingUp, tone: "bg-secondary text-secondary-foreground" },
  STORE: { label: "Store it", icon: Warehouse, tone: "bg-primary text-primary-foreground" },
  TRANSPORT: { label: "Transport", icon: Truck, tone: "bg-accent text-accent-foreground" },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [form, setForm] = useState({ crop: "Onion", quantity_quintal: 50, harvest_date: new Date().toISOString().slice(0, 10), expected_price: "" });
  const [listings, setListings] = useState([]);
  const [offers, setOffers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [demand, setDemand] = useState([]);
  const [rec, setRec] = useState(null);
  const [recLoading, setRecLoading] = useState(false);
  const [calc, setCalc] = useState(null);
  const [calcForm, setCalcForm] = useState({ price_per_quintal: 2200, distance_km: 100, storage_days: 0, storage_rate: 3.5, transport_rate_per_km: 34 });

  const isBuyer = user?.role === "buyer";

  const load = async () => {
    const reqs = [api.get("/alerts"), api.get("/demand")];
    reqs.push(isBuyer ? api.get("/offers/sent") : api.get("/offers/received"));
    if (!isBuyer) reqs.push(api.get("/listings/mine"));
    const res = await Promise.allSettled(reqs);
    if (res[0].status === "fulfilled") setAlerts(res[0].value.data);
    if (res[1].status === "fulfilled") setDemand(res[1].value.data.records);
    if (res[2].status === "fulfilled") setOffers(res[2].value.data);
    if (!isBuyer && res[3]?.status === "fulfilled") setListings(res[3].value.data);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [isBuyer]);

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
        {isBuyer ? "Buyer dashboard" : "Farmer dashboard"}
      </h1>
      <p className="mt-2 text-muted-foreground flex items-center gap-1">
        <MapPin className="w-4 h-4" /> {user?.district}, {user?.state}
      </p>

      {!isBuyer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-8">
          <div className="lg:col-span-5 bg-card border border-border rounded-xl p-6" data-testid="harvest-form">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2"><Package className="w-5 h-5 text-accent" /> Your harvest</h2>
            <div className="mt-4 space-y-4">
              <div>
                <Label>Crop</Label>
                <Select value={form.crop} onValueChange={(v) => setForm({ ...form, crop: v })}>
                  <SelectTrigger className="mt-1.5" data-testid="crop-select"><SelectValue /></SelectTrigger>
                  <SelectContent>{CROPS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Quantity (quintal)</Label>
                  <Input type="number" data-testid="quantity-input" className="mt-1.5" value={form.quantity_quintal}
                    onChange={(e) => setForm({ ...form, quantity_quintal: e.target.value })} />
                </div>
                <div>
                  <Label>Harvest date</Label>
                  <Input type="date" data-testid="harvest-date-input" className="mt-1.5" value={form.harvest_date}
                    onChange={(e) => setForm({ ...form, harvest_date: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Expected price ₹/quintal (optional)</Label>
                <Input type="number" data-testid="expected-price-input" className="mt-1.5" value={form.expected_price}
                  onChange={(e) => setForm({ ...form, expected_price: e.target.value })} />
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button onClick={getRec} data-testid="get-recommendation-btn" className="rounded-lg transition-transform hover:-translate-y-[1px]">
                  {recLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
                  Sell, store or move?
                </Button>
                <Button variant="outline" onClick={createListing} data-testid="create-listing-btn" className="rounded-lg">List for buyers</Button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-primary/20 bg-gradient-to-br from-[#86B049]/10 to-transparent p-6" data-testid="ai-recommendation-card">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent" /> AI recommendation
            </h2>
            {!rec && !recLoading && <p className="mt-4 text-muted-foreground">Enter your harvest details and tap “Sell, store or move?”.</p>}
            {recLoading && <p className="mt-4 text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Analysing mandi prices, perishability and logistics…</p>}
            {rec && (
              <div className="mt-4 rise" data-testid="recommendation-result">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${Meta.tone}`} data-testid="recommendation-decision">
                    <Meta.icon className="w-4 h-4" /> {Meta.label}
                  </span>
                  <span className="text-sm text-muted-foreground">Confidence {rec.confidence}% · {rec.ai ? "AI" : "rule-based"}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">{rec.headline}</h3>
                <ul className="mt-3 space-y-1.5 text-sm text-foreground/90">
                  {(rec.reasoning || []).map((r, i) => <li key={i} className="flex gap-2"><span className="text-accent">•</span>{r}</li>)}
                </ul>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
                  <Stat label="Best price" value={`₹${Math.round(rec.expected_price_per_quintal || 0).toLocaleString("en-IN")}`} />
                  <Stat label="Est. net income" value={`₹${Math.round(rec.estimated_net_income || 0).toLocaleString("en-IN")}`} />
                  <Stat label="Market" value={rec.recommended_market || "—"} />
                  <Stat label="Partner" value={rec.recommended_partner || "—"} />
                </div>
                <p className="mt-4 text-sm text-muted-foreground">Risk: {rec.risk}</p>
                <p className="mt-1 text-xs text-muted-foreground">Prices: {rec.price_source}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {!isBuyer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
          <div className="lg:col-span-5 bg-card border border-border rounded-xl p-6" data-testid="calculator-card">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2"><IndianRupee className="w-5 h-5 text-accent" /> Expected income</h2>
            <div className="grid grid-cols-2 gap-3 mt-4">
              {[["price_per_quintal", "Price ₹/qtl"], ["distance_km", "Distance km"], ["storage_days", "Storage days"], ["transport_rate_per_km", "₹/km"]].map(([k, l]) => (
                <div key={k}>
                  <Label>{l}</Label>
                  <Input type="number" className="mt-1.5" data-testid={`calc-${k}`} value={calcForm[k]}
                    onChange={(e) => setCalcForm({ ...calcForm, [k]: e.target.value })} />
                </div>
              ))}
            </div>
            <Button onClick={runCalc} variant="outline" className="mt-4 rounded-lg" data-testid="calculate-btn">Calculate</Button>
            {calc && (
              <div className="mt-5 space-y-2 text-sm" data-testid="calc-result">
                <Row l="Gross income" v={calc.gross_income} />
                <Row l="Transport" v={-calc.transport_cost} />
                <Row l="Storage" v={-calc.storage_cost} />
                <Row l="Mandi commission" v={-calc.mandi_commission} />
                <Row l={`Spoilage (${calc.spoilage_pct}%)`} v={-calc.spoilage_loss} />
                <div className="pt-2 border-t border-border flex justify-between font-bold text-base">
                  <span>Net income</span>
                  <span className="text-primary" data-testid="calc-net">₹{calc.net_income.toLocaleString("en-IN")}</span>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-card border border-border rounded-xl p-6" data-testid="my-listings">
            <h2 className="text-xl font-bold tracking-tight">My listings ({listings.length})</h2>
            <div className="mt-4 space-y-3">
              {listings.length === 0 && <p className="text-muted-foreground text-sm">No listings yet.</p>}
              {listings.map((l) => (
                <div key={l.listing_id} className="flex items-center justify-between border border-border rounded-lg p-4" data-testid={`listing-${l.listing_id}`}>
                  <div>
                    <p className="font-semibold">{l.crop} · {l.quantity_quintal} qtl</p>
                    <p className="text-sm text-muted-foreground">Harvest {l.harvest_date} · {l.status}
                      {l.expected_price ? ` · ask ₹${l.expected_price}` : ""}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removeListing(l.listing_id)} data-testid={`delete-listing-${l.listing_id}`}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7 bg-card border border-border rounded-xl p-6" data-testid="offers-card">
          <h2 className="text-xl font-bold tracking-tight">{isBuyer ? "Offers I sent" : "Buyer offers received"} ({offers.length})</h2>
          <div className="mt-4 space-y-3">
            {offers.length === 0 && <p className="text-muted-foreground text-sm">Nothing here yet.</p>}
            {offers.map((o) => (
              <div key={o.offer_id} className="border border-border rounded-lg p-4 flex flex-wrap gap-3 items-center justify-between" data-testid={`offer-${o.offer_id}`}>
                <div>
                  <p className="font-semibold">{o.crop} · ₹{o.price_per_quintal}/qtl × {o.quantity_quintal} qtl</p>
                  <p className="text-sm text-muted-foreground">{isBuyer ? `Status: ${o.status}` : `From ${o.buyer_name} · ${o.status}`}</p>
                  {o.message && <p className="text-sm text-muted-foreground mt-1">“{o.message}”</p>}
                </div>
                {!isBuyer && o.status === "pending" && (
                  <div className="flex gap-2">
                    <Button size="sm" className="rounded-lg" onClick={() => actOffer(o.offer_id, "accept")} data-testid={`accept-${o.offer_id}`}>Accept</Button>
                    <Button size="sm" variant="outline" className="rounded-lg" onClick={() => actOffer(o.offer_id, "reject")} data-testid={`reject-${o.offer_id}`}>Reject</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-card border border-border rounded-xl p-6" data-testid="alerts-card">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2"><Bell className="w-5 h-5 text-secondary" /> Alerts</h2>
            <div className="mt-4 space-y-3">
              {alerts.length === 0 && <p className="text-muted-foreground text-sm">No alerts yet.</p>}
              {alerts.map((a) => (
                <div key={a.alert_id} className="border-l-2 border-secondary pl-3" data-testid={`alert-${a.alert_id}`}>
                  <p className="font-medium text-sm">{a.title}</p>
                  <p className="text-sm text-muted-foreground">{a.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6" data-testid="demand-card">
            <h2 className="text-xl font-bold tracking-tight">Nearby demand</h2>
            <div className="mt-4 space-y-3">
              {demand.map((d) => (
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
