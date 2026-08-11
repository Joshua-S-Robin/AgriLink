import { useEffect, useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { IndianRupee, Trash2 } from "lucide-react";

const COSTS = [
  ["seeds", "Seeds"], ["fertilizer", "Fertilizer"], ["pesticide", "Pesticide"], ["labour", "Labour"],
  ["electricity", "Electricity"], ["irrigation", "Irrigation"], ["transport", "Transport"],
  ["commission", "Commission"], ["storage", "Storage"],
];

const EMPTY = {
  crop: "", season: "", revenue: "", seeds: "", fertilizer: "", pesticide: "", labour: "",
  electricity: "", irrigation: "", transport: "", commission: "", storage: "",
};

export const ProfitCalculator = () => {
  const [form, setForm] = useState(EMPTY);
  const [records, setRecords] = useState([]);

  const load = () => api.get("/profit").then((r) => setRecords(r.data));
  useEffect(() => { load(); }, []);

  const num = (v) => Number(v) || 0;
  const totalCosts = COSTS.reduce((s, [k]) => s + num(form[k]), 0);
  const profit = num(form.revenue) - totalCosts;

  const save = async () => {
    if (!form.crop.trim()) return toast.error("Enter the crop");
    const payload = { crop: form.crop, season: form.season, revenue: num(form.revenue) };
    COSTS.forEach(([k]) => { payload[k] = num(form[k]); });
    try {
      await api.post("/profit", payload);
      toast.success("Profit record saved");
      setForm(EMPTY);
      load();
    } catch {
      toast.error("Could not save record");
    }
  };

  const remove = async (id) => { await api.delete(`/profit/${id}`); load(); };

  return (
    <div className="bg-card border border-border rounded-xl p-6" data-testid="actual-profit-card">
      <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
        <IndianRupee className="w-5 h-5 text-accent" /> Actual profit
      </h2>
      <p className="text-sm text-muted-foreground mt-1">
        Revenue − seeds − fertilizer − pesticide − labour − electricity − irrigation − transport − commission − storage
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
        <div>
          <Label>Crop</Label>
          <Input className="mt-1.5" data-testid="profit-crop-input" value={form.crop}
            onChange={(e) => setForm({ ...form, crop: e.target.value })} />
        </div>
        <div>
          <Label>Season</Label>
          <Input className="mt-1.5" data-testid="profit-season-input" value={form.season}
            onChange={(e) => setForm({ ...form, season: e.target.value })} placeholder="e.g. Kharif 2026" />
        </div>
        <div>
          <Label>Revenue ₹</Label>
          <Input type="number" className="mt-1.5" data-testid="profit-revenue-input" value={form.revenue}
            onChange={(e) => setForm({ ...form, revenue: e.target.value })} />
        </div>
        {COSTS.map(([k, l]) => (
          <div key={k}>
            <Label>{l} ₹</Label>
            <Input type="number" className="mt-1.5" data-testid={`profit-${k}-input`} value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Total costs</p>
          <p className="text-base font-semibold">₹{totalCosts.toLocaleString("en-IN")}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Actual profit</p>
          <p className={`text-2xl font-bold ${profit >= 0 ? "text-primary" : "text-destructive"}`} data-testid="actual-profit-value">
            ₹{profit.toLocaleString("en-IN")}
          </p>
        </div>
        <Button onClick={save} className="rounded-lg" data-testid="save-profit-btn">Save record</Button>
      </div>

      {records.length > 0 && (
        <div className="mt-5 space-y-2" data-testid="profit-records">
          {records.map((r) => (
            <div key={r.profit_id} className="flex items-center justify-between text-sm border border-border rounded-lg px-3 py-2"
              data-testid={`profit-record-${r.profit_id}`}>
              <span>
                {r.crop}{r.season ? ` · ${r.season}` : ""} · revenue ₹{r.revenue.toLocaleString("en-IN")} · costs ₹{r.total_costs.toLocaleString("en-IN")}
              </span>
              <span className="flex items-center gap-2">
                <span className={`font-semibold ${r.actual_profit >= 0 ? "text-primary" : "text-destructive"}`}>
                  ₹{r.actual_profit.toLocaleString("en-IN")}
                </span>
                <Button variant="ghost" size="icon" onClick={() => remove(r.profit_id)} data-testid={`delete-profit-${r.profit_id}`}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
