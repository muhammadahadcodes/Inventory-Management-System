import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import {
  LayoutDashboard, Package, ShoppingCart, Truck,
  BarChart2, Bell, LogOut, ShoppingBag, Menu, X,
  Users, ChevronRight, Shield, Settings2, RotateCcw
} from "lucide-react";
import { useState, useEffect } from "react";
import { useAppSettings } from "@/lib/AppSettingsContext";

const NAV_KEYS = [
  { path: "/dashboard", key: "dashboard",  icon: LayoutDashboard, roles: ["admin", "staff"] },
  { path: "/products",  key: "products",   icon: Package,          roles: ["admin", "staff"] },
  { path: "/billing",   key: "billing",    icon: ShoppingCart,     roles: ["admin", "staff"] },
  { path: "/customers", key: "customers",  icon: Users,            roles: ["admin", "staff"] },
  { path: "/suppliers", key: "suppliers",  icon: Truck,            roles: ["admin"] },
  { path: "/reports",   key: "reports",    icon: BarChart2,        roles: ["admin"] },
  { path: "/alerts",    key: "alerts",     icon: Bell,             roles: ["admin", "staff"] },
  { path: "/returns",   key: "returns",    icon: RotateCcw,        roles: ["admin", "staff"] },
  { path: "/settings",  key: "settings",   icon: Settings2,        roles: ["admin"] },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useAppSettings();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [session, setSession] = useState(null);

  useEffect(() => {
    const auth = localStorage.getItem("ims_auth");
    if (!auth) { navigate("/"); return; }
    setSession(JSON.parse(auth));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("ims_auth");
    navigate("/");
  };

  const role = session?.role || "staff";
  const navItems = NAV_KEYS.filter(n => n.roles.includes(role)).map(n => ({ ...n, label: t(n.key) }));
  const currentPage = NAV_KEYS.find(n => n.path === location.pathname);

  return (
    <div className="min-h-screen bg-background flex font-inter">
      {/* Sidebar — fixed on all screen sizes */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-sidebar flex flex-col h-screen
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0 shadow-2xl
      `}>
        {/* Brand */}
        <div className="flex-shrink-0 flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
            <ShoppingBag className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-sm leading-tight">ShopManager</p>
            <p className={`text-xs font-medium capitalize ${role === "admin" ? "text-blue-400" : "text-green-400"}`}>{role === "admin" ? t("adminEdition") : t("staffEdition")}</p>
          </div>
          <button className="lg:hidden text-sidebar-foreground/60 hover:text-white" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav label */}
        <div className="flex-shrink-0 px-5 pt-5 pb-2">
          <p className="text-sidebar-foreground/40 text-xs font-semibold uppercase tracking-widest">Navigation</p>
        </div>

        {/* Nav — scrollable middle */}
        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-0.5 scrollbar-hide min-h-0">
          {navItems.map(({ path, label, icon: Icon }) => {
            const active = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group
                  ${active
                    ? "bg-sidebar-primary text-white shadow-lg shadow-blue-500/20"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  }`}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${active ? "text-white" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground"}`} />
                <span className="flex-1 truncate">{label}</span>
                {active && <ChevronRight className="w-3.5 h-3.5 opacity-70 flex-shrink-0" />}
              </Link>
            );
          })}
        </nav>

        {/* Bottom — always visible, never scrolls away */}
        <div className="flex-shrink-0 px-3 py-4 border-t border-sidebar-border space-y-1">
          <div className="flex items-center gap-3 px-3 py-2 mb-1">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${role === "admin" ? "bg-blue-500/30" : "bg-green-500/30"}`}>
              <span className={`text-xs font-bold uppercase ${role === "admin" ? "text-blue-300" : "text-green-300"}`}>
                {(session?.user || "?")[0]}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sidebar-foreground text-xs font-semibold truncate">{session?.user || "—"}</p>
              </div>
              <span className={`text-xs font-medium capitalize px-1.5 py-0.5 rounded inline-block mt-0.5 ${role === "admin" ? "bg-blue-500/20 text-blue-300" : "bg-green-500/20 text-green-300"}`}>
                {role}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-sidebar-foreground/60 hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {t("signOut")}
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main content — offset by sidebar width on lg+ */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Top bar */}
        <header className="bg-card border-b border-border px-4 lg:px-6 py-3.5 flex items-center gap-4 sticky top-0 z-30 shadow-sm">
          <button className="lg:hidden text-muted-foreground hover:text-foreground" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-foreground font-semibold text-sm truncate">{currentPage ? t(currentPage.key) : "ShopManager"}</h1>
            <p className="text-muted-foreground text-xs hidden sm:block">
              {new Date().toLocaleDateString("en-PK", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold capitalize ${role === "admin" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"}`}>
              <Shield className="w-3 h-3" />
              {role === "admin" ? "Admin" : "Staff"}
            </div>
            <Link to="/alerts" className="relative p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors">
              <Bell className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 lg:p-6 animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}