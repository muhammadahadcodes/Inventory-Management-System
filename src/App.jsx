import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

// Pages
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import StaffDashboard from './pages/StaffDashboard';
import Products from './pages/Products';
import Billing from './pages/Billing';
import Suppliers from './pages/Suppliers';
import Reports from './pages/Reports';
import Alerts from './pages/Alerts';
import Customers from './pages/Customers';
import Settings from './pages/Settings';
import Returns from './pages/Returns';
import Layout from './components/Layout';
import RoleGuard from './components/RoleGuard';
import { AppSettingsProvider } from './lib/AppSettingsContext';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      {/* Login / Home */}
      <Route path="/" element={<Home />} />

      {/* Protected App (with sidebar layout) */}
      <Route element={<Layout />}>
        <Route path="/dashboard"  element={<Dashboard />} />
        <Route path="/products"   element={<Products />} />
        <Route path="/billing"    element={<Billing />} />
        <Route path="/customers"  element={<Customers />} />
        <Route path="/suppliers"  element={<RoleGuard allowed={["admin"]}><Suppliers /></RoleGuard>} />
        <Route path="/reports"    element={<RoleGuard allowed={["admin"]}><Reports /></RoleGuard>} />
        <Route path="/alerts"     element={<Alerts />} />
        <Route path="/returns"    element={<Returns />} />
        <Route path="/settings"   element={<RoleGuard allowed={["admin"]}><Settings /></RoleGuard>} />
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppSettingsProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AppSettingsProvider>
    </AuthProvider>
  );
}

export default App;