import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Brain, TrendingUp, TrendingDown, AlertTriangle, Package, Zap, RefreshCw, Lightbulb, ArrowUpRight, ArrowDownRight } from "lucide-react";

export default function AIInsightsPanel() {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => { generateInsights(); }, []);

  const generateInsights = async () => {
    setLoading(true);
    setGenerating(true);

    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
    const prevWeekAgo = new Date(Date.now() - 14 * 86400000).toISOString().split("T")[0];
    const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];

    const [products, allSales] = await Promise.all([
      base44.entities.Product.list(),
      base44.entities.Sale.list("-created_date", 1000),
    ]);

    const results = [];

    // --- Revenue comparison: today vs yesterday ---
    const todayRev = allSales.filter(s => s.date === today).reduce((s, x) => s + (x.total_price || 0), 0);
    const yestRev = allSales.filter(s => s.date === yesterday).reduce((s, x) => s + (x.total_price || 0), 0);
    if (yestRev > 0) {
      const pct = Math.round(((todayRev - yestRev) / yestRev) * 100);
      results.push({
        type: pct >= 0 ? "success" : "warning",
        icon: pct >= 0 ? TrendingUp : TrendingDown,
        title: pct >= 0 ? `Revenue up ${pct}% today` : `Revenue down ${Math.abs(pct)}% today`,
        desc: `Today: Rs.${Math.round(todayRev).toLocaleString()} vs yesterday: Rs.${Math.round(yestRev).toLocaleString()}`,
        trend: pct,
      });
    }

    // --- Top selling product this week ---
    const weekSales = allSales.filter(s => s.date >= weekAgo);
    const productRevMap = {};
    weekSales.forEach(s => {
      productRevMap[s.product_name] = (productRevMap[s.product_name] || 0) + (s.total_price || 0);
    });
    const topEntry = Object.entries(productRevMap).sort((a, b) => b[1] - a[1])[0];
    if (topEntry) {
      results.push({
        type: "info",
        icon: Zap,
        title: `"${topEntry[0]}" is your top seller`,
        desc: `Generated Rs.${Math.round(topEntry[1]).toLocaleString()} in sales this week`,
        trend: null,
      });
    }

    // --- Week-over-week growth ---
    const thisWeekRev = allSales.filter(s => s.date >= weekAgo).reduce((s, x) => s + (x.total_price || 0), 0);
    const lastWeekRev = allSales.filter(s => s.date >= prevWeekAgo && s.date < weekAgo).reduce((s, x) => s + (x.total_price || 0), 0);
    if (lastWeekRev > 0) {
      const growth = Math.round(((thisWeekRev - lastWeekRev) / lastWeekRev) * 100);
      results.push({
        type: growth >= 0 ? "success" : "warning",
        icon: growth >= 0 ? TrendingUp : TrendingDown,
        title: `Weekly revenue ${growth >= 0 ? "grew" : "fell"} by ${Math.abs(growth)}%`,
        desc: `This week: Rs.${Math.round(thisWeekRev).toLocaleString()} | Last week: Rs.${Math.round(lastWeekRev).toLocaleString()}`,
        trend: growth,
      });
    }

    // --- Dead stock detection (no sales in 30 days) ---
    const soldProductIds = new Set(allSales.filter(s => s.date >= monthAgo).map(s => s.product_id));
    const deadStock = products.filter(p => p.quantity > 0 && !soldProductIds.has(p.id));
    if (deadStock.length > 0) {
      results.push({
        type: "danger",
        icon: Package,
        title: `${deadStock.length} dead stock item${deadStock.length > 1 ? "s" : ""} detected`,
        desc: `No sales in 30 days: ${deadStock.slice(0, 3).map(p => p.name).join(", ")}${deadStock.length > 3 ? "…" : ""}`,
        trend: null,
      });
    }

    // --- Overstocked products ---
    const overstocked = products.filter(p => p.quantity > p.min_stock * 5 && p.min_stock > 0);
    if (overstocked.length > 0) {
      results.push({
        type: "warning",
        icon: AlertTriangle,
        title: `${overstocked.length} product${overstocked.length > 1 ? "s" : ""} may be overstocked`,
        desc: `e.g. ${overstocked[0].name} has ${overstocked[0].quantity} units (min: ${overstocked[0].min_stock})`,
        trend: null,
      });
    }

    // --- Fast moving products (top 30-day velocity) ---
    const monthSales = allSales.filter(s => s.date >= monthAgo);
    const velocityMap = {};
    monthSales.forEach(s => {
      velocityMap[s.product_name] = (velocityMap[s.product_name] || 0) + (s.quantity || 0);
    });
    const fastMover = Object.entries(velocityMap).sort((a, b) => b[1] - a[1])[0];
    if (fastMover) {
      const dailyAvg = (fastMover[1] / 30).toFixed(1);
      results.push({
        type: "info",
        icon: Lightbulb,
        title: `Fast mover: "${fastMover[0]}"`,
        desc: `Avg ${dailyAvg} units/day sold in last 30 days`,
        trend: null,
      });
    }

    // --- Reorder suggestion ---
    const reorderSuggestions = products.filter(p => {
      const sold = velocityMap[p.name] || 0;
      const dailyAvg = sold / 30;
      const daysLeft = dailyAvg > 0 ? p.quantity / dailyAvg : 999;
      return daysLeft <= 7 && daysLeft > 0;
    });
    if (reorderSuggestions.length > 0) {
      const p = reorderSuggestions[0];
      const sold = velocityMap[p.name] || 0;
      const dailyAvg = (sold / 30).toFixed(1);
      const daysLeft = Math.floor(p.quantity / (sold / 30));
      results.push({
        type: "danger",
        icon: AlertTriangle,
        title: `Reorder "${p.name}" soon`,
        desc: `Only ~${daysLeft} days of stock left at ${dailyAvg} units/day avg`,
        trend: null,
      });
    }

    setInsights(results.slice(0, 5));
    setLoading(false);
    setGenerating(false);
  };

  const typeStyles = {
    success: { bg: "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20", icon: "text-green-600", badge: "bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300", title: "text-green-800 dark:text-green-300" },
    warning: { bg: "bg-yellow-50 dark:bg-yellow-500/10 border-yellow-200 dark:border-yellow-500/20", icon: "text-yellow-600", badge: "bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-300", title: "text-yellow-800 dark:text-yellow-300" },
    danger:  { bg: "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20",           icon: "text-red-600",    badge: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300",       title: "text-red-800 dark:text-red-300" },
    info:    { bg: "bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20",        icon: "text-blue-600",   badge: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300",   title: "text-blue-800 dark:text-blue-300" },
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 rounded-2xl p-5 shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500/30 rounded-xl flex items-center justify-center">
            <Brain className="w-5 h-5 text-blue-300" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">AI Business Insights</h3>
            <p className="text-blue-300 text-xs">Powered by smart analytics engine</p>
          </div>
        </div>
        <button
          onClick={generateInsights}
          disabled={generating}
          className="flex items-center gap-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 text-xs px-3 py-1.5 rounded-lg transition-colors font-medium"
        >
          <RefreshCw className={`w-3 h-3 ${generating ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-14 bg-white/5 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : insights.length === 0 ? (
        <div className="text-center py-6 text-blue-300 text-sm">
          Add sales data to generate insights
        </div>
      ) : (
        <div className="space-y-2">
          {insights.map((insight, i) => {
            const styles = typeStyles[insight.type];
            const Icon = insight.icon;
            return (
              <div key={i} className={`flex items-start gap-3 border rounded-xl px-4 py-3 ${styles.bg}`}>
                <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${styles.icon}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${styles.title}`}>{insight.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{insight.desc}</p>
                </div>
                {insight.trend !== null && (
                  <div className={`flex items-center gap-0.5 text-xs font-bold px-2 py-1 rounded-lg flex-shrink-0 ${styles.badge}`}>
                    {insight.trend >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {Math.abs(insight.trend)}%
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}