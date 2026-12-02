import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Rewards from "./pages/Rewards";
import CoinHistory from "./pages/CoinHistory";
import ShareLinks from "./pages/ShareLinks";
import ChangePassword from "./pages/ChangePassword";
import Admin from "./pages/Admin";
import BypassCoin from "./pages/BypassCoin";
import DailyCheckin from "./pages/DailyCheckin";
import Leaderboard from "./pages/Leaderboard";
import Profile from "./pages/Profile";
import UgphoneActivate from "./pages/UgphoneActivate";
import Notifications from "./pages/Notifications";
import Achievements from "./pages/Achievements";
import LoginHistory from "./pages/LoginHistory";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import CookiePolicy from "./pages/CookiePolicy";
import CookieConsent from "./components/CookieConsent";
import LinkTasks from "./pages/LinkTasks";
import LinkVerify from "./pages/LinkVerify";
import NotFound from "./pages/NotFound";
import Shop from "./pages/Shop";
import ShopProductDetail from "./pages/ShopProductDetail";
import ShopOrders from "./pages/ShopOrders";
import AdminShop from "./pages/AdminShop";
import UserSettings from "./pages/UserSettings";
import XCloudControl from './pages/XCloudControl';
import XCloudRent from "./pages/XCloudRent";
import Support from "./pages/Support";
import TopUp from "./pages/TopUp";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<PublicRoute><Index /></PublicRoute>} />
    <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="/ugphone" element={<ProtectedRoute><UgphoneActivate /></ProtectedRoute>} />
    <Route path="/xcloud/control/:id" element={<ProtectedRoute><XCloudControl /></ProtectedRoute>} />
    <Route path="/xcloud" element={<ProtectedRoute><XCloudRent /></ProtectedRoute>} />
    <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
    <Route path="/topup" element={<ProtectedRoute><TopUp /></ProtectedRoute>} />
    <Route path="/checkin" element={<ProtectedRoute><DailyCheckin /></ProtectedRoute>} />
    <Route path="/tasks" element={<ProtectedRoute><Tasks /></ProtectedRoute>} />
    <Route path="/rewards" element={<ProtectedRoute><Rewards /></ProtectedRoute>} />
    <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
    <Route path="/history" element={<ProtectedRoute><CoinHistory /></ProtectedRoute>} />
    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    <Route path="/share" element={<ProtectedRoute><ShareLinks /></ProtectedRoute>} />
    <Route path="/shop" element={<ProtectedRoute><Shop /></ProtectedRoute>} />
    <Route path="/shop/product/:id" element={<ProtectedRoute><ShopProductDetail /></ProtectedRoute>} />
    <Route path="/shop/orders" element={<ProtectedRoute><ShopOrders /></ProtectedRoute>} />
    <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
    <Route path="/achievements" element={<ProtectedRoute><Achievements /></ProtectedRoute>} />
    <Route path="/security" element={<ProtectedRoute><LoginHistory /></ProtectedRoute>} />
    <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
    <Route path="/settings" element={<ProtectedRoute><UserSettings /></ProtectedRoute>} />
    <Route path="/terms" element={<Terms />} />
    <Route path="/privacy" element={<Privacy />} />
    <Route path="/cookie-policy" element={<CookiePolicy />} />
    <Route path="/admin/*" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
    <Route path="/nhancoin" element={<BypassCoin />} />
    {/* LinkTasks merged into /tasks */}
    <Route path="/coin/verify" element={<ProtectedRoute><LinkVerify /></ProtectedRoute>} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
            <AppRoutes />
            <CookieConsent />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
