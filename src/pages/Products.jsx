import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Plus, Search, Edit2, Trash2, AlertTriangle, X, Save, Filter, Download, Barcode, SlidersHorizontal } from "lucide-react";

const emptyForm = { name: "", category: "", price: "", cost_price: "", quantity: "", min_stock: "5", barcode: "" };

const CATEGORIES = ["Grocery", "Beverages", "Dairy", "Bakery", "Hygiene", "Stationery", "Snacks", "Electronics", "Clothing", "Other"];

export default function Products() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sortBy, setSortBy] = useState("name");

  useEffect(() => {
    if (!localStorage.getItem("ims_auth")) { navigate("/"); return; }
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    const data = await base44.entities.Product.list("-created_date");
    setProducts(data);
    setLoading(false);
  };

  const filtered = useMemo(() => {
    let list = [...products];
    if (search.trim()) {
      const kw = search.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(kw) || (p.category || "").toLowerCase().includes(kw) || (p.barcode || "").includes(kw));
    }
    if (categoryFilter !== "all") list = list.filter(p => p.category === categoryFilter);
    if (statusFilter === "out") list = list.filter(p => p.quantity === 0);
    else if (statusFilter === "low") list = list.filter(p => p.quantity > 0 && p.quantity <= p.min_stock);
    else if (statusFilter === "ok") list = list.filter(p => p.quantity > p.min_stock);
    list.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "price") return b.price - a.price;
      if (sortBy === "stock") return a.quantity - b.quantity;
      return 0;
    });
    return list;
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      category: form.category,
      price: parseFloat(form.price),
      cost_price: parseFloat(form.cost_price || 0),
      quantity: parseInt(form.quantity),
      min_stock: parseInt(form.min_stock),
      barcode: form.barcode,
    };
    if (editingId) {
      await base44.entities.Product.update(editingId, payload);
    } else {
      await base44.entities.Product.create(payload);
    }
    setSaving(false);
    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
    loadProducts();
  };

  const handleEdit = (p) => {
    setForm({ name: p.name, category: p.category || "", price: String(p.price), cost_price: String(p.cost_price || ""), quantity: String(p.quantity), min_stock: String(p.min_stock), barcode: p.barcode || "" });
    setEditingId(p.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    await base44.entities.Product.delete(id);
    loadProducts();
  };

  const exportCSV = () => {
    const header = ["Name", "Category", "Price (Rs.)", "Stock", "Min Stock", "Status", "Barcode"];
    const rows = filtered.map(p => [
      p.name, p.category || "", p.price, p.quantity, p.min_stock,
      p.quantity === 0 ? "Out of Stock" : p.quantity <= p.min_stock ? "Low Stock" : "In Stock",
      p.barcode || ""
    ]);
    const csv = [header, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "products.csv"; a.click();
  };

  const stockStatus = (p) => {
    if (p.quantity === 0) return "out";
    if (p.quantity <= p.min_stock) return "low";
    return "ok";
  };

  const statusBadge = {
    out: "bg-red-100 text-red-700",
    low: "bg-yellow-100 text-yellow-700",
    ok: "bg-green-100 text-green-700",
  };
  const statusLabel = { out: "Out of Stock", low: "Low Stock", ok: "In Stock" };

  const categories = [...new Set(products.map(p => p.category).filter(Boolean))];

  return (
    <div className="space-y-5 animate-slide-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-foreground">Products</h2>
          <p className="text-muted-foreground text-sm">{products.length} products · {filtered.length} shown</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportCSV}
            className="flex items-center gap-2 bg-white border border-border text-muted-foreground px-3 py-2 rounded-xl text-sm font-medium hover:bg-secondary transition-colors shadow-sm">
            <Download className="w-4 h-4" /> Export
          </button>
          <button
            onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(!showForm); }}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-primary/25">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-foreground">{editingId ? "Edit Product" : "Add New Product"}</h3>
            <button onClick={() => { setShowForm(false); setEditingId(null); setForm(emptyForm); }} className="text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: "name", label: "Product Name *", placeholder: "e.g. Rice 1kg", required: true, type: "text" },
              { key: "cost_price", label: "Cost Price (Rs.)", placeholder: "0.00", required: false, type: "number" },
              { key: "price", label: "Selling Price (Rs.) *", placeholder: "0.00", required: true, type: "number" },
              { key: "quantity", label: "Stock Quantity *", placeholder: "0", required: true, type: "number" },
              { key: "min_stock", label: "Min Stock Alert", placeholder: "5", required: true, type: "number" },
              { key: "barcode", label: "Barcode / SKU", placeholder: "e.g. 8901234567890", required: false, type: "text" },
            ].map(({ key, label, placeholder, required, type }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
                <input type={type} min={type === "number" ? "0" : undefined} step={key === "price" ? "0.01" : undefined}
                  value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} required={required}
                  className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
                  placeholder={placeholder} />
              </div>
            ))}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Category</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background">
                <option value="">Select category</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3 pt-2">
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition-colors">
                <Save className="w-4 h-4" />
                {saving ? "Saving…" : editingId ? "Update Product" : "Add Product"}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); setForm(emptyForm); }}
                className="px-5 py-2.5 border border-border rounded-xl text-sm text-muted-foreground hover:bg-secondary transition-colors">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="bg-card rounded-2xl border border-border p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, category, barcode…"
            className="w-full pl-10 pr-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
            className="border border-border rounded-xl px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50">
            <option value="all">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="border border-border rounded-xl px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50">
            <option value="all">All Status</option>
            <option value="ok">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}
            className="border border-border rounded-xl px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50">
            <option value="name">Sort: Name</option>
            <option value="price">Sort: Price</option>
            <option value="stock">Sort: Stock</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary border-b border-border">
              <tr>
                {["#", "Product", "Category", "Barcode", "Cost", "Price", "Margin", "Stock", "Min", "Status", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3.5 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={9} className="text-center py-12 text-muted-foreground">Loading…</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={9} className="text-center py-12 text-muted-foreground">No products found</td></tr>
              )}
              {filtered.map((p, i) => {
                const status = stockStatus(p);
                return (
                  <tr key={p.id} className={`hover:bg-secondary/50 transition-colors ${status === "out" ? "bg-red-50/50" : status === "low" ? "bg-yellow-50/50" : ""}`}>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs">{i + 1}</td>
                    <td className="px-4 py-3.5 font-semibold text-foreground">{p.name}</td>
                    <td className="px-4 py-3.5">
                      {p.category && <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full text-xs font-medium">{p.category}</span>}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">{p.barcode || "—"}</td>
                    <td className="px-4 py-3.5 text-muted-foreground text-sm">{p.cost_price ? `Rs.${p.cost_price}` : "—"}</td>
                    <td className="px-4 py-3.5 font-bold text-foreground">Rs.{p.price?.toFixed(0)}</td>
                    <td className="px-4 py-3.5">
                      {p.cost_price > 0
                        ? <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${((p.price - p.cost_price) / p.price * 100) >= 20 ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                            {Math.round((p.price - p.cost_price) / p.price * 100)}%
                          </span>
                        : <span className="text-muted-foreground text-xs">—</span>
                      }
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold text-sm ${status === "out" ? "text-red-600" : status === "low" ? "text-yellow-600" : "text-green-600"}`}>{p.quantity}</span>
                        <div className="w-12 bg-slate-100 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full transition-all ${status === "ok" ? "bg-green-500" : status === "low" ? "bg-yellow-400" : "bg-red-500"}`}
                            style={{ width: `${p.min_stock > 0 ? Math.min(100, (p.quantity / p.min_stock) * 100) : 0}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs">{p.min_stock}</td>
                    <td className="px-4 py-3.5">
                      <span className={`${statusBadge[status]} px-2.5 py-1 rounded-full text-xs font-medium`}>
                        {status === "low" || status === "out" ? <AlertTriangle className="w-3 h-3 inline mr-1" /> : null}
                        {statusLabel[status]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleEdit(p)} className="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(p.id)} className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-border bg-secondary/30 text-xs text-muted-foreground">
          Showing {filtered.length} of {products.length} products
        </div>
      </div>
    </div>
  );
}