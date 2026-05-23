export interface Profile {
  id: string;
  email: string;
  business_name: string;
  business_address: string;
  business_phone: string;
  business_email: string;
  logo_url: string;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  user_id: string;
  client_id: string | null;
  invoice_number: string;
  status: "draft" | "unpaid" | "paid";
  issue_date: string;
  due_date: string;
  currency: string;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount: number;
  total: number;
  notes: string;
  terms: string;
  paid_at: string | null;
  paid_amount: number;
  created_at: string;
  updated_at: string;
  client?: Client | null;
  items?: InvoiceItem[];
}

export interface User {
  id: string;
  email: string;
}

export function getCurrencySymbol(currencyCode?: string): string {
  const code = (currencyCode || "INR").trim().toUpperCase();
  switch (code) {
    case "USD":
      return "$";
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    case "JPY":
      return "¥";
    case "INR":
    case "RS":
    case "RUPEE":
      return "₹";
    default:
      return "₹"; // Default fallback to Indian Rupee as requested
  }
}

export function formatCurrency(amount: number, currencyCode?: string): string {
  const symbol = getCurrencySymbol(currencyCode);
  const formattedVal = (amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${symbol}${formattedVal}`;
}

export function formatDate(dateString?: string): string {
  if (!dateString) return "";
  const trimmed = dateString.trim();
  // Check if it matches YYYY-MM-DD (e.g. 2026-05-22 or 2026-05-22T07:03:51Z)
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [_, year, month, day] = isoMatch;
    return `${day}/${month}/${year}`;
  }
  
  // Try fallback Date parsing
  try {
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    }
  } catch (e) {
    // Ignore
  }
  return trimmed;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  invoice_id: string;
  action_type: "create" | "update" | "ai_parse" | "send_email" | "mark_paid" | "duplicate";
  title: string;
  description: string;
  created_at: string;
}

export interface SentEmailLog {
  id: string;
  user_id: string;
  invoice_id: string;
  client_id: string;
  subject: string;
  message: string;
  recipient_email: string;
  is_reminder: boolean;
  created_at: string;
}



