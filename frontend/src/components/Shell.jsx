import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/AuthContext";
import { useI18n, LANGS } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Leaf, LayoutDashboard, LineChart, Store, Truck, LogOut, Menu } from "lucide-react";
import { useState } from "react";

const NAV = [
  { to: "/dashboard", key: "dashboard", icon: LayoutDashboard, id: "nav-dashboard" },
  { to: "/market", key: "market", icon: LineChart, id: "nav-market" },
  { to: "/marketplace", key: "marketplace", icon: Store, id: "nav-marketplace" },
  { to: "/logistics", key: "logistics", icon: Truck, id: "nav-logistics" },
];

export const Shell = ({ children }) => {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen grain">
      <header className="bg-background border-b border-border/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2" data-testid="logo-btn">
            <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Leaf className="w-4 h-4 text-primary-foreground" />
            </span>
            <span className="font-head font-extrabold text-lg tracking-tight">AgriLink</span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} data-testid={n.id}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pathname === n.to ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground/80"}`}>
                {t(n.key)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Select value={lang} onValueChange={setLang}>
              <SelectTrigger className="h-9 w-[104px] text-sm" data-testid="lang-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {LANGS.map((l) => <SelectItem key={l.code} value={l.code} data-testid={`lang-${l.code}`}>{l.label}</SelectItem>)}
              </SelectContent>
            </Select>
            {user && (
              <span className="hidden sm:flex items-center gap-2 text-sm" data-testid="user-badge">
                {user.picture && <img src={user.picture} alt="" className="w-7 h-7 rounded-full border border-border" />}
                <span className="font-medium">{user.name?.split(" ")[0]}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent/15 text-muted-foreground capitalize">{user.role}</span>
              </span>
            )}
            <Button variant="ghost" size="icon" onClick={logout} data-testid="logout-btn" title={t("logout")}>
              <LogOut className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(!open)} data-testid="mobile-menu-btn">
              <Menu className="w-4 h-4" />
            </Button>
          </div>
        </div>
        {open && (
          <nav className="md:hidden border-t border-border/60 px-4 py-2 flex flex-col bg-background" data-testid="mobile-nav">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)}
                data-testid={`m-${n.id}`}
                className="py-2.5 text-sm font-medium flex items-center gap-2">
                <n.icon className="w-4 h-4 text-muted-foreground" /> {t(n.key)}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
};
