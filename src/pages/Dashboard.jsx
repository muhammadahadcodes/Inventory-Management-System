import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import StaffDashboard from "./StaffDashboard";
import { base44 } from "@/api/base44Client";
import {
  Package, ShoppingCart, DollarSign, AlertTriangle,
  BarChart2, RefreshCw, TrendingUp, Plus,
  Users, ArrowRight, Zap, Activity, Star
} from "lucide-react";
import AIInsightsPanel from "@/components/dashboard/AIInsightsPanel";
import { formatNum, formatCurrency } from "@/lib/formatNumber";
import { useAppSettings } from "@/lib/AppSettingsContext";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend
} from "recharts";

const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export default function Dashboard() {
  const auth = localStorage.getItem("ims_auth");
  const session = auth ? JSON.parse(auth) : {};
  if (session.role === "staff") return <StaffDashboard />;
  return <AdminDashboard />;
}

function AdminDashboard() {
  const navigate = useNavigate();
  const { t } = useAppSettings();
  const [stats, setStats] = useState({ totalProducts: 0, todaySales: 0, todayRevenue: 0, todayProfit: 0, lowStock: 0, totalCustomers: 0, weekRevenue: 0 });
  const [lowStockItems, setLowStockItems] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().split("T")[0];

  const loadStats = async () => {
    setLoading(true);
    const [products, allSales, customers] = await Promise.all([
      base44.entities.Product.list(),
      base44.entities.Sale.list("-created_date", 500),
      base44.entities.Customer.list(),
    ]);

    const todaySalesArr = allSales.filter(s => s.date === today);
    const low = products.filter(p => p.quantity <= p.min_stock);
    const todayRevenue = todaySalesArr.reduce((sum, s) => sum + (s.total_price || 0), 0);
    const uniqueReceipts = new Set(todaySalesArr.map(s => s.receipt_id)).size;

    // Profit calculation using cost_price
    const productMap = {};
    products.forEach(p => { productMap[p.id] = p; });
    const todayProfit = todaySalesArr.reduce((sum, s) => {
      const prod = productMap[s.product_id];
      const cost = prod?.cost_price || 0;
      return sum + ((s.unit_price || 0) - cost) * (s.quantity || 0);
    }, 0);

    // Week revenue
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const weekSales = allSales.filter(s => s.date >= weekAgo);
    const weekRevenue = weekSales.reduce((sum, s) => sum + (s.total_price || 0), 0);

    // Build 7-day chart data
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dStr = d.toISOString().split("T")[0];
      const dayLabel = d.toLocaleDateString("en-PK", { weekday: "short" });
      const daySales = allSales.filter(s => s.date === dStr);
      days.push({
        day: dayLabel,
        revenue: Math.round(daySales.reduce((sum, s) => sum + (s.total_price || 0), 0)),
        sales: new Set(daySales.map(s => s.receipt_id)).size,
      });
    }
    setChartData(days);

    // Category distribution
    const catMap = {};
    products.forEach(p => {
      const cat = p.category || "Other";
      catMap[cat] = (catMap[cat] || 0) + 1;
    });
    setCategoryData(Object.entries(catMap).map(([name, value]) => ({ name, value })));

    // Top products by sales
    const productSales = {};
    allSales.forEach(s => {
      if (!productSales[s.product_name]) productSales[s.product_name] = 0;
      productSales[s.product_name] += s.total_price || 0;
    });
    const top = Object.entries(productSales)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, revenue]) => ({ name: name.length > 15 ? name.slice(0, 15) + "…" : name, revenue: Math.round(revenue) }));
    setTopProducts(top);

    setStats({ totalProducts: products.length, todaySales: uniqueReceipts, todayRevenue, todayProfit, lowStock: low.length, totalCustomers: customers.length, weekRevenue });
    setLowStockItems(low.slice(0, 5));

    // Recent receipts
    const receiptMap = {};
    allSales.slice(0, 50).forEach(s => {
      if (!receiptMap[s.receipt_id]) receiptMap[s.receipt_id] = { id: s.receipt_id, date: s.date, total: 0, items: 0 };
      receiptMap[s.receipt_id].total += s.total_price || 0;
      receiptMap[s.receipt_id].items += s.quantity || 0;
    });
    setRecentSales(Object.values(receiptMap).slice(0, 6));
    setLoading(false);
  };

  useEffect(() => {
    if (!localStorage.getItem("ims_auth")) { navigate("/"); return; }
    loadStats();
  }, []);

  const statCards = [
    { labelKey: "totalProducts",  value: formatNum(stats.totalProducts),     icon: Package,       color: "blue",   sub: "items in inventory" },
    { labelKey: "todaySales",     value: formatNum(stats.todaySales),        icon: ShoppingCart,  color: "green",  sub: "transactions today" },
    { labelKey: "todayRevenue",   value: formatCurrency(stats.todayRevenue), icon: DollarSign,    color: "purple", sub: `Week: ${formatCurrency(stats.weekRevenue)}` },
    { labelKey: "todayProfit",    value: formatCurrency(stats.todayProfit),  icon: TrendingUp,    color: "green",  sub: "gross profit today" },
    { labelKey: "lowStockItems",  value: formatNum(stats.lowStock),          icon: AlertTriangle, color: "red",    sub: "need restocking" },
    { labelKey: "customers",      value: formatNum(stats.totalCustomers),    icon: Users,         color: "cyan",   sub: "registered customers" },
  ];

  const colorMap = {
    blue:   { bg: "bg-blue-50",   text: "text-blue-600",   icon: "text-blue-600",   border: "border-blue-100" },
    green:  { bg: "bg-green-50",  text: "text-green-600",  icon: "text-green-600",  border: "border-green-100" },
    purple: { bg: "bg-purple-50", text: "text-purple-600", icon: "text-purple-600", border: "border-purple-100" },
    red:    { bg: "bg-red-50",    text: "text-red-600",    icon: "text-red-600",    border: "border-red-100" },
    cyan:   { bg: "bg-cyan-50",   text: "text-cyan-600",   icon: "text-cyan-600",   border: "border-cyan-100" },
  };

  // Top selling product insight
  const topProduct = topProducts[0];

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">{t("dashboard")}</h2>
          <p className="text-muted-foreground text-sm mt-0.5">{t("welcomeBack")} {t("happeningToday")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/products"
            className="hidden sm:flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-primary/25">
            <Plus className="w-4 h-4" /> Add Product
          </Link>
          <button onClick={loadStats}
            className="flex items-center gap-2 bg-card border border-border text-muted-foreground px-4 py-2 rounded-xl hover:bg-secondary text-sm font-medium transition-colors shadow-sm">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            {t("refresh")}
          </button>
        </div>
      </div>

      {/* Low Stock Banner */}
      {stats.lowStock > 0 && !loading && (
        <div className="flex items-center gap-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-2xl px-5 py-3.5">
          <div className="w-8 h-8 bg-red-100 dark:bg-red-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <div className="flex-1">
            <span className="text-red-700 dark:text-red-400 font-semibold text-sm">{stats.lowStock} {t("needsRestocking")} — </span>
            <span className="text-red-600 dark:text-red-500 text-sm">{lowStockItems.map(p => p.name).join(", ")}{lowStockItems.length < stats.lowStock ? "..." : ""}</span>
          </div>
          <Link to="/alerts" className="flex items-center gap-1 text-red-600 text-xs font-medium hover:underline flex-shrink-0">{t("viewAll")} <ArrowRight className="w-3 h-3" /></Link>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map(({ labelKey, value, icon: Icon, color, sub }) => {
          const c = colorMap[color] || colorMap.blue;
          return (
            <div key={labelKey} className="bg-card rounded-2xl border border-border p-4 hover:shadow-md transition-all duration-200 overflow-hidden group">
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 ${c.bg} rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                  <Icon className={`w-4 h-4 ${c.icon}`} />
                </div>
              </div>
              <p className={`text-xl font-bold ${c.text} truncate`} title={loading ? "—" : value}>{loading ? "—" : value}</p>
              <p className="text-muted-foreground text-xs mt-1 font-medium truncate">{t(labelKey)}</p>
              <p className="text-muted-foreground/60 text-xs mt-0.5 truncate">{sub}</p>
            </div>
          );
        })}
      </div>

      {/* Mini Insight Cards */}
      {!loading && (topProduct || stats.lowStock > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {topProduct && (
            <div className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-500/10 dark:to-orange-500/10 border border-yellow-200 dark:border-yellow-500/20 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                <Star className="w-5 h-5 text-yellow-600" />
              </div>
              <div className="min-w-0">
                <p className="text-yellow-700 dark:text-yellow-400 text-xs font-semibold uppercase tracking-wide">Top Selling</p>
                <p className="font-bold text-foreground text-sm truncate">{topProduct.name}</p>
                <p className="text-yellow-600 dark:text-yellow-500 text-xs">Rs.{topProduct.revenue?.toLocaleString()}</p>
              </div>
            </div>
          )}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-500/10 dark:to-indigo-500/10 border border-blue-200 dark:border-blue-500/20 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <ShoppingCart className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-blue-700 dark:text-blue-400 text-xs font-semibold uppercase tracking-wide">Today Orders</p>
              <p className="font-bold text-foreground text-2xl">{stats.todaySales}</p>
              <p className="text-blue-600 dark:text-blue-500 text-xs">transactions</p>
            </div>
          </div>
          {stats.lowStock > 0 && (
            <div className="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-500/10 dark:to-rose-500/10 border border-red-200 dark:border-red-500/20 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 dark:bg-red-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-red-700 dark:text-red-400 text-xs font-semibold uppercase tracking-wide">Low Stock</p>
                <p className="font-bold text-foreground text-2xl">{stats.lowStock}</p>
                <p className="text-red-600 dark:text-red-500 text-xs">need restocking</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Insights Panel */}
      <AIInsightsPanel />

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Revenue Area Chart */}
        <div className="xl:col-span-2 bg-card rounded-2xl border border-border p-5 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-foreground">{t("revenueTrend")}</h3>
              <p className="text-muted-foreground text-xs mt-0.5">{t("last7Days")}</p>
            </div>
            <div className="flex items-center gap-1.5 text-green-600 text-xs font-medium bg-green-50 dark:bg-green-500/10 px-3 py-1.5 rounded-full">
              <TrendingUp className="w-3 h-3" /> 7-day view
            </div>
          </div>
          {loading ? (
            <div className="h-52 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                <p className="text-muted-foreground text-sm">Loading chart...</p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(221,83%,53%)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="hsl(221,83%,53%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, boxShadow: "0 8px 30px rgba(0,0,0,0.12)", fontSize: 12, color: "hsl(var(--foreground))" }}
                  formatter={(v) => [`Rs. ${v}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="revenue" stroke="hsl(221,83%,53%)" strokeWidth={3} fill="url(#revGradient)" dot={{ fill: "hsl(221,83%,53%)", r: 4, strokeWidth: 0 }} activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Category Donut */}
        <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
          <div className="mb-5">
            <h3 className="font-semibold text-foreground">{t("categories")}</h3>
            <p className="text-muted-foreground text-xs mt-0.5">{t("productDist")}</p>
          </div>
          {loading || categoryData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">{t("noData")}</div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="45%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value"
                  label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 10, fontSize: 12, color: "hsl(var(--foreground))" }} formatter={(v, n) => [v + " items", n]} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Top Products Bar Chart */}
        <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-foreground">{t("topProducts")}</h3>
              <p className="text-muted-foreground text-xs mt-0.5">{t("byRevenue")}</p>
            </div>
            <Activity className="w-4 h-4 text-muted-foreground" />
          </div>
          {loading || topProducts.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">No sales data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 10, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--foreground))" }} axisLine={false} tickLine={false} width={85} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 10, fontSize: 12, color: "hsl(var(--foreground))" }} formatter={(v) => [`Rs. ${v}`, "Revenue"]} />
                <Bar dataKey="revenue" radius={[0, 8, 8, 0]}>
                  {topProducts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">{t("recentTransactions")}</h3>
              <p className="text-muted-foreground text-xs mt-0.5">{t("latestSales")}</p>
            </div>
            <Link to="/billing" className="flex items-center gap-1.5 text-primary text-xs font-semibold hover:underline bg-primary/5 px-3 py-1.5 rounded-lg">
              <Zap className="w-3 h-3" /> {t("newSale")}
            </Link>
          </div>
          {loading ? (
            <div className="py-10 text-center text-muted-foreground text-sm">{t("loading")}</div>
          ) : recentSales.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground text-sm">No transactions yet</div>
          ) : (
            <div className="divide-y divide-border">
              {recentSales.map(r => (
                <div key={r.id} className="flex items-center gap-4 px-5 py-3 hover:bg-secondary/50 transition-colors">
                  <div className="w-8 h-8 bg-blue-50 dark:bg-blue-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <ShoppingCart className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground font-mono">{r.id?.slice(-8)}</p>
                    <p className="text-xs text-muted-foreground">{r.date} · {r.items} items</p>
                  </div>
                  <span className="text-sm font-bold text-green-600 bg-green-50 dark:bg-green-500/10 px-2.5 py-1 rounded-lg">Rs.{Math.round(r.total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock Quick View */}
      {lowStockItems.length > 0 && (
        <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <h3 className="font-semibold text-foreground">{t("restockRequired")}</h3>
            </div>
            <Link to="/alerts" className="text-primary text-xs font-medium flex items-center gap-1 hover:underline">
              {t("viewAll")} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary">
                <tr>
                  {[t("name"), t("category"), t("quantity"), t("status")].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lowStockItems.map(p => (
                  <tr key={p.id} className="hover:bg-secondary/50 transition-colors">
                    <td className="px-5 py-3 font-medium text-foreground">{p.name}</td>
                    <td className="px-5 py-3 text-muted-foreground">{p.category || "—"}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${p.quantity === 0 ? "text-red-600" : "text-yellow-600"}`}>{p.quantity}</span>
                        <span className="text-muted-foreground text-xs">/ {p.min_stock} min</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {p.quantity === 0
                        ? <span className="bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 px-2.5 py-1 rounded-full text-xs font-medium">Out of Stock</span>
                        : <span className="bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 px-2.5 py-1 rounded-full text-xs font-medium">Low Stock</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}