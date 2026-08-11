import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, MessageSquare, Warehouse, Users, Snowflake } from "lucide-react";

export const MatchDialog = ({ listing, onClose }) => {
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!listing) return;
    setData(null);
    api.get(`/match/${listing.listing_id}`).then((r) => setData(r.data));
  }, [listing]);

  return (
    <Dialog open={!!listing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" data-testid="match-dialog">
        <DialogHeader>
          <DialogTitle>Find another buyer · {listing?.crop} {listing?.quantity_quintal} qtl</DialogTitle>
          <DialogDescription>Nearby buyers and storage options matched to this produce.</DialogDescription>
        </DialogHeader>

        {!data ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Matching…</p>
        ) : (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold flex items-center gap-2"><Users className="w-4 h-4 text-accent" /> Nearby buyers ({data.buyers.length})</h3>
              <div className="mt-3 space-y-2" data-testid="match-buyers">
                {data.buyers.length === 0 && <p className="text-sm text-muted-foreground">No matching buyers yet.</p>}
                {data.buyers.map((b) => (
                  <div key={`${b.type}-${b.buyer_id}-${b.request_id || ""}`}
                    className="border border-border rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"
                    data-testid={`match-buyer-${b.buyer_id}`}>
                    <div>
                      <p className="font-medium text-sm">
                        {b.buyer_name}
                        {b.type === "request" && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-accent text-accent-foreground">wants {b.wants_quintal} qtl</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {b.district}, {b.state}
                        {b.distance_km != null ? ` · ${b.distance_km} km` : ""}
                        {b.budget ? ` · budget ₹${b.budget}/qtl` : ""}
                        {b.type === "request" && !b.covers_quantity ? " · partial quantity" : ""}
                      </p>
                    </div>
                    <Button size="sm" className="rounded-lg"
                      onClick={() => navigate("/messages", { state: { peer: { user_id: b.buyer_id, name: b.buyer_name } } })}
                      data-testid={`match-message-${b.buyer_id}`}>
                      <MessageSquare className="w-4 h-4 mr-2" /> Message
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold flex items-center gap-2">
                <Warehouse className="w-4 h-4 text-accent" /> Nearby storage ({data.storages.length})
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Shelf life ~{data.shelf_life_days} days{data.storages[0]?.needs_cold_storage ? " — cold storage recommended" : ""}
              </p>
              <div className="mt-3 space-y-2" data-testid="match-storages">
                {data.storages.length === 0 && <p className="text-sm text-muted-foreground">No storage with enough free capacity.</p>}
                {data.storages.map((s) => (
                  <div key={s.id} className="border border-border rounded-lg p-3" data-testid={`match-storage-${s.id}`}>
                    <p className="font-medium text-sm flex items-center gap-2">
                      {s.name}
                      {s.type === "Cold Storage" && <Snowflake className="w-3.5 h-3.5 text-chart-5" />}
                      {s.suitable && <span className="text-xs px-2 py-0.5 rounded-full bg-accent/15 text-muted-foreground">suitable</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {s.district}, {s.state} · {s.distance_km} km · {s.available_capacity_quintal.toLocaleString("en-IN")} qtl free · ₹{s.rate_per_quintal_per_day}/qtl/day
                    </p>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" className="rounded-lg mt-3" onClick={() => navigate("/logistics")}
                data-testid="match-goto-logistics">Book storage or transport</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
