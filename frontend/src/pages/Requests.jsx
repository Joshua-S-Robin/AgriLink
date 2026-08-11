import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ClipboardList, MessageSquare } from "lucide-react";

export default function Requests() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isBuyer = user?.role === "buyer";
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({
    crop: "", quantity_quintal: 20, budget_per_quintal: 2000,
    required_date: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10),
    location: `${user?.district || ""}, ${user?.state || ""}`, description: "",
  });

  const load = () => api.get("/requests", { params: { mine: isBuyer } }).then((r) => setRows(r.data));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [isBuyer]);

  const create = async () => {
    if (!form.crop.trim()) return toast.error("Enter the crop you need");
    try {
      await api.post("/requests", {
        ...form,
        quantity_quintal: Number(form.quantity_quintal),
        budget_per_quintal: Number(form.budget_per_quintal),
      });
      toast.success("Produce request published");
      setForm({ ...form, crop: "", description: "" });
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not create request");
    }
  };

  const act = async (id, action) => {
    try {
      await api.patch(`/requests/${id}`, null, { params: { action } });
      toast.success(`Request ${action}ed`);
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not update request");
    }
  };

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary flex items-center gap-3">
        <ClipboardList className="w-7 h-7 text-accent" /> Produce Requests
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isBuyer ? "Tell farmers exactly what you need." : "Buyer requirements you can accept or reject."}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-8">
        {isBuyer && (
          <div className="lg:col-span-5 bg-card border border-border rounded-xl p-6 h-fit" data-testid="request-form">
            <h2 className="text-xl font-bold tracking-tight">New request</h2>
            <div className="mt-4 space-y-3">
              <div>
                <Label>Crop / produce</Label>
                <Input className="mt-1.5" data-testid="request-crop-input" value={form.crop}
                  onChange={(e) => setForm({ ...form, crop: e.target.value })} placeholder="e.g. Banana" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Quantity (quintal)</Label>
                  <Input type="number" className="mt-1.5" data-testid="request-qty-input" value={form.quantity_quintal}
                    onChange={(e) => setForm({ ...form, quantity_quintal: e.target.value })} />
                </div>
                <div>
                  <Label>Budget ₹/quintal</Label>
                  <Input type="number" className="mt-1.5" data-testid="request-budget-input" value={form.budget_per_quintal}
                    onChange={(e) => setForm({ ...form, budget_per_quintal: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Required by</Label>
                  <Input type="date" className="mt-1.5" data-testid="request-date-input" value={form.required_date}
                    onChange={(e) => setForm({ ...form, required_date: e.target.value })} />
                </div>
                <div>
                  <Label>Delivery location</Label>
                  <Input className="mt-1.5" data-testid="request-location-input" value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Input className="mt-1.5" data-testid="request-description-input" value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <Button onClick={create} className="w-full rounded-lg" data-testid="publish-request-btn">Publish request</Button>
            </div>
          </div>
        )}

        <div className={isBuyer ? "lg:col-span-7" : "lg:col-span-12"}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="request-list">
            {rows.length === 0 && <p className="text-muted-foreground text-sm">No requests yet.</p>}
            {rows.map((r) => (
              <div key={r.request_id} className="bg-card border border-border rounded-xl p-5" data-testid={`request-${r.request_id}`}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold">{r.crop} · {r.quantity_quintal} qtl</h3>
                  <span className={`text-xs px-2 py-1 rounded-full shrink-0 capitalize ${
                    r.status === "accepted" ? "bg-accent text-accent-foreground"
                      : r.status === "rejected" ? "bg-destructive text-destructive-foreground" : "bg-muted text-muted-foreground"}`}
                    data-testid={`request-status-${r.request_id}`}>{r.status}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{r.buyer_name} · {r.location}</p>
                <p className="text-sm text-muted-foreground">Needed by {r.required_date}</p>
                {r.description && <p className="text-sm mt-2">{r.description}</p>}
                <p className="mt-3 text-xl font-bold text-primary">₹{r.budget_per_quintal}/qtl budget</p>
                {r.responded_by_name && <p className="text-xs text-muted-foreground mt-1">Answered by {r.responded_by_name}</p>}
                {!isBuyer && r.status === "open" && (
                  <div className="flex gap-2 mt-3">
                    <Button size="sm" className="rounded-lg" onClick={() => act(r.request_id, "accept")}
                      data-testid={`accept-request-${r.request_id}`}>Accept</Button>
                    <Button size="sm" variant="outline" className="rounded-lg" onClick={() => act(r.request_id, "reject")}
                      data-testid={`reject-request-${r.request_id}`}>Reject</Button>
                    <Button size="sm" variant="ghost" className="rounded-lg"
                      onClick={() => navigate("/messages", { state: { peer: { user_id: r.buyer_id, name: r.buyer_name } } })}
                      data-testid={`message-buyer-${r.request_id}`}>
                      <MessageSquare className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}
