import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Recycle, ImagePlus, Trash2, MessageSquare, X } from "lucide-react";

const USES = ["Animal feed", "Sauce manufacture", "Food processing", "Compost", "Organic fertilizer", "Other reuse"];
const CONDITIONS = ["Rejected (size/shape)", "Overripe", "Excess stock", "Surface damage", "Unsold", "By-product"];

export default function WasteMarket() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [use, setUse] = useState("all");
  const [image, setImage] = useState(null);
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    produce: "", quantity_quintal: 10, price_per_quintal: 400,
    location: `${user?.district || ""}, ${user?.state || ""}`,
    condition: CONDITIONS[0], intended_use: USES[0], description: "",
  });

  const load = () => api.get("/waste", { params: { intended_use: use === "all" ? undefined : use } })
    .then((r) => setItems(r.data));

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [use]);

  const pickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_500_000) return toast.error("Please pick an image under 2.5 MB");
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.readAsDataURL(file);
  };

  const create = async () => {
    if (!form.produce.trim()) return toast.error("Enter the produce name");
    try {
      await api.post("/waste", { ...form, quantity_quintal: Number(form.quantity_quintal), price_per_quintal: Number(form.price_per_quintal), image });
      toast.success("Waste listing published");
      setForm({ ...form, produce: "", description: "" });
      setImage(null);
      if (fileRef.current) fileRef.current.value = "";
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not publish listing");
    }
  };

  const remove = async (id) => { await api.delete(`/waste/${id}`); toast.success("Removed"); load(); };

  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary flex items-center gap-3">
        <Recycle className="w-7 h-7 text-accent" /> Crop Waste Marketplace
      </h1>
      <p className="mt-2 text-muted-foreground">Rejected, excess or unused produce that still has a good use.</p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-8">
        {user?.role === "farmer" && (
          <div className="lg:col-span-5 bg-card border border-border rounded-xl p-6 h-fit" data-testid="waste-form">
            <h2 className="text-xl font-bold tracking-tight">List waste produce</h2>
            <div className="mt-4 space-y-3">
              <div>
                <Label>Produce name</Label>
                <Input className="mt-1.5" data-testid="waste-produce-input" value={form.produce}
                  onChange={(e) => setForm({ ...form, produce: e.target.value })} placeholder="e.g. Overripe tomatoes" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Quantity (quintal)</Label>
                  <Input type="number" className="mt-1.5" data-testid="waste-qty-input" value={form.quantity_quintal}
                    onChange={(e) => setForm({ ...form, quantity_quintal: e.target.value })} />
                </div>
                <div>
                  <Label>Price ₹/quintal</Label>
                  <Input type="number" className="mt-1.5" data-testid="waste-price-input" value={form.price_per_quintal}
                    onChange={(e) => setForm({ ...form, price_per_quintal: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Location</Label>
                <Input className="mt-1.5" data-testid="waste-location-input" value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Condition</Label>
                  <Select value={form.condition} onValueChange={(v) => setForm({ ...form, condition: v })}>
                    <SelectTrigger className="mt-1.5" data-testid="waste-condition-select"><SelectValue /></SelectTrigger>
                    <SelectContent>{CONDITIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Intended use</Label>
                  <Select value={form.intended_use} onValueChange={(v) => setForm({ ...form, intended_use: v })}>
                    <SelectTrigger className="mt-1.5" data-testid="waste-use-select"><SelectValue /></SelectTrigger>
                    <SelectContent>{USES.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Input className="mt-1.5" data-testid="waste-description-input" value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickImage} data-testid="waste-image-input" />
              {image ? (
                <div className="relative inline-block">
                  <img src={image} alt="preview" className="h-24 rounded-lg border border-border" data-testid="waste-image-preview" />
                  <button onClick={() => { setImage(null); if (fileRef.current) fileRef.current.value = ""; }}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <Button variant="outline" className="rounded-lg" onClick={() => fileRef.current?.click()} data-testid="waste-add-image-btn">
                  <ImagePlus className="w-4 h-4 mr-2" /> Add photo
                </Button>
              )}
              <Button onClick={create} className="w-full rounded-lg" data-testid="publish-waste-btn">Publish listing</Button>
            </div>
          </div>
        )}

        <div className={user?.role === "farmer" ? "lg:col-span-7" : "lg:col-span-12"}>
          <div className="max-w-xs">
            <Label>Filter by intended use</Label>
            <Select value={use} onValueChange={setUse}>
              <SelectTrigger className="mt-1.5" data-testid="waste-filter-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All uses</SelectItem>
                {USES.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4" data-testid="waste-list">
            {items.length === 0 && <p className="text-muted-foreground text-sm">No waste produce listed yet.</p>}
            {items.map((w) => (
              <div key={w.waste_id} className="bg-card border border-border rounded-xl overflow-hidden" data-testid={`waste-${w.waste_id}`}>
                {w.image && <img src={w.image} alt={w.produce} className="w-full h-40 object-cover" />}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold">{w.produce}</h3>
                    <span className="text-xs px-2 py-1 rounded-full bg-accent/15 text-muted-foreground shrink-0">{w.intended_use}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{w.quantity_quintal} qtl · {w.condition}</p>
                  <p className="text-sm text-muted-foreground">{w.location} · {w.farmer_name}</p>
                  {w.description && <p className="text-sm mt-2">{w.description}</p>}
                  <p className="mt-3 text-xl font-bold text-primary">₹{w.price_per_quintal}/qtl</p>
                  {w.farmer_id === user?.user_id ? (
                    <Button variant="outline" size="sm" className="mt-3 rounded-lg" onClick={() => remove(w.waste_id)}
                      data-testid={`delete-waste-${w.waste_id}`}>
                      <Trash2 className="w-4 h-4 mr-2" /> Remove
                    </Button>
                  ) : (
                    <Button size="sm" className="mt-3 rounded-lg" data-testid={`contact-waste-${w.waste_id}`}
                      onClick={() => navigate("/messages", { state: { peer: { user_id: w.farmer_id, name: w.farmer_name } } })}>
                      <MessageSquare className="w-4 h-4 mr-2" /> Request / contact
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}
