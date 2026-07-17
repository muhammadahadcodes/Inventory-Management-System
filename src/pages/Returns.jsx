import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { RotateCcw, Search, CheckCircle, AlertTriangle, Package, X, RefreshCw } from "lucide-react";

export default function Returns() {
  const navigate = useNavigate();
  const [receipts, setReceipts] = useState([]);
  const [allSales, setAllSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [returnItems, setReturnItems] = useState({});
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem("ims_auth")) { navigate("/"); return; }
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [sales, prods] = await Promise.all([
      base44.entities.Sale.list("-created_date", 500),
      base44.entities.Product.list(),
    ]);
    setAllSales(sales);
    setProducts(prods);

    // Group into receipts
    const map = {};
    sales.forEach(s => {
      if (!map[s.receipt_id]) map[s.receipt_id] = { id: s.receipt_id, date: s.date, items: [], total: 0 };
      map[s.receipt_id].items.push(s);
      map[s.receipt_id].total += s.total_price || 0;
    });
    setReceipts(Object.values(map).sort((a, b) => b.date.localeCompare(a.date)));
    setLoading(false);
  };

  const filteredReceipts = useMemo(() => {
    if (!search.trim()) return receipts.slice(0, 20);
    const kw = search.toLowerCase();
    return receipts.filter(r =>
      r.id.toLowerCase().includes(kw) ||
      r.items.some(i => i.product_name.toLowerCase().includes(kw))
    ).slice(0, 20);
  }, [receipts, search]);

  const selectReceipt = (r) => {
    setSelectedReceipt(r);
    const init = {};
    r.items.forEach(i => { init[i.id] = 0; });
    setReturnItems(init);
    setSuccess(null);
  };

  const refundTotal = selectedReceipt
    ? selectedReceipt.items.reduce((sum, item) => {
        const qty = returnItems[item.id] || 0;
        return sum + qty * (item.unit_price || 0);
      }, 0)
    : 0;

  const processReturn = async () => {
    const itemsToReturn = selectedReceipt.items.filter(i => (returnItems[i.id] || 0) > 0);
    if (itemsToReturn.length === 0) { alert("Select at least one item to return."); return; }

    setProcessing(true);
    for (const item of itemsToReturn) {
      const qty = returnItems[item.id];
      // Restore stock
      const product = products.find(p => p.id === item.product_id);
      if (product) {
        await base44.entities.Product.update(product.id, { quantity: product.quantity + qty });
      }
      // Log activity
      const auth = JSON.parse(localStorage.getItem("ims_auth") || "{}");
      await base44.entities.ActivityLog.create({
        user: auth.user || "Staff",
        role: auth.role || "staff",
        action: "Return Processed",
        details: `Returned ${qty}× ${item.product_name} from receipt ${selectedReceipt.id.slice(-8)} · Refund: Rs.${(qty * item.unit_price).toFixed(0)}`,
        timestamp: new Date().toISOString(),
      });
    }
    setSuccess({
      receiptId: selectedReceipt.id,
      items: itemsToReturn.map(i => ({ name: i.product_name, qty: returnItems[i.id], refund: returnItems[i.id] * i.unit_price })),
      total: refundTotal,
    });
    setProcessing(false);
    setSelectedReceipt(null);
    loadData();
  };

  return (
    <div className="space-y-5 animate-slide-in">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Returns & Refunds</h2>
        <p className="text-muted-foreground text-sm">Process item returns and issue refunds</p>
      </div>

      {success && (
        <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 rounded-2xl p-5">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-green-800 dark:text-green-300">Return Processed Successfully</h3>
              <p className="text-green-700 dark:text-green-400 text-sm mt-1">
                Receipt <span className="font-mono font-bold">{success.receiptId.slice(-8)}</span> · Total Refund: <span className="font-bold">Rs.{success.total.toFixed(0)}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {success.items.map((it, i) => (
                  <span key={i} className="bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 text-xs px-2.5 py-1 rounded-full font-medium">
                    {it.qty}× {it.name} — Rs.{it.refund.toFixed(0)}
                  </span>
                ))}
              </div>
            </div>
            <button onClick={() => setSuccess(null)} className="text-green-600 hover:text-green-800">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Receipt Search */}
        <div className="space-y-4">
          <div className="bg-card rounded-2xl border border-border p-4 shadow-sm">
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Search Receipt</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by receipt ID or product name…"
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
              />
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-border bg-secondary/50">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Recent Receipts</p>
            </div>
            {loading ? (
              <div className="py-10 text-center text-muted-foreground text-sm">Loading…</div>
            ) : filteredReceipts.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground text-sm">No receipts found</div>
            ) : (
              <div className="divide-y divide-border max-h-96 overflow-y-auto">
                {filteredReceipts.map(r => (
                  <button
                    key={r.id}
                    onClick={() => selectReceipt(r)}
                    className={`w-full flex items-center gap-4 px-4 py-3 hover:bg-secondary/50 transition-colors text-left ${selectedReceipt?.id === r.id ? "bg-primary/5 border-l-2 border-primary" : ""}`}
                  >
                    <div className="w-9 h-9 bg-blue-50 dark:bg-blue-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                      <RotateCcw className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-mono font-semibold text-foreground">{r.id.slice(-10)}</p>
                      <p className="text-xs text-muted-foreground">{r.date} · {r.items.length} item types</p>
                    </div>
                    <span className="text-sm font-bold text-green-600 bg-green-50 dark:bg-green-500/10 px-2.5 py-1 rounded-lg">
                      Rs.{Math.round(r.total)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Return Form */}
        <div>
          {!selectedReceipt ? (
            <div className="bg-card rounded-2xl border border-border h-full flex flex-col items-center justify-center p-10 text-center shadow-sm">
              <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
                <Package className="w-8 h-8 text-muted-foreground/40" />
              </div>
              <p className="font-semibold text-muted-foreground">Select a Receipt</p>
              <p className="text-muted-foreground/60 text-sm mt-1">Choose a receipt from the left to process a return</p>
            </div>
          ) : (
            <div className="bg-card rounded-2xl border border-border p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-foreground">Return Items</h3>
                  <p className="text-muted-foreground text-xs font-mono mt-0.5">{selectedReceipt.id.slice(-12)} · {selectedReceipt.date}</p>
                </div>
                <button onClick={() => setSelectedReceipt(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                {selectedReceipt.items.map(item => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-xl gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm truncate">{item.product_name}</p>
                      <p className="text-muted-foreground text-xs">Purchased: {item.quantity} × Rs.{item.unit_price?.toFixed(0)}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => setReturnItems(prev => ({ ...prev, [item.id]: Math.max(0, (prev[item.id] || 0) - 1) }))}
                        className="w-7 h-7 rounded-lg bg-card border border-border flex items-center justify-center hover:bg-secondary transition-colors text-foreground font-bold"
                      >−</button>
                      <span className="w-8 text-center font-bold text-foreground text-sm">{returnItems[item.id] || 0}</span>
                      <button
                        onClick={() => setReturnItems(prev => ({ ...prev, [item.id]: Math.min(item.quantity, (prev[item.id] || 0) + 1) }))}
                        className="w-7 h-7 rounded-lg bg-card border border-border flex items-center justify-center hover:bg-secondary transition-colors text-foreground font-bold"
                      >+</button>
                    </div>
                    <p className="w-20 text-right text-sm font-bold text-foreground">
                      Rs.{((returnItems[item.id] || 0) * (item.unit_price || 0)).toFixed(0)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-border pt-4 flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-xs">Total Refund</p>
                  <p className="text-2xl font-bold text-foreground">Rs.{refundTotal.toFixed(0)}</p>
                </div>
                <button
                  onClick={processReturn}
                  disabled={processing || refundTotal === 0}
                  className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50"
                >
                  {processing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                  {processing ? "Processing…" : "Process Return"}
                </button>
              </div>

              {refundTotal > 0 && (
                <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 rounded-xl px-4 py-3 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                  <p className="text-orange-700 dark:text-orange-400 text-xs">
                    Stock will be automatically restored. Refund of <strong>Rs.{refundTotal.toFixed(0)}</strong> should be issued to customer.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}