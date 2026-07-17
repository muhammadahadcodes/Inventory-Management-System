import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Plus, Search, Trash2, User, Star, TrendingUp, X, Save, Phone, Mail, Edit2 } from "lucide-react";

const emptyForm = { name: "", phone: "", email: "", notes: "" };

export default function Customers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSales, setCustomerSales] = useState([]);

  useEffect(() => {
    if (!localStorage.getItem("ims_auth")) { navigate("/"); return; }
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setLoading(true);
    const data = await base44.entities.Customer.list("-created_date");
    setCustomers(data);
    setLoading(false);
  };

  const loadCustomerHistory = async (customer) => {
    setSelectedCustomer(customer);
    const sales = await base44.entities.Sale.list("-created_date", 200);
    // group by receipt
    const receipts = {};
    sales.forEach(s => {
      if (!receipts[s.receipt_id]) receipts[s.receipt_id] = { id: s.receipt_id, date: s.date, items: [], total: 0 };
      receipts[s.receipt_id].items.push(s);
      receipts[s.receipt_id].total += s.total_price || 0;
    });
    // filter by approximately matching customer's spend — just show all recent for demo
    setCustomerSales(Object.values(receipts).slice(0, 10));
  };

  const filtered = customers.filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) || (c.phone || "").includes(search)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { name: form.name, phone: form.phone, email: form.email, notes: form.notes, loyalty_points: 0, total_spent: 0 };
    if (editingId) {
      await base44.entities.Customer.update(editingId, { name: form.name, phone: form.phone, email: form.email, notes: form.notes });
    } else {
      await base44.entities.Customer.create(payload);
    }
    setSaving(false);
    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
    loadCustomers();
  };

  const handleEdit = (c) => {
    setForm({ name: c.name, phone: c.phone || "", email: c.email || "", notes: c.notes || "" });
    setEditingId(c.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this customer?")) return;
    await base44.entities.Customer.delete(id);
    loadCustomers();
  };

  const totalRevenue = customers.reduce((sum, c) => sum + (c.total_spent || 0), 0);
  const totalPoints = customers.reduce((sum, c) => sum + (c.loyalty_points || 0), 0);

  const loyaltyTier = (pts) => {
    if (pts >= 500) return { label: "Gold", color: "text-yellow-600 bg-yellow-100" };
    if (pts >= 200) return { label: "Silver", color: "text-slate-500 bg-slate-100" };
    return { label: "Bronze", color: "text-orange-600 bg-orange-100" };
  };

  return (
    <div className="space-y-5 animate-slide-in">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-foreground">Customers</h2>
          <p className="text-muted-foreground text-sm">{customers.length} registered customers</p>
        </div>
        <button onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(!showForm); }}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-primary/25">
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total Customers", value: customers.length, icon: User, color: "blue" },
          { label: "Total Revenue", value: `Rs.${totalRevenue.toFixed(0)}`, icon: TrendingUp, color: "green" },
          { label: "Loyalty Points Active", value: totalPoints, icon: Star, color: "yellow" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card rounded-2xl border border-border p-5 flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color === "blue" ? "bg-blue-50" : color === "green" ? "bg-green-50" : "bg-yellow-50"}`}>
              <Icon className={`w-5 h-5 ${color === "blue" ? "text-blue-600" : color === "green" ? "text-green-600" : "text-yellow-600"}`} />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{loading ? "—" : value}</p>
              <p className="text-muted-foreground text-xs">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-foreground">{editingId ? "Edit Customer" : "Add New Customer"}</h3>
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Full Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" placeholder="Customer name" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Phone Number *</label>
              <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" placeholder="0300-1234567" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email (Optional)</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" placeholder="email@example.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Notes</label>
              <input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background" placeholder="Any notes…" />
            </div>
            <div className="sm:col-span-2 flex gap-2 pt-1">
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50">
                <Save className="w-4 h-4" />
                {saving ? "Saving…" : editingId ? "Update" : "Add Customer"}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
                className="px-5 py-2.5 border border-border rounded-xl text-sm text-muted-foreground hover:bg-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or phone…"
          className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
      </div>

      <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary border-b border-border">
              <tr>
                {["#", "Customer", "Phone", "Email", "Loyalty Tier", "Points", "Total Spent", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3.5 text-muted-foreground font-medium text-xs uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={8} className="text-center py-12 text-muted-foreground">Loading…</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-14">
                    <User className="w-10 h-10 mx-auto mb-2 text-muted-foreground/30" />
                    <p className="text-muted-foreground text-sm">No customers found.</p>
                  </td>
                </tr>
              )}
              {filtered.map((c, i) => {
                const tier = loyaltyTier(c.loyalty_points || 0);
                return (
                  <tr key={c.id} className="hover:bg-secondary/50 transition-colors">
                    <td className="px-4 py-3.5 text-muted-foreground text-xs">{i + 1}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <span className="text-blue-700 text-xs font-bold">{c.name[0]?.toUpperCase()}</span>
                        </div>
                        <span className="font-semibold text-foreground">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{c.phone}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{c.email || "—"}</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 w-fit ${tier.color}`}>
                        <Star className="w-3 h-3" /> {tier.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-yellow-600">{c.loyalty_points || 0}</td>
                    <td className="px-4 py-3.5 font-bold text-green-600">Rs.{(c.total_spent || 0).toFixed(0)}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleEdit(c)} className="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(c.id)} className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Loyalty Info */}
      <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-2xl p-5">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Star className="w-5 h-5 text-yellow-600" />
          </div>
          <div>
            <h4 className="font-semibold text-yellow-800">Loyalty Points Program</h4>
            <p className="text-yellow-700 text-sm mt-1">Customers earn <strong>1 point per Rs.100 spent</strong>. Points can be redeemed at billing (1 point = Rs.0.50 discount, up to 10% of bill).</p>
            <div className="flex gap-4 mt-3 text-xs">
              <span className="bg-orange-100 text-orange-700 px-2.5 py-1 rounded-full font-medium flex items-center gap-1"><Star className="w-3 h-3" /> Bronze: 0–199 pts</span>
              <span className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-medium flex items-center gap-1"><Star className="w-3 h-3" /> Silver: 200–499 pts</span>
              <span className="bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full font-medium flex items-center gap-1"><Star className="w-3 h-3" /> Gold: 500+ pts</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}