import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/AuthContext";
import { useI18n, LANGS } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Leaf, LayoutDashboard, LineChart, Store, Truck, LogOut, Menu, MessageSquare,
  Recycle, Sprout, ClipboardList, BookOpen, IndianRupee, ChevronDown,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const PRIMARY = [
  { to: "/dashboard", key: "dashboard", label: "Dashboard", icon: LayoutDashboard, id: "nav-dashboard" },
  { to: "/prices", key: "livePrices", label: "Live Prices", icon: IndianRupee, id: "nav-prices" },
  { to: "/market", key: "market", label: "Mandi Prices", icon: LineChart, id: "nav-market" },
  { to: "/marketplace", key: "marketplace", label: "Marketplace", icon: Store, id: "nav-marketplace" },
  { to: "/messages", key: "messages", label: "Messages", icon: MessageSquare, id: "nav-messages" },
];

const MORE = [
  { to: "/requests", label: "Produce Requests", icon: ClipboardList, id: "nav-requests" },
  { to: "/waste", label: "Crop Waste Market", icon: Recycle, id: "nav-waste" },
  { to: "/seeds", label: "Seed Marketplace", icon: Sprout, id: "nav-seeds" },
  { to: "/logistics", label: "Transport & Storage", icon: Truck, id: "nav-logistics" },
  { to: "/guide", label: "Plant Care Guide", icon: BookOpen, id: "nav-guide" },
];

export const Shell = ({ children }) => {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const moreRef = useRef(null);

  useEffect(() => {
    if (!more) return;
    const onDown = (e) => { if (!moreRef.current?.contains(e.target)) setMore(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [more]);

  useEffect(() => { setMore(false); setOpen(false); }, [pathname]);

  const cls = (active) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      active ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground/80"}`;

  return (
    <div className="min-h-screen grain">
      <header className="bg-background border-b border-border/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 shrink-0" data-testid="logo-btn">
            <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Leaf className="w-4 h-4 text-primary-foreground" />
            </span>
            <span className="font-head font-extrabold text-lg tracking-tight">AgriLink</span>
          </button>

          <nav className="hidden xl:flex items-center gap-1">
            {PRIMARY.map((n) => (
              <Link key={n.to} to={n.to} data-testid={n.id} className={cls(pathname === n.to)}>
                {n.key === "dashboard" || n.key === "market" || n.key === "marketplace" ? t(n.key) : n.label}
              </Link>
            ))}
            <div className="relative" ref={moreRef}>
              <button onClick={() => setMore(!more)} data-testid="nav-more-btn"
                className={cls(MORE.some((m) => m.to === pathname))}>
                More <ChevronDown className="w-3.5 h-3.5 inline ml-1" />
              </button>
              {more && (
                <div className="absolute right-0 mt-1 w-56 bg-card border border-border rounded-xl p-2 shadow-lg z-50" data-testid="nav-more-menu">
                  {MORE.map((m) => (
                    <Link key={m.to} to={m.to} data-testid={m.id} onClick={() => setMore(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-muted transition-colors">
                      <m.icon className="w-4 h-4 text-muted-foreground" /> {m.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Select value={lang} onValueChange={setLang}>
              <SelectTrigger className="h-9 w-[104px] text-sm" data-testid="lang-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {LANGS.map((l) => <SelectItem key={l.code} value={l.code} data-testid={`lang-${l.code}`}>{l.label}</SelectItem>)}
              </SelectContent>
            </Select>
            {user && (
              <span className="hidden sm:flex items-center gap-2 text-sm" data-testid="user-badge">
                <span className="font-medium">{user.name?.split(" ")[0]}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent/15 text-muted-foreground capitalize">{user.role}</span>
              </span>
            )}
            <Button variant="ghost" size="icon" onClick={logout} data-testid="logout-btn" title={t("logout")}>
              <LogOut className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="xl:hidden" onClick={() => setOpen(!open)} data-testid="mobile-menu-btn">
              <Menu className="w-4 h-4" />
            </Button>
          </div>
        </div>
        {open && (
          <nav className="xl:hidden border-t border-border/60 px-4 py-2 flex flex-col bg-background" data-testid="mobile-nav">
            {[...PRIMARY, ...MORE].map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)} data-testid={`m-${n.id}`}
                className="py-2.5 text-sm font-medium flex items-center gap-2">
                <n.icon className="w-4 h-4 text-muted-foreground" /> {n.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
};
