import { useEffect, useState } from "react";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { useI18n } from "@/i18n";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { MapPin, CalendarDays } from "lucide-react";

export default function Marketplace() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [listings, setListings] = useState([]);
  const [active, setActive] = useState(null);
  const [offer, setOffer] = useState({ price_per_quintal: "", quantity_quintal: "", message: "" });

  const load = () => api.get("/listings").then((r) => setListings(r.data));
  useEffect(() => { load(); }, []);

  const sendOffer = async () => {
    try {
      await api.post("/offers", {
        listing_id: active.listing_id,
        price_per_quintal: Number(offer.price_per_quintal),
        quantity_quintal: Number(offer.quantity_quintal),
        message: offer.message,
      });
      toast.success("Offer sent to farmer");
      setActive(null);
      setOffer({ price_per_quintal: "", quantity_quintal: "", message: "" });
    } catch {
      toast.error("Could not send offer");
    }
  };

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">{t("produceMarketplace")}</h1>
      <p className="mt-2 text-muted-foreground">{listings.length} {t("openListings")}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8" data-testid="marketplace-list">
        {listings.length === 0 && <p className="text-muted-foreground">No open listings right now.</p>}
        {listings.map((l) => (
          <div key={l.listing_id} className="bg-card border border-border rounded-xl p-5" data-testid={`mp-listing-${l.listing_id}`}>
            <h3 className="text-lg font-semibold">{l.crop}</h3>
            <p className="text-sm text-muted-foreground">{l.quantity_quintal} quintal · by {l.farmer_name}</p>
            <p className="mt-2 text-sm text-muted-foreground flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {l.district}, {l.state}</p>
            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1"><CalendarDays className="w-3.5 h-3.5" /> Harvested {l.harvest_date}</p>
            {l.expected_price && <p className="mt-3 text-xl font-bold text-primary">₹{l.expected_price}/qtl asked</p>}
            {user?.role === "buyer" && l.farmer_id !== user.user_id && (
              <Button className="mt-4 w-full rounded-lg" data-testid={`offer-btn-${l.listing_id}`}
                onClick={() => { setActive(l); setOffer({ ...offer, quantity_quintal: l.quantity_quintal }); }}>
                {t("sendOffer")}
              </Button>
            )}
          </div>
        ))}
      </div>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent data-testid="offer-dialog">
          <DialogHeader><DialogTitle>Offer for {active?.crop}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>{t("price")}</Label>
              <Input type="number" className="mt-1.5" data-testid="offer-price-input" value={offer.price_per_quintal}
                onChange={(e) => setOffer({ ...offer, price_per_quintal: e.target.value })} />
            </div>
            <div>
              <Label>{t("quantity")}</Label>
              <Input type="number" className="mt-1.5" data-testid="offer-qty-input" value={offer.quantity_quintal}
                onChange={(e) => setOffer({ ...offer, quantity_quintal: e.target.value })} />
            </div>
            <div>
              <Label>{t("message")}</Label>
              <Input className="mt-1.5" data-testid="offer-message-input" value={offer.message}
                onChange={(e) => setOffer({ ...offer, message: e.target.value })} />
            </div>
            <Button onClick={sendOffer} className="w-full rounded-lg" data-testid="submit-offer-btn">{t("sendOffer")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
