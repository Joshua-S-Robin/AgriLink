import { useState } from "react";
import { api } from "@/api";
import { useAuth } from "@/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Leaf, TrendingUp, Warehouse, Truck, Compass, MessageSquare, Recycle, Sprout, Star } from "lucide-react";

const FEATURES = [
  { icon: TrendingUp, t: "Live crop prices", d: "Daily rates per crop and state, identical for every user." },
  { icon: Compass, t: "Sell, Store or Move", d: "Price trend, perishability and distance weighed to pick the best move." },
  { icon: MessageSquare, t: "Buyer ↔ farmer chat", d: "Message with photos, straight from a produce listing." },
  { icon: Warehouse, t: "Storage & transport", d: "Book nearby cold storage or a truck, cancel any time." },
  { icon: Recycle, t: "Crop waste market", d: "Sell rejected or excess produce for feed, compost or processing." },
  { icon: Sprout, t: "Seed marketplace", d: "Browse seeds by crop, variety, price and seller." },
  { icon: Star, t: "Ratings & reputation", d: "Buyers rate farmers; reputation is built from real activity." },
  { icon: Truck, t: "Buyer & storage matching", d: "Find another buyer or nearby storage for unsold produce." },
];

export default function Landing() {
  const { setUser } = useAuth();
  const [name, setName] = useState("");
  const [role, setRole] = useState("farmer");
  const [busy, setBusy] = useState(false);

  const enter = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/auth/guest", { name, role });
      setUser(data.user);
      window.location.href = "/dashboard";
    } catch {
      toast.error("Could not start guest session");
      setBusy(false);
    }
  };

  const google = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen grain">
      <header className="bg-background border-b border-border/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Leaf className="w-4 h-4 text-primary-foreground" />
            </span>
            <span className="font-head font-extrabold text-lg">AgriLink</span>
          </div>
          <span className="text-sm text-muted-foreground hidden sm:block">Kerala · Tamil Nadu · Karnataka</span>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-12 grid lg:grid-cols-2 gap-12 items-start">
        <div>
          <p className="text-sm font-semibold text-accent uppercase tracking-widest rise">Post-harvest intelligence</p>
          <h1 className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tighter text-primary rise" style={{ animationDelay: "80ms" }}>
            Stop selling in panic.<br />Start selling on data.
          </h1>
          <p className="mt-6 text-base md:text-lg text-muted-foreground max-w-xl rise" style={{ animationDelay: "160ms" }}>
            AgriLink connects farmers, buyers, transporters and cold storage — then tells you whether to
            <span className="text-foreground font-semibold"> sell now, store, or transport</span> your harvest.
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 rise" style={{ animationDelay: "240ms" }} data-testid="login-card">
          <h2 className="text-xl font-bold tracking-tight">Sign in</h2>
          <p className="text-sm text-muted-foreground mt-1">Use your Gmail account, or continue as a guest.</p>

          <Button onClick={google} className="w-full rounded-lg mt-5" data-testid="google-login-btn">
            Continue with Gmail
          </Button>

          <div className="flex items-center gap-3 my-5">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground uppercase tracking-wider">or guest</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="guest-name">Your name (optional)</Label>
              <Input id="guest-name" className="mt-1.5" value={name} data-testid="guest-name-input"
                onChange={(e) => setName(e.target.value)} placeholder="e.g. Anil" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[["farmer", "I'm a Farmer"], ["buyer", "I'm a Buyer"]].map(([v, label]) => (
                <button key={v} data-testid={`guest-role-${v}`} onClick={() => setRole(v)}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    role === v ? "border-primary bg-accent/10" : "border-border hover:border-primary/40"}`}>
                  <span className="font-semibold text-sm">{label}</span>
                </button>
              ))}
            </div>
            <Button onClick={enter} disabled={busy} variant="outline" className="w-full rounded-lg" data-testid="guest-login-btn">
              {busy ? "Starting…" : "Enter as guest"}
            </Button>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURES.map((f, i) => (
          <div key={f.t} data-testid={`feature-${i}`}
            className="bg-card border border-border rounded-xl p-6 rise transition-colors hover:border-primary/40"
            style={{ animationDelay: `${300 + i * 50}ms` }}>
            <f.icon className="w-5 h-5 text-accent" />
            <h3 className="mt-4 text-lg font-semibold">{f.t}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{f.d}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
        AgriLink · Reduce spoilage. Improve price realisation.
      </footer>
    </div>
  );
}
