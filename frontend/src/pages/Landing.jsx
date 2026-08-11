import { Button } from "@/components/ui/button";
import { Leaf, TrendingUp, Warehouse, Truck, Sparkles, IndianRupee } from "lucide-react";

const login = () => {
  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  const redirectUrl = window.location.origin + "/dashboard";
  window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
};

const FEATURES = [
  { icon: TrendingUp, t: "Live mandi prices", d: "Real Agmarknet data across nearby markets, ranked by modal price." },
  { icon: Sparkles, t: "Sell, Store or Move", d: "AI weighs price trend, perishability and distance to pick the best move." },
  { icon: Warehouse, t: "Cold storage nearby", d: "Free capacity, daily rates and temperature range at a glance." },
  { icon: Truck, t: "Transport matching", d: "Vehicles that fit your quantity, with cost estimates per trip." },
  { icon: IndianRupee, t: "Income calculator", d: "Net earnings after transport, storage, commission and spoilage." },
  { icon: Leaf, t: "Buyer marketplace", d: "List produce, receive offers, accept the best one directly." },
];

export default function Landing() {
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
          <Button onClick={login} data-testid="login-btn-top" className="rounded-lg">Sign in with Google</Button>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-12">
        <p className="text-sm font-semibold text-accent uppercase tracking-widest rise">Post-harvest intelligence</p>
        <h1 className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tighter text-primary max-w-3xl rise" style={{ animationDelay: "80ms" }}>
          Stop selling in panic.<br />Start selling on data.
        </h1>
        <p className="mt-6 text-base md:text-lg text-muted-foreground max-w-2xl rise" style={{ animationDelay: "160ms" }}>
          AgriLink connects farmers, buyers, transporters and cold storage in one place — then tells you
          whether to <span className="text-foreground font-semibold">sell now, store, or transport</span> your harvest.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 rise" style={{ animationDelay: "240ms" }}>
          <Button onClick={login} size="lg" data-testid="login-btn-hero"
            className="rounded-lg transition-transform hover:-translate-y-[1px]">
            Get started free
          </Button>
          <span className="text-sm text-muted-foreground self-center">Farmers & buyers · ₹ per quintal · India</span>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURES.map((f, i) => (
          <div key={f.t} data-testid={`feature-${i}`}
            className="bg-card border border-border rounded-xl p-6 rise transition-colors hover:border-primary/40"
            style={{ animationDelay: `${300 + i * 60}ms` }}>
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
