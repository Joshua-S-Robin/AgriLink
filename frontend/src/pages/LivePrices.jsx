import { useEffect, useState } from "react";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Shell } from "@/components/Shell";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { STATES } from "@/components/LocationEditor";
import { Loader2, RefreshCw } from "lucide-react";

export default function LivePrices() {
  const { user } = useAuth();
  const [state, setState] = useState(STATES.includes(user?.state) ? user.state : "Kerala");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = (st) => {
    setLoading(true);
    api.get("/prices/live", { params: { state: st } })
      .then((r) => setRows(r.data.records))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(state); }, [state]);

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">Live Crop Prices</h1>
      <p className="mt-2 text-muted-foreground">Same published rate for every AgriLink user in a state.</p>

      <div className="max-w-xs mt-6">
        <Label>State</Label>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger className="mt-1.5" data-testid="live-state-select"><SelectValue /></SelectTrigger>
          <SelectContent>{STATES.map((s) => <SelectItem key={s} value={s} data-testid={`live-state-${s}`}>{s}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="mt-8 flex items-center gap-2 text-muted-foreground" data-testid="live-loading">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading prices…
        </p>
      ) : (
        <div className="mt-8 bg-card border border-border rounded-xl overflow-hidden" data-testid="live-price-table">
          <div className="hidden sm:grid grid-cols-5 gap-4 px-5 py-3 bg-muted/60 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <span>Crop</span><span>State</span><span>Price</span><span>Unit</span><span>Last updated</span>
          </div>
          {rows.map((r) => (
            <div key={r.key} className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-4 px-5 py-4 border-t border-border text-sm items-center"
              data-testid={`live-row-${r.crop.replace(/\s+/g, "-")}`}>
              <span className="font-semibold">{r.crop}</span>
              <span className="text-muted-foreground">{r.state}</span>
              <span className="text-lg font-bold text-primary" data-testid={`live-price-${r.crop.replace(/\s+/g, "-")}`}>
                ₹{r.price.toLocaleString("en-IN")}
              </span>
              <span className="text-muted-foreground">{r.unit}</span>
              <span className="text-muted-foreground text-xs flex items-center gap-1">
                <RefreshCw className="w-3 h-3" />
                {new Date(r.updated_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          ))}
        </div>
      )}
    </Shell>
  );
}
