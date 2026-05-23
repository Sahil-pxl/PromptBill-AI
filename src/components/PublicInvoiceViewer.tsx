import React, { useState, useEffect } from "react";
import { 
  CheckCircle2, AlertCircle, ShoppingBag, Printer, CreditCard, ChevronRight, CheckCircle, Flame, ArrowLeft, Mail, Phone, ExternalLink 
} from "lucide-react";
import { Invoice, Profile, Client, formatCurrency, formatDate } from "../types";

export default function PublicInvoiceViewer() {
  const [invoice, setInvoice] = useState<(Invoice & { client?: Client | null; profile?: Profile | null }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  // Payment UI flow
  const [paymentStep, setPaymentStep] = useState<"idle" | "details" | "submitting" | "confirmed">("idle");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [paymentMsg, setPaymentMsg] = useState("");

  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get("id");

  const fetchPublicInvoice = async () => {
    if (!id) {
      setErr("No invoice identification code identified in URL parameters.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(`/api/public/invoices/${id}`);
      if (res.ok) {
        const data = await res.json();
        setInvoice(data);
      } else {
        const errorData = await res.json();
        setErr(errorData.error || "Failed to retrieve invoice. Please double-check the billing address.");
      }
    } catch (e) {
      console.error(e);
      setErr("Network connection failed while retrieving secure invoice file.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublicInvoice();
  }, [id]);

  const handleOnlinePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !invoice) return;

    setPaymentStep("submitting");
    setPaymentMsg("Transmitting billing details through encrypted sandbox ledger...");

    try {
      // Small timeout to simulate actual credit card processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      const res = await fetch(`/api/public/invoices/${id}/pay`, {
        method: "POST"
      });

      if (res.ok) {
        setPaymentStep("confirmed");
        setInvoice(prev => prev ? { ...prev, status: "paid" } : null);
      } else {
        const data = await res.json();
        throw new Error(data.error || "Ledger settlement declined.");
      }
    } catch (error: any) {
      console.error("Payment error:", error);
      setPaymentMsg(error.message || "Encrypted transaction failed. Please retry.");
      setPaymentStep("details");
    }
  };

  const forceGoBackToLanding = () => {
    window.location.search = ""; // Redirects back to standard workspace
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070708] text-white flex flex-col justify-center items-center p-6 select-none font-sans relative overflow-hidden">
        {/* Plasma background glows */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none"></div>
        
        <div className="flex flex-col items-center gap-4 relative z-10">
          <div className="w-12 h-12 border-2 border-emerald-500/20 border-t-emerald-400 rounded-full animate-spin"></div>
          <span className="text-gray-400 font-mono text-xs uppercase tracking-[0.3em]">// Fetching secure ledger...</span>
        </div>
      </div>
    );
  }

  if (err || !invoice) {
    return (
      <div className="min-h-screen bg-[#070708] text-white flex flex-col justify-center items-center p-6 font-sans relative overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-500/5 blur-[120px] rounded-full pointer-events-none"></div>
        
        <div className="max-w-md w-full bg-[#0d0d0e] border border-red-500/20 p-8 text-center relative z-10 hover:border-red-500/30 transition-all shadow-[0_0_24px_rgba(239,68,68,0.03)]">
          <AlertCircle className="text-red-500 mx-auto mb-4 animate-bounce" size={32} />
          <h2 className="text-stone-200 font-heading font-black uppercase text-sm tracking-wider mb-2">Secure Link Expired or Corrupt</h2>
          <p className="text-stone-500 text-xs leading-relaxed mb-6 font-mono uppercase tracking-wide">
            {err || "This transmission is currently unavailable. No secure target matched parameters."}
          </p>
          <button 
            onClick={forceGoBackToLanding}
            className="w-full py-3 bg-red-950/40 hover:bg-red-900/30 border border-red-500/20 hover:border-red-500/40 text-red-400 font-mono font-bold text-xs uppercase tracking-widest cursor-pointer transition-all"
          >
            ← System Dashboard
          </button>
        </div>
      </div>
    );
  }

  const { client, profile } = invoice;
  const currencyCode = invoice.currency || "INR";
  const taxRatePercent = invoice.tax_rate * 100;

  return (
    <div id="print-area" className="min-h-screen bg-[#070708] text-white pb-16 font-sans relative overflow-x-hidden selection:bg-emerald-500 selection:text-black">
      {/* Plasma Light Leak Decoration */}
      <div className="absolute top-0 right-1/4 w-[360px] h-[360px] bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none print:hidden"></div>
      <div className="absolute top-1/2 left-0 w-[240px] h-[240px] bg-emerald-500/3 blur-[120px] rounded-full pointer-events-none print:hidden"></div>

      {/* Floating Toolbar Header (Sticky & print:hidden) */}
      <header className="sticky top-0 z-50 bg-[#070708]/85 backdrop-blur-md border-b border-white/5 py-4 px-6 md:px-10 mb-8 print:hidden">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              onClick={forceGoBackToLanding}
              className="p-1.5 hover:bg-neutral-900 border border-white/5 hover:border-white/10 text-stone-400 hover:text-white transition-all rounded cursor-pointer"
              title="Return to System Portal"
            >
              <ArrowLeft size={14} />
            </button>
            <span className="text-[11px] font-mono text-stone-500 uppercase tracking-widest leading-none font-bold">
              // Client Dispatch View
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 bg-neutral-950 hover:bg-white border border-white/10 hover:border-white text-stone-300 hover:text-black font-semibold font-mono text-[10px] px-3.5 py-1.5 transition-all uppercase tracking-wider cursor-pointer"
            >
              <Printer size={12} />
              <span>Print / Download</span>
            </button>

            {invoice.status === "unpaid" && paymentStep === "idle" && (
              <button
                onClick={() => { setPaymentStep("details"); setPaymentMsg(""); }}
                className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold font-mono text-[10px] px-4 py-1.5 transition-all uppercase tracking-widest cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.15)] animate-pulse"
              >
                <CreditCard size={12} />
                <span>Pay Online</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Billing Hub Layout Grid */}
      <main className="max-w-4xl mx-auto px-6 md:px-10">

        {/* Dynamic Online Settlement Terminal */}
        {paymentStep !== "idle" && paymentStep !== "confirmed" && (
          <div className="glass-panel mb-8 p-6 md:p-8 bg-black border border-emerald-500/20 hover:border-emerald-500/30 transition-all rounded-none animate-fadeIn relative overflow-hidden print:hidden">
            {/* Header */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-emerald-500/10">
              <div className="flex items-center gap-2">
                <CreditCard className="text-emerald-400" size={16} />
                <h3 className="text-xs font-heading font-extrabold uppercase tracking-wider text-stone-200">Payment Hub Sandbox</h3>
              </div>
              <span className="text-[9px] font-mono text-stone-500 uppercase tracking-widest">// Encrypted Terminal</span>
            </div>

            {paymentMsg && (
              <div className="p-3.5 mb-6 bg-emerald-950/20 border border-emerald-500/25 text-emerald-400 font-mono text-[10px] uppercase tracking-wide leading-relaxed animate-fadeIn">
                ⚙ {paymentMsg}
              </div>
            )}

            <form onSubmit={handleOnlinePayment} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] font-mono text-stone-500 uppercase tracking-wider mb-1.5">Cardholder Name</label>
                  <input
                    type="text"
                    required
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="E.g. HANA TAKAHASHI"
                    className="w-full bg-[#0d0d0e] border border-white/10 hover:border-white/15 focus:border-[#10b981]/50 p-2 text-stone-200 font-mono text-xs focus:outline-none transition-all rounded-none"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-mono text-stone-500 uppercase tracking-wider mb-1.5">Card Number</label>
                  <input
                    type="text"
                    required
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim())}
                    placeholder="0000 0000 0000 0000"
                    className="w-full bg-[#0d0d0e] border border-white/10 hover:border-white/15 focus:border-[#10b981]/50 p-2 text-stone-200 font-mono text-xs focus:outline-none transition-all rounded-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[9px] font-mono text-stone-500 uppercase tracking-wider mb-1.5">Expiration MM/YY</label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="MM/YY"
                    className="w-full bg-[#0d0d0e] border border-white/10 hover:border-white/15 focus:border-[#10b981]/50 p-2 text-stone-200 font-mono text-xs focus:outline-none transition-all rounded-none text-center"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-mono text-stone-500 uppercase tracking-wider mb-1.5">CVV / CV2</label>
                  <input
                    type="password"
                    required
                    maxLength={3}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                    placeholder="•••"
                    className="w-full bg-[#0d0d0e] border border-white/10 hover:border-white/15 focus:border-[#10b981]/50 p-2 text-stone-200 font-mono text-xs focus:outline-none transition-all rounded-none text-center"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[9px] font-mono text-stone-500 uppercase tracking-wider mb-1.5">Paying Net Total</label>
                  <div className="w-full bg-emerald-950/20 border border-emerald-500/20 p-2 text-emerald-400 font-mono font-bold text-xs text-center">
                    {formatCurrency(invoice.total, currencyCode)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setPaymentStep("idle")}
                  className="px-4 py-2 hover:bg-neutral-900 border border-white/5 hover:border-white/10 text-stone-400 hover:text-white font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-all"
                >
                  Cancel Settle
                </button>

                <button
                  type="submit"
                  disabled={paymentStep === "submitting"}
                  className="bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold font-mono text-[10px] px-6 py-2 transition-all uppercase tracking-widest cursor-pointer select-none inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {paymentStep === "submitting" ? (
                    <>
                      <div className="w-3 h-3 border border-stone-900 border-t-white rounded-full animate-spin"></div>
                      <span>Authorizing...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Payment</span>
                      <ChevronRight size={12} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Payment Confirmation Micro-Alert banner */}
        {paymentStep === "confirmed" && (
          <div className="bg-emerald-950/30 border border-emerald-500/40 p-6 text-center text-[#10b981] mb-8 animate-fadeIn relative overflow-hidden print:hidden">
            <CheckCircle className="mx-auto mb-2 animate-pulse" size={28} />
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-black block">Payment Authorized Successfully</span>
            <p className="text-[11px] text-stone-400 font-sans mt-1">This invoice has been cleared. An instant electronic payload ledger has been logged.</p>
            <button
              onClick={() => setPaymentStep("idle")}
              className="mt-3.5 px-3 py-1 bg-emerald-900/30 hover:bg-emerald-900/50 border border-emerald-500/20 hover:border-emerald-500/40 text-[9px] font-mono uppercase tracking-widest cursor-pointer transition-all text-[#10b981]"
            >
              Close Confirmation
            </button>
          </div>
        )}

        {/* Primary Invoice Document Shell */}
        <div className="invoice-container bg-[#080809] border border-white/5 p-8 md:p-12 relative overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
          {/* Subtle neon tech border lines decorative */}
          <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-emerald-500/10 via-emerald-500/40 to-emerald-500/10"></div>
          
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-8 mb-12 pb-8 border-b border-white/5">
            <div>
              {/* Profile logo representation */}
              {profile?.logo_url ? (
                <img 
                  src={profile.logo_url} 
                  alt={profile.business_name} 
                  className="w-16 h-16 object-cover bg-neutral-900 border border-white/10 p-1 mb-4 rounded-none"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 bg-emerald-950/20 border border-emerald-500/20 flex items-center justify-center mb-4">
                  <Flame className="text-emerald-500" size={20} />
                </div>
              )}

              <h1 className="text-xl md:text-2xl font-heading font-black italic uppercase text-stone-100 tracking-tight">
                {profile?.business_name || "Promptbill Business Studio"}
              </h1>
              <p className="text-stone-500 text-xs font-mono mt-1 font-bold uppercase tracking-wider">// Professional Billing Ledger</p>
            </div>

            <div className="text-left sm:text-right font-sans">
              <span className="text-[10px] font-mono text-[#10b981] bg-emerald-950/30 border border-emerald-500/15 px-2 py-0.5 font-bold uppercase tracking-widest inline-block mb-3">
                {invoice.status === "paid" ? "● Settlement Complete" : `● Pending Settlement`}
              </span>
              <h2 className="text-2xl font-heading font-black italic uppercase text-[#10b981] tracking-wider font-mono">
                {invoice.invoice_number}
              </h2>
              <p className="text-stone-500 text-[10px] font-mono uppercase tracking-widest mt-1">
                Issued Stamp: <span className="text-stone-300">{formatDate(invoice.issue_date)}</span>
              </p>
              <p className="text-stone-500 text-[10px] font-mono uppercase tracking-widest mt-0.5">
                Target Due: <span className="text-stone-300">{formatDate(invoice.due_date)}</span>
              </p>
            </div>
          </div>

          {/* Three-Column Stakeholder Entities Row  */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 mb-12 pb-8 border-b border-white/5">
            {/* Column A: Bill From */}
            <div className="space-y-1">
              <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-stone-500 font-bold block mb-2">// SENDER PROFILE</span>
              <span className="text-[13px] font-heading font-extrabold uppercase text-stone-200 block">{profile?.business_name}</span>
              <p className="text-stone-400 text-xs leading-relaxed font-sans whitespace-pre-wrap">{profile?.business_address}</p>
              
              {/* Ease of communication sender links */}
              <div className="pt-2 space-y-1">
                <a href={`mailto:${profile?.business_email || ""}`} className="text-emerald-400 text-[11px] font-mono hover:underline flex items-center gap-1.5">
                  <Mail size={11} className="shrink-0 text-stone-500" />
                  <span>{profile?.business_email}</span>
                </a>
                {profile?.business_phone && (
                  <a href={`tel:${profile.business_phone}`} className="text-stone-400 text-[11px] font-mono hover:underline flex items-center gap-1.5">
                    <Phone size={11} className="shrink-0 text-stone-500" />
                    <span>{profile.business_phone}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Column B: Bill To */}
            <div className="space-y-1">
              <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-stone-500 font-bold block mb-2">// RECIPIENT TARGET</span>
              {client ? (
                <>
                  <span className="text-[13px] font-heading font-extrabold uppercase text-stone-200 block">{client.name}</span>
                  {client.company && <span className="text-stone-300 text-xs font-semibold block">{client.company}</span>}
                  <p className="text-stone-400 text-xs leading-relaxed font-sans whitespace-pre-wrap">{client.address}</p>
                  
                  {/* Ease of communication recipient links */}
                  <div className="pt-2 space-y-1">
                    <a href={`mailto:${client.email}`} className="text-emerald-400 text-[11px] font-mono hover:underline flex items-center gap-1.5">
                      <Mail size={11} className="shrink-0 text-stone-500" />
                      <span>{client.email}</span>
                    </a>
                    {client.phone && (
                      <a href={`tel:${client.phone}`} className="text-stone-400 text-[11px] font-mono hover:underline flex items-center gap-1.5">
                        <Phone size={11} className="shrink-0 text-stone-500" />
                        <span>{client.phone}</span>
                      </a>
                    )}
                  </div>
                </>
              ) : (
                <span className="text-stone-500 italic text-xs font-mono uppercase tracking-wider block">// No specific recipient logged</span>
              )}
            </div>

            {/* Column C: Quick Overview stats */}
            <div className="sm:col-span-2 md:col-span-1 p-4 bg-stone-950/60 border border-white/5 flex flex-col justify-center">
              <span className="text-[8px] font-mono text-stone-500 uppercase tracking-widest font-black block mb-2">// STAMP TIMELINE</span>
              <div className="grid grid-cols-2 gap-2 text-stone-400 font-mono text-[10px]">
                <span className="uppercase text-stone-500">Issued</span>
                <span className="text-stone-200 text-right">{formatDate(invoice.issue_date)}</span>
                
                <span className="uppercase text-stone-500">Delivered</span>
                <span className="text-stone-200 text-right">Online Hub</span>

                <span className="uppercase text-stone-500">Status</span>
                <span className={`text-right font-extrabold uppercase tracking-widest ${invoice.status === 'paid' ? 'text-emerald-400' : 'text-amber-500'}`}>
                  {invoice.status}
                </span>

                <span className="uppercase text-stone-500">Payload</span>
                <span className="text-stone-200 text-right font-bold uppercase select-all">#INV-{id?.substring(0,6)}</span>
              </div>
            </div>
          </div>

          {/* Line Items Bill Table */}
          <div className="overflow-x-auto mb-10">
            <table className="w-full text-left font-sans">
              <thead>
                <tr className="border-b border-white/10 text-stone-400 text-[10px] font-mono uppercase tracking-widest">
                  <th className="py-3 px-1"># Description Spec</th>
                  <th className="py-3 px-2 text-right">Quantity</th>
                  <th className="py-3 px-2 text-right">Rate</th>
                  <th className="py-3 px-1 text-right">Total Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-stone-300">
                {invoice.items && invoice.items.length > 0 ? (
                  invoice.items.map((item, index) => (
                    <tr key={item.id} className="hover:bg-white/10 transition-colors">
                      <td className="py-4 px-1">
                        <div className="font-bold text-stone-100">{item.description}</div>
                        <span className="text-[8.5px] font-mono text-stone-500 uppercase block mt-0.5">Spec #{index + 1} // Payload-item</span>
                      </td>
                      <td className="py-4 px-2 text-right font-mono text-stone-400">{item.quantity}</td>
                      <td className="py-4 px-2 text-right font-mono text-stone-400">{formatCurrency(item.rate, currencyCode)}</td>
                      <td className="py-4 px-1 text-right font-mono text-stone-100 font-bold">{formatCurrency(item.amount, currencyCode)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-stone-500 font-mono italic uppercase tracking-wider">
                      // No explicit bill specs identified inside active payload template.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Summary Blocks & Legal specs columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-white/5">
            
            {/* Column 1: Terms & Notes specifications */}
            <div className="space-y-4">
              {invoice.notes && (
                <div>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-stone-500 font-bold block mb-1">// TRANSMITTED REMARKS</span>
                  <div className="bg-stone-950/40 border border-white/5 p-3 font-sans text-xs text-stone-400 leading-relaxed rounded-none">
                    {invoice.notes}
                  </div>
                </div>
              )}
              {invoice.terms && (
                <div>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-stone-500 font-bold block mb-1">// TERMS AND GUARANTEES</span>
                  <div className="font-sans text-[10px] text-stone-500 leading-relaxed max-w-sm">
                    {invoice.terms}
                  </div>
                </div>
              )}
            </div>

            {/* Column 2: Totals Calculation Panel */}
            <div className="bg-stone-950/40 border border-white/5 p-6 flex flex-col justify-between">
              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between text-stone-400">
                  <span className="uppercase pr-2">Document Subtotal:</span>
                  <span className="text-stone-200">{formatCurrency(invoice.subtotal, currencyCode)}</span>
                </div>
                
                {invoice.discount > 0 && (
                  <div className="flex justify-between text-[#10b981]">
                    <span className="uppercase pr-2">Incurred Discount:</span>
                    <span>-{formatCurrency(invoice.discount, currencyCode)}</span>
                  </div>
                )}

                {invoice.tax_rate > 0 && (
                  <div className="flex justify-between text-stone-400">
                    <span className="uppercase pr-2">Taxes Block ({taxRatePercent}%):</span>
                    <span className="text-stone-200">+{formatCurrency(invoice.tax_amount, currencyCode)}</span>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-white/10 flex justify-between items-baseline">
                <span className="text-[10px] font-mono text-[#10b981] uppercase tracking-[0.2em] font-black italic">// TOTAL PAYLOAD VALUE</span>
                <span className="text-3xl font-heading font-black italic text-[#10b981] font-mono tracking-tighter">
                  {formatCurrency(invoice.total, currencyCode)}
                </span>
              </div>
            </div>

          </div>

          {/* Footer watermarks */}
          <div className="mt-16 pt-8 border-t border-white/5 text-center flex flex-col md:flex-row justify-between items-center gap-4 text-[9px] font-mono text-stone-600 block uppercase">
            <span>Powered autonomously by Promptbill Cloud Node</span>
            <span>Ref ID: #{id} // Hash verified secure sandbox environment</span>
            <span>Stamp UTC: {new Date().toISOString()}</span>
          </div>

        </div>

      </main>

      {/* Embedded print specifications styles block */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          #print-area {
            background: white !important;
            color: black !important;
            padding-bottom: 0 !important;
          }
          .invoice-container {
            border: none !important;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }
          h1, h2, h3, h4, span, p, td, th {
            color: black !important;
          }
          span.bg-emerald-950\\/30 {
            background: none !important;
            border: 1px solid black !important;
            padding: 2px !important;
          }
          .divide-white\\/5 {
            border-color: #ccc !important;
          }
          .border-white\\/5, .border-white\\/10 {
            border-color: #ddd !important;
          }
          thead tr {
            border-bottom: 2px solid black !important;
          }
          tr {
            page-break-inside: avoid !important;
          }
          .bg-stone-950\\/60, .bg-stone-950\\/40 {
            background: #fafafa !important;
            border: 1px solid #ddd !important;
          }
          .text-emerald-400, .text-[#10b981] {
            color: black !important;
            font-weight: bold !important;
          }
        }
      `}</style>

    </div>
  );
}
