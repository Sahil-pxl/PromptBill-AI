import React, { useState, useEffect } from "react";
import { Mail, X, Loader2, Copy, FileCheck, CheckCircle2 } from "lucide-react";

interface EmailGeneratorDialogProps {
  onClose: () => void;
  invoiceId: string;
  isReminder: boolean;
  token: string;
  onSentSuccess?: () => void; // Trigger state update
}

export default function EmailGeneratorDialog({ onClose, invoiceId, isReminder, token, onSentSuccess }: EmailGeneratorDialogProps) {
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [errorText, setErrorText] = useState("");

  useEffect(() => {
    const fetchEmailDraft = async () => {
      try {
        const res = await fetch("/api/ai/generate-email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ invoiceId, isReminder })
        });
        const data = await res.json();
        if (res.ok) {
          setSubject(data.subject);
          setMessage(data.message);
        } else {
          throw new Error(data.error);
        }
      } catch (err) {
        console.error("Failed to generate AI email:", err);
        setSubject(isReminder ? `Overdue Reminder: Invoice billing` : `Invoice Billing Notification`);
        setMessage(`Dear Client,\n\nWe appreciate working with you on our latest milestone.\n\nYour payment due balance is ready. Please find the details enclosed.\n\nBest Regards,\nFinance Department`);
      } finally {
        setLoading(false);
      }
    };

    fetchEmailDraft();
  }, [invoiceId, isReminder, token]);

  const handleCopy = () => {
    const fullText = `Subject: ${subject}\n\n${message}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendViaEmail = async () => {
    setSendingEmail(true);
    setErrorText("");
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/emails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          subject,
          message,
          isReminder
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSendSuccess(true);
        setTimeout(() => {
          if (onSentSuccess) {
            onSentSuccess();
          }
          onClose();
        }, 1500);
      } else {
        throw new Error(data.error || "Failed to log sent email.");
      }
    } catch (err: any) {
      console.error("Transmission error:", err);
      setErrorText(err.message || "Network connection failed");
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
      <div className="w-full max-w-xl glass-panel bg-[#000000] rounded-none border border-emerald-500/20 overflow-hidden shadow-[0_0_50px_rgba(16,185,129,0.15)] transition-all">
        {/* Header */}
        <div className="p-5 border-b border-emerald-500/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-none bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center">
              <Mail className="text-[#10b981]" size={18} />
            </div>
            <div>
              <h3 className="text-white font-heading font-black italic uppercase text-lg">AI-Generated Email</h3>
              <p className="text-xs text-stone-500 uppercase font-mono tracking-widest">
                // {isReminder ? "Delinquency reminder message generator" : "Milestone release invoice transmittal"}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="text-stone-400 hover:text-white p-1 hover:bg-stone-900 rounded-none transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="p-12 flex flex-col justify-center items-center gap-3">
            <Loader2 size={32} className="animate-spin text-[#10b981]" />
            <span className="text-xs text-stone-400 font-mono uppercase tracking-widest">// Synthesizing email context...</span>
          </div>
        ) : (
          <div className="p-6">
            {sendSuccess ? (
              <div className="py-12 flex flex-col justify-center items-center text-center animate-fadeIn">
                <div className="w-16 h-16 rounded-none bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center mb-4">
                  <CheckCircle2 size={28} className="text-[#10b981] animate-bounce" />
                </div>
                <h4 className="text-white font-heading font-black italic uppercase text-lg mb-1">Email Sent Successfully!</h4>
                <p className="text-stone-400 text-xs font-mono max-w-sm uppercase tracking-widest">// Status updated and dispatched</p>
              </div>
            ) : (
              <>
                <p className="text-stone-400 text-xs mb-4 font-sans">
                  The AI has generated a contextual email based on invoice details and past interactions. Review the draft layout below.
                </p>

                {/* Subject Block */}
                <div className="mb-4">
                  <label className="text-[9px] uppercase tracking-wider text-stone-500 font-mono block mb-1">Email Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-4 py-2 text-white text-xs font-heading font-semibold focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20 font-sans"
                  />
                </div>

                {/* Message Body Textarea */}
                <div className="mb-5">
                  <label className="text-[9px] uppercase tracking-wider text-stone-500 font-mono block mb-1">Email Body Draft</label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full h-56 bg-[#000000] border border-emerald-500/20 rounded-none px-4 py-3 text-white text-xs font-sans leading-relaxed focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20 resize-none"
                  />
                </div>

                {/* Footer buttons */}
                <div className="flex items-center justify-between pt-4 border-t border-emerald-500/15">
                  {/* Copy Alert Status */}
                  <div className="flex flex-col gap-1 items-start max-w-[200px]">
                    {copied && (
                      <span className="text-[11px] text-[#10b981] font-mono flex items-center gap-1 animate-fadeIn">
                        ✓ Copied template to clipboard!
                      </span>
                    )}
                    {errorText && (
                      <span className="text-[10px] text-red-400 font-mono block animate-fadeIn">
                        ⚠ {errorText}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={onClose}
                      className="px-4 py-2 border border-emerald-500/20 text-stone-400 text-xs font-semibold rounded-none hover:text-white hover:bg-stone-900 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    
                    <button
                      onClick={handleCopy}
                      className="px-4 py-2 bg-[#000000] border border-emerald-500/30 text-[#10b981] text-xs font-semibold rounded-none hover:border-[#10b981] hover:bg-emerald-950/20 transition-all flex items-center gap-1 cursor-pointer font-mono"
                    >
                      <Copy size={13} />
                      Copy Draft
                    </button>

                    <button
                      onClick={handleSendViaEmail}
                      disabled={sendingEmail}
                      className="px-4 py-2.5 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      {sendingEmail ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <FileCheck size={13} />
                          Send via Email
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
