import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Truck, X, Save, Edit2, Package, CheckCircle, Clock, XCircle, Download } from "lucide-react";

const emptySupplierForm = { name: "", phone: "", email: "", address: "" };
const emptyOrderForm = { supplier_id: "", product_id: "", quantity_ordered: "", unit_cost: "", notes: "" };

export default function Suppliers() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("suppliers");
  const [supplierForm, setSupplierForm] = useState(emptySupplierForm);
  const [orderForm, setOrderForm] = useState(emptyOrderForm);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("ims_auth")) { navigate("/"); return; }
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    const [sup, prod, ord] = await Promise.all([
      base44.entities.Supplier.list("-created_date"),
      base44.entities.Product.list(),
      base44.entities.PurchaseOrder.list("-created_date", 100),
    ]);
    setSuppliers(sup);
    setProducts(prod);
    setOrders(ord);
    setLoading(false);
  };

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    setSaving(true);
    await base44.entities.Supplier.create(supplierForm);
    setSaving(false);
    setShowSupplierForm(false);
    setSupplierForm(emptySupplierForm);
    loadAll();
  };

  const handleDeleteSupplier = async (id) => {
    if (!window.confirm("Delete this supplier?")) return;
    await base44.entities.Supplier.delete(id);
    loadAll();
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    const supplier = suppliers.find(s => s.id === orderForm.supplier_id);
    const product = products.find(p => p.id === orderForm.product_id);
    if (!supplier || !product) return;
    setSaving(true);
    await base44.entities.PurchaseOrder.create({
      supplier_id: supplier.id,
      supplier_name: supplier.name,
      product_id: product.id,
      product_name: product.name,
      quantity_ordered: parseInt(orderForm.quantity_ordered),
      unit_cost: parseFloat(orderForm.unit_cost),
      total_cost: parseInt(orderForm.quantity_ordered) * parseFloat(orderForm.unit_cost),
      status: "pending",
      order_date: new Date().toISOString().split("T")[0],
      notes: orderForm.notes,
    });
    setSaving(false);
    setShowOrderForm(false);
    setOrderForm(emptyOrderForm);
    loadAll();
  };

  const markReceived = async (order) => {
    if (!window.confirm(`Mark order for "${order.product_name}" as received?`)) return;
    await base44.entities.PurchaseOrder.update(order.id, {
      status: "received",
      received_date: new Date().toISOString().split("T")[0],
    });
    // Auto increase stock
    const product = products.find(p => p.id === order.product_id);
    if (product) {
      await base44.entities.Product.update(product.id, {
        quantity: product.quantity + order.quantity_ordered,
      });
    }
    loadAll();
  };

  const cancelOrder = async (id) => {
    if (!window.confirm("Cancel this order?")) return;
    await base44.entities.PurchaseOrder.update(id, { status: "cancelled" });
    loadAll();
  };

  const statusBadge = {
    pending: "bg-yellow-100 text-yellow-700",
    received: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-600",
  };
  const statusIcon = { pending: Clock, received: CheckCircle, cancelled: XCircle };

  const pendingCount = orders.filter(o => o.status === "pending").length;

  return (
    <div className="space-y-5 animate-slide-in">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-foreground">Suppliers & Purchasing</h2>
          <p className="text-muted-foreground text-sm">{suppliers.length} suppliers · {pendingCount} pending orders</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setShowSupplierForm(true); setActiveTab("suppliers"); }}
            className="flex items-center gap-2 bg-card border border-border text-foreground px-3 py-2 rounded-xl text-sm font-medium hover:bg-secondary shadow-sm">
            <Plus className="w-4 h-4" /> Supplier
          </button>
          <button onClick={() => { setShowOrderForm(true); setActiveTab("orders"); }}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-xl text-sm font-semibold shadow-sm shadow-primary/25">
            <Package className="w-4 h-4" /> New Order
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-secondary p-1 rounded-xl w-fit">
        {[{ key: "suppliers", label: "Suppliers" }, { key: "orders", label: `Orders${pendingCount > 0 ? ` (${pendingCount})` : ""}` }].map(({ key, label }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Supplier Form */}
      {showSupplierForm && (
        <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-foreground">Add New Supplier</h3>
            <button onClick={() => setShowSupplierForm(false)} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleAddSupplier} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { key: "name", label: "Supplier Name *", placeholder: "e.g. Ali Traders", required: true },
              { key: "phone", label: "Phone", placeholder: "0300-1234567", required: false },
              { key: "email", label: "Email", placeholder: "supplier@email.com", required: false },
              { key: "address", label: "Address", placeholder: "City, Pakistan", required: false },
            ].map(({ key, label, placeholder, required }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
                <input value={supplierForm[key]} onChange={e => setSupplierForm({ ...supplierForm, [key]: e.target.value })} required={required}
                  className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" placeholder={placeholder} />
              </div>
            ))}
            <div className="sm:col-span-2 flex gap-2 pt-1">
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50">
                <Save className="w-4 h-4" /> {saving ? "Saving…" : "Add Supplier"}
              </button>
              <button type="button" onClick={() => setShowSupplierForm(false)} className="px-5 py-2.5 border border-border rounded-xl text-sm text-muted-foreground hover:bg-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Order Form */}
      {showOrderForm && (
        <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-foreground">Create Purchase Order</h3>
            <button onClick={() => setShowOrderForm(false)} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleCreateOrder} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Supplier *</label>
              <select value={orderForm.supplier_id} onChange={e => setOrderForm({ ...orderForm, supplier_id: e.target.value })} required
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background">
                <option value="">Select supplier</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Product *</label>
              <select value={orderForm.product_id} onChange={e => setOrderForm({ ...orderForm, product_id: e.target.value })} required
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background">
                <option value="">Select product</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} (Stock: {p.quantity})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Quantity *</label>
              <input type="number" min="1" value={orderForm.quantity_ordered} onChange={e => setOrderForm({ ...orderForm, quantity_ordered: e.target.value })} required
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" placeholder="e.g. 50" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Unit Cost (Rs.) *</label>
              <input type="number" min="0" step="0.01" value={orderForm.unit_cost} onChange={e => setOrderForm({ ...orderForm, unit_cost: e.target.value })} required
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" placeholder="0.00" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Notes</label>
              <input value={orderForm.notes} onChange={e => setOrderForm({ ...orderForm, notes: e.target.value })}
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" placeholder="Optional notes" />
            </div>
            {orderForm.quantity_ordered && orderForm.unit_cost && (
              <div className="sm:col-span-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm">
                <span className="text-blue-700 font-medium">Total Cost: </span>
                <span className="text-blue-800 font-bold">Rs.{(parseFloat(orderForm.quantity_ordered || 0) * parseFloat(orderForm.unit_cost || 0)).toFixed(0)}</span>
              </div>
            )}
            <div className="sm:col-span-2 flex gap-2 pt-1">
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50">
                <Package className="w-4 h-4" /> {saving ? "Creating…" : "Place Order"}
              </button>
              <button type="button" onClick={() => setShowOrderForm(false)} className="px-5 py-2.5 border border-border rounded-xl text-sm text-muted-foreground hover:bg-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === "suppliers" && (
        <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary border-b border-border">
                <tr>{["#", "Supplier", "Phone", "Email", "Address", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3.5 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading && <tr><td colSpan={6} className="text-center py-12 text-muted-foreground">Loading…</td></tr>}
                {!loading && suppliers.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-14">
                    <Truck className="w-10 h-10 mx-auto mb-2 text-muted-foreground/30" />
                    <p className="text-muted-foreground">No suppliers yet.</p>
                  </td></tr>
                )}
                {suppliers.map((s, i) => (
                  <tr key={s.id} className="hover:bg-secondary/50 transition-colors">
                    <td className="px-4 py-3.5 text-muted-foreground text-xs">{i + 1}</td>
                    <td className="px-4 py-3.5 font-semibold text-foreground">{s.name}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{s.phone || "—"}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{s.email || "—"}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{s.address || "—"}</td>
                    <td className="px-4 py-3.5">
                      <button onClick={() => handleDeleteSupplier(s.id)} className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary border-b border-border">
                <tr>{["Date", "Supplier", "Product", "Qty", "Unit Cost", "Total", "Status", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3.5 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading && <tr><td colSpan={8} className="text-center py-12 text-muted-foreground">Loading…</td></tr>}
                {!loading && orders.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-14">
                    <Package className="w-10 h-10 mx-auto mb-2 text-muted-foreground/30" />
                    <p className="text-muted-foreground">No purchase orders yet.</p>
                  </td></tr>
                )}
                {orders.map(o => {
                  const SIcon = statusIcon[o.status] || Clock;
                  return (
                    <tr key={o.id} className="hover:bg-secondary/50 transition-colors">
                      <td className="px-4 py-3.5 text-muted-foreground text-xs">{o.order_date}</td>
                      <td className="px-4 py-3.5 font-medium text-foreground">{o.supplier_name}</td>
                      <td className="px-4 py-3.5 text-foreground">{o.product_name}</td>
                      <td className="px-4 py-3.5 font-bold text-foreground">{o.quantity_ordered}</td>
                      <td className="px-4 py-3.5 text-muted-foreground">Rs.{o.unit_cost?.toFixed(0)}</td>
                      <td className="px-4 py-3.5 font-bold text-foreground">Rs.{o.total_cost?.toFixed(0)}</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusBadge[o.status]}`}>
                          <SIcon className="w-3 h-3" /> {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {o.status === "pending" && (
                          <div className="flex gap-1">
                            <button onClick={() => markReceived(o)} className="text-xs bg-green-100 text-green-700 hover:bg-green-200 px-2.5 py-1 rounded-lg font-medium transition-colors">Received</button>
                            <button onClick={() => cancelOrder(o.id)} className="text-xs bg-red-100 text-red-600 hover:bg-red-200 px-2.5 py-1 rounded-lg font-medium transition-colors">Cancel</button>
                          </div>
                        )}
                        {o.status !== "pending" && <span className="text-muted-foreground text-xs">{o.received_date || "—"}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}