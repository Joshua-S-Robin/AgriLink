import { useEffect, useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Star, Award } from "lucide-react";

export const Stars = ({ value = 0, size = "w-4 h-4" }) => (
  <span className="inline-flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} className={`${size} ${n <= Math.round(value) ? "fill-secondary text-secondary" : "text-muted-foreground/40"}`} />
    ))}
  </span>
);

export const ReputationCard = ({ farmerId }) => {
  const [p, setP] = useState(null);

  useEffect(() => {
    if (!farmerId) return;
    api.get(`/farmers/${farmerId}/profile`).then((r) => setP(r.data)).catch(() => setP(null));
  }, [farmerId]);

  if (!p) return null;

  return (
    <div className="bg-card border border-border rounded-xl p-6" data-testid="reputation-card">
      <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
        <Award className="w-5 h-5 text-accent" /> Farm reputation
      </h2>
      <div className="flex items-end gap-3 mt-4">
        <p className="text-4xl font-extrabold text-primary" data-testid="reputation-score">{p.reputation_score}</p>
        <div className="pb-1">
          <p className="text-sm font-semibold">{p.reputation_band}</p>
          <p className="text-xs text-muted-foreground">out of 100</p>
        </div>
      </div>
      <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-accent transition-all" style={{ width: `${p.reputation_score}%` }} />
      </div>
      <div className="mt-4 flex items-center gap-2 text-sm">
        <Stars value={p.average_rating || 0} />
        <span data-testid="average-rating">
          {p.average_rating ? `${p.average_rating} avg · ${p.rating_count} rating(s)` : "No ratings yet"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
        <Row l="Completed sales" v={p.completed_sales} />
        <Row l="Listings created" v={p.listings} />
        <Row l="Offers received" v={p.offers_received} />
        <Row l="Response rate" v={`${p.response_rate}%`} />
      </div>
      {p.recent_ratings?.length > 0 && (
        <div className="mt-4 space-y-2" data-testid="recent-ratings">
          {p.recent_ratings.map((r) => (
            <div key={r.rating_id} className="text-sm border-l-2 border-secondary pl-3">
              <p className="font-medium flex items-center gap-2"><Stars value={r.stars} size="w-3 h-3" /> {r.buyer_name}</p>
              {r.comment && <p className="text-muted-foreground">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const Row = ({ l, v }) => (
  <div>
    <p className="text-xs text-muted-foreground">{l}</p>
    <p className="font-semibold mt-0.5">{v}</p>
  </div>
);

export const RateFarmerCard = ({ onRated }) => {
  const [pending, setPending] = useState([]);
  const [active, setActive] = useState(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");

  const load = () => api.get("/ratings/pending").then((r) => setPending(r.data)).catch(() => setPending([]));
  useEffect(() => { load(); }, []);

  const submit = async () => {
    try {
      await api.post("/ratings", { offer_id: active.offer_id, stars, comment });
      toast.success("Rating submitted");
      setActive(null); setComment(""); setStars(5);
      load();
      onRated?.();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not submit rating");
    }
  };

  if (pending.length === 0) return null;

  return (
    <div className="bg-card border border-border rounded-xl p-6" data-testid="rate-farmer-card">
      <h2 className="text-xl font-bold tracking-tight">Rate your farmers</h2>
      <p className="text-sm text-muted-foreground mt-1">Completed transactions waiting for your rating.</p>
      <div className="mt-4 space-y-2">
        {pending.map((o) => (
          <div key={o.offer_id} className="flex items-center justify-between border border-border rounded-lg px-3 py-2 text-sm"
            data-testid={`pending-rating-${o.offer_id}`}>
            <span>{o.crop} · ₹{o.price_per_quintal}/qtl × {o.quantity_quintal} qtl</span>
            <Button size="sm" className="rounded-lg" onClick={() => setActive(o)} data-testid={`rate-btn-${o.offer_id}`}>Rate</Button>
          </div>
        ))}
      </div>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent data-testid="rating-dialog">
          <DialogHeader><DialogTitle>Rate this farmer · {active?.crop}</DialogTitle>
            <DialogDescription>Give 1 to 5 stars for this completed transaction.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => setStars(n)} data-testid={`star-${n}`}>
                  <Star className={`w-8 h-8 transition-colors ${n <= stars ? "fill-secondary text-secondary" : "text-muted-foreground/40"}`} />
                </button>
              ))}
            </div>
            <Input placeholder="Optional comment" value={comment} data-testid="rating-comment-input"
              onChange={(e) => setComment(e.target.value)} />
            <Button onClick={submit} className="w-full rounded-lg" data-testid="submit-rating-btn">Submit rating</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
