import { useEffect, useState } from "react";
import { api } from "@/api";
import { Shell } from "@/components/Shell";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { Loader2 } from "lucide-react";

const STATES = ["Maharashtra", "Madhya Pradesh", "Punjab", "Karnataka", "Gujarat", "Uttar Pradesh", "Telangana", "Rajasthan"];

export default function Market() {
  const [commodities, setCommodities] = useState([]);
  const [crop, setCrop] = useState("Onion");
  const [state, setState] = useState("Maharashtra");
  const [rows, setRows] = useState([]);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/market/commodities").then((r) => setCommodities(r.data.commodities));
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get("/market/prices", { params: { commodity: crop, state, limit: 50 } })
      .then((r) => { setRows(r.data.records); setSource(r.data.source); })
      .catch(() => { setRows([]); setSource("unavailable"); })
      .finally(() => setLoading(false));
  }, [crop, state]);

  const chart = rows.slice(0, 8).map((r) => ({ name: r.market?.slice(0, 12) || "—", price: r.modal_price }));

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">Mandi Prices</h1>
      <p className="mt-2 text-muted-foreground">Source: {source || "…"} · ₹ per quintal</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mt-6">
        <div>
          <Label>Crop</Label>
          <Select value={crop} onValueChange={setCrop}>
            <SelectTrigger className="mt-1.5" data-testid="market-crop-select"><SelectValue /></SelectTrigger>
            <SelectContent>{commodities.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>State</Label>
          <Select value={state} onValueChange={setState}>
            <SelectTrigger className="mt-1.5" data-testid="market-state-select"><SelectValue /></SelectTrigger>
            <SelectContent>{STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="mt-10 flex items-center gap-2 text-muted-foreground" data-testid="market-loading">
          <Loader2 className="w-4 h-4 animate-spin" /> Fetching live prices…
        </div>
      ) : (
        <>
          <div className="bg-card border border-border rounded-xl p-4 sm:p-6 mt-8" data-testid="market-chart">
            <h2 className="text-xl font-bold tracking-tight">Top markets for {crop}</h2>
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
                  {i === 0 && <span className="text-xs px-2 py-1 rounded-full bg-accent text-accent-foreground">Best</span>}
                </div>
                <p className="mt-4 text-2xl font-bold text-primary">₹{r.modal_price.toLocaleString("en-IN")}</p>
                <p className="text-sm text-muted-foreground">Range ₹{r.min_price} – ₹{r.max_price} · {r.variety || r.commodity}</p>
              </div>
            ))}
            {rows.length === 0 && <p className="text-muted-foreground">No price records found.</p>}
          </div>
        </>
      )}
    </Shell>
  );
}
