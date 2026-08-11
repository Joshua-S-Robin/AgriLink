import { useEffect, useState } from "react";
import { api } from "@/api";
import { useI18n } from "@/i18n";
import { useAuth } from "@/AuthContext";
import { STATES, DISTRICTS } from "@/components/LocationEditor";
import { Shell } from "@/components/Shell";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { Loader2, AlertTriangle } from "lucide-react";

const SIGNAL_TONE = {
  high: "bg-destructive text-destructive-foreground",
  moderate: "bg-secondary text-secondary-foreground",
  low: "bg-accent text-accent-foreground",
};

export default function Market() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [commodities, setCommodities] = useState([]);
  const [crop, setCrop] = useState("Banana");
  const [state, setState] = useState(STATES.includes(user?.state) ? user.state : "Kerala");
  const [district, setDistrict] = useState(user?.district || "all");
  const [rows, setRows] = useState([]);
  const [districtCount, setDistrictCount] = useState(0);
  const [source, setSource] = useState("");
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/market/commodities").then((r) => setCommodities(r.data.commodities));
  }, []);

  useEffect(() => {
    setLoading(true);
    setInsights(null);
    api.get("/market/prices", { params: { commodity: crop, state, limit: 50, district: district === "all" ? undefined : district } })
      .then((r) => { setRows(r.data.records); setSource(r.data.source); setDistrictCount(r.data.district_count || 0); })
      .catch(() => { setRows([]); setSource("unavailable"); setDistrictCount(0); })
      .finally(() => setLoading(false));
    api.get("/market/insights", { params: { commodity: crop, state } })
      .then((r) => setInsights(r.data))
      .catch(() => setInsights(null));
  }, [crop, state, district]);

  const chart = rows.slice(0, 8).map((r) => ({ name: r.market?.slice(0, 12) || "—", price: r.modal_price }));

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">{t("mandiPrices")}</h1>
      <p className="mt-2 text-muted-foreground">{t("source")}: {source || "…"} · {t("perQuintal")}</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mt-6">
        <div>
          <Label>{t("crop")}</Label>
          <Select value={crop} onValueChange={setCrop}>
            <SelectTrigger className="mt-1.5" data-testid="market-crop-select"><SelectValue /></SelectTrigger>
            <SelectContent>{commodities.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>{t("state")}</Label>
          <Select value={state} onValueChange={(s) => { setState(s); setDistrict("all"); }}>
            <SelectTrigger className="mt-1.5" data-testid="market-state-select"><SelectValue /></SelectTrigger>
            <SelectContent>{STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>District</Label>
          <Select value={district} onValueChange={setDistrict}>
            <SelectTrigger className="mt-1.5" data-testid="market-district-select"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all" data-testid="district-all">All districts</SelectItem>
              {(DISTRICTS[state] || []).map((d) => <SelectItem key={d} value={d} data-testid={`district-${d}`}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      {district !== "all" && (
        <p className="mt-3 text-sm text-muted-foreground" data-testid="district-summary">
          {districtCount > 0
            ? `${districtCount} mandi record(s) in ${district} shown first, then the rest of ${state}.`
            : `No ${crop} records reported in ${district} today — showing the rest of ${state}.`}
        </p>
      )}

      {insights && (
        <div className="bg-card border border-border rounded-xl p-5 sm:p-6 mt-8" data-testid="insights-card">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight">{t("insights")}</h2>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold inline-flex items-center gap-1 ${SIGNAL_TONE[insights.anomaly_signal]}`}
              data-testid="anomaly-signal">
              <AlertTriangle className="w-3.5 h-3.5" /> {t("signal")}: {insights.anomaly_signal}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 text-sm">
            <div><p className="text-muted-foreground text-xs">{t("marketsCovered")}</p><p className="font-semibold mt-0.5">{insights.markets_covered}</p></div>
            <div><p className="text-muted-foreground text-xs">{t("spread")}</p><p className="font-semibold mt-0.5" data-testid="spread-pct">{insights.spread_pct}%</p></div>
            <div><p className="text-muted-foreground text-xs">{t("intraSpread")}</p><p className="font-semibold mt-0.5">{insights.intra_market_spread_pct}%</p></div>
            <div><p className="text-muted-foreground text-xs">{t("bestPrice")}</p><p className="font-semibold mt-0.5">₹{insights.best.modal_price.toLocaleString("en-IN")}</p></div>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{insights.note}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {insights.best.market} (₹{insights.best.modal_price}) vs {insights.worst.market} (₹{insights.worst.modal_price})
          </p>
        </div>
      )}

      {loading ? (
        <div className="mt-10 flex items-center gap-2 text-muted-foreground" data-testid="market-loading">
          <Loader2 className="w-4 h-4 animate-spin" /> {t("fetching")}
        </div>
      ) : (
        <>
          <div className="bg-card border border-border rounded-xl p-4 sm:p-6 mt-4" data-testid="market-chart">
            <h2 className="text-xl font-bold tracking-tight">{t("topMarkets")} {crop}</h2>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(45 21% 82%)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={54} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => `₹${v}`} />
                  <Bar dataKey="price" fill="hsl(158 44% 25%)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8" data-testid="market-list">
            {rows.map((r, i) => (
              <div key={`${r.market}-${i}`} className="bg-card border border-border rounded-xl p-5" data-testid={`market-row-${i}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold line-clamp-2" title={r.market}>{r.market || "—"}</h3>
                    <p className="text-sm text-muted-foreground">{r.district}, {r.state}</p>
                  </div>
                  {district !== "all" && r.district?.toLowerCase() === district.toLowerCase()
                    ? <span className="text-xs px-2 py-1 rounded-full bg-primary text-primary-foreground shrink-0">My district</span>
                    : i === 0 && <span className="text-xs px-2 py-1 rounded-full bg-accent text-accent-foreground shrink-0">{t("best")}</span>}
                </div>
                <p className="mt-4 text-2xl font-bold text-primary">₹{r.modal_price.toLocaleString("en-IN")}</p>
                <p className="text-sm text-muted-foreground">{t("range")} ₹{r.min_price} – ₹{r.max_price} · {r.variety || r.commodity}</p>
              </div>
            ))}
            {rows.length === 0 && <p className="text-muted-foreground">No price records found.</p>}
          </div>
        </>
      )}
    </Shell>
  );
}
