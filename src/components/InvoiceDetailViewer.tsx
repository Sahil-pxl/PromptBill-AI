import React, { useState, useEffect } from "react";
import { 
  ArrowLeft, Edit, Mail, Bell, DollarSign, Printer, Download, FileText, CheckCircle2, AlertCircle, ShoppingBag,
  History, Clock, Send, ChevronDown, ChevronUp, RefreshCw, Share2, ExternalLink
} from "lucide-react";
import { Invoice, Profile, Client, formatCurrency, formatDate } from "../types";
import EmailGeneratorDialog from "./EmailGeneratorDialog";

interface InvoiceDetailViewerProps {
  invoiceId: string;
  token: string;
  onBack: () => void;
  onEdit: (invoiceId: string) => void;
}

export default function InvoiceDetailViewer({ invoiceId, token, onBack, onEdit }: InvoiceDetailViewerProps) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [activities, setActivities] = useState<any[]>([]);
  const [emails, setEmails] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedEmailId, setExpandedEmailId] = useState<string | null>(null);

  // Email generation dialog triggers
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [isReminderDraft, setIsReminderDraft] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const handleCopyShareLink = () => {
    const shareUrl = `${window.location.origin}/?view=public-invoice&id=${invoiceId}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedShareLink(true);
    setTimeout(() => setCopiedShareLink(false), 2000);
  };

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const [resAct, resEml] = await Promise.all([
        fetch(`/api/invoices/${invoiceId}/activity`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`/api/invoices/${invoiceId}/emails`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      if (resAct.ok) {
        const actData = await resAct.json();
        setActivities(actData);
      }
      if (resEml.ok) {
        const emlData = await resEml.json();
        setEmails(emlData);
      }
    } catch (err) {
      console.error("Failed to fetch history streams:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchInvoiceDetails = async () => {
    try {
      setLoading(true);
      // Fetch Detailed Invoice
      const resInv = await fetch(`/api/invoices/${invoiceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resInv.ok) {
        const invData = await resInv.json();
        setInvoice(invData);
      } else {
        throw new Error("Unable to locate specified invoice reference.");
      }

      // Fetch User Profile Sender info
      const resProfile = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resProfile.ok) {
        const profileData = await resProfile.json();
        setProfile(profileData);
      }
    } catch (error: any) {
      console.error(error);
      setErr(error?.message || "Failed to load document.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoiceDetails();
    fetchHistory();
  }, [invoiceId, token]);

  const handleMarkAsPaid = async () => {
    if (!invoice) return;
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/mark-paid`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        await Promise.all([fetchInvoiceDetails(), fetchHistory()]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Callback after send email finishes
  const handleEmailSentSuccess = async () => {
    await Promise.all([fetchInvoiceDetails(), fetchHistory()]);
  };

  const downloadHtmlInvoice = () => {
    if (!invoice) return;
    
    const invoiceClient: Client | null = invoice.client || null;
    const clientName = invoiceClient ? invoiceClient.name : "Client";
    const fileName = `Invoice-${invoice.invoice_number}-${clientName.replace(/\s+/g, '_')}.html`;
    
    const itemsRows = invoice.items && invoice.items.length > 0 
      ? invoice.items.map(it => `
        <tr style="border-bottom: 1px solid #e5e7eb;">
          <td style="padding: 12px 8px; text-align: left; font-weight: 500; color: #111827;">${it.description}</td>
          <td style="padding: 12px 8px; text-align: center; font-family: monospace;">${it.quantity}</td>
          <td style="padding: 12px 8px; text-align: right; font-family: monospace;">${formatCurrency(it.rate, invoice.currency)}</td>
          <td style="padding: 12px 8px; text-align: right; font-family: monospace; font-weight: 600; color: #111827;">${formatCurrency(it.amount, invoice.currency)}</td>
        </tr>
      `).join("")
      : `<tr><td colspan="4" style="padding: 16px 8px; text-align: center; color: #9ca3af; font-style: italic;">No line items added to invoice sheets.</td></tr>`;

    const notesBlock = invoice.notes 
      ? `<div style="margin-top: 24px;">
          <h4 style="font-weight: 700; color: #111827; font-family: monospace; text-transform: uppercase; font-size: 9px; letter-spacing: 0.1em; margin-bottom: 4px;">Billing Notes / Directives</h4>
          <p style="margin: 0; line-height: 1.5; background-color: #f9fafb; border-left: 2px solid #10b981; padding: 10px; border-radius: 0 8px 8px 0; font-size: 11px; white-space: pre-wrap;">${invoice.notes}</p>
         </div>`
      : "";

    const termsBlock = invoice.terms 
      ? `<div style="margin-top: 16px;">
          <h4 style="font-weight: 700; color: #111827; font-family: monospace; text-transform: uppercase; font-size: 9px; letter-spacing: 0.1em; margin-bottom: 4px;">Contract Payment Terms</h4>
          <p style="margin: 0; line-height: 1.5; font-size: 11px; white-space: pre-wrap;">${invoice.terms}</p>
         </div>`
      : "";

    const discountRow = invoice.discount > 0 
      ? `<div style="display: flex; justify-content: space-between; color: #4b5563; margin-bottom: 12px;">
          <span>Discount Applied:</span>
          <span style="font-family: monospace; color: #ef4444;">-${formatCurrency(invoice.discount, invoice.currency)}</span>
         </div>`
      : "";

    const logoHtml = profile?.logo_url 
      ? `<img src="${profile.logo_url}" alt="${profile.business_name}" style="width: 64px; height: 64px; object-fit: cover; border-radius: 12px; margin-bottom: 16px;" referrerPolicy="no-referrer" />`
      : `<div style="width: 48px; height: 48px; border-radius: 12px; background-color: #0a0a0a; color: #10b981; font-family: sans-serif; font-weight: 800; font-size: 20px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px;">P</div>`;

    const docContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice ${invoice.invoice_number}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');
    body {
      font-family: 'Inter', sans-serif;
      background-color: #f3f4f6;
      color: #1f2937;
      margin: 0;
      padding: 40px 20px;
    }
    .sheet-container {
      max-width: 800px;
      margin: 0 auto;
      background-color: #ffffff;
      border: 1px solid #e5e7eb;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
      border-radius: 4px;
      padding: 48px;
    }
    .header-section {
      display: flex;
      justify-content: space-between;
      gap: 24px;
      margin-bottom: 48px;
    }
    .invoice-title {
      font-family: 'Space Grotesk', sans-serif;
      font-weight: 800;
      font-size: 30px;
      text-transform: uppercase;
      margin: 0 0 8px 0;
      color: #111827;
    }
    .org-title {
      font-family: 'Space Grotesk', sans-serif;
      font-weight: 800;
      font-size: 24px;
      text-transform: uppercase;
      margin: 0 0 4px 0;
      color: #1f2937;
    }
    .meta-value {
      font-family: monospace;
    }
    hr {
      border: 0;
      border-top: 1px solid #e5e7eb;
      margin: 32px 0;
    }
    .billing-grids {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      margin-bottom: 48px;
      font-size: 13px;
    }
    .section-label {
      font-family: monospace;
      text-transform: uppercase;
      font-size: 10px;
      letter-spacing: 0.1em;
      color: #9ca3af;
      display: block;
      margin-bottom: 8px;
      font-weight: 700;
    }
    .bill-to-name {
      font-weight: 500;
      font-size: 14px;
      color: #111827;
      margin: 0 0 4px 0;
    }
    .bill-to-company {
      font-weight: 600;
      color: #374151;
      margin: 0 0 4px 0;
    }
    .address-p {
      margin: 0;
      color: #4b5563;
      line-height: 1.5;
    }
    .contact-details {
      margin-top: 8px;
      font-family: monospace;
      color: #6b7280;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
      margin-bottom: 48px;
    }
    th {
      padding: 12px 8px;
      border-bottom: 2px solid #d1d5db;
      font-family: monospace;
      text-transform: uppercase;
      font-size: 10px;
      color: #6b7280;
      font-weight: 700;
    }
    .calc-blocks {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      font-size: 13px;
      margin-bottom: 48px;
    }
    .totals-container {
      margin-left: auto;
      width: 100%;
      max-width: 300px;
      text-align: right;
    }
    .total-due-row {
      display: flex;
      justify-content: space-between;
      font-weight: 700;
      color: #111827;
      font-size: 14px;
      border-top: 1px solid #f3f4f6;
      padding-top: 8px;
      margin-top: 12px;
    }
    .total-price {
      font-family: monospace;
      font-size: 18px;
      color: #059669;
    }
    .footer-section {
      display: flex;
      justify-content: space-between;
      font-family: monospace;
      font-size: 10px;
      text-transform: uppercase;
      color: #9ca3af;
    }
    .print-banner {
      background-color: #111827;
      color: #ffffff;
      padding: 12px 16px;
      border-radius: 4px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      max-width: 800px;
      margin: 0 auto 20px auto;
      font-family: sans-serif;
      font-size: 13px;
    }
    .print-btn {
      background-color: #10b981;
      color: #000000;
      border: none;
      padding: 6px 12px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      font-family: monospace;
      text-transform: uppercase;
    }
    @media print {
      body {
        background-color: #ffffff;
        padding: 0;
      }
      .sheet-container {
        border: none;
        box-shadow: none;
        padding: 0;
      }
      .print-banner {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="print-banner">
    <span>📄 Promptbill AI - Offline Invoice Document Sheet</span>
    <button class="print-btn" onclick="window.print()">Print Document</button>
  </div>
  <div class="sheet-container">
    <div class="header-section">
      <div>
        ${logoHtml}
        <h1 class="org-title">${profile?.business_name || "Promptbill Client Labs"}</h1>
        <span style="font-family: monospace; font-size: 10px; text-transform: uppercase; color: #6b7280;">Registered Vendor ID</span>
      </div>
      <div style="text-align: right;">
        <h2 class="invoice-title">Invoice</h2>
        <div style="line-height: 1.5; color: #4b5563;">
          <div><strong>Invoice Number:</strong> <span class="meta-value">${invoice.invoice_number}</span></div>
          <div><strong>Issue Date:</strong> <span class="meta-value">${formatDate(invoice.issue_date)}</span></div>
          <div><strong>Due Date:</strong> <span class="meta-value">${formatDate(invoice.due_date)}</span></div>
          <div><strong>Status:</strong> <span style="text-transform: uppercase; font-weight: 600; color: ${invoice.status === 'paid' ? '#059669' : invoice.status === 'unpaid' ? '#ef4444' : '#6b7280'}">${invoice.status}</span></div>
        </div>
      </div>
    </div>

    <hr />

    <div class="billing-grids">
      <div>
        <span class="section-label">Bill From:</span>
        <h3 class="bill-to-name">${profile?.business_name || "Promptbill Studio"}</h3>
        <p class="address-p">${profile?.business_address || ""}</p>
        <div class="contact-details">
          <div>Email: ${profile?.business_email || ""}</div>
          ${profile?.business_phone ? `<div>Phone: ${profile.business_phone}</div>` : ""}
        </div>
      </div>
      <div>
        <span class="section-label">Bill To:</span>
        ${invoiceClient ? `
          <h3 class="bill-to-name">${invoiceClient.name}</h3>
          ${invoiceClient.company ? `<p class="bill-to-company">${invoiceClient.company}</p>` : ""}
          <p class="address-p">${invoiceClient.address || "Billing address unspecified."}</p>
          <div class="contact-details">
            <div>Email: ${invoiceClient.email}</div>
            ${invoiceClient.phone ? `<div>Phone: ${invoiceClient.phone}</div>` : ""}
          </div>
        ` : `
          <p style="color: #9ca3af; font-style: italic; margin: 0;">Unspecified Recipient customer.</p>
        `}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="text-align: left;">Description</th>
          <th style="text-align: center; width: 80px;">Quantity</th>
          <th style="text-align: right; width: 100px;">Rate</th>
          <th style="text-align: right; width: 120px;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <div class="calc-blocks">
      <div>
        ${notesBlock}
        ${termsBlock}
      </div>
      <div class="totals-container">
        <div style="display: flex; justify-content: space-between; color: #4b5563; margin-bottom: 12px;">
          <span>Subtotal:</span>
          <span class="meta-value">${formatCurrency(invoice.subtotal, invoice.currency)}</span>
        </div>
        ${discountRow}
        <div style="display: flex; justify-content: space-between; color: #4b5563; margin-bottom: 12px;">
          <span>Tax rate (${invoice.tax_rate}%):</span>
          <span class="meta-value">${formatCurrency(invoice.tax_amount, invoice.currency)}</span>
        </div>
        <div class="total-due-row">
          <span style="text-transform: uppercase; letter-spacing: 0.05em;">Total Amount Due:</span>
          <span class="total-price">${formatCurrency(invoice.total, invoice.currency)}</span>
        </div>
      </div>
    </div>

    <hr />

    <div class="footer-section">
      <span>Powered via Promptbill AI (promptbill.ai)</span>
      <span>Document ID Ref: ${invoice.id}</span>
    </div>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 300);
    };
  </script>
</body>
</html>`;

    const blob = new Blob([docContent], { type: "text/html;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    try {
      window.print();
    } catch (e) {
      console.warn("Iframe restricted direct window.print() call: ", e);
    }
    // Also trigger download of dedicated, interactive printable offline invoice sheet
    downloadHtmlInvoice();
  };

  const getStatusBadge = (status: "draft" | "unpaid" | "paid") => {
    switch (status) {
      case "paid":
        return (
          <span className="text-xs bg-emerald-950/40 text-[#10b981] border border-emerald-500/20 px-2.5 py-1 rounded-none font-mono font-bold uppercase shadow-[0_0_8px_rgba(16,185,129,0.3)] shrink-0">
            ● PAID
          </span>
        );
      case "unpaid":
        return (
          <span className="text-xs bg-red-950/40 text-red-400 border border-red-500/20 px-2.5 py-1 rounded-none font-mono font-bold uppercase shadow-[0_0_8px_rgba(239,68,68,0.2)] shrink-0">
            ● UNPAID
          </span>
        );
      default:
        return (
          <span className="text-xs bg-stone-900 text-gray-400 border border-emerald-500/10 px-2.5 py-1 rounded-none font-mono font-bold uppercase shrink-0">
            ● DRAFT
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <p className="text-xs text-gray-500 font-mono">Compiling visual print-sheet vectors...</p>
      </div>
    );
  }

  if (err || !invoice) {
    return (
      <div className="py-16 text-center max-w-md mx-auto">
        <AlertCircle size={32} className="text-red-500 mx-auto mb-3" />
        <p className="text-sm text-gray-300 font-medium">{err || "Failed to locate invoice."}</p>
        <button onClick={onBack} className="text-xs text-emerald-400 font-mono hover:underline mt-4 flex items-center gap-1 justify-center mx-auto">
          <ArrowLeft size={12} /> Return to Index
        </button>
      </div>
    );
  }

  const invoiceClient: Client | null = invoice.client || null;

  return (
    <div className="font-sans py-4 relative">
      
      {/* Interactive Floating Email Modal */}
      {showEmailDialog && (
        <EmailGeneratorDialog
          invoiceId={invoice.id}
          isReminder={isReminderDraft}
          token={token}
          onClose={() => setShowEmailDialog(false)}
          onSentSuccess={handleEmailSentSuccess}
        />
      )}

      {/* Page Header Header Group (Hidden during window printing) */}
      <div className="print:hidden flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-emerald-500/20">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack} 
            className="p-2 border border-emerald-500/20 text-stone-400 rounded-none hover:text-white hover:bg-stone-900 transition-all cursor-pointer shrink-0"
            title="Return to list index"
          >
            <ArrowLeft size={16} />
          </button>
          
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-white font-heading font-extrabold text-xl tracking-wide">{invoice.invoice_number}</h2>
              {getStatusBadge(invoice.status)}
            </div>
            <p className="text-xs text-stone-500 uppercase tracking-widest font-mono select-none">// Invoice Visual Terminal</p>
          </div>
        </div>

        {/* Action button groupings conditional to Status */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleCopyShareLink}
            className={`px-3.5 py-1.5 border ${copiedShareLink ? 'border-emerald-500 bg-emerald-950/20 text-emerald-400' : 'border-[#10b981]/30 hover:border-[#10b981] text-stone-300'} text-xs font-semibold rounded-none transition-all cursor-pointer font-mono inline-flex items-center gap-1`}
            title="Copy lightweight shareable public payment link to clipboard"
          >
            <Share2 size={13} />
            <span>{copiedShareLink ? "Link Copied!" : "Get Pay Link"}</span>
          </button>

          {/* General Edit option (always available for draft/unpaid) */}
          {invoice.status !== "paid" && (
            <button
              onClick={() => onEdit(invoice.id)}
              className="px-3.5 py-1.5 border border-emerald-500/20 hover:border-[#10b981] text-stone-300 text-xs font-semibold rounded-none hover:bg-stone-950 transition-all cursor-pointer font-mono"
            >
              <Edit size={13} className="inline mr-1" /> Edit Doc
            </button>
          )}

          {invoice.status === "draft" && (
            <>
              <button
                onClick={() => { setIsReminderDraft(false); setShowEmailDialog(true); }}
                className="px-3.5 py-1.5 border border-emerald-500/20 hover:border-emerald-500 hover:bg-emerald-950/20 text-[#10b981] text-xs font-semibold rounded-none transition-all cursor-pointer font-mono"
              >
                <Mail size={13} className="inline mr-1" /> Send to Client
              </button>
              
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all flex items-center gap-1 cursor-pointer font-mono"
              >
                <Download size={13} /> DOWNLOAD PDF
              </button>
            </>
          )}

          {invoice.status === "unpaid" && (
            <>
              <button
                onClick={() => { setIsReminderDraft(true); setShowEmailDialog(true); }}
                className="px-3.5 py-1.5 border border-red-500/25 hover:border-red-500 hover:bg-red-950/20 text-red-400 text-xs font-semibold rounded-none transition-all cursor-pointer font-mono"
              >
                <Bell size={13} className="inline mr-1" /> Send Reminder
              </button>
              
              <button
                onClick={handleMarkAsPaid}
                className="px-3.5 py-1.5 border border-emerald-500/20 text-stone-300 text-xs font-semibold rounded-none hover:bg-[#10b981] hover:text-black transition-all cursor-pointer font-mono"
              >
                <DollarSign size={13} className="inline mr-0.5" /> Mark Paid
              </button>

              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all flex items-center gap-1 cursor-pointer font-mono"
              >
                <Printer size={13} /> Print/Download
              </button>
            </>
          )}

          {invoice.status === "paid" && (
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all flex items-center gap-1 cursor-pointer font-mono"
            >
              <Printer size={13} /> Print or Download
            </button>
          )}
        </div>
      </div>

      {/* Normalized Centered printable sheet paper representation (A4 scale) */}
      <div className="w-full">
        <div className="max-w-4xl mx-auto bg-white text-neutral-900 border border-neutral-200 shadow-2xl rounded-sm p-8 md:p-12 relative overflow-hidden font-sans print:border-0 print:shadow-none print:p-0">
          
          {/* Subtle watermarks for realism but hidden on print */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-gray-100 rounded-bl-full print:hidden flex items-center justify-end pr-6 pt-6 text-gray-200 font-mono text-[10px] uppercase font-bold tracking-widest pointer-events-none">
            Original
          </div>

          {/* Top invoice header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-12">
            <div>
              {profile?.logo_url ? (
                <img 
                  referrerPolicy="no-referrer"
                  src={profile.logo_url} 
                  alt={profile.business_name} 
                  className="w-16 h-16 object-cover rounded-xl mb-4" 
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-neutral-950 text-emerald-400 font-heading font-extrabold text-xl flex items-center justify-center mb-4">
                  A
                </div>
              )}
              <h1 className="font-heading font-extrabold text-2xl tracking-tight text-neutral-850 uppercase">{profile?.business_name || "Promptbill Client Labs"}</h1>
              <span className="text-[10px] font-mono tracking-wider text-gray-500 uppercase">Registered Vendor ID</span>
            </div>

            {/* Invoicing basic sheet */}
            <div className="text-left sm:text-right text-xs">
              <h2 className="font-heading font-extrabold text-3xl tracking-tight text-neutral-900 uppercase mb-2">Invoice</h2>
              <div className="space-y-1 font-sans text-neutral-700">
                <div><span className="font-semibold text-neutral-900">Invoice Number:</span> <span className="font-mono">{invoice.invoice_number}</span></div>
                <div><span className="font-semibold text-neutral-900">Issue Date:</span> <span className="font-mono whitespace-nowrap">{formatDate(invoice.issue_date)}</span></div>
                <div><span className="font-semibold text-neutral-900">Due Date:</span> <span className="font-mono whitespace-nowrap">{formatDate(invoice.due_date)}</span></div>
                <div>
                  <span className="font-semibold text-neutral-900">Status:</span> 
                  <span className={`font-semibold uppercase ml-1 ${invoice.status === "paid" ? "text-emerald-600" : invoice.status === "unpaid" ? "text-red-500" : "text-gray-500"}`}>
                     {invoice.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <hr className="border-neutral-200 my-8" />

          {/* Billing metadata blocks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-12 text-xs">
            {/* Sender */}
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block mb-2 font-bold">Bill From:</span>
              <h3 className="font-medium text-sm text-neutral-900 mb-1">{profile?.business_name || "Promptbill Studio"}</h3>
              <p className="text-neutral-600 leading-relaxed max-w-xs">{profile?.business_address}</p>
              <div className="mt-2 space-y-1 font-mono text-neutral-500">
                <div>Email: {profile?.business_email}</div>
                {profile?.business_phone && <div>Phone: {profile.business_phone}</div>}
              </div>
            </div>

            {/* Recipient */}
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block mb-2 font-bold">Bill To:</span>
              {invoiceClient ? (
                <>
                  <h3 className="font-medium text-sm text-neutral-900 mb-1">{invoiceClient.name}</h3>
                  {invoiceClient.company && <p className="font-semibold text-neutral-700 mb-1">{invoiceClient.company}</p>}
                  <p className="text-neutral-600 leading-relaxed max-w-xs">{invoiceClient.address || "Billing address unspecified."}</p>
                  <div className="mt-2 space-y-1 font-mono text-neutral-500">
                    <div>Email: {invoiceClient.email}</div>
                    {invoiceClient.phone && <div>Phone: {invoiceClient.phone}</div>}
                  </div>
                </>
              ) : (
                <p className="text-gray-400 italic">Unspecified Recipient customer.</p>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto mb-12">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-neutral-300 text-[10px] uppercase font-mono text-neutral-500 font-bold">
                  <th className="py-3 px-2">Description</th>
                  <th className="py-3 px-2 text-center w-20">Quantity</th>
                  <th className="py-3 px-2 text-right w-24">Rate</th>
                  <th className="py-3 px-2 text-right w-28">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {invoice.items && invoice.items.length > 0 ? (
                  invoice.items.map((it) => (
                    <tr key={it.id} className="text-neutral-800">
                      <td className="py-4 px-2 font-medium text-neutral-900">{it.description}</td>
                      <td className="py-4 px-2 text-center font-mono">{it.quantity}</td>
                      <td className="py-4 px-2 text-right font-mono">{formatCurrency(it.rate, invoice.currency)}</td>
                      <td className="py-4 px-2 text-right font-mono font-semibold text-neutral-900">{formatCurrency(it.amount, invoice.currency)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-gray-400 italic">No line items added to invoice sheets.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Subtotal summarize breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs mb-12">
            {/* Notes/Terms */}
            <div className="space-y-4 font-sans text-neutral-600 pr-4">
              {invoice.notes && (
                <div>
                  <h4 className="font-bold text-neutral-900 font-mono uppercase tracking-wider text-[9px] mb-1">Billing Notes / Directives</h4>
                  <p className="leading-relaxed bg-gray-50 border-l-2 border-emerald-500 p-2.5 rounded-r-lg">{invoice.notes}</p>
                </div>
              )}
              {invoice.terms && (
                <div>
                  <h4 className="font-bold text-neutral-900 font-mono uppercase tracking-wider text-[9px] mb-1">Contract Payment Terms</h4>
                  <p className="leading-relaxed text-[11px]">{invoice.terms}</p>
                </div>
              )}
            </div>

            {/* Calculations summaries */}
            <div className="space-y-3 shrink-0 ml-auto w-full md:max-w-xs font-sans text-right">
              <div className="flex items-center justify-between text-neutral-600">
                <span>Subtotal:</span>
                <span className="font-mono">{formatCurrency(invoice.subtotal, invoice.currency)}</span>
              </div>
              {invoice.discount > 0 && (
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Discount Applied:</span>
                  <span className="font-mono text-red-500">-{formatCurrency(invoice.discount, invoice.currency)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-neutral-600">
                <span>Tax rate ({invoice.tax_rate}%):</span>
                <span className="font-mono">{formatCurrency(invoice.tax_amount, invoice.currency)}</span>
              </div>
              
              <hr className="border-neutral-200 my-2" />

              <div className="flex items-center justify-between text-sm text-neutral-900 font-bold border-t border-neutral-100 pt-2">
                <span className="uppercase tracking-wider">Total amount due:</span>
                <span className="font-mono text-lg text-emerald-600">{formatCurrency(invoice.total, invoice.currency)}</span>
              </div>
            </div>
          </div>

          <hr className="border-neutral-200 mt-12 mb-6" />

          {/* Professional footer signing */}
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-gray-400 select-none">
            <span>Powered via Promptbill AI (promptbill.ai)</span>
            <span>Document ID Ref: {invoice.id}</span>
          </div>

        </div>
      </div>

      {/* Real-time Audit Trail & AI Communications logs panel */}
      <div className="print:hidden mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8 text-white font-sans max-w-4xl mx-auto">
        
        {/* Feature 2: Action Log Timeline (Audit Trail) */}
        <div className="glass-panel p-6 bg-black border border-emerald-500/10 hover:border-emerald-500/20 transition-all flex flex-col">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-emerald-500/10">
            <div className="flex items-center gap-2">
              <History className="text-[#10b981]" size={16} />
              <h3 className="text-xs font-heading font-extrabold uppercase tracking-wider text-stone-200">Document Action History</h3>
            </div>
            <span className="text-[9px] font-mono text-[#10b981] bg-emerald-950/40 border border-emerald-500/20 px-1.5 py-0.5 font-bold uppercase tracking-widest">// Audit Trail</span>
          </div>

          <div className="flex-1 space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[1px] before:bg-stone-800 pl-1">
            {activities.length > 0 ? (
              activities.map((act) => {
                let badgeColor = "bg-stone-900 border-stone-800 text-stone-400";
                if (act.action_type === "mark_paid") {
                  badgeColor = "bg-emerald-950/40 border-emerald-500/30 text-emerald-400 font-bold";
                } else if (act.action_type === "send_email") {
                  badgeColor = "bg-blue-950/40 border-blue-500/30 text-blue-400";
                } else if (act.action_type === "update") {
                  badgeColor = "bg-amber-950/40 border-amber-500/30 text-amber-400";
                } else if (act.action_type === "ai_parse") {
                  badgeColor = "bg-purple-950/40 border-purple-500/30 text-purple-400";
                } else if (act.action_type === "duplicate") {
                  badgeColor = "bg-indigo-950/40 border-indigo-500/30 text-indigo-400";
                } else if (act.action_type === "create") {
                  badgeColor = "bg-emerald-950/40 border-emerald-550/20 text-[#10b981]";
                }

                return (
                  <div key={act.id} className="flex gap-4 relative items-start">
                    <div className="relative z-10 w-6 h-6 rounded-none bg-stone-950 border border-emerald-500/20 flex items-center justify-center mt-0.5 shrink-0">
                      <Clock size={11} className="text-[#10b981]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-heading font-black text-xs text-stone-100 uppercase tracking-wide italic">{act.title}</span>
                        <span className={`text-[8px] font-mono px-1.5 py-0.2 uppercase tracking-widest border ${badgeColor}`}>
                          {act.action_type}
                        </span>
                      </div>
                      <p className="text-stone-400 text-[11px] leading-relaxed mb-1">{act.description}</p>
                      <span className="text-[9px] text-stone-600 font-mono block uppercase">
                        Stamp: {new Date(act.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-stone-600 text-xs italic font-mono uppercase tracking-widest">
                // No ledger trails identified
              </div>
            )}
          </div>
        </div>

        {/* Feature 4: Communication Records Outbox Ledger */}
        <div className="glass-panel p-6 bg-black border border-emerald-500/10 hover:border-emerald-500/20 transition-all flex flex-col">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-emerald-500/10">
            <div className="flex items-center gap-2">
              <Mail className="text-[#10b981]" size={16} />
              <h3 className="text-xs font-heading font-extrabold uppercase tracking-wider text-stone-200">AI Communication Outbox</h3>
            </div>
            <span className="text-[9px] font-mono text-[#10b981] bg-emerald-950/40 border border-emerald-500/20 px-1.5 py-0.5 font-bold uppercase tracking-widest">// Dispatch ledger</span>
          </div>

          <div className="flex-1 space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {emails.length > 0 ? (
              emails.map((eml) => {
                const isExpanded = expandedEmailId === eml.id;
                return (
                  <div key={eml.id} className="border border-emerald-500/5 bg-stone-950/40 p-3 hover:border-emerald-500/20 transition-all rounded-none">
                    <button 
                      onClick={() => setExpandedEmailId(isExpanded ? null : eml.id)}
                      className="w-full flex items-center justify-between text-left focus:outline-none cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`text-[8px] font-mono px-1.5 py-0.5 uppercase tracking-widest ${eml.is_reminder ? 'bg-red-950/40 border border-red-500/20 text-red-400 font-extrabold' : 'bg-emerald-950/40 border border-emerald-500/25 text-emerald-400 font-extrabold'}`}>
                            {eml.is_reminder ? 'REPAYMENT REMINDER' : 'BILL TRANSMITTAL'}
                          </span>
                          <span className="text-stone-500 text-[10px] font-mono">{new Date(eml.created_at).toLocaleDateString()}</span>
                        </div>
                        <h4 className="text-xs font-bold text-stone-200 truncate pr-4">{eml.subject}</h4>
                        <p className="text-[10px] text-stone-500 font-mono mt-0.5 font-bold">To: <span className="text-stone-300 font-normal">{eml.recipient_email}</span></p>
                      </div>
                      <div className="text-stone-400 shrink-0 p-1">
                        {isExpanded ? <ChevronUp size={14} className="text-[#10b981]" /> : <ChevronDown size={14} className="text-[#10b981]" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-emerald-500/10 animate-fadeIn overflow-hidden">
                        <pre className="text-stone-400 text-[11px] font-sans leading-relaxed whitespace-pre-wrap select-text bg-[#000000] border border-emerald-500/10 p-3 max-h-[160px] overflow-y-auto font-sans">
                          {eml.message}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 flex flex-col justify-center items-center gap-2">
                <Send className="text-emerald-500/20 animate-pulse" size={24} />
                <span className="text-stone-500 text-[11px] font-mono uppercase tracking-widest mt-1">
                  // Communications empty
                </span>
                <p className="text-[10px] text-stone-500 max-w-xs text-center leading-normal uppercase font-mono">
                  No AI email transmissions have been cataloged. Use the "Send to Client" or "Send Reminder" button above to initiate records.
                </p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Global CSS style block purely for window prints */}
      <style>{`
        @media print {
          /* Hide non-printable panels */
          body {
            background-color: white !important;
            color: black !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          header, sidebar, nav, aside, footer {
            display: none !important;
          }
          .glass-panel {
            box-shadow: none !important;
            border: 0 !important;
            backdrop-filter: none !important;
          }
        }
      `}</style>
    </div>
  );
}
