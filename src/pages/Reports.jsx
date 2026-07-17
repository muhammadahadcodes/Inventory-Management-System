import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { BarChart2, Calendar, TrendingUp, DollarSign, ShoppingBag, Download, RefreshCw } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from "recharts";

const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#f97316"];

export default function Reports() {
  const navigate = useNavigate();
  const [allSales, setAllSales] = useState([]);
  const [filter, setFilter] = useState("today");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);

  const today = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  useEffect(() => {
    if (!localStorage.getItem("ims_auth")) { navigate("/"); return; }
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    const data = await base44.entities.Sale.list("-created_date", 1000);
    setAllSales(data);
    setLoading(false);
  };

  const sales = useMemo(() => {
    if (filter === "today") return allSales.filter(s => s.date === today);
    if (filter === "weekly") return allSales.filter(s => s.date >= weekAgo);
    if (filter === "monthly") return allSales.filter(s => s.date >= monthAgo);
    if (filter === "custom" && startDate && endDate) return allSales.filter(s => s.date >= startDate && s.date <= endDate);
    return allSales;
  }, [allSales, filter, today, weekAgo, monthAgo, startDate, endDate]);

  const totalRevenue = useMemo(() => sales.reduce((sum, s) => sum + (s.total_price || 0), 0), [sales]);
  const totalQty = useMemo(() => sales.reduce((sum, s) => sum + (s.quantity || 0), 0), [sales]);
  const uniqueReceipts = useMemo(() => new Set(sales.map(s => s.receipt_id)).size, [sales]);
  const avgOrder = uniqueReceipts > 0 ? totalRevenue / uniqueReceipts : 0;

  // Daily revenue chart (last 30 days or filtered)
  const dailyChart = useMemo(() => {
    const days = {};
    sales.forEach(s => {
      if (!days[s.date]) days[s.date] = 0;
      days[s.date] += s.total_price || 0;
    });
    return Object.entries(days).sort((a, b) => a[0].localeCompare(b[0])).slice(-30).map(([date, revenue]) => ({
      date: date.slice(5),
      revenue: Math.round(revenue),
    }));
  }, [sales]);

  // Top products
  const topProducts = useMemo(() => {
    const map = {};
    sales.forEach(s => {
      if (!map[s.product_name]) map[s.product_name] = { name: s.product_name, revenue: 0, qty: 0 };
      map[s.product_name].revenue += s.total_price || 0;
      map[s.product_name].qty += s.quantity || 0;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 8).map(p => ({
      ...p,
      revenue: Math.round(p.revenue),
      name: p.name.length > 12 ? p.name.slice(0, 12) + "…" : p.name,
    }));
  }, [sales]);

  // Receipt list
  const receiptList = useMemo(() => {
    const map = {};
    sales.forEach(s => {
      if (!map[s.receipt_id]) map[s.receipt_id] = { id: s.receipt_id, date: s.date, items: [], total: 0 };
      map[s.receipt_id].items.push(s);
      map[s.receipt_id].total += s.total_price || 0;
    });
    return Object.values(map).sort((a, b) => b.date.localeCompare(a.date));
  }, [sales]);

  const exportCSV = () => {
    const rows = receiptList.map(r => [r.id, r.date, r.items.length, r.items.map(i => i.product_name).join("; "), r.total.toFixed(0)]);
    const csv = [["Receipt ID", "Date", "Items", "Products", "Total (Rs.)"], ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "sales_report.csv"; a.click();
  };

  return (
    <div className="space-y-5 animate-slide-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Sales Reports & Analytics</h2>
          <p className="text-muted-foreground text-sm">Comprehensive business intelligence</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCSV}
            className="flex items-center gap-2 bg-card border border-border text-foreground px-3 py-2 rounded-xl text-sm font-medium hover:bg-secondary shadow-sm">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button onClick={loadAll}
            className="flex items-center gap-2 bg-card border border-border text-foreground px-3 py-2 rounded-xl text-sm hover:bg-secondary shadow-sm">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-card rounded-2xl border border-border p-4 shadow-sm flex flex-wrap items-end gap-3">
        <div className="flex gap-1 bg-secondary p-1 rounded-xl">
          {[
            { key: "today", label: "Today" },
            { key: "weekly", label: "7 Days" },
            { key: "monthly", label: "30 Days" },
            { key: "all", label: "All Time" },
            { key: "custom", label: "Custom" },
          ].map(({ key, label }) => (
            <button key={key} onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {label}
            </button>
          ))}
        </div>
        {filter === "custom" && (
          <div className="flex items-end gap-2">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">From</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                className="border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">To</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                className="border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" />
            </div>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Transactions", value: uniqueReceipts, icon: ShoppingBag, color: "blue" },
          { label: "Items Sold", value: totalQty, icon: TrendingUp, color: "green" },
          { label: "Total Revenue", value: `Rs.${totalRevenue.toFixed(0)}`, icon: DollarSign, color: "purple" },
          { label: "Avg Order Value", value: `Rs.${avgOrder.toFixed(0)}`, icon: BarChart2, color: "orange" },
        ].map(({ label, value, icon: Icon, color }) => {
          const cols = {
            blue: "bg-blue-50 text-blue-600", green: "bg-green-50 text-green-600",
            purple: "bg-purple-50 text-purple-600", orange: "bg-orange-50 text-orange-600",
          };
          return (
            <div key={label} className="bg-card rounded-2xl border border-border p-5">
              <div className={`w-10 h-10 ${cols[color]} rounded-xl flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-foreground">{loading ? "—" : value}</p>
              <p className="text-muted-foreground text-xs mt-1">{label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Daily Revenue Line */}
        <div className="bg-card rounded-2xl border border-border p-5">
          <h3 className="font-semibold text-foreground mb-1">Daily Revenue</h3>
          <p className="text-muted-foreground text-xs mb-4">Sales trend over time</p>
          {loading || dailyChart.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-muted-foreground text-sm">No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={dailyChart} margin={{ left: -20, right: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} formatter={v => [`Rs.${v}`, "Revenue"]} />
                <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Products Bar */}
        <div className="bg-card rounded-2xl border border-border p-5">
          <h3 className="font-semibold text-foreground mb-1">Top Products</h3>
          <p className="text-muted-foreground text-xs mb-4">By revenue generated</p>
          {loading || topProducts.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-muted-foreground text-sm">No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 5, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} width={70} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} formatter={v => [`Rs.${v}`, "Revenue"]} />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[0, 6, 6, 0]}>
                  {topProducts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground">Transaction History</h3>
            <p className="text-muted-foreground text-xs">{receiptList.length} transactions</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary">
              <tr>
                {["Receipt ID", "Date", "Items", "Products", "Total"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={5} className="text-center py-10 text-muted-foreground">Loading…</td></tr>}
              {!loading && receiptList.length === 0 && (
                <tr><td colSpan={5} className="text-center py-10 text-muted-foreground">No sales for this period</td></tr>
              )}
              {receiptList.map(r => (
                <tr key={r.id} className="hover:bg-secondary/50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-primary">{r.id?.slice(-12)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.date}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="bg-secondary text-foreground px-2 py-0.5 rounded-full text-xs font-medium">{r.items.length}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{r.items.map(i => `${i.product_name}(×${i.quantity})`).join(", ")}</td>
                  <td className="px-4 py-3 font-bold text-green-600">Rs.{r.total.toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}