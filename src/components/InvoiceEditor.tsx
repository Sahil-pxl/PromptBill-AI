import React, { useState, useEffect } from "react";
import { 
  ArrowLeft, Plus, Trash2, ShieldAlert, Sparkles, Check, 
  HelpCircle, UserPlus, Image, FileText, Search, User, ClipboardList, RefreshCw, X 
} from "lucide-react";
import { Invoice, Client, Profile, InvoiceItem, getCurrencySymbol, formatCurrency, formatDate } from "../types";

interface InvoiceEditorProps {
  token: string;
  invoiceId?: string; // If provided, represents EDIT mode, else CREATE mode
  onBack: () => void;
  onInvoiceSaved: () => void;
}

export default function InvoiceEditor({ token, invoiceId, onBack, onInvoiceSaved }: InvoiceEditorProps) {
  const isEditMode = !!invoiceId;

  // Static loaded data
  const [profile, setProfile] = useState<Profile | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Invoice States
  const [invoiceNumber, setInvoiceNumber] = useState("INV-2026-0000");
  const [status, setStatus] = useState<"draft" | "unpaid" | "paid">("draft");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState("");
  const [taxRate, setTaxRate] = useState(10.0);
  const [discount, setDiscount] = useState(0.0);
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("");
  const [lineItems, setLineItems] = useState<{ id: string; description: string; quantity: number; rate: number }[]>([
    { id: "init-1", description: "", quantity: 1, rate: 0 }
  ]);

  // Search Client dropdown toggle states
  const [searchQuery, setSearchQuery] = useState("");
  const [showClientDropdown, setShowClientDropdown] = useState(false);

  // Add Client Shortcut modal states
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientCompany, setNewClientCompany] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newClientAddress, setNewClientAddress] = useState("");
  const [clientModalError, setClientModalError] = useState("");

  // Error boundary list
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [savingLoading, setSavingLoading] = useState(false);

  // Fetch initial configuration indices
  useEffect(() => {
    const fetchConfiguration = async () => {
      try {
        setLoading(true);
        // 1. Fetch user sender profile
        const resProf = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` }
        });
        let curProfile: Profile | null = null;
        if (resProf.ok) {
          const profileData = await resProf.json();
          setProfile(profileData);
          curProfile = profileData;
        }

        // 2. Fetch clients directory
        const resClients = await fetch("/api/clients", {
          headers: { Authorization: `Bearer ${token}` }
        });
        let curClients: Client[] = [];
        if (resClients.ok) {
          const clientData = await resClients.json();
          setClients(clientData);
          curClients = clientData;
        }

        // 3. Conditional: If EDIT mode, query invoice data
        if (isEditMode && invoiceId) {
          const resInv = await fetch(`/api/invoices/${invoiceId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (resInv.ok) {
            const data = await resInv.json();
            setInvoiceNumber(data.invoice_number);
            setStatus(data.status);
            setSelectedClientId(data.client_id || "");
            setCurrency(data.currency || "INR");
            setIssueDate(data.issue_date || "");
            setDueDate(data.due_date || "");
            setTaxRate(Number(data.tax_rate) ?? 10.0);
            setDiscount(Number(data.discount) ?? 0.0);
            setNotes(data.notes || "");
            setTerms(data.terms || "");
            if (data.items && data.items.length > 0) {
              setLineItems(data.items.map((it: any) => ({
                id: it.id,
                description: it.description,
                quantity: Number(it.quantity),
                rate: Number(it.rate)
              })));
            }
          }
        } else {
          // CREATE mode: autogenerate sequence suggestion
          const resInvs = await fetch("/api/invoices", {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (resInvs.ok) {
            const list = await resInvs.json();
            const suffix = String(list.length + 1).padStart(4, "0");
            setInvoiceNumber(`INV-2026-${suffix}`);
          }
          // Set due date default (issue + 14 days)
          const future = new Date();
          future.setDate(future.getDate() + 14);
          setDueDate(future.toISOString().split("T")[0]);
        }

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchConfiguration();
  }, [token, invoiceId, isEditMode]);

  // Calculations
  const subtotal = lineItems.reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.rate || 0)), 0);
  const taxAmount = (subtotal * taxRate) / 100;
  const totalAmount = Math.max(subtotal + taxAmount - discount, 0);

  // Handlers for Line Items Changes
  const handleItemChange = (idx: number, field: string, val: any) => {
    const updated = [...lineItems];
    updated[idx] = {
      ...updated[idx],
      [field]: val
    };
    setLineItems(updated);
  };

  const handleAddItem = () => {
    setLineItems([...lineItems, { id: `item-add-${Date.now()}`, description: "", quantity: 1, rate: 0 }]);
  };

  const handleRemoveItem = (idx: number) => {
    if (lineItems.length === 1) return; // Keep at least one
    setLineItems(lineItems.filter((_, i) => i !== idx));
  };

  // Shortcut add Client
  const handleCreateClientShortcut = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientModalError("");

    if (!newClientName.trim() || !newClientEmail.trim() || !newClientAddress.trim()) {
      setClientModalError("Full Name, Email Address, and Address are required fields.");
      return;
    }

    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newClientName.trim(),
          email: newClientEmail.trim(),
          company: newClientCompany.trim(),
          phone: newClientPhone.trim(),
          address: newClientAddress.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Save customer profile shortcut failed.");
      }

      // Add to local state clients and pre-select!
      setClients([...clients, data]);
      setSelectedClientId(data.id);
      setShowAddClientModal(false);
      
      // Clear Modal states
      setNewClientName("");
      setNewClientEmail("");
      setNewClientCompany("");
      setNewClientPhone("");
      setNewClientAddress("");
    } catch (err: any) {
      setClientModalError(err?.message || "Failure creating client.");
    }
  };

  // Perform Form Validity Checks
  const validateForm = (): boolean => {
    const errs: string[] = [];

    // 1. Check client
    if (!selectedClientId) {
      errs.push("Choose a recipient customer to assign billing totals.");
    }

    // 2. Validate due dates
    if (dueDate && issueDate && new Date(dueDate) < new Date(issueDate)) {
      errs.push("Due Date constraint violated: must fall on or after Invoice Issue Stamp.");
    }

    // 3. Line items required check
    const emptyItems = lineItems.some(it => !it.description.trim() || Number(it.quantity) <= 0);
    if (emptyItems) {
      errs.push("Enter descriptive details & valid quantities (min 1) for all draft line entries.");
    }

    setValidationErrors(errs);
    return errs.length === 0;
  };

  // Submit invoice write
  const handleSaveInvoice = async () => {
    if (!validateForm()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSavingLoading(true);
    const invoicePayload = {
      client_id: selectedClientId,
      issue_date: issueDate,
      due_date: dueDate,
      currency,
      subtotal,
      tax_rate: taxRate,
      tax_amount: taxAmount,
      discount,
      total: totalAmount,
      notes,
      terms,
      status: isEditMode ? status : "draft", // Defaults to draft on creations
      items: lineItems.map(it => ({
        description: it.description,
        quantity: it.quantity,
        rate: it.rate
      }))
    };

    try {
      const url = isEditMode ? `/api/invoices/${invoiceId}` : "/api/invoices";
      const method = isEditMode ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(invoicePayload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invoice database write failure.");
      }

      onInvoiceSaved();
    } catch (err: any) {
      console.error(err);
      setValidationErrors([err?.message || "Failed to submit document. Try review quantities."]);
    } finally {
      setSavingLoading(false);
    }
  };

  // Derived Selected Customer
  const currentClient = clients.find(c => c.id === selectedClientId) || null;

  return (
    <div className="font-sans py-4 relative">
      
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-emerald-500/20">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack} 
            className="p-2 border border-emerald-500/20 text-stone-400 rounded-none hover:text-white hover:bg-stone-900 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
          </button>
          
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-white font-heading font-black italic uppercase text-xl tracking-wide">
                {isEditMode ? `Edit Invoice (${invoiceNumber})` : "New Invoice Spec"}
              </h2>
              {isEditMode ? (
                <span className="text-[10px] font-mono tracking-wider bg-stone-900 text-[#10b981] border border-emerald-500/20 px-2 py-0.5 rounded-none uppercase font-bold">
                  ● {status}
                </span>
              ) : (
                <span className="text-[10px] font-mono tracking-wider bg-emerald-950/40 text-[#10b981] border border-emerald-500/20 px-2 py-0.5 rounded-none animate-pulse">
                  // UNSAVED DRAFT RECORD
                </span>
              )}
            </div>
            <p className="text-xs text-stone-400 font-sans font-mono uppercase tracking-widest select-none">// Draft billing parameters instantly synchronized on right</p>
          </div>
        </div>

        {/* Action Triggers */}
        <div className="flex items-center gap-2">
          {isEditMode && (
            <div className="flex items-center bg-[#000000] border border-emerald-500/20 rounded-none p-0.5 shrink-0 text-[10px] font-mono">
              <button 
                type="button"
                onClick={() => setStatus("draft")}
                className={`px-3 py-1 rounded-none transition-all cursor-pointer ${status === "draft" ? "bg-stone-900 text-white font-bold" : "text-stone-500 hover:text-stone-300"}`}
              >
                DRAFT
              </button>
              <button 
                type="button"
                onClick={() => setStatus("unpaid")}
                className={`px-3 py-1 rounded-none transition-all cursor-pointer ${status === "unpaid" ? "bg-stone-900 text-red-400 font-bold" : "text-stone-500 hover:text-stone-300"}`}
              >
                UNPAID
              </button>
              <button 
                type="button"
                onClick={() => setStatus("paid")}
                className={`px-3 py-1 rounded-none transition-all cursor-pointer ${status === "paid" ? "bg-stone-900 text-[#10b981] font-bold" : "text-stone-500 hover:text-stone-300"}`}
              >
                PAID
              </button>
            </div>
          )}

          <button
            onClick={handleSaveInvoice}
            disabled={savingLoading}
            className="px-5 py-2.5 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 font-mono"
          >
            {savingLoading ? (
              <>
                <RefreshCw size={13} className="animate-spin" />
                DRAFTING...
              </>
            ) : (
              <>
                <Check size={13} />
                SAVE DOC RECORD
              </>
            )}
          </button>
        </div>
      </div>

      {/* Validation Errors Header Box */}
      {validationErrors.length > 0 && (
        <div className="mb-6 p-4 bg-red-950/20 border border-red-500/20 text-red-100 text-xs rounded-none space-y-1.5 flex items-start gap-2">
          <ShieldAlert size={16} className="shrink-0 mt-0.5 animate-pulse text-red-400" />
          <div className="flex-1">
            <span className="font-bold underline uppercase tracking-wider block mb-1">Specification validation blockades:</span>
            <ul className="list-disc pl-4 space-y-1 font-mono text-[11px]">
              {validationErrors.map((err, i) => <li key={i}>{err}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* Main Grid: 60% Left form editor, 40% Right live preview Mock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column Section: 60% */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Card 1: Invoice metadata */}
          <div className="glass-panel bg-[#000000] rounded-none p-6 border border-emerald-500/10 space-y-4">
            <h3 className="text-white font-heading font-black italic uppercase text-sm tracking-widest mb-4 border-b border-emerald-500/20 pb-2 flex items-center gap-1.5">
              <ClipboardList size={16} className="text-[#10b981]" />
              Document Coordinates
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Invoice Number (Suggestion prefilled) */}
              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Invoice Serial Reference</label>
                <input
                  type="text"
                  disabled
                  value={invoiceNumber}
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-2 text-stone-500 font-mono focus:outline-none select-none cursor-not-allowed"
                />
              </div>

              {/* Currency Selector */}
              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Account Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-2 text-white font-mono focus:border-[#10b981] focus:outline-none"
                >
                  <option value="INR">INR (₹) Rupee Standard</option>
                  <option value="USD">USD ($) Standard</option>
                  <option value="EUR">EUR (€) Euro-Area</option>
                  <option value="GBP">GBP (£) Sterling</option>
                  <option value="JPY">JPY (¥) Yen-Sector</option>
                </select>
              </div>

              {/* Issue Date */}
              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Issue Date</label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-2 text-white font-mono focus:border-[#10b981] focus:outline-none"
                />
              </div>

              {/* Due Date */}
              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Payment Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-2 text-white font-mono focus:border-[#10b981] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Billing Recipient Search selector */}
          <div className="glass-panel bg-[#000000] rounded-none p-6 border border-emerald-500/10 relative">
            <div className="flex items-center justify-between gap-4 mb-4 border-b border-emerald-500/10 pb-2">
              <h3 className="text-white font-heading font-black italic uppercase text-sm tracking-wide flex items-center gap-1.5">
                <User size={16} className="text-[#10b981]" />
                Client Recipient Spec
              </h3>
              
              <button
                type="button"
                onClick={() => setShowAddClientModal(true)}
                className="text-[11px] font-mono text-[#10b981] hover:underline flex items-center gap-0.5 cursor-pointer uppercase tracking-wider"
              >
                <UserPlus size={11} className="inline mr-0.5" /> // NEW CLIENT SHORTCUT
              </button>
            </div>

            {/* Custom Client search dropdown */}
            <div className="relative text-xs">
              <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Select Client From Directory *</label>
              
              <div 
                className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-2 text-white flex items-center justify-between cursor-pointer focus-within:border-[#10b981]"
                onClick={() => setShowClientDropdown(!showClientDropdown)}
              >
                {currentClient ? (
                  <div className="flex items-center gap-2 font-heading font-semibold text-gray-200">
                    <img 
                      referrerPolicy="no-referrer"
                      src={currentClient.avatar_url} 
                      alt="" 
                      className="w-6 h-6 rounded-none object-cover border border-emerald-500/30" 
                    />
                    <span>{currentClient.name} ({currentClient.company || "Independent"})</span>
                  </div>
                ) : (
                  <span className="text-stone-500 font-mono italic">// Choose recipient client registry...</span>
                )}
                <Search size={14} className="text-stone-500" />
              </div>

              {showClientDropdown && (
                <div className="absolute top-full left-0 w-full bg-[#000000] border border-emerald-500/30 rounded-none mt-2 overflow-hidden z-30 max-h-48 overflow-y-auto shadow-2xl">
                  {clients.length === 0 ? (
                    <div className="p-3 text-center text-stone-500 font-mono italic block">// No clients found. Generate some first!</div>
                  ) : (
                    clients.map(c => (
                      <div
                        key={c.id}
                        onClick={() => { setSelectedClientId(c.id); setShowClientDropdown(false); }}
                        className="p-3 hover:bg-emerald-950/20 border-b border-emerald-500/10 text-gray-200 flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <img 
                          referrerPolicy="no-referrer"
                          src={c.avatar_url} 
                          alt="" 
                          className="w-5 h-5 rounded-none object-cover border border-emerald-500/20" 
                        />
                        <span className="font-sans font-medium text-xs">{c.name} {c.company ? `- ${c.company}` : ""}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Card 3: Line Items table editor */}
          <div className="glass-panel bg-[#000000] rounded-none p-6 border border-emerald-500/10">
            <div className="flex items-center justify-between gap-4 mb-4 border-b border-emerald-500/10 pb-2">
              <h3 className="text-white font-heading font-black italic uppercase text-sm tracking-widest">
                Billing Items spec
              </h3>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-2.5 py-1 bg-[#000000] border border-emerald-500/20 hover:border-[#10b981] hover:bg-emerald-950/10 text-[#10b981] text-[10px] font-mono font-bold rounded-none transition-all flex items-center gap-1 cursor-pointer uppercase"
              >
                <Plus size={12} /> ADD ROW ENTRY
              </button>
            </div>

            {/* Matrix Form */}
            <div className="space-y-3">
              {lineItems.map((item, idx) => (
                <div 
                  key={item.id} 
                  className="grid grid-cols-12 gap-2 text-xs items-center bg-[#000000] p-2.5 rounded-none border border-emerald-500/15 transition-all hover:border-[#10b981]/30"
                >
                  {/* Description input */}
                  <div className="col-span-12 md:col-span-6">
                    <label className="text-[9px] uppercase tracking-wider text-stone-500 font-mono block mb-1">Service / Task Description *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Front-End design overhaul"
                      value={item.description}
                      onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-2 py-1.5 text-white focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/10 font-sans text-xs"
                    />
                  </div>

                  {/* Quantity input */}
                  <div className="col-span-4 md:col-span-2">
                    <label className="text-[9px] uppercase tracking-wider text-stone-500 font-mono block mb-1">quantity *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      placeholder="e.g. 15"
                      value={item.quantity || ""}
                      onChange={(e) => handleItemChange(idx, "quantity", Number(e.target.value))}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-2 py-1.5 text-white font-mono focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/10 text-center text-xs"
                    />
                  </div>

                  {/* Rate input */}
                  <div className="col-span-5 md:col-span-3">
                    <label className="text-[9px] uppercase tracking-wider text-stone-500 font-mono block mb-1">rate ({currency}) *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 85"
                      value={item.rate || ""}
                      onChange={(e) => handleItemChange(idx, "rate", Number(e.target.value))}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-2 py-1.5 text-white font-mono focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/10 text-right text-xs"
                    />
                  </div>

                  {/* Remove bin button */}
                  <div className="col-span-3 md:col-span-1 flex justify-center pt-4 md:pt-0">
                    <button
                      type="button"
                      disabled={lineItems.length === 1}
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1.5 text-stone-500 hover:text-red-400 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Calculations summaries panel */}
            <div className="mt-6 border-t border-emerald-500/15 pt-4 space-y-2 text-xs font-sans text-right max-w-xs ml-auto">
              <div className="flex justify-between items-center text-stone-400">
                <span className="font-mono text-[10px] uppercase">// Subtotal:</span>
                <span className="font-mono text-white">{formatCurrency(subtotal, currency)}</span>
              </div>
              
              {/* Discount custom setter */}
              <div className="flex justify-between items-center text-stone-400">
                <span className="font-mono text-[10px] uppercase">// Discount applied ({currency}):</span>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={discount || ""}
                  onChange={(e) => setDiscount(Math.max(Number(e.target.value), 0))}
                  className="bg-[#000000] border border-emerald-500/20 rounded-none px-1.5 py-0.5 text-right w-20 text-white font-mono text-xs focus:border-[#10b981] focus:outline-none"
                />
              </div>

              {/* Tax Rate custom setter */}
              <div className="flex justify-between items-center text-stone-400">
                <span className="font-mono text-[10px] uppercase">// Tax multiplier (%):</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={taxRate || ""}
                  onChange={(e) => setTaxRate(Math.max(Number(e.target.value), 0))}
                  className="bg-[#000000] border border-emerald-500/20 rounded-none px-1.5 py-0.5 text-right w-16 text-white font-mono text-xs focus:border-[#10b981] focus:outline-none"
                />
              </div>

              <div className="flex justify-between items-center text-white font-bold text-sm border-t border-emerald-500/15 pt-2">
                <span className="font-heading font-black italic uppercase tracking-wider text-xs">Grand Total:</span>
                <span className="font-mono text-[#10b981] text-base font-extrabold">{formatCurrency(totalAmount, currency)}</span>
              </div>
            </div>
          </div>

          {/* Card 4: Additional Terms & Notes */}
          <div className="glass-panel bg-[#000000] rounded-none p-6 border border-emerald-500/10 space-y-4 text-xs font-sans">
            <h3 className="text-white font-heading font-black italic uppercase text-sm tracking-wider">
              Additional Directives & Payment Terms
            </h3>

            <div className="grid grid-cols-1 gap-4">
              {/* Invoice notes */}
              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Invoice Notes (Displays on printed page)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Thanks for collaborating with Promptbill Studio on digital solutions. Please remit payment via bank wire..."
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none p-2.5 text-white focus:border-[#10b981] focus:outline-none resize-none font-sans text-xs"
                />
              </div>

              {/* Terms notes */}
              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Payment Terms Contract (e.g., Net 15, Net 30)</label>
                <textarea
                  rows={2}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  placeholder="e.g. Payments under Net 14 contract structure. 2% interest charges on overdue balance milestones."
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none p-2.5 text-white focus:border-[#10b981] focus:outline-none resize-none font-sans text-xs"
                />
              </div>
            </div>
          </div>

        </div>

        {/* Right Column Section (Live Paper Preview): 40% */}
        <div className="lg:col-span-5 sticky top-24 space-y-4">
          <div className="flex items-center justify-between font-sans">
            <span className="text-[10px] uppercase tracking-widest text-[#10b981] block font-bold font-mono">// Live transmittal sheet</span>
            <div className="flex items-center gap-1.5 text-[#10b981] text-[10px] font-mono font-medium tracking-wide animate-pulse">
              <span className="w-1.5 h-1.5 rounded-none bg-[#10b981]"></span>
              REAL-TIME MONITOR ACTIVE
            </div>
          </div>

          {/* White Mockup Sheet Paper A4 representation */}
          <div className="bg-white text-neutral-900 border border-neutral-300 shadow-2xl rounded-none p-6 max-h-[720px] overflow-y-auto font-sans relative text-[10px]">
            {/* Header sender information */}
            <div className="flex justify-between items-start mb-8 gap-4 pb-4 border-b border-neutral-100">
              <div>
                {profile?.logo_url ? (
                  <img 
                    referrerPolicy="no-referrer"
                    src={profile.logo_url} 
                    alt="logo" 
                    className="w-10 h-10 object-cover rounded-none mb-2 border border-neutral-200" 
                  />
                ) : (
                  <div className="w-8 h-8 rounded-none bg-stone-950 text-[#10b981] font-heading font-extrabold text-xs flex flex-col items-center justify-center mb-2 border border-emerald-500/20">P</div>
                )}
                <h4 className="font-heading font-extrabold text-sm uppercase leading-tight text-neutral-900">{profile?.business_name || "PROMPTBILL STUDIO"}</h4>
                <p className="text-[8px] text-gray-500 font-mono uppercase truncate max-w-[120px]">{profile?.business_address || "Sector Sector-A Blue Area"}</p>
              </div>

              {/* Invoice coordinated identifiers */}
              <div className="text-right">
                <span className="font-heading font-extrabold text-lg text-neutral-950 uppercase tracking-tight block">Invoice</span>
                <div className="text-[8px] text-neutral-600 font-mono space-y-0.5 mt-1">
                  <div>Ref: <span className="font-bold text-neutral-950">{invoiceNumber}</span></div>
                  <div>Issue: {issueDate ? formatDate(issueDate) : "Today"}</div>
                  <div>Due: {dueDate ? formatDate(dueDate) : "14 Days"}</div>
                </div>
              </div>
            </div>

            {/* Recipient area */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div>
                <span className="text-[8px] font-mono uppercase tracking-wide text-gray-400 block mb-1">From Sender</span>
                <span className="font-bold text-neutral-900 block">{profile?.business_name || "Promptbill Creative Studio"}</span>
                <span className="text-neutral-500 font-mono text-[9px] block truncate">{profile?.business_email}</span>
                {profile?.business_phone && (
                  <span className="text-neutral-500 font-mono text-[9px] block">Tel: {profile.business_phone}</span>
                )}
              </div>
              <div>
                <span className="text-[8px] font-mono uppercase tracking-wide text-gray-400 block mb-1">To Recipient</span>
                {currentClient ? (
                  <>
                    <span className="font-bold text-neutral-900 block">{currentClient.name}</span>
                    <span className="text-neutral-700 block font-semibold">{currentClient.company}</span>
                    <span className="text-neutral-500 font-mono text-[9px] block truncate">{currentClient.email}</span>
                    {currentClient.phone && (
                      <span className="text-neutral-500 font-mono text-[9px] block">Tel: {currentClient.phone}</span>
                    )}
                  </>
                ) : (
                  <span className="text-red-500 italic font-mono block">Missing: Select a recipient</span>
                )}
              </div>
            </div>

            {/* Table layout preview */}
            <div className="mb-8">
              <table className="w-full text-left font-sans text-[9px] mb-4">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-400 font-bold uppercase tracking-wider font-mono">
                    <th className="py-2">Description</th>
                    <th className="py-2 text-center w-12">Qty</th>
                    <th className="py-2 text-right w-16">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {lineItems.some(it => it.description.trim()) ? (
                    lineItems.map(it => (
                      it.description.trim() ? (
                        <tr key={it.id} className="text-neutral-850">
                          <td className="py-3 px-0.5 font-bold">{it.description}</td>
                          <td className="py-3 text-center font-mono">{it.quantity}</td>
                          <td className="py-3 text-right font-mono">{formatCurrency(it.rate || 0, currency)}</td>
                        </tr>
                      ) : null
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-gray-400 italic font-mono">Empty Items: No items added to line sheet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Summary notes, total blocks */}
            <div className="grid grid-cols-12 gap-4 pb-4 border-b border-neutral-100 text-[9px] leading-relaxed">
              <div className="col-span-7 space-y-2 text-neutral-500">
                {notes && (
                  <div>
                    <span className="font-bold text-neutral-900 uppercase block font-mono text-[7px] tracking-wider mb-0.5 font-black">Custom Notes:</span>
                    <p className="bg-neutral-50 p-1.5 border-l border-[#10b981] text-neutral-600 rounded-none italic">{notes}</p>
                  </div>
                )}
                {terms && (
                  <div>
                    <span className="font-bold text-neutral-900 uppercase block font-mono text-[7px] tracking-wider mb-0.5 font-black">Agreement terms:</span>
                    <p className="text-[8px]">{terms}</p>
                  </div>
                )}
              </div>

              {/* Math summaries preview */}
              <div className="col-span-5 text-right font-mono text-neutral-600 space-y-1 ml-auto w-full max-w-[120px]">
                <div className="flex justify-between items-center">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(subtotal, currency)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between items-center text-red-500">
                    <span>Discount:</span>
                    <span>-{formatCurrency(discount, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span>Tax ({taxRate}%):</span>
                  <span>{formatCurrency(taxAmount, currency)}</span>
                </div>
                
                <hr className="border-neutral-100 my-1" />

                <div className="flex justify-between items-center text-[10px] text-neutral-950 font-bold font-sans">
                  <span>Total Due:</span>
                  <span className="text-emerald-700 font-extrabold">{formatCurrency(totalAmount, currency)}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Shortcuts modal layer */}
      {showAddClientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-sm">
          <form 
            onSubmit={handleCreateClientShortcut}
            className="w-full max-w-md glass-panel bg-[#000000] rounded-none border border-emerald-500/20 overflow-hidden shadow-[0_0_50px_rgba(16,185,129,0.15)] animate-scaleIn text-xs font-sans"
          >
            <div className="p-4 border-b border-emerald-500/20 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-white">
                <UserPlus className="text-[#10b981]" size={16} />
                <h4 className="font-heading font-black italic uppercase text-sm">Shortcut: Register New Client</h4>
              </div>
              <button 
                type="button"
                onClick={() => setShowAddClientModal(false)} 
                className="text-stone-400 hover:text-white p-1 rounded-none cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {clientModalError && (
                <div className="p-2.5 bg-red-950/20 border border-red-500/20 text-red-100 text-[10px] rounded-none">
                  {clientModalError}
                </div>
              )}

              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="John Connor"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-1.5 text-white font-sans focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="connor@skynet.com"
                  value={newClientEmail}
                  onChange={(e) => setNewClientEmail(e.target.value)}
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-1.5 text-white font-sans focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1">Company Name</label>
                  <input
                    type="text"
                    placeholder="Cyberdyne Labs"
                    value={newClientCompany}
                    onChange={(e) => setNewClientCompany(e.target.value)}
                    className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-1.5 text-white font-sans focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1">Phone</label>
                  <input
                    type="tel"
                    placeholder="+1 (555) 993-9442"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    className="w-full bg-[#000000] border border-emerald-500/20 rounded-none px-3 py-1.5 text-white font-sans focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1">Billing Address *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Client office/building location..."
                  value={newClientAddress}
                  onChange={(e) => setNewClientAddress(e.target.value)}
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none p-2 text-white focus:border-[#10b981] focus:outline-none resize-none font-sans"
                />
              </div>
            </div>

            <div className="p-4 border-t border-emerald-500/15 bg-black/40 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddClientModal(false)}
                className="px-3 py-1.5 border border-emerald-500/20 text-stone-400 font-mono text-[11px] rounded-none hover:text-white hover:bg-stone-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#10b981] text-black font-heading font-extrabold rounded-none hover:bg-emerald-400 transition-all flex items-center gap-1 cursor-pointer font-mono text-[11px]"
              >
                <Check size={12} /> REGISTER CARD
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
