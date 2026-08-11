import { useEffect, useState } from "react";
import { api } from "@/api";
import { Shell } from "@/components/Shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Truck, Warehouse, Snowflake, MapPin, Phone } from "lucide-react";

export default function Logistics() {
  const [qty, setQty] = useState(30);
  const [distance, setDistance] = useState(120);
  const [transport, setTransport] = useState([]);
  const [storage, setStorage] = useState([]);

  useEffect(() => {
    const load = async () => {
      const [t, s] = await Promise.all([
        api.get("/transport", { params: { quantity_quintal: qty, distance_km: distance } }),
        api.get("/storage", { params: { quantity_quintal: qty } }),
      ]);
      setTransport(t.data.records);
      setStorage(s.data.records);
    };
    load();
  }, [qty, distance]);

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">Transport & Storage</h1>
      <p className="mt-2 text-muted-foreground">Matched to your quantity and distance.</p>

      <div className="grid grid-cols-2 gap-4 max-w-md mt-6">
        <div>
          <Label>Quantity (quintal)</Label>
          <Input type="number" value={qty} data-testid="logi-qty" onChange={(e) => setQty(Number(e.target.value) || 0)} className="mt-1.5" />
        </div>
        <div>
          <Label>Distance (km)</Label>
          <Input type="number" value={distance} data-testid="logi-distance" onChange={(e) => setDistance(Number(e.target.value) || 0)} className="mt-1.5" />
        </div>
      </div>

      <h2 className="text-xl md:text-2xl font-bold tracking-tight mt-10 flex items-center gap-2">
        <Truck className="w-5 h-5 text-accent" /> Available transport ({transport.length})
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4" data-testid="transport-list">
        {transport.map((t) => (
          <div key={t.id} className="bg-card border border-border rounded-xl p-5" data-testid={`transport-${t.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold">{t.name}</h3>
                <p className="text-sm text-muted-foreground">{t.vehicle}</p>
              </div>
              {t.refrigerated && <Snowflake className="w-4 h-4 text-chart-5" />}
            </div>
            <p className="mt-3 text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {t.base_district}, {t.state}
            </p>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Est. cost · {t.trips} trip(s)</p>
                <p className="text-xl font-bold text-primary">₹{t.estimated_cost.toLocaleString("en-IN")}</p>
              </div>
              <p className="text-sm text-muted-foreground">₹{t.rate_per_km}/km</p>
            </div>
            <p className="mt-3 text-sm flex items-center gap-1 text-muted-foreground"><Phone className="w-3.5 h-3.5" /> {t.phone}</p>
          </div>
        ))}
      </div>

      <h2 className="text-xl md:text-2xl font-bold tracking-tight mt-12 flex items-center gap-2">
        <Warehouse className="w-5 h-5 text-accent" /> Storage with free capacity ({storage.length})
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4" data-testid="storage-list">
        {storage.map((s) => (
          <div key={s.id} className="bg-card border border-border rounded-xl p-5" data-testid={`storage-${s.id}`}>
            <h3 className="text-lg font-semibold">{s.name}</h3>
            <p className="text-sm text-muted-foreground">{s.type} · {s.temp_range}</p>
            <p className="mt-2 text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {s.district}, {s.state} · {s.distance_km} km
            </p>
            <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-accent" style={{ width: `${100 - (s.available_capacity_quintal / s.total_capacity_quintal) * 100}%` }} />
            </div>
            <p className="mt-2 text-sm">
              <span className="font-semibold">{s.available_capacity_quintal.toLocaleString("en-IN")}</span>
              <span className="text-muted-foreground"> / {s.total_capacity_quintal.toLocaleString("en-IN")} quintal free</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">₹{s.rate_per_quintal_per_day}/quintal/day · {s.phone}</p>
          </div>
        ))}
      </div>
    </Shell>
  );
}
