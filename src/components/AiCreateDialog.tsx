import React, { useState } from "react";
import { Sparkles, X, Loader2, AlertCircle } from "lucide-react";

interface AiCreateDialogProps {
  onClose: () => void;
  onInvoiceCreated: (invoiceId: string) => void;
  token: string;
}

export default function AiCreateDialog({ onClose, onInvoiceCreated, token }: AiCreateDialogProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!text.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/ai/parse-invoice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ text })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to parse text invoice data.");
      }

      // Invoice successfully drafted and client established!
      onInvoiceCreated(data.invoiceId);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "An AI parsing error occurred. Please try raw data typing.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
      <div className="w-full max-w-xl glass-panel bg-[#000000] rounded-none border border-emerald-500/20 overflow-hidden shadow-[0_0_50px_rgba(16,185,129,0.15)] transition-all">
        {/* Header */}
        <div className="p-5 border-b border-emerald-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-none bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center">
              <Sparkles className="text-[#10b981]" size={18} />
            </div>
            <div>
              <h3 className="text-white font-heading font-black italic uppercase text-lg">Create Invoice with AI</h3>
              <p className="text-xs text-stone-500 uppercase font-mono tracking-widest">// NLP invoice schema extractor</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="text-stone-400 hover:text-white p-1 hover:bg-stone-900 rounded-none transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6">
          <p className="text-xs text-stone-400 mb-4 font-sans leading-relaxed">
            Paste any unorganized text brief (emails, chats, notes, contracts) containing client communications info, billable items, rates, and totals. Promptbill AI will autonomously extract parameters to structure the draft automatically.
          </p>

          {/* Text Area */}
          <div className="relative mb-4">
            <textarea
              disabled={loading}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Example: 15 hours of creative UI design at $85/hr, and flat Website Setup rate $1,500. Send invoice to Sarah Connor at sarah@skynet.com under Cyberdyne Systems..."
              className="w-full h-44 bg-[#000000] border border-emerald-500/20 rounded-none px-4 py-3 text-white text-xs focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/30 font-sans resize-none transition-all"
            />
          </div>

          {/* Quick-insert Prompt Presets */}
          <div className="mb-4">
            <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500 font-mono block mb-2">// Presets Templates</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setText("Draft bill of $2,400 total targeting NovaCorp. Client lead is John Sterling (sterling@novacorp.com). Add line item: '10-month database optimization retainer' representing 1 retainer fee at total $2,400 rate.")}
                className="px-2.5 py-1 bg-[#000000] border border-emerald-500/20 text-[11px] text-stone-400 font-mono hover:text-[#10b981] hover:border-emerald-500/40 rounded-none transition-all"
              >
                Retainer Contract
              </button>
              <button
                type="button"
                onClick={() => setText("12 hours developer contracting at $120 per hour. Client: Max Payne (payne@asgard-studios.com) representing Asgard Studios.")}
                className="px-2.5 py-1 bg-[#000000] border border-emerald-500/20 text-[11px] text-stone-400 font-mono hover:text-[#10b981] hover:border-emerald-500/40 rounded-none transition-all"
              >
                Hourly Work Report
              </button>
            </div>
          </div>

          {/* Error Board */}
          {error && (
            <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-100 text-xs rounded-none flex items-start gap-2 mb-4 animate-fadeIn">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-emerald-500/15 mt-4">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-emerald-500/20 text-stone-400 text-xs font-semibold rounded-none hover:text-white hover:bg-stone-900 active:scale-95 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              disabled={loading || !text.trim()}
              className="px-5 py-2.5 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  AI parsing...
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  Generate Invoice
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
