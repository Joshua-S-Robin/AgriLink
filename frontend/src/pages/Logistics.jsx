import { useEffect, useState } from "react";
import { api } from "@/api";
import { useI18n } from "@/i18n";
import { Shell } from "@/components/Shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Truck, Warehouse, Snowflake, MapPin, Phone, CheckCircle2 } from "lucide-react";

const CROPS = ["Banana", "Coconut", "Rice", "Tomato", "Onion", "Black pepper", "Arecanut(Betelnut/Supari)", "Ragi (Finger Millet)", "Rubber", "Tapioca"];

export default function Logistics() {
  const { t } = useI18n();
  const [qty, setQty] = useState(30);
  const [distance, setDistance] = useState(120);
  const [transport, setTransport] = useState([]);
  const [storage, setStorage] = useState([]);
  const [booking, setBooking] = useState(null);
  const [form, setForm] = useState({ crop: "Banana", days: 7 });
  const [confirmed, setConfirmed] = useState(null);

  const load = async () => {
    const [tr, st] = await Promise.all([
      api.get("/transport", { params: { quantity_quintal: qty, distance_km: distance } }),
      api.get("/storage", { params: { quantity_quintal: qty } }),
    ]);
    setTransport(tr.data.records);
    setStorage(st.data.records);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [qty, distance]);

  const submitBooking = async () => {
    try {
      const { data } = await api.post("/bookings", {
        kind: booking.kind,
        partner_id: booking.partner.id,
        crop: form.crop,
        quantity_quintal: Number(qty),
        days: booking.kind === "storage" ? Number(form.days) : 0,
        distance_km: booking.kind === "transport" ? Number(distance) : 0,
      });
      setConfirmed(data);
      setBooking(null);
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Booking failed");
    }
  };

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">{t("logistics")}</h1>
      <p className="mt-2 text-muted-foreground">{t("matched")}</p>

      <div className="grid grid-cols-2 gap-4 max-w-md mt-6">
        <div>
          <Label>{t("quantity")}</Label>
          <Input type="number" value={qty} data-testid="logi-qty" onChange={(e) => setQty(Number(e.target.value) || 0)} className="mt-1.5" />
        </div>
        <div>
          <Label>{t("distanceKm")}</Label>
          <Input type="number" value={distance} data-testid="logi-distance" onChange={(e) => setDistance(Number(e.target.value) || 0)} className="mt-1.5" />
        </div>
      </div>

      <h2 className="text-xl md:text-2xl font-bold tracking-tight mt-10 flex items-center gap-2">
        <Truck className="w-5 h-5 text-accent" /> {t("availableTransport")} ({transport.length})
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4" data-testid="transport-list">
        {transport.map((tr) => (
          <div key={tr.id} className="bg-card border border-border rounded-xl p-5" data-testid={`transport-${tr.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold">{tr.name}</h3>
                <p className="text-sm text-muted-foreground">{tr.vehicle}</p>
              </div>
              {tr.refrigerated && <Snowflake className="w-4 h-4 text-chart-5" />}
            </div>
            <p className="mt-3 text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {tr.base_district}, {tr.state}
            </p>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{tr.trips} trip(s)</p>
                <p className="text-xl font-bold text-primary">₹{tr.estimated_cost.toLocaleString("en-IN")}</p>
              </div>
              <p className="text-sm text-muted-foreground">₹{tr.rate_per_km}/km</p>
            </div>
            <p className="mt-3 text-sm flex items-center gap-1 text-muted-foreground"><Phone className="w-3.5 h-3.5" /> {tr.phone}</p>
            <Button className="mt-4 w-full rounded-lg" data-testid={`book-transport-${tr.id}`}
              onClick={() => setBooking({ kind: "transport", partner: tr })}>{t("book")}</Button>
          </div>
        ))}
      </div>

      <h2 className="text-xl md:text-2xl font-bold tracking-tight mt-12 flex items-center gap-2">
        <Warehouse className="w-5 h-5 text-accent" /> {t("storageWithCapacity")} ({storage.length})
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
            <Button className="mt-4 w-full rounded-lg" data-testid={`book-storage-${s.id}`}
              onClick={() => setBooking({ kind: "storage", partner: s })}>{t("book")}</Button>
          </div>
        ))}
      </div>

      <Dialog open={!!booking} onOpenChange={(o) => !o && setBooking(null)}>
        <DialogContent data-testid="booking-dialog">
          <DialogHeader><DialogTitle>{booking?.partner?.name}</DialogTitle>
            <DialogDescription>Review the details and confirm your booking.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>{t("crop")}</Label>
              <select className="mt-1.5 w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
                data-testid="booking-crop-select" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })}>
                {CROPS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("quantity")}</Label>
                <Input type="number" className="mt-1.5" data-testid="booking-qty-input" value={qty}
                  onChange={(e) => setQty(Number(e.target.value) || 0)} />
              </div>
              {booking?.kind === "storage" ? (
                <div>
                  <Label>{t("days")}</Label>
                  <Input type="number" className="mt-1.5" data-testid="booking-days-input" value={form.days}
                    onChange={(e) => setForm({ ...form, days: e.target.value })} />
                </div>
              ) : (
                <div>
                  <Label>{t("distanceKm")}</Label>
                  <Input type="number" className="mt-1.5" data-testid="booking-distance-input" value={distance}
                    onChange={(e) => setDistance(Number(e.target.value) || 0)} />
                </div>
              )}
            </div>
            <Button onClick={submitBooking} className="w-full rounded-lg" data-testid="confirm-booking-btn">{t("confirmBooking")}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmed} onOpenChange={(o) => !o && setConfirmed(null)}>
        <DialogContent data-testid="booking-confirmed-dialog">
          <DialogHeader><DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-accent" /> {t("bookingCode")} {confirmed?.code}
          </DialogTitle>
            <DialogDescription>Your booking is confirmed. Keep this code for reference.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-base">{confirmed?.partner_name}</p>
            <p className="text-muted-foreground">{confirmed?.crop} · {confirmed?.quantity_quintal} quintal</p>
            <p className="text-muted-foreground">{confirmed?.partner_phone}</p>
            <p className="text-xl font-bold text-primary">₹{confirmed?.estimated_cost?.toLocaleString("en-IN")}</p>
          </div>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
