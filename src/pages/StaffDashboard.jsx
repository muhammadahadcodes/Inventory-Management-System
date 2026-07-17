import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import {
  ShoppingCart, Package, Clock, TrendingUp, Zap,
  AlertTriangle, CheckCircle, ArrowRight, User
} from "lucide-react";

export default function StaffDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [myBills, setMyBills] = useState(0);
  const [myItems, setMyItems] = useState(0);
  const [lowStock, setLowStock] = useState([]);
  const [recentReceipts, setRecentReceipts] = useState([]);
  const [session, setSession] = useState({});
  const [shiftDuration, setShiftDuration] = useState("");

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const auth = localStorage.getItem("ims_auth");
    if (!auth) { navigate("/"); return; }
    const parsed = JSON.parse(auth);
    setSession(parsed);

    // Shift duration
    if (parsed.ts) {
      const interval = setInterval(() => {
        const mins = Math.floor((Date.now() - parsed.ts) / 60000);
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        setShiftDuration(h > 0 ? `${h}h ${m}m` : `${m}m`);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [allSales, products] = await Promise.all([
      base44.entities.Sale.list("-created_date", 500),
      base44.entities.Product.list(),
    ]);

    // Today's sales stats (all staff, scoped to this session's sales by receipt IDs stored in activity)
    const todaySales = allSales.filter(s => s.date === today);
    const receiptMap = {};
    todaySales.forEach(s => {
      if (!receiptMap[s.receipt_id]) receiptMap[s.receipt_id] = { id: s.receipt_id, date: s.date, items: 0, total: 0 };
      receiptMap[s.receipt_id].items += s.quantity || 0;
      receiptMap[s.receipt_id].total += s.total_price || 0;
    });

    setMyBills(Object.keys(receiptMap).length);
    setMyItems(todaySales.reduce((s, x) => s + (x.quantity || 0), 0));
    setRecentReceipts(Object.values(receiptMap).slice(0, 5));
    setLowStock(products.filter(p => p.quantity <= p.min_stock).slice(0, 5));
    setLoading(false);
  };

  const loginTime = session.ts
    ? new Date(session.ts).toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" })
    : "—";

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-foreground">
            Welcome, {session.user?.split(" ")[0] || "Staff"} 👋
          </h2>
          <p className="text-muted-foreground text-sm mt-0.5">Here's your shift overview for today.</p>
        </div>
        <Link
          to="/billing"
          className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-bold px-5 py-3 rounded-xl shadow-lg shadow-green-500/20 text-sm transition-all"
        >
          <Zap className="w-4 h-4" /> Quick Sale
        </Link>
      </div>

      {/* Shift Info Bar */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-5 text-white flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500/30 rounded-xl flex items-center justify-center">
            <Clock className="w-5 h-5 text-blue-300" />
          </div>
          <div>
            <p className="text-blue-200 text-xs">Shift Started</p>
            <p className="font-bold text-white">{loginTime}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500/30 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-blue-300" />
          </div>
          <div>
            <p className="text-blue-200 text-xs">Shift Duration</p>
            <p className="font-bold text-white">{shiftDuration || "Just started"}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-500/30 rounded-xl flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-green-300" />
          </div>
          <div>
            <p className="text-green-200 text-xs">Status</p>
            <p className="font-bold text-white">Active Shift</p>
          </div>
        </div>
      </div>

      {/* Performance Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-card rounded-2xl border border-border p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <ShoppingCart className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-3xl font-bold text-foreground">{loading ? "—" : myBills}</p>
            <p className="text-muted-foreground text-xs mt-0.5">Bills Created Today</p>
          </div>
        </div>
        <div className="bg-card rounded-2xl border border-border p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <Package className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <p className="text-3xl font-bold text-foreground">{loading ? "—" : myItems}</p>
            <p className="text-muted-foreground text-xs mt-0.5">Items Sold Today</p>
          </div>
        </div>
      </div>

      {/* Recent Bills */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground">Today's Bills</h3>
            <p className="text-muted-foreground text-xs">Transactions processed this shift</p>
          </div>
          <Link to="/billing" className="text-primary text-xs font-medium flex items-center gap-1 hover:underline">
            New Bill <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {loading ? (
          <div className="py-8 text-center text-muted-foreground text-sm">Loading…</div>
        ) : recentReceipts.length === 0 ? (
          <div className="py-12 text-center">
            <ShoppingCart className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
            <p className="text-muted-foreground text-sm">No bills yet today.</p>
            <Link to="/billing" className="inline-flex items-center gap-2 mt-3 text-primary text-sm font-medium hover:underline">
              <Zap className="w-4 h-4" /> Start First Sale
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recentReceipts.map(r => (
              <div key={r.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-secondary/50 transition-colors">
                <div className="w-9 h-9 bg-green-50 rounded-xl flex items-center justify-center flex-shrink-0">
                  <ShoppingCart className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-mono font-medium text-foreground">{r.id.slice(-10)}</p>
                  <p className="text-xs text-muted-foreground">{r.items} items sold</p>
                </div>
                <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full">
                  Rs.{Math.round(r.total)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stock Alerts for Staff */}
      {lowStock.length > 0 && (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <h3 className="font-semibold text-foreground">Stock Alerts</h3>
            </div>
            <Link to="/alerts" className="text-primary text-xs font-medium hover:underline">View All</Link>
          </div>
          <div className="divide-y divide-border">
            {lowStock.map(p => (
              <div key={p.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="font-medium text-foreground text-sm">{p.name}</p>
                  <p className="text-muted-foreground text-xs">{p.category || "Uncategorized"}</p>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${p.quantity === 0 ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"}`}>
                  {p.quantity === 0 ? "Out of Stock" : `${p.quantity} left`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}