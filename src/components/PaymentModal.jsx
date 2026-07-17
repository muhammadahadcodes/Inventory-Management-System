import { useState } from "react";
import { CheckCircle, X, CreditCard, Smartphone, Loader2, Copy } from "lucide-react";

const generateTxnId = () => `TXN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;

const DIGITAL_NUMBERS = {
  easypaisa: "0311-0000000",
  jazzcash:  "0300-0000000",
};

export default function PaymentModal({ method, total, onConfirm, onCancel }) {
  const [step, setStep] = useState("input");
  const [txnIdInput, setTxnIdInput] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [phone, setPhone] = useState("");
  const [generatedTxn] = useState(generateTxnId());
  const [copied, setCopied] = useState(false);

  const handlePay = () => {
    if (method === "card") {
      if (cardNumber.replace(/\s/g, "").length < 16) return alert("Enter valid 16-digit card number");
      if (cardExpiry.length < 5) return alert("Enter valid expiry (MM/YY)");
      if (cardCvv.length < 3) return alert("Enter valid CVV");
    }
    if ((method === "easypaisa" || method === "jazzcash") && !txnIdInput.trim()) {
      return alert("Please enter the Transaction ID from your payment app");
    }
    setStep("processing");
    setTimeout(() => setStep("success"), 2000);
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatCard = (val) => val.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  const formatExpiry = (val) => {
    const d = val.replace(/\D/g, "").slice(0, 4);
    return d.length >= 3 ? d.slice(0, 2) + "/" + d.slice(2) : d;
  };

  const cfg = {
    easypaisa: { label: "EasyPaisa", color: "green",  btn: "bg-green-600 hover:bg-green-700", icon: Smartphone },
    jazzcash:  { label: "JazzCash",  color: "red",    btn: "bg-red-600 hover:bg-red-700",     icon: Smartphone },
    card:      { label: "Card",      color: "blue",   btn: "bg-blue-600 hover:bg-blue-700",   icon: CreditCard },
  }[method] || { label: method, color: "blue", btn: "bg-blue-600", icon: CreditCard };

  const isDigital = method === "easypaisa" || method === "jazzcash";

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 animate-slide-in">

        {step === "input" && (
          <>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-foreground text-lg">{cfg.label} Payment</h3>
                <p className="text-muted-foreground text-xs mt-0.5">Amount due: <strong className="text-foreground text-sm">Rs.{total.toFixed(0)}</strong></p>
              </div>
              <button onClick={onCancel} className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Digital payment: show pay-to number + QR-style UI */}
            {isDigital && (
              <div className="mb-4">
                <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-5 text-white text-center mb-4">
                  <p className="text-slate-400 text-xs mb-2 uppercase tracking-wide">Send payment to</p>
                  <p className="text-2xl font-bold tracking-widest mb-1">{DIGITAL_NUMBERS[method]}</p>
                  <p className="text-slate-400 text-xs">via {cfg.label}</p>
                  <div className="mt-3 bg-white/10 rounded-xl px-4 py-2 flex items-center justify-between gap-3">
                    <span className="text-yellow-300 font-bold text-lg">Rs.{total.toFixed(0)}</span>
                    <button
                      onClick={() => handleCopy(DIGITAL_NUMBERS[method])}
                      className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-xs px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Copy className="w-3 h-3" />
                      {copied ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">
                    Enter Transaction ID from {cfg.label} app *
                  </label>
                  <input
                    type="text"
                    value={txnIdInput}
                    onChange={e => setTxnIdInput(e.target.value)}
                    placeholder="e.g. EP-123456789 or TXN-ABC"
                    className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background font-mono"
                  />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    After sending payment, enter the transaction reference ID shown in your {cfg.label} app.
                  </p>
                </div>
              </div>
            )}

            {/* Card payment */}
            {method === "card" && (
              <div className="space-y-3 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Card Number *</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={e => setCardNumber(formatCard(e.target.value))}
                    placeholder="0000 0000 0000 0000"
                    maxLength={19}
                    className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
                  />
                </div>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Expiry (MM/YY) *</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={e => setCardExpiry(formatExpiry(e.target.value))}
                      placeholder="MM/YY"
                      maxLength={5}
                      className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
                    />
                  </div>
                  <div className="w-24">
                    <label className="block text-xs font-semibold text-muted-foreground mb-1.5">CVV *</label>
                    <input
                      type="password"
                      value={cardCvv}
                      onChange={e => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 3))}
                      placeholder="•••"
                      maxLength={3}
                      className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Transaction ID (optional)</label>
                  <input
                    type="text"
                    value={txnIdInput}
                    onChange={e => setTxnIdInput(e.target.value)}
                    placeholder="Bank reference number"
                    className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 bg-background"
                  />
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={onCancel} className="flex-1 border border-border text-muted-foreground py-2.5 rounded-xl text-sm font-medium hover:bg-secondary transition-colors">
                Cancel
              </button>
              <button onClick={handlePay} className={`flex-1 ${cfg.btn} text-white py-2.5 rounded-xl text-sm font-bold transition-colors`}>
                Confirm Rs.{total.toFixed(0)}
              </button>
            </div>
          </>
        )}

        {step === "processing" && (
          <div className="py-10 text-center">
            <Loader2 className="w-14 h-14 text-primary animate-spin mx-auto mb-4" />
            <h3 className="font-bold text-foreground text-lg">Verifying Payment…</h3>
            <p className="text-muted-foreground text-sm mt-1">Please wait a moment</p>
          </div>
        )}

        {step === "success" && (
          <div className="py-4 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-9 h-9 text-green-600" />
            </div>
            <h3 className="font-bold text-foreground text-xl">Payment Confirmed!</h3>
            <p className="text-muted-foreground text-sm mt-1">via {cfg.label}</p>
            <div className="mt-4 bg-green-50 border border-green-200 rounded-2xl p-4 text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-bold text-green-700">Rs.{total.toFixed(0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Method</span>
                <span className="font-medium">{cfg.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Txn Ref</span>
                <span className="font-mono text-xs">{txnIdInput || generatedTxn}</span>
              </div>
            </div>
            <button onClick={() => onConfirm(txnIdInput || generatedTxn)} className="w-full mt-4 bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-xl text-sm font-bold transition-colors">
              Complete & Print Receipt
            </button>
          </div>
        )}
      </div>
    </div>
  );
}