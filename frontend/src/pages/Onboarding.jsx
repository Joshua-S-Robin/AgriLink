import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sprout, ShoppingBasket } from "lucide-react";

const STATES = ["Kerala", "Tamil Nadu", "Karnataka"];

export default function Onboarding() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("farmer");
  const [district, setDistrict] = useState(user?.district || "Ernakulam");
  const [state, setState] = useState(STATES.includes(user?.state) ? user.state : "Kerala");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.post("/auth/role", { role, district, state });
      setUser(data);
      navigate("/dashboard", { replace: true });
    } finally {
      setSaving(false);
    }
  };

  const Card = ({ value, icon: Icon, title, desc }) => (
    <button data-testid={`role-${value}`} onClick={() => setRole(value)}
      className={`text-left p-6 rounded-xl border transition-colors ${
        role === value ? "border-primary bg-accent/10" : "border-border bg-card hover:border-primary/40"}`}>
      <Icon className="w-5 h-5 text-primary" />
      <h3 className="mt-3 text-lg font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground mt-1">{desc}</p>
    </button>
  );

  return (
    <div className="min-h-screen grain flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl" data-testid="onboarding">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">Welcome, {user?.name?.split(" ")[0]}</h1>
        <p className="mt-2 text-muted-foreground">Tell us how you use AgriLink.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
          <Card value="farmer" icon={Sprout} title="I'm a Farmer" desc="List harvest, get AI advice, find buyers." />
          <Card value="buyer" icon={ShoppingBasket} title="I'm a Buyer" desc="Browse produce and send offers." />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          <div>
            <Label htmlFor="district">District</Label>
            <Input id="district" data-testid="district-input" value={district} onChange={(e) => setDistrict(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="state">State</Label>
            <Select value={state} onValueChange={setState}>
              <SelectTrigger className="mt-1.5" data-testid="state-input"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATES.map((s) => <SelectItem key={s} value={s} data-testid={`state-${s}`}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button onClick={save} disabled={saving} data-testid="onboarding-continue" className="mt-8 rounded-lg w-full sm:w-auto">
          {saving ? "Saving…" : "Continue"}
        </Button>
      </div>
    </div>
  );
}
