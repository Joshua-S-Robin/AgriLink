import { useState } from "react";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { MapPin, Pencil } from "lucide-react";

export const STATES = ["Kerala", "Tamil Nadu", "Karnataka"];

export const DISTRICTS = {
  Kerala: ["Thiruvananthapuram", "Kollam", "Alappuzha", "Kottayam", "Idukki", "Ernakulam", "Thrissur", "Palakkad", "Malappuram", "Kozhikode", "Wayanad", "Kannur", "Kasaragod", "Pathanamthitta"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruppur", "Salem", "Erode", "Thanjavur", "Tiruchirappalli", "Dindigul", "Vellore", "Dharmapuri", "Nilgiris"],
  Karnataka: ["Bengaluru", "Bengaluru Rural", "Mysuru", "Mandya", "Hassan", "Kolar", "Dharwad", "Belagavi", "Ballari", "Shivamogga", "Dakshina Kannada", "Chikkamagaluru"],
};

export const LocationEditor = () => {
  const { user, setUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(STATES.includes(user?.state) ? user.state : "Kerala");
  const [district, setDistrict] = useState(user?.district || "Ernakulam");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.post("/auth/location", { district, state });
      setUser(data);
      toast.success(`Location set to ${district}, ${state}`);
      setOpen(false);
    } catch {
      toast.error("Could not update location");
    } finally {
      setSaving(false);
    }
  };

  const pickState = (s) => {
    setState(s);
    if (!DISTRICTS[s].includes(district)) setDistrict(DISTRICTS[s][0]);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="mt-2 text-muted-foreground flex items-center gap-1.5 text-sm hover:text-foreground transition-colors"
          data-testid="edit-location-btn">
          <MapPin className="w-4 h-4" /> {user?.district}, {user?.state}
          <Pencil className="w-3.5 h-3.5 opacity-60" />
        </button>
      </DialogTrigger>
      <DialogContent data-testid="location-dialog">
        <DialogHeader><DialogTitle>Edit your location</DialogTitle>
          <DialogDescription>Set your district, state and farm pin for accurate matching.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>State</Label>
            <Select value={state} onValueChange={pickState}>
              <SelectTrigger className="mt-1.5" data-testid="location-state-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATES.map((s) => <SelectItem key={s} value={s} data-testid={`location-state-${s}`}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>District</Label>
            <Select value={district} onValueChange={setDistrict}>
              <SelectTrigger className="mt-1.5" data-testid="location-district-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DISTRICTS[state].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={save} disabled={saving} className="w-full rounded-lg" data-testid="save-location-btn">
            {saving ? "Saving…" : "Save location"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
