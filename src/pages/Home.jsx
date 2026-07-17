import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, ShoppingBag, Lock, User, Shield, Zap, TrendingUp, BarChart2 } from "lucide-react";

const MAX_ATTEMPTS = 5;

export default function Home() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    if (attempts >= MAX_ATTEMPTS) {
      setError("Too many failed attempts. Please refresh the page.");
      return;
    }
    setLoading(true);
    setError("");
    const ACCOUNTS = [
      { username: "admin", password: "1234", role: "admin", name: "Muhammad Ahad" },
      { username: "staff", password: "staff123", role: "staff", name: "Staff User" },
    ];
    setTimeout(async () => {
      const match = ACCOUNTS.find(a => a.username === username && a.password === password);
      if (match) {
        localStorage.setItem("ims_auth", JSON.stringify({ role: match.role, user: match.name, username: match.username, ts: Date.now() }));
        // Log activity
        try {
          const { base44 } = await import("@/api/base44Client");
          await base44.entities.ActivityLog.create({ user: match.name, role: match.role, action: "Login", details: `Signed in as ${match.role}`, timestamp: new Date().toISOString() });
        } catch (_) {}
        navigate("/dashboard");
      } else {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        const remaining = MAX_ATTEMPTS - newAttempts;
        setError(remaining > 0
          ? `Invalid credentials. ${remaining} attempt${remaining > 1 ? "s" : ""} remaining.`
          : "Account locked. Too many failed attempts."
        );
      }
      setLoading(false);
    }, 600);
  };

  const features = [
    { icon: BarChart2, label: "Smart Analytics", desc: "Real-time sales charts & forecasting" },
    { icon: Zap, label: "Fast Billing",   desc: "POS-style billing with receipts" },
    { icon: TrendingUp, label: "Demand AI",  desc: "Predict stock needs automatically" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 font-inter">
      {/* Decorative orbs */}
      <div className="fixed top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/4 w-80 h-80 bg-blue-400/8 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Left: Branding */}
        <div className="hidden lg:flex flex-col gap-8 text-white">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/30">
                <ShoppingBag className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">ShopManager Pro</h1>
                <p className="text-blue-300 text-xs">Enterprise Inventory System</p>
              </div>
            </div>
            <h2 className="text-4xl font-bold leading-tight mb-4">
              Run Your Shop<br />
              <span className="text-blue-400">Smarter, Faster</span>
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Complete inventory management with AI-powered demand forecasting,
              smart billing, customer loyalty, and real-time analytics — built for
              Pakistani retail businesses.
            </p>
          </div>
          <div className="space-y-4">
            {features.map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-start gap-4 p-4 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl">
                <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{label}</p>
                  <p className="text-slate-400 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-slate-500 text-xs">
            Final Year Project · Muhammad Ahad (F24-5757) · ADP Computer Science
          </p>
        </div>

        {/* Right: Login Card */}
        <div className="w-full">
          <div className="bg-white rounded-3xl shadow-2xl shadow-black/40 p-8 lg:p-10">
            {/* Mobile brand */}
            <div className="flex lg:hidden items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-slate-800">ShopManager Pro</p>
                <p className="text-slate-400 text-xs">Inventory System</p>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-800">Welcome back</h2>
              <p className="text-slate-500 text-sm mt-1">Sign in to your dashboard</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Username</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-50 focus:bg-white transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-50 focus:bg-white transition-colors"
                    required
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                  <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || attempts >= MAX_ATTEMPTS}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-3 rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/25 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Signing in...</>
                ) : "Sign In"}
              </button>
            </form>

            <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <p className="text-xs text-slate-500 text-center font-medium mb-1">Demo Credentials</p>
              <div className="space-y-1">
                <p className="text-xs text-slate-600 text-center">
                  <span className="font-semibold text-slate-700">admin</span>
                  <span className="mx-2 text-slate-300">|</span>
                  <span className="font-semibold text-slate-700">1234</span>
                  <span className="ml-2 text-slate-400">(Admin)</span>
                </p>
                <p className="text-xs text-slate-600 text-center">
                  <span className="font-semibold text-slate-700">staff</span>
                  <span className="mx-2 text-slate-300">|</span>
                  <span className="font-semibold text-slate-700">staff123</span>
                  <span className="ml-2 text-slate-400">(Staff)</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}