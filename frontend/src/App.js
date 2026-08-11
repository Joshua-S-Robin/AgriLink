import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/AuthContext";
import { I18nProvider } from "@/i18n";
import { AuthCallback } from "@/components/AuthCallback";
import Landing from "@/pages/Landing";
import Onboarding from "@/pages/Onboarding";
import Dashboard from "@/pages/Dashboard";
import Market from "@/pages/Market";
import Marketplace from "@/pages/Marketplace";
import Logistics from "@/pages/Logistics";
import { Leaf } from "lucide-react";

const Protected = ({ children, needRole = true }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Leaf className="w-8 h-8 text-primary animate-pulse" />
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  if (needRole && !user.role) return <Navigate to="/onboarding" replace />;
  return children;
};

function AppRouter() {
  const location = useLocation();
  if (location.hash?.includes("session_id=")) return <AuthCallback />;
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/onboarding" element={<Protected needRole={false}><Onboarding /></Protected>} />
      <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
      <Route path="/market" element={<Protected><Market /></Protected>} />
      <Route path="/marketplace" element={<Protected><Marketplace /></Protected>} />
      <Route path="/logistics" element={<Protected><Logistics /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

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
