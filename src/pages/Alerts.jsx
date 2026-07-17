import { useEffect, useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { AlertTriangle, CheckCircle, Package, RefreshCw, TrendingDown, Zap, Brain, Bell, Send } from "lucide-react";

export default function Alerts() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [allSales, setAllSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState({});
  const [notified, setNotified] = useState({});

  useEffect(() => {
    if (!localStorage.getItem("ims_auth")) { navigate("/"); return; }
    const auth = JSON.parse(localStorage.getItem("ims_auth") || "{}");
    setSession(auth);
    loadData();
  }, []);

  const notifyAdmin = async (product) => {
    const auth = JSON.parse(localStorage.getItem("ims_auth") || "{}");
    await base44.entities.ActivityLog.create({
      user: auth.user || "Staff",
      role: auth.role || "staff",
      action: "Low Stock Alert",
      details: `Staff notified admin: "${product.name}" is ${product.quantity === 0 ? "out of stock" : `low (${product.quantity} left)`}. Please restock.`,
      timestamp: new Date().toISOString(),
    });
    setNotified(prev => ({ ...prev, [product.id]: true }));
  };

  const loadData = async () => {
    setLoading(true);
    const [prods, sales] = await Promise.all([
      base44.entities.Product.list(),
      base44.entities.Sale.list("-created_date", 500),
    ]);
    setProducts(prods);
    setAllSales(sales);
    setLoading(false);
  };

  const outOfStock = useMemo(() => products.filter(p => p.quantity === 0), [products]);
  const critical = useMemo(() => products.filter(p => p.quantity > 0 && p.quantity <= Math.floor(p.min_stock * 0.5)), [products]);
  const warning = useMemo(() => products.filter(p => p.quantity > Math.floor(p.min_stock * 0.5) && p.quantity <= p.min_stock), [products]);
  const healthy = useMemo(() => products.filter(p => p.quantity > p.min_stock), [products]);

  // AI Demand Forecasting: calculate avg daily sales for each product
  const forecasts = useMemo(() => {
    const last30days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const recentSales = allSales.filter(s => s.date >= last30days);
    const productSales = {};
    recentSales.forEach(s => {
      if (!productSales[s.product_id]) productSales[s.product_id] = 0;
      productSales[s.product_id] += s.quantity || 0;
    });

    return products
      .filter(p => productSales[p.id] > 0)
      .map(p => {
        const dailyAvg = (productSales[p.id] || 0) / 30;
        const daysLeft = dailyAvg > 0 ? Math.floor(p.quantity / dailyAvg) : 999;
        return { ...p, dailyAvg: dailyAvg.toFixed(1), daysLeft };
      })
      .filter(p => p.daysLeft <= 14)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [products, allSales]);

  const isStaff = session.role === "staff";

  const StockRow = ({ p, level }) => {
    const pct = p.min_stock > 0 ? Math.min(100, Math.round((p.quantity / p.min_stock) * 100)) : 0;
    const barColor = level === "ok" ? "bg-green-500" : level === "warning" ? "bg-yellow-400" : "bg-red-500";
    return (
      <tr className={`hover:bg-secondary/50 transition-colors ${level === "out" || level === "critical" ? "bg-red-50/40" : level === "warning" ? "bg-yellow-50/40" : ""}`}>
        <td className="px-4 py-3 font-semibold text-foreground">{p.name}</td>
        <td className="px-4 py-3">{p.category && <span className="bg-secondary text-muted-foreground px-2 py-0.5 rounded-full text-xs">{p.category}</span>}</td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <span className={`font-bold text-sm ${level === "out" || level === "critical" ? "text-red-600" : level === "warning" ? "text-yellow-600" : "text-green-600"}`}>{p.quantity}</span>
            <div className="w-16 bg-slate-200 rounded-full h-1.5">
              <div className={`h-1.5 rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        </td>
        <td className="px-4 py-3 text-muted-foreground text-sm">{p.min_stock}</td>
        <td className="px-4 py-3">
          {level === "out" && <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-2.5 py-1 rounded-full text-xs font-medium"><AlertTriangle className="w-3 h-3" /> Out of Stock</span>}
          {level === "critical" && <span className="inline-flex items-center gap-1 bg-red-100 text-red-600 px-2.5 py-1 rounded-full text-xs font-medium"><AlertTriangle className="w-3 h-3" /> Critical</span>}
          {level === "warning" && <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full text-xs font-medium"><AlertTriangle className="w-3 h-3" /> Low Stock</span>}
          {level === "ok" && <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-xs font-medium"><CheckCircle className="w-3 h-3" /> Healthy</span>}
        </td>
        {isStaff && (
          <td className="px-4 py-3">
            {level !== "ok" ? (
              notified[p.id] ? (
                <span className="inline-flex items-center gap-1 text-green-600 text-xs font-medium">
                  <CheckCircle className="w-3 h-3" /> Notified
                </span>
              ) : (
                <button
                  onClick={() => notifyAdmin(p)}
                  className="inline-flex items-center gap-1.5 bg-orange-100 hover:bg-orange-200 text-orange-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Bell className="w-3 h-3" /> Notify Admin
                </button>
              )
            ) : null}
          </td>
        )}
      </tr>
    );
  };

  const StockTable = ({ title, items, level, headerClass }) => items.length === 0 ? null : (
    <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
      <div className={`px-5 py-3.5 border-b flex items-center gap-2 ${headerClass}`}>
        <AlertTriangle className="w-4 h-4" />
        <h3 className="font-semibold">{title}</h3>
        <span className="ml-auto text-xs font-semibold bg-white/50 px-2 py-0.5 rounded-full">{items.length}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary">
            <tr>
              {["Product", "Category", "Stock", "Min Required", "Status", ...(isStaff ? ["Action"] : [])].map(h => (
                <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map(p => <StockRow key={p.id} p={p} level={level} />)}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 animate-slide-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Stock Alerts</h2>
          <p className="text-muted-foreground text-sm">Monitor inventory levels & AI predictions</p>
        </div>
        <button onClick={loadData}
          className="flex items-center gap-2 bg-white border border-border text-muted-foreground px-4 py-2 rounded-xl text-sm font-medium hover:bg-secondary shadow-sm">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Out of Stock", count: outOfStock.length, text: "text-red-600", bg: "bg-red-50", border: "border-red-100" },
          { label: "Critical",     count: critical.length,   text: "text-red-500", bg: "bg-red-50", border: "border-red-100" },
          { label: "Warning",      count: warning.length,    text: "text-yellow-600", bg: "bg-yellow-50", border: "border-yellow-100" },
          { label: "Healthy",      count: healthy.length,    text: "text-green-600", bg: "bg-green-50", border: "border-green-100" },
        ].map(({ label, count, text, bg, border }) => (
          <div key={label} className={`${bg} border ${border} rounded-2xl p-4 text-center`}>
            <p className={`text-3xl font-bold ${text}`}>{loading ? "—" : count}</p>
            <p className="text-muted-foreground text-xs mt-1 font-medium">{label}</p>
          </div>
        ))}
      </div>

      {/* AI Demand Forecasting */}
      {forecasts.length > 0 && (
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-5 text-white shadow-xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-500/30 rounded-xl flex items-center justify-center">
              <Brain className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <h3 className="font-bold">AI Demand Forecast</h3>
              <p className="text-blue-200 text-xs">Based on last 30 days sales data</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5 bg-blue-500/20 text-blue-200 px-3 py-1.5 rounded-full text-xs font-medium">
              <Zap className="w-3 h-3" /> Smart Prediction
            </div>
          </div>
          <div className="space-y-2">
            {forecasts.slice(0, 5).map(p => (
              <div key={p.id} className="flex items-center gap-4 bg-white/5 rounded-xl px-4 py-3">
                <div className="flex-1">
                  <p className="font-semibold text-sm">{p.name}</p>
                  <p className="text-blue-300 text-xs">Daily avg: {p.dailyAvg} units/day · Current stock: {p.quantity}</p>
                </div>
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${
                  p.daysLeft <= 2 ? "bg-red-500/20 text-red-300" :
                  p.daysLeft <= 7 ? "bg-yellow-500/20 text-yellow-300" :
                  "bg-blue-500/20 text-blue-300"
                }`}>
                  <TrendingDown className="w-3 h-3" />
                  {p.daysLeft <= 0 ? "Out now!" : `~${p.daysLeft} days left`}
                </div>
                <Link to="/suppliers" className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 text-xs px-3 py-1.5 rounded-lg transition-colors font-medium">
                  Reorder
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && <div className="text-center py-10 text-muted-foreground">Loading stock data…</div>}

      {!loading && outOfStock.length === 0 && critical.length === 0 && warning.length === 0 && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-10 text-center">
          <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-3" />
          <h3 className="font-bold text-green-800 text-lg">All Stock Levels Healthy!</h3>
          <p className="text-green-600 text-sm mt-1">No stock alerts at this time.</p>
        </div>
      )}

      <StockTable title="Out of Stock" items={outOfStock} level="out" headerClass="bg-red-50 text-red-700 border-red-100" />
      <StockTable title="Critical Stock" items={critical} level="critical" headerClass="bg-red-50 text-red-600 border-red-100" />
      <StockTable title="Low Stock Warning" items={warning} level="warning" headerClass="bg-yellow-50 text-yellow-700 border-yellow-100" />

      {healthy.length > 0 && (
        <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b bg-green-50 text-green-700 border-green-100 flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <h3 className="font-semibold">Healthy Stock</h3>
            <span className="ml-auto text-xs font-semibold bg-white/50 px-2 py-0.5 rounded-full">{healthy.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary">
                <tr>{["Product", "Category", "Stock", "Min Required", "Status"].map(h => (
                  <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                ))}
                {isStaff && <th className="text-left px-4 py-2.5 text-muted-foreground font-medium text-xs uppercase tracking-wide">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {healthy.map(p => <StockRow key={p.id} p={p} level="ok" />)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="text-center pb-2">
        <Link to="/products" className="inline-flex items-center gap-2 text-primary hover:underline text-sm font-medium">
          <Package className="w-4 h-4" /> Manage Products & Update Stock
        </Link>
      </div>
    </div>
  );
}