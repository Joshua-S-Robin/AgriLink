import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/AuthContext";
import { I18nProvider } from "@/i18n";
import Landing from "@/pages/Landing";
import AuthCallback from "@/pages/AuthCallback";
import Dashboard from "@/pages/Dashboard";
import Market from "@/pages/Market";
import LivePrices from "@/pages/LivePrices";
import Marketplace from "@/pages/Marketplace";
import Logistics from "@/pages/Logistics";
import Messages from "@/pages/Messages";
import WasteMarket from "@/pages/WasteMarket";
import Seeds from "@/pages/Seeds";
import Guide from "@/pages/Guide";
import { Leaf } from "lucide-react";

const Protected = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Leaf className="w-8 h-8 text-primary animate-pulse" />
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  return children;
};

const ROUTES = [
  ["/dashboard", Dashboard], ["/market", Market], ["/prices", LivePrices],
  ["/marketplace", Marketplace], ["/logistics", Logistics], ["/messages", Messages],
  ["/waste", WasteMarket], ["/seeds", Seeds], ["/guide", Guide],
];

const AppRouter = () => {
  const location = useLocation();
  if (location.hash?.includes("session_id=")) return <AuthCallback />;
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      {ROUTES.map(([path, Page]) => (
        <Route key={path} path={path} element={<Protected><Page /></Protected>} />
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <I18nProvider>
          <AuthProvider>
            <AppRouter />
            <Toaster />
          </AuthProvider>
        </I18nProvider>
      </BrowserRouter>
    </div>
  );
}
