import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/AuthContext";
import { I18nProvider } from "@/i18n";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import Market from "@/pages/Market";
import LivePrices from "@/pages/LivePrices";
import Marketplace from "@/pages/Marketplace";
import Logistics from "@/pages/Logistics";
import Messages from "@/pages/Messages";
import WasteMarket from "@/pages/WasteMarket";
import Seeds from "@/pages/Seeds";
import Requests from "@/pages/Requests";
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
  ["/waste", WasteMarket], ["/seeds", Seeds], ["/requests", Requests], ["/guide", Guide],
];

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <I18nProvider>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Landing />} />
              {ROUTES.map(([path, Page]) => (
                <Route key={path} path={path} element={<Protected><Page /></Protected>} />
              ))}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Toaster />
          </AuthProvider>
        </I18nProvider>
      </BrowserRouter>
    </div>
  );
}
