import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Sprout, ImagePlus, Trash2, MessageSquare, X } from "lucide-react";

export default function Seeds() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [seeds, setSeeds] = useState([]);
  const [open, setOpen] = useState(false);
  const [image, setImage] = useState(null);
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: "", crop: "", variety: "", price: 250, unit: "per kg",
    quantity_available: 50, description: "",
  });

  const load = () => api.get("/seeds").then((r) => setSeeds(r.data));
  useEffect(() => { load(); }, []);

  const pickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_500_000) return toast.error("Please pick an image under 2.5 MB");
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.readAsDataURL(file);
  };

  const create = async () => {
    if (!form.name.trim() || !form.crop.trim()) return toast.error("Seed name and crop are required");
    try {
      await api.post("/seeds", { ...form, price: Number(form.price), quantity_available: Number(form.quantity_available), image });
      toast.success("Seed listed");
      setForm({ ...form, name: "", crop: "", variety: "", description: "" });
      setImage(null);
      if (fileRef.current) fileRef.current.value = "";
      setOpen(false);
      load();
    } catch {
      toast.error("Could not list seed");
    }
  };

  const remove = async (id) => { await api.delete(`/seeds/${id}`); toast.success("Removed"); load(); };

  return (
    <Shell>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary flex items-center gap-3">
            <Sprout className="w-7 h-7 text-accent" /> Seed Marketplace
          </h1>
          <p className="mt-2 text-muted-foreground">Seeds and planting material from farmers and sellers.</p>
        </div>
        <Button className="rounded-lg" onClick={() => setOpen(!open)} data-testid="toggle-seed-form-btn">
          {open ? "Close" : "Sell seeds"}
        </Button>
      </div>

      {open && (
        <div className="bg-card border border-border rounded-xl p-6 mt-6 max-w-2xl" data-testid="seed-form">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[["name", "Seed name"], ["crop", "Crop"], ["variety", "Variety"], ["unit", "Unit"]].map(([k, l]) => (
              <div key={k}>
                <Label>{l}</Label>
                <Input className="mt-1.5" data-testid={`seed-${k}-input`} value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </div>
            ))}
            <div>
              <Label>Price ₹</Label>
              <Input type="number" className="mt-1.5" data-testid="seed-price-input" value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <Label>Quantity available</Label>
              <Input type="number" className="mt-1.5" data-testid="seed-quantity-input" value={form.quantity_available}
                onChange={(e) => setForm({ ...form, quantity_available: e.target.value })} />
            </div>
          </div>
          <div className="mt-3">
            <Label>Description</Label>
            <Input className="mt-1.5" data-testid="seed-description-input" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickImage} data-testid="seed-image-input" />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {image ? (
              <div className="relative inline-block">
                <img src={image} alt="preview" className="h-20 rounded-lg border border-border" data-testid="seed-image-preview" />
                <button onClick={() => { setImage(null); if (fileRef.current) fileRef.current.value = ""; }}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <Button variant="outline" className="rounded-lg" onClick={() => fileRef.current?.click()} data-testid="seed-add-image-btn">
                <ImagePlus className="w-4 h-4 mr-2" /> Add photo
              </Button>
            )}
            <Button onClick={create} className="rounded-lg" data-testid="publish-seed-btn">Publish seed</Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8" data-testid="seed-list">
        {seeds.length === 0 && <p className="text-muted-foreground text-sm">No seeds listed yet.</p>}
        {seeds.map((s) => (
          <div key={s.seed_id} className="bg-card border border-border rounded-xl overflow-hidden" data-testid={`seed-${s.seed_id}`}>
            {s.image && <img src={s.image} alt={s.name} className="w-full h-40 object-cover" />}
            <div className="p-5">
              <h3 className="text-lg font-semibold">{s.name}</h3>
              <p className="text-sm text-muted-foreground">{s.crop} · {s.variety}</p>
              <p className="text-sm text-muted-foreground mt-1">{s.quantity_available} available · {s.seller_name}</p>
              {s.description && <p className="text-sm mt-2">{s.description}</p>}
              <p className="mt-3 text-xl font-bold text-primary">₹{s.price} <span className="text-sm font-normal text-muted-foreground">{s.unit}</span></p>
              {s.seller_id === user?.user_id ? (
                <Button variant="outline" size="sm" className="mt-3 rounded-lg" onClick={() => remove(s.seed_id)}
                  data-testid={`delete-seed-${s.seed_id}`}>
                  <Trash2 className="w-4 h-4 mr-2" /> Remove
                </Button>
              ) : (
                <Button size="sm" className="mt-3 rounded-lg" data-testid={`contact-seed-${s.seed_id}`}
                  onClick={() => navigate("/messages", { state: { peer: { user_id: s.seller_id, name: s.seller_name } } })}>
                  <MessageSquare className="w-4 h-4 mr-2" /> Contact seller
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}
