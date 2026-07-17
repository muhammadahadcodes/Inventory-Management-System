import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import {
  Search, Plus, Minus, Trash2, ShoppingCart, Printer,
  CheckCircle, User, Percent, CreditCard, Smartphone,
  Banknote, X, Zap
} from "lucide-react";
import PaymentModal from "@/components/PaymentModal";

const PAYMENT_METHODS = [
  { key: "cash", label: "Cash", icon: Banknote },
  { key: "card", label: "Card", icon: CreditCard },
  { key: "easypaisa", label: "EasyPaisa", icon: Smartphone },
  { key: "jazzcash", label: "JazzCash", icon: Smartphone },
];

export default function Billing() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [cart, setCart] = useState([]);
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [discountType, setDiscountType] = useState("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [taxRate, setTaxRate] = useState("0");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [useLoyalty, setUseLoyalty] = useState(false);
  const [cashReceived, setCashReceived] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState(false);
  const receiptRef = useRef();
  const searchRef = useRef();

  useEffect(() => {
    if (!localStorage.getItem("ims_auth")) { navigate("/"); return; }
    Promise.all([loadProducts(), loadCustomers()]);
    // Auto-focus search on mount
    setTimeout(() => searchRef.current?.focus(), 100);
  }, []);

  const loadProducts = async () => { const d = await base44.entities.Product.list(); setProducts(d); };
  const loadCustomers = async () => { const d = await base44.entities.Customer.list(); setCustomers(d); };

  useEffect(() => {
    if (!search.trim()) { setSearchResults([]); return; }
    const kw = search.toLowerCase();
    setSearchResults(products.filter(p =>
      p.name.toLowerCase().includes(kw) || (p.category || "").toLowerCase().includes(kw) || (p.barcode || "").includes(kw)
    ).slice(0, 8));
  }, [search, products]);

  const filteredCustomers = customerSearch
    ? customers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone.includes(customerSearch))
    : customers.slice(0, 5);

  const addToCart = useCallback((product) => {
    const existing = cart.find(c => c.product_id === product.id);
    if (existing) {
      if (existing.qty >= product.quantity) { alert(`Only ${product.quantity} units in stock.`); return; }
      setCart(prev => prev.map(c => c.product_id === product.id ? { ...c, qty: c.qty + 1 } : c));
    } else {
      if (product.quantity < 1) { alert(`"${product.name}" is out of stock!`); return; }
      setCart(prev => [...prev, { product_id: product.id, name: product.name, price: product.price, qty: 1, available: product.quantity }]);
    }
    setSearch(""); setSearchResults([]);
    setTimeout(() => searchRef.current?.focus(), 50);
  }, [cart]);

  // Keyboard shortcut: Enter to add first result, Escape to clear
  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter" && searchResults.length > 0) {
      e.preventDefault();
      addToCart(searchResults[0]);
    }
    if (e.key === "Escape") { setSearch(""); setSearchResults([]); }
  };

  const updateQty = (product_id, delta) => {
    setCart(cart.map(c => {
      if (c.product_id !== product_id) return c;
      const newQty = c.qty + delta;
      if (newQty < 1) return c;
      if (newQty > c.available) { alert("Not enough stock!"); return c; }
      return { ...c, qty: newQty };
    }));
  };

  const subtotal = cart.reduce((sum, c) => sum + c.price * c.qty, 0);
  const discountAmt = discountValue
    ? discountType === "percent"
      ? (subtotal * parseFloat(discountValue || 0)) / 100
      : parseFloat(discountValue || 0)
    : 0;
  const afterDiscount = subtotal - discountAmt;
  const taxAmt = (afterDiscount * parseFloat(taxRate || 0)) / 100;
  const loyaltyDiscount = useLoyalty && selectedCustomer ? Math.min(selectedCustomer.loyalty_points * 0.5, afterDiscount * 0.1) : 0;
  const total = afterDiscount + taxAmt - loyaltyDiscount;
  const change = cashReceived ? Math.max(0, parseFloat(cashReceived) - total) : 0;

  const handleCheckout = () => {
    if (cart.length === 0) { alert("Cart is empty!"); return; }
    if (paymentMethod !== "cash") {
      setShowPaymentModal(true);
      return;
    }
    processCheckout(null);
  };

  const processCheckout = async (txnId) => {
    setShowPaymentModal(false);
    setSaving(true);
    const today = new Date().toISOString().split("T")[0];
    const receiptId = `RCP-${Date.now()}`;
    for (const item of cart) {
      await base44.entities.Sale.create({
        product_id: item.product_id, product_name: item.name,
        quantity: item.qty, unit_price: item.price,
        total_price: item.price * item.qty, receipt_id: receiptId, date: today,
      });
      const product = products.find(p => p.id === item.product_id);
      if (product) await base44.entities.Product.update(item.product_id, { quantity: Math.max(0, product.quantity - item.qty) });
    }
    if (selectedCustomer) {
      const pointsEarned = Math.floor(total / 100);
      const pointsUsed = useLoyalty ? Math.floor(loyaltyDiscount * 2) : 0;
      await base44.entities.Customer.update(selectedCustomer.id, {
        loyalty_points: Math.max(0, (selectedCustomer.loyalty_points || 0) + pointsEarned - pointsUsed),
        total_spent: (selectedCustomer.total_spent || 0) + total,
      });
    }
    setReceipt({ id: receiptId, items: [...cart], subtotal, discountAmt, taxAmt, loyaltyDiscount, total, date: new Date().toLocaleString("en-PK"), paymentMethod, txnId, customer: selectedCustomer, change: paymentMethod === "cash" ? change : 0 });
    setCart([]);
    setDiscountValue(""); setTaxRate("0"); setCashReceived(""); setUseLoyalty(false); setSelectedCustomer(null);
    // Log activity
    const auth = JSON.parse(localStorage.getItem("ims_auth") || "{}");
    try {
      await base44.entities.ActivityLog.create({
        user: auth.user || "unknown", role: auth.role || "staff",
        action: "Sale Completed",
        details: `Receipt ${receiptId} · ${cart.length} items · Rs.${total.toFixed(0)}`,
        timestamp: new Date().toISOString(),
      });
    } catch (_) {}
    setSaving(false);
    loadProducts(); loadCustomers();
  };

  const printReceipt = () => {
    const el = receiptRef.current;
    const win = window.open("", "_blank");
    win.document.write(`<html><head><title>Receipt</title><style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: 'Courier New', monospace; font-size: 12px; padding: 16px; max-width: 320px; margin: 0 auto; }
      .center { text-align: center; } .bold { font-weight: bold; }
      .row { display: flex; justify-content: space-between; margin: 3px 0; }
      .divider { border-top: 1px dashed #000; margin: 8px 0; }
      .big { font-size: 14px; } .small { font-size: 10px; color: #555; }
    </style></head><body>${el.innerHTML}</body></html>`);
    win.document.close(); win.print();
  };

  return (
    <div className="space-y-5 animate-slide-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Point of Sale</h2>
          <p className="text-muted-foreground text-sm">Create new sale transaction</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground bg-secondary px-3 py-2 rounded-xl">
          <Zap className="w-3.5 h-3.5 text-primary" />
          <span><kbd className="bg-white border border-border rounded px-1.5 py-0.5 font-mono text-xs">Enter</kbd> to add first result · <kbd className="bg-white border border-border rounded px-1.5 py-0.5 font-mono text-xs">Esc</kbd> to clear</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left: Search + Cart */}
        <div className="lg:col-span-3 space-y-4">
          {/* Product Search */}
          <div className="bg-card rounded-2xl border border-border p-4 shadow-sm">
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Search & Add Products</label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search by name, category or barcode… (Enter to add)"
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
              />
            </div>
            {searchResults.length > 0 && (
              <div className="mt-2 border border-border rounded-xl overflow-hidden shadow-lg divide-y divide-border">
                {searchResults.map(p => (
                  <button key={p.id} onClick={() => addToCart(p)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-primary/5 text-sm transition-colors text-left">
                    <div>
                      <span className="font-semibold text-foreground">{p.name}</span>
                      {p.category && <span className="text-muted-foreground ml-2 text-xs bg-secondary px-1.5 py-0.5 rounded">{p.category}</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-foreground">Rs.{p.price?.toFixed(0)}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.quantity < 1 ? "bg-red-100 text-red-600" : p.quantity <= p.min_stock ? "bg-yellow-100 text-yellow-600" : "bg-green-100 text-green-600"}`}>
                        {p.quantity} left
                      </span>
                      <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
                        <Plus className="w-4 h-4 text-white" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Customer */}
          <div className="bg-card rounded-2xl border border-border p-4 shadow-sm">
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Customer (Optional)</label>
            {selectedCustomer ? (
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center">
                    <User className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">{selectedCustomer.name}</p>
                    <p className="text-muted-foreground text-xs">{selectedCustomer.phone} · {selectedCustomer.loyalty_points || 0} pts</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {selectedCustomer.loyalty_points > 0 && (
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input type="checkbox" checked={useLoyalty} onChange={e => setUseLoyalty(e.target.checked)} className="rounded" />
                      <span className="text-blue-700 font-medium">Use points (−Rs.{loyaltyDiscount.toFixed(0)})</span>
                    </label>
                  )}
                  <button onClick={() => setSelectedCustomer(null)} className="p-1 text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input type="text" value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} placeholder="Search customer by name or phone…"
                    className="w-full pl-10 pr-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" />
                </div>
                {customerSearch && filteredCustomers.length > 0 && (
                  <div className="mt-2 border border-border rounded-xl overflow-hidden divide-y divide-border">
                    {filteredCustomers.map(c => (
                      <button key={c.id} onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-secondary text-left text-sm transition-colors">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <span className="font-medium text-foreground">{c.name}</span>
                          <span className="text-muted-foreground ml-2 text-xs">{c.phone}</span>
                        </div>
                        <span className="ml-auto text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">{c.loyalty_points || 0} pts</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cart */}
          <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
            <div className="px-4 py-3.5 border-b border-border flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-muted-foreground" />
              <h3 className="font-semibold text-foreground">Cart</h3>
              <span className="ml-auto bg-primary/10 text-primary text-xs font-semibold px-2 py-0.5 rounded-full">{cart.length} items</span>
            </div>
            {cart.length === 0 ? (
              <div className="py-14 text-center">
                <ShoppingCart className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-muted-foreground text-sm">Cart is empty. Search and add products above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-secondary">
                    <tr>
                      {["Product", "Price", "Qty", "Subtotal", ""].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {cart.map(item => (
                      <tr key={item.product_id} className="hover:bg-secondary/50 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground">{item.name}</td>
                        <td className="px-4 py-3 text-muted-foreground">Rs.{item.price?.toFixed(0)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => updateQty(item.product_id, -1)} className="w-6 h-6 rounded-lg bg-secondary hover:bg-border flex items-center justify-center transition-colors">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center font-bold text-foreground">{item.qty}</span>
                            <button onClick={() => updateQty(item.product_id, 1)} className="w-6 h-6 rounded-lg bg-secondary hover:bg-border flex items-center justify-center transition-colors">
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-bold text-foreground">Rs.{(item.price * item.qty).toFixed(0)}</td>
                        <td className="px-4 py-3">
                          <button onClick={() => setCart(cart.filter(c => c.product_id !== item.product_id))} className="p-1 text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Summary */}
        <div className="lg:col-span-2 space-y-4">
          {/* Discount & Tax */}
          <div className="bg-card rounded-2xl border border-border p-4 shadow-sm space-y-3">
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Discount & Tax</label>
            <div className="flex gap-2">
              <select value={discountType} onChange={e => setDiscountType(e.target.value)}
                className="border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none flex-shrink-0">
                <option value="percent">% Off</option>
                <option value="fixed">Rs. Off</option>
              </select>
              <input type="number" min="0" value={discountValue} onChange={e => setDiscountValue(e.target.value)}
                placeholder={discountType === "percent" ? "Discount %" : "Discount Rs."} className="flex-1 border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </div>
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <input type="number" min="0" max="100" value={taxRate} onChange={e => setTaxRate(e.target.value)}
                placeholder="GST Tax %" className="flex-1 border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
              <span className="text-xs text-muted-foreground">Tax %</span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-card rounded-2xl border border-border p-4 shadow-sm">
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Payment Method</label>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => setPaymentMethod(key)}
                  className={`flex items-center gap-2 p-3 rounded-xl border text-sm font-medium transition-all ${paymentMethod === key ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-primary/50 hover:bg-secondary"}`}>
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
            {paymentMethod === "cash" && (
              <div className="mt-3">
                <input type="number" min="0" value={cashReceived} onChange={e => setCashReceived(e.target.value)}
                  placeholder="Cash received (Rs.)" className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
                {cashReceived && parseFloat(cashReceived) >= total && (
                  <p className="mt-2 text-green-600 text-sm font-semibold">Change: Rs. {change.toFixed(0)}</p>
                )}
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm space-y-3">
            <h3 className="font-semibold text-foreground">Order Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal ({cart.length} items)</span>
                <span>Rs.{subtotal.toFixed(0)}</span>
              </div>
              {discountAmt > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>−Rs.{discountAmt.toFixed(0)}</span>
                </div>
              )}
              {taxAmt > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>GST ({taxRate}%)</span>
                  <span>+Rs.{taxAmt.toFixed(0)}</span>
                </div>
              )}
              {loyaltyDiscount > 0 && (
                <div className="flex justify-between text-yellow-600">
                  <span>Loyalty Discount</span>
                  <span>−Rs.{loyaltyDiscount.toFixed(0)}</span>
                </div>
              )}
            </div>
            <div className="border-t border-border pt-3 flex justify-between text-lg font-bold text-foreground">
              <span>Total</span>
              <span className="text-primary">Rs.{total.toFixed(0)}</span>
            </div>
            <button onClick={handleCheckout} disabled={saving || cart.length === 0}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-green-500/20 disabled:opacity-50 flex items-center justify-center gap-2 text-sm">
              <CheckCircle className="w-5 h-5" />
              {saving ? "Processing…" : "Complete Sale"}
            </button>
          </div>
        </div>
      </div>

      {/* Payment Modal for non-cash methods */}
      {showPaymentModal && (
        <PaymentModal
          method={paymentMethod}
          total={total}
          onConfirm={(txnId) => processCheckout(txnId)}
          onCancel={() => setShowPaymentModal(false)}
        />
      )}

      {/* Receipt Modal */}
      {receipt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 animate-slide-in">
            <div className="text-center mb-5">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Sale Complete!</h3>
              {receipt.customer && <p className="text-muted-foreground text-sm mt-1">Customer: {receipt.customer.name}</p>}
            </div>
            <div ref={receiptRef} className="bg-slate-50 rounded-2xl p-4 font-mono text-xs border border-slate-200">
              <p className="center bold" style={{textAlign:"center",fontWeight:"bold",fontSize:14}}>ShopManager Pro</p>
              <p style={{textAlign:"center",fontSize:10,color:"#666"}}>Inventory Management System</p>
              <div className="divider" style={{borderTop:"1px dashed #000",margin:"8px 0"}}/>
              <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}>
                <span>Receipt:</span><span>{receipt.id.slice(-10)}</span>
              </div>
              <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}>
                <span>Date:</span><span>{receipt.date}</span>
              </div>
              <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}>
                <span>Payment:</span><span style={{textTransform:"capitalize"}}>{receipt.paymentMethod}</span>
              </div>
              {receipt.txnId && (
                <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}>
                  <span>Txn ID:</span><span style={{fontSize:9}}>{receipt.txnId}</span>
                </div>
              )}
              {receipt.customer && (
                <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}>
                  <span>Customer:</span><span>{receipt.customer.name}</span>
                </div>
              )}
              <div className="divider" style={{borderTop:"1px dashed #000",margin:"8px 0"}}/>
              {receipt.items.map(item => (
                <div key={item.product_id} className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}>
                  <span>{item.name.slice(0,16)} ×{item.qty}</span>
                  <span>Rs.{(item.price*item.qty).toFixed(0)}</span>
                </div>
              ))}
              <div className="divider" style={{borderTop:"1px dashed #000",margin:"8px 0"}}/>
              {receipt.discountAmt > 0 && <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}><span>Discount:</span><span>-Rs.{receipt.discountAmt.toFixed(0)}</span></div>}
              {receipt.taxAmt > 0 && <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}><span>GST:</span><span>+Rs.{receipt.taxAmt.toFixed(0)}</span></div>}
              {receipt.loyaltyDiscount > 0 && <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}><span>Loyalty:</span><span>-Rs.{receipt.loyaltyDiscount.toFixed(0)}</span></div>}
              <div className="divider" style={{borderTop:"1px dashed #000",margin:"8px 0"}}/>
              <div className="row bold" style={{display:"flex",justifyContent:"space-between",fontWeight:"bold",fontSize:13}}>
                <span>TOTAL</span><span>Rs.{receipt.total.toFixed(0)}</span>
              </div>
              {receipt.change > 0 && <div className="row" style={{display:"flex",justifyContent:"space-between",margin:"2px 0"}}><span>Change:</span><span>Rs.{receipt.change.toFixed(0)}</span></div>}
              <div className="divider" style={{borderTop:"1px dashed #000",margin:"8px 0"}}/>
              <p style={{textAlign:"center",fontSize:10,color:"#666"}}>Thank you! Please visit again.</p>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={printReceipt}
                className="flex-1 flex items-center justify-center gap-2 border border-border text-foreground py-2.5 rounded-xl hover:bg-secondary text-sm font-medium transition-colors">
                <Printer className="w-4 h-4" /> Print
              </button>
              <button onClick={() => setReceipt(null)}
                className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground py-2.5 rounded-xl text-sm font-semibold transition-colors">
                New Sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}