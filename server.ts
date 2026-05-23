import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// ----------------------------------------------------
// DATABASE STORE SETUP (Local JSON File for persistence)
// ----------------------------------------------------
const DB_FILE = path.join(process.cwd(), "db.json");

interface Profile {
  id: string; // Auth reference
  email: string;
  business_name: string;
  business_address: string;
  business_phone: string;
  business_email: string;
  logo_url: string;
  created_at: string;
  updated_at: string;
}

interface Client {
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

interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface Invoice {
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
}

interface ActivityLog {
  id: string;
  user_id: string;
  invoice_id: string;
  action_type: "create" | "update" | "ai_parse" | "send_email" | "mark_paid" | "duplicate";
  title: string;
  description: string;
  created_at: string;
}

interface SentEmailLog {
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

interface DatabaseSchema {
  profiles: Profile[];
  clients: Client[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  users: { id: string; email: string; passwordHash: string; created_at: string }[];
  activityLogs: ActivityLog[];
  sentEmails: SentEmailLog[];
}

function getInitialDatabase(): DatabaseSchema {
  const defaultUserId = "user-cyber-noir-demo";
  const client1Id = "client-neomart";
  const client2Id = "client-pixelkraft";
  
  const invoice1Id = "inv-1001";
  const invoice2Id = "inv-1002";
  const invoice3Id = "inv-1003";

  return {
    users: [
      {
        id: defaultUserId,
        email: "demo@promptbill.ai",
        passwordHash: "demo123", // Simple demo, plain or hash
        created_at: new Date("2026-01-10").toISOString(),
      }
    ],
    profiles: [
      {
        id: defaultUserId,
        email: "demo@promptbill.ai",
        business_name: "Promptbill Studio",
        business_address: "Grid Sector 7, Cyber-Delta Block 4, Neo Tokyo Area",
        business_phone: "+1 (555) 908-1102",
        business_email: "billing@promptbill.io",
        logo_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=120&h=120&q=80",
        created_at: new Date("2026-01-10").toISOString(),
        updated_at: new Date("2026-05-22").toISOString(),
      }
    ],
    clients: [
      {
        id: client1Id,
        user_id: defaultUserId,
        name: "Hana Takahashi",
        email: "hana@neomart.net",
        phone: "+81 3 5555 0192",
        company: "NeoMart Synergies",
        address: "Shibuya Sky Tower, Level 44, Tokyo, Japan",
        avatar_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80",
        created_at: new Date("2026-02-15").toISOString(),
        updated_at: new Date("2026-02-15").toISOString(),
      },
      {
        id: client2Id,
        user_id: defaultUserId,
        name: "Viktor Vance",
        email: "v.vance@pixelkraft.io",
        phone: "+1 (305) 555-0143",
        company: "PixelKraft Interactive",
        address: "Ocean Drive Plaza, Suite 90, Miami, FL, USA",
        avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80",
        created_at: new Date("2026-03-22").toISOString(),
        updated_at: new Date("2026-03-22").toISOString(),
      }
    ],
    invoices: [
      {
        id: invoice1Id,
        user_id: defaultUserId,
        client_id: client1Id,
        invoice_number: "INV-2026-001",
        status: "paid",
        issue_date: "2026-05-01",
        due_date: "2026-05-15",
        currency: "INR",
        subtotal: 3500.00,
        tax_rate: 10.0,
        tax_amount: 350.00,
        discount: 0.0,
        total: 3850.00,
        notes: "Thank you for collaborating on the Cyber Infrastructure Overhaul.",
        terms: "Net 15 days. Payments accepted via wire or USDC.",
        paid_at: new Date("2026-05-14T10:30:12Z").toISOString(),
        paid_amount: 3850.00,
        created_at: new Date("2026-05-01T08:00:00Z").toISOString(),
        updated_at: new Date("2026-05-14T10:30:12Z").toISOString(),
      },
      {
        id: invoice2Id,
        user_id: defaultUserId,
        client_id: client2Id,
        invoice_number: "INV-2026-002",
        status: "unpaid",
        issue_date: "2026-05-10",
        due_date: "2026-05-24",
        currency: "INR",
        subtotal: 1800.00,
        tax_rate: 0.0,
        tax_amount: 0.0,
        discount: 100.0,
        total: 1700.00,
        notes: "Retainer for Neo-Noir creative direction services.",
        terms: "Immediate payment appreciated.",
        paid_at: null,
        paid_amount: 0.0,
        created_at: new Date("2026-05-10T09:15:00Z").toISOString(),
        updated_at: new Date("2026-05-10T09:15:00Z").toISOString(),
      },
      {
        id: invoice3Id,
        user_id: defaultUserId,
        client_id: client1Id,
        invoice_number: "INV-2026-003",
        status: "draft",
        issue_date: "2026-05-20",
        due_date: "2026-06-03",
        currency: "INR",
        subtotal: 1250.00,
        tax_rate: 5.0,
        tax_amount: 62.50,
        discount: 0.0,
        total: 1312.50,
        notes: "Draft invoice for Phase 2 website UI improvements.",
        terms: "Net 14 days.",
        paid_at: null,
        paid_amount: 0.0,
        created_at: new Date("2026-05-20T14:45:00Z").toISOString(),
        updated_at: new Date("2026-05-20T14:45:00Z").toISOString(),
      }
    ],
    invoiceItems: [
      {
        id: "item-1",
        invoice_id: invoice1Id,
        description: "Holographic Front-End Engineering Services",
        quantity: 35,
        rate: 100,
        amount: 3500.00,
      },
      {
        id: "item-2",
        invoice_id: invoice2Id,
        description: "Cyberpunk Landing Page Design & Brand Sprints",
        quantity: 1,
        rate: 1800,
        amount: 1800.00,
      },
      {
        id: "item-3",
        invoice_id: invoice3Id,
        description: "UI Redesign - Emerald Glass Components",
        quantity: 10,
        rate: 125,
        amount: 1250.00,
      }
    ],
    activityLogs: [
      {
        id: "act-1",
        user_id: defaultUserId,
        invoice_id: invoice1Id,
        action_type: "create",
        title: "Invoice Initialized",
        description: "Created initial ledger skeleton manually.",
        created_at: new Date("2026-05-01T08:00:00Z").toISOString()
      },
      {
        id: "act-2",
        user_id: defaultUserId,
        invoice_id: invoice1Id,
        action_type: "mark_paid",
        title: "Payment Cleared Successfully",
        description: "Reconciled balance of INR 3,850.00 settling final milestone.",
        created_at: new Date("2026-05-14T10:30:12Z").toISOString()
      },
      {
        id: "act-3",
        user_id: defaultUserId,
        invoice_id: invoice2Id,
        action_type: "create",
        title: "Invoice Initialized",
        description: "Created manually for PixelKraft monthly retainer scope.",
        created_at: new Date("2026-05-10T09:15:00Z").toISOString()
      },
      {
        id: "act-4",
        user_id: defaultUserId,
        invoice_id: invoice3Id,
        action_type: "create",
        title: "Draft Initialized",
        description: "Draft created manually for Phase 2 UI improvements.",
        created_at: new Date("2026-05-20T14:45:00Z").toISOString()
      }
    ],
    sentEmails: []
  };
}

function loadDatabase(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      const db = JSON.parse(data);
      let updated = false;
      if (!db.activityLogs) {
        db.activityLogs = [
          {
            id: "act-1",
            user_id: "user-cyber-noir-demo",
            invoice_id: "inv-1001",
            action_type: "create",
            title: "Invoice Initialized",
            description: "Created initial ledger skeleton manually.",
            created_at: new Date("2026-05-01T08:00:00Z").toISOString()
          },
          {
            id: "act-2",
            user_id: "user-cyber-noir-demo",
            invoice_id: "inv-1001",
            action_type: "mark_paid",
            title: "Payment Cleared Successfully",
            description: "Reconciled balance of INR 3,850.00 settling final milestone.",
            created_at: new Date("2026-05-14T10:30:12Z").toISOString()
          },
          {
            id: "act-3",
            user_id: "user-cyber-noir-demo",
            invoice_id: "inv-1002",
            action_type: "create",
            title: "Invoice Initialized",
            description: "Created manually for PixelKraft monthly retainer scope.",
            created_at: new Date("2026-05-10T09:15:00Z").toISOString()
          },
          {
            id: "act-4",
            user_id: "user-cyber-noir-demo",
            invoice_id: "inv-1003",
            action_type: "create",
            title: "Draft Initialized",
            description: "Draft created manually for Phase 2 UI improvements.",
            created_at: new Date("2026-05-20T14:45:00Z").toISOString()
          },
          {
            id: "act-5",
            user_id: "user-cyber-noir-demo",
            invoice_id: "inv-3h83k360k",
            action_type: "ai_parse",
            title: "AI Decoded Receipt",
            description: "Extracted parameters automatically from unstructured conversation layout.",
            created_at: new Date("2026-05-22T06:37:53.356Z").toISOString()
          }
        ];
        updated = true;
      }
      if (!db.sentEmails) {
        db.sentEmails = [];
        updated = true;
      }
      if (updated) {
        saveDatabase(db);
      }
      return db;
    }
  } catch (err) {
    console.error("Failed to load db.json, resetting to initial state", err);
  }
  const initial = getInitialDatabase();
  saveDatabase(initial);
  return initial;
}

function saveDatabase(db: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to save db.json", err);
  }
}

// Ensure database is initialized at startup
loadDatabase();

// Helper to generate UUID-like strings
function generateId(prefix: string = "id"): string {
  return `${prefix}-${Math.random().toString(36).substring(2, 11)}`;
}

// Lazy load Gemini Client to handle missing key gracefully
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not defined. Please configure it in your secrets panel.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return aiInstance;
}

// ----------------------------------------------------
// MIDDLEWARES
// ----------------------------------------------------
// Mock Auth Middleware using headers or simulated demo user
function authenticate(req: any, res: any, next: any) {
  // We use a header or a cookie. Default to "user-cyber-noir-demo" if none matches.
  const authHeader = req.headers.authorization;
  let userId = "user-cyber-noir-demo";
  
  if (authHeader && authHeader.startsWith("Bearer ")) {
    userId = authHeader.replace("Bearer ", "");
  }
  
  const db = loadDatabase();
  const userExists = db.users.find(u => u.id === userId);
  if (!userExists) {
    // Fail-safe: ensure user-cyber-noir-demo is always available
    const initialUser = db.users[0] || { id: "user-cyber-noir-demo" };
    userId = initialUser.id;
  }
  
  req.userId = userId;
  next();
}

// ----------------------------------------------------
// API ENDPOINTS
// ----------------------------------------------------

// 1. Auth & Profiles
app.post("/api/auth/register", (req, res) => {
  const { email, password, full_name } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }

  const db = loadDatabase();
  const exists = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    res.status(400).json({ error: "User already exists with this email" });
    return;
  }

  const newUserId = generateId("user");
  const newUser = {
    id: newUserId,
    email: email.toLowerCase(),
    passwordHash: password, // simple demo
    created_at: new Date().toISOString(),
  };

  const newProfile: Profile = {
    id: newUserId,
    email: email.toLowerCase(),
    business_name: full_name ? `${full_name}'s Agency` : "My Business Studio",
    business_address: "Grid Sector 1, Emerald Sector",
    business_phone: "+1 (555) 123-4567",
    business_email: email.toLowerCase(),
    logo_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=120&h=120&q=80",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  db.users.push(newUser);
  db.profiles.push(newProfile);
  saveDatabase(db);

  res.status(201).json({ user: { id: newUserId, email: email.toLowerCase() }, token: newUserId });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }

  const db = loadDatabase();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.passwordHash !== password) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  res.json({ token: user.id, user: { id: user.id, email: user.email } });
});

app.get("/api/auth/me", authenticate, (req: any, res) => {
  const db = loadDatabase();
  const profile = db.profiles.find(p => p.id === req.userId);
  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }
  res.json(profile);
});

app.put("/api/profile", authenticate, (req: any, res) => {
  const { business_name, business_address, business_phone, business_email, logo_url } = req.body;
  
  if (!business_name || !business_email) {
    res.status(400).json({ error: "Business name and business email are required." });
    return;
  }

  const db = loadDatabase();
  const profileIdx = db.profiles.findIndex(p => p.id === req.userId);
  if (profileIdx === -1) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  db.profiles[profileIdx] = {
    ...db.profiles[profileIdx],
    business_name,
    business_address: business_address || "",
    business_phone: business_phone || "",
    business_email,
    logo_url: logo_url || db.profiles[profileIdx].logo_url,
    updated_at: new Date().toISOString(),
  };

  saveDatabase(db);
  res.json(db.profiles[profileIdx]);
});

// 2. Clients CRUD
app.get("/api/clients", authenticate, (req: any, res) => {
  const db = loadDatabase();
  const userClients = db.clients.filter(c => c.user_id === req.userId);
  res.json(userClients);
});

app.post("/api/clients", authenticate, (req: any, res) => {
  const { name, email, phone, company, address, avatar_url } = req.body;
  
  if (!name || !email) {
    res.status(400).json({ error: "Name and email are required fields." });
    return;
  }

  const db = loadDatabase();
  const newClient: Client = {
    id: generateId("client"),
    user_id: req.userId,
    name,
    email,
    phone: phone || "",
    company: company || "",
    address: address || "",
    avatar_url: avatar_url || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=facearea&facepad=2&w=150&h=150&q=80`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  db.clients.push(newClient);
  saveDatabase(db);
  res.status(201).json(newClient);
});

app.put("/api/clients/:id", authenticate, (req: any, res) => {
  const { id } = req.params;
  const { name, email, phone, company, address, avatar_url } = req.body;

  if (!name || !email) {
    res.status(400).json({ error: "Name and email are required fields." });
    return;
  }

  const db = loadDatabase();
  const clientIdx = db.clients.findIndex(c => c.id === id && c.user_id === req.userId);
  if (clientIdx === -1) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  db.clients[clientIdx] = {
    ...db.clients[clientIdx],
    name,
    email,
    phone: phone || "",
    company: company || "",
    address: address || "",
    avatar_url: avatar_url || db.clients[clientIdx].avatar_url,
    updated_at: new Date().toISOString(),
  };

  saveDatabase(db);
  res.json(db.clients[clientIdx]);
});

app.delete("/api/clients/:id", authenticate, (req: any, res) => {
  const { id } = req.params;
  
  const db = loadDatabase();
  const clientIdx = db.clients.findIndex(c => c.id === id && c.user_id === req.userId);
  if (clientIdx === -1) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  // Remove client
  db.clients.splice(clientIdx, 1);
  saveDatabase(db);
  res.json({ success: true, message: "Client deleted successfully." });
});


// 3. Invoices CRUD
app.get("/api/public/invoices/:id", (req, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const invoice = db.invoices.find(i => i.id === id);
  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const client = db.clients.find(c => c.id === invoice.client_id) || null;
  const items = db.invoiceItems.filter(item => item.invoice_id === invoice.id);
  const profile = db.profiles.find(p => p.id === invoice.user_id) || null;

  res.json({
    ...invoice,
    client,
    items,
    profile
  });
});

app.post("/api/public/invoices/:id/pay", (req, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const invoice = db.invoices.find(i => i.id === id);
  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  invoice.status = "paid";
  invoice.updated_at = new Date().toISOString();

  // Log activity
  const actId = generateId("act");
  const activityNote = {
    id: actId,
    user_id: invoice.user_id,
    invoice_id: invoice.id,
    action_type: "mark_paid" as const,
    title: "Public Link Settlement",
    description: `Received payment for invoice ${invoice.invoice_number} via public lightweight payment hub.`,
    created_at: new Date().toISOString()
  };
  if (!db.activityLogs) db.activityLogs = [];
  db.activityLogs.push(activityNote);

  saveDatabase(db);
  res.json({ success: true, invoice });
});

app.get("/api/invoices", authenticate, (req: any, res) => {
  const db = loadDatabase();
  const userInvoices = db.invoices.filter(i => i.user_id === req.userId);
  
  // Attach Client & Items to invoices brief
  const enriched = userInvoices.map(invoice => {
    const client = db.clients.find(c => c.id === invoice.client_id) || null;
    const items = db.invoiceItems.filter(item => item.invoice_id === invoice.id);
    return {
      ...invoice,
      client,
      items
    };
  });
  
  res.json(enriched);
});

app.get("/api/invoices/:id", authenticate, (req: any, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const invoice = db.invoices.find(i => i.id === id && i.user_id === req.userId);
  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const client = db.clients.find(c => c.id === invoice.client_id) || null;
  const items = db.invoiceItems.filter(item => item.invoice_id === invoice.id);

  res.json({
    ...invoice,
    client,
    items
  });
});

app.get("/api/invoices/:id/activity", authenticate, (req: any, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const invoice = db.invoices.find(i => i.id === id && i.user_id === req.userId);
  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }
  const activity = db.activityLogs ? db.activityLogs.filter(log => log.invoice_id === id && log.user_id === req.userId) : [];
  res.json(activity.sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
});

app.get("/api/invoices/:id/emails", authenticate, (req: any, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const invoice = db.invoices.find(i => i.id === id && i.user_id === req.userId);
  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }
  const emails = db.sentEmails ? db.sentEmails.filter(email => email.invoice_id === id && email.user_id === req.userId) : [];
  res.json(emails.sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
});

app.post("/api/invoices/:id/emails", authenticate, (req: any, res) => {
  const { id } = req.params;
  const { subject, message, isReminder, recipient_email } = req.body;
  if (!subject || !message) {
    res.status(400).json({ error: "Subject and Message are required." });
    return;
  }

  const db = loadDatabase();
  const invoiceIdx = db.invoices.findIndex(i => i.id === id && i.user_id === req.userId);
  if (invoiceIdx === -1) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const invoice = db.invoices[invoiceIdx];
  const client = db.clients.find(c => c.id === invoice.client_id);
  const targetEmail = recipient_email || client?.email || "billing@client.com";

  // Create Email Log
  const emailId = generateId("eml");
  const emailLog: SentEmailLog = {
    id: emailId,
    user_id: req.userId,
    invoice_id: id,
    client_id: invoice.client_id || "",
    subject,
    message,
    recipient_email: targetEmail,
    is_reminder: !!isReminder,
    created_at: new Date().toISOString()
  };

  if (!db.sentEmails) db.sentEmails = [];
  db.sentEmails.push(emailLog);

  // Auto transition "draft" to "unpaid" when transmittal email goes out
  const oldStatus = invoice.status;
  let newStatus = oldStatus;
  if (oldStatus === "draft") {
    newStatus = "unpaid";
    db.invoices[invoiceIdx].status = "unpaid";
    db.invoices[invoiceIdx].updated_at = new Date().toISOString();
  }

  // Create Activity Log entry
  const actId = generateId("act");
  const activityNote: ActivityLog = {
    id: actId,
    user_id: req.userId,
    invoice_id: id,
    action_type: "send_email",
    title: isReminder ? "AI Payment Delinquency Reminder sent" : "AI Invoicing Transmittal sent",
    description: `Sent AI generated email communication to ${targetEmail}.${oldStatus === "draft" ? " (Invoice status promoted from Draft to Unpaid)" : ""}`,
    created_at: new Date().toISOString()
  };

  if (!db.activityLogs) db.activityLogs = [];
  db.activityLogs.push(activityNote);

  saveDatabase(db);
  res.json({ email: emailLog, status: newStatus });
});

app.post("/api/invoices", authenticate, (req: any, res) => {
  const {
    client_id,
    due_date,
    issue_date,
    currency,
    subtotal,
    tax_rate,
    tax_amount,
    discount,
    total,
    notes,
    terms,
    items,
    status
  } = req.body;

  const db = loadDatabase();

  // Generate continuous serial for invoice numbers
  const userInvoicesCount = db.invoices.filter(i => i.user_id === req.userId).length;
  const suffix = String(userInvoicesCount + 1).padStart(4, "0");
  const invoice_number = `INV-2026-${suffix}`;

  const invoiceId = generateId("inv");
  const newInvoice: Invoice = {
    id: invoiceId,
    user_id: req.userId,
    client_id: client_id || null,
    invoice_number,
    status: status || "draft",
    issue_date: issue_date || new Date().toISOString().split("T")[0],
    due_date: due_date || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    currency: currency || "INR",
    subtotal: Number(subtotal) || 0,
    tax_rate: Number(tax_rate) || 0,
    tax_amount: Number(tax_amount) || 0,
    discount: Number(discount) || 0,
    total: Number(total) || 0,
    notes: notes || "",
    terms: terms || "",
    paid_at: status === "paid" ? new Date().toISOString() : null,
    paid_amount: status === "paid" ? Number(total) : 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  db.invoices.push(newInvoice);

  // Line items
  const createdItems: InvoiceItem[] = [];
  if (Array.isArray(items)) {
    items.forEach((item: any) => {
      const lineItem: InvoiceItem = {
        id: generateId("item"),
        invoice_id: invoiceId,
        description: item.description || "Line item",
        quantity: Number(item.quantity) || 1,
        rate: Number(item.rate) || 0,
        amount: Number(item.quantity || 1) * Number(item.rate || 0),
      };
      db.invoiceItems.push(lineItem);
      createdItems.push(lineItem);
    });
  }

  saveDatabase(db);

  // Create Activity Log entry
  const actId = generateId("act");
  const activityNote: ActivityLog = {
    id: actId,
    user_id: req.userId,
    invoice_id: invoiceId,
    action_type: "create",
    title: "Invoice Initialized",
    description: `Created initial billing ledger ${newInvoice.invoice_number} manually with total value ${newInvoice.currency} ${newInvoice.total.toFixed(2)}.`,
    created_at: new Date().toISOString()
  };
  if (!db.activityLogs) db.activityLogs = [];
  db.activityLogs.push(activityNote);

  saveDatabase(db);
  res.status(201).json({ ...newInvoice, items: createdItems });
});

app.put("/api/invoices/:id", authenticate, (req: any, res) => {
  const { id } = req.params;
  const {
    client_id,
    due_date,
    issue_date,
    currency,
    subtotal,
    tax_rate,
    tax_amount,
    discount,
    total,
    notes,
    terms,
    items,
    status
  } = req.body;

  const db = loadDatabase();
  const invoiceIdx = db.invoices.findIndex(i => i.id === id && i.user_id === req.userId);
  if (invoiceIdx === -1) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const oldInvoice = db.invoices[invoiceIdx];
  const updatedStatus = status || oldInvoice.status;

  db.invoices[invoiceIdx] = {
    ...oldInvoice,
    client_id: client_id !== undefined ? client_id : oldInvoice.client_id,
    status: updatedStatus,
    issue_date: issue_date || oldInvoice.issue_date,
    due_date: due_date || oldInvoice.due_date,
    currency: currency || oldInvoice.currency,
    subtotal: subtotal !== undefined ? Number(subtotal) : oldInvoice.subtotal,
    tax_rate: tax_rate !== undefined ? Number(tax_rate) : oldInvoice.tax_rate,
    tax_amount: tax_amount !== undefined ? Number(tax_amount) : oldInvoice.tax_amount,
    discount: discount !== undefined ? Number(discount) : oldInvoice.discount,
    total: total !== undefined ? Number(total) : oldInvoice.total,
    notes: notes !== undefined ? notes : oldInvoice.notes,
    terms: terms !== undefined ? terms : oldInvoice.terms,
    paid_at: updatedStatus === "paid" ? (oldInvoice.paid_at || new Date().toISOString()) : null,
    paid_amount: updatedStatus === "paid" ? (total !== undefined ? Number(total) : oldInvoice.total) : 0,
    updated_at: new Date().toISOString(),
  };

  // Replace invoice items
  if (items && Array.isArray(items)) {
    // Delete old items
    db.invoiceItems = db.invoiceItems.filter(item => item.invoice_id !== id);
    // Add new items
    items.forEach((item: any) => {
      db.invoiceItems.push({
        id: generateId("item"),
        invoice_id: id,
        description: item.description || "Line item",
        quantity: Number(item.quantity) || 1,
        rate: Number(item.rate) || 0,
        amount: Number(item.quantity || 1) * Number(item.rate || 0),
      });
    });
  }

  // Create Activity Log entry
  const actId = generateId("act");
  const activityNote: ActivityLog = {
    id: actId,
    user_id: req.userId,
    invoice_id: id,
    action_type: "update",
    title: "Invoice Modified",
    description: `Manually updated invoice parameters, due dates, or items list.`,
    created_at: new Date().toISOString()
  };
  if (!db.activityLogs) db.activityLogs = [];
  db.activityLogs.push(activityNote);

  saveDatabase(db);
  
  const updatedInvoice = db.invoices[invoiceIdx];
  const finalItems = db.invoiceItems.filter(item => item.invoice_id === id);

  res.json({ ...updatedInvoice, items: finalItems });
});

app.delete("/api/invoices/:id", authenticate, (req: any, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const invoiceIdx = db.invoices.findIndex(i => i.id === id && i.user_id === req.userId);
  if (invoiceIdx === -1) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  db.invoices.splice(invoiceIdx, 1);
  db.invoiceItems = db.invoiceItems.filter(item => item.invoice_id !== id);
  
  saveDatabase(db);
  res.json({ success: true, message: "Invoice deleted" });
});

app.post("/api/invoices/:id/duplicate", authenticate, (req: any, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const invoice = db.invoices.find(i => i.id === id && i.user_id === req.userId);
  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const items = db.invoiceItems.filter(item => item.invoice_id === id);
  const userInvoicesCount = db.invoices.filter(i => i.user_id === req.userId).length;
  const suffix = String(userInvoicesCount + 1).padStart(4, "0");
  const invoice_number = `INV-2026-${suffix}`;

  const duplicateId = generateId("inv");
  const duplicatedInvoice: Invoice = {
    ...invoice,
    id: duplicateId,
    invoice_number,
    status: "draft",
    paid_at: null,
    paid_amount: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  db.invoices.push(duplicatedInvoice);

  items.forEach(item => {
    db.invoiceItems.push({
      ...item,
      id: generateId("item"),
      invoice_id: duplicateId
    });
  });

  // Create Activity Log entry for duplicate
  const actId = generateId("act");
  const activityNote: ActivityLog = {
    id: actId,
    user_id: req.userId,
    invoice_id: duplicateId,
    action_type: "duplicate",
    title: "Draft Duplicated",
    description: `Duplicated ledger parameters from source invoice ${invoice.invoice_number}.`,
    created_at: new Date().toISOString()
  };
  if (!db.activityLogs) db.activityLogs = [];
  db.activityLogs.push(activityNote);

  saveDatabase(db);
  res.status(201).json({ ...duplicatedInvoice, items: db.invoiceItems.filter(v => v.invoice_id === duplicateId) });
});

app.post("/api/invoices/:id/mark-paid", authenticate, (req: any, res) => {
  const { id } = req.params;
  const db = loadDatabase();
  const invoiceIdx = db.invoices.findIndex(i => i.id === id && i.user_id === req.userId);
  if (invoiceIdx === -1) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const inv = db.invoices[invoiceIdx];
  db.invoices[invoiceIdx] = {
    ...inv,
    status: "paid",
    paid_at: new Date().toISOString(),
    paid_amount: inv.total,
    updated_at: new Date().toISOString(),
  };

  // Create Activity Log entry for mark_paid
  const actId = generateId("act");
  const activityNote: ActivityLog = {
    id: actId,
    user_id: req.userId,
    invoice_id: id,
    action_type: "mark_paid",
    title: "Balance Paid In Full",
    description: `Successfully cleared outstanding invoice balance of ${inv.currency} ${inv.total.toFixed(2)}.`,
    created_at: new Date().toISOString()
  };
  if (!db.activityLogs) db.activityLogs = [];
  db.activityLogs.push(activityNote);

  saveDatabase(db);
  res.json(db.invoices[invoiceIdx]);
});


// ----------------------------------------------------
// GEMINI SERVICE ENDPOINTS
// ----------------------------------------------------

// 1. Paste to AI Invoice Parser
app.post("/api/ai/parse-invoice", authenticate, async (req: any, res) => {
  const { text } = req.body;
  if (!text || text.trim().length === 0) {
    res.status(400).json({ error: "Please input some invoice detail text to parse." });
    return;
  }

  try {
    const ai = getGeminiClient();
    
    const prompt = `You are a billing and accounting document extractor. Parse the pasted text and return structured JSON containing the client information, line items, and any additional terms or notes.
    
    Text block to parse:
    """
    ${text}
    """`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Extract client name, client email, line items with description, quantity, and rate from details. If any information is missing, invent extremely professional defaults (e.g., standard email domain name for client based on company name, terms, notes). Always return format identical to the structured JSON schema.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["client_name", "client_email", "company", "items"],
          properties: {
            client_name: { type: Type.STRING, description: "Name of the client." },
            client_email: { type: Type.STRING, description: "Contact email of client." },
            company: { type: Type.STRING, description: "Company name if present, empty if none." },
            notes: { type: Type.STRING, description: "Greeting or notes extracted from client conversation." },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["description", "quantity", "rate"],
                properties: {
                  description: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  rate: { type: Type.NUMBER }
                }
              }
            }
          }
        }
      }
    });

    const outputText = response.text;
    if (!outputText) {
      throw new Error("Empty response received from AI model.");
    }

    const parsed = JSON.parse(outputText.trim());
    const db = loadDatabase();

    // 1. Check if client exists by email, else create
    let client = db.clients.find(c => c.email.toLowerCase() === parsed.client_email.toLowerCase() && c.user_id === req.userId);
    if (!client) {
      client = {
        id: generateId("client"),
        user_id: req.userId,
        name: parsed.client_name,
        email: parsed.client_email,
        phone: "",
        company: parsed.company || "",
        address: "Extracted via AI",
        avatar_url: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=facearea&facepad=2&w=150&h=150&q=80`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      db.clients.push(client);
    }

    // 2. Compute Invoice Amounts
    let subtotal = 0;
    const parsedItems: InvoiceItem[] = [];
    const invId = generateId("inv");

    parsed.items.forEach((item: any) => {
      const q = Number(item.quantity) || 1;
      const r = Number(item.rate) || 0;
      const amt = q * r;
      subtotal += amt;
      parsedItems.push({
        id: generateId("item"),
        invoice_id: invId,
        description: item.description || "Redesign services",
        quantity: q,
        rate: r,
        amount: amt
      });
    });

    const taxRate = 10.0; // 10% default
    const taxAmount = (subtotal * taxRate) / 100;
    const total = subtotal + taxAmount;

    // 3. Create Draft Invoice
    const userInvoicesCount = db.invoices.filter(i => i.user_id === req.userId).length;
    const suffix = String(userInvoicesCount + 1).padStart(4, "0");
    const invoice_number = `INV-2026-${suffix}`;

    const newInvoice: Invoice = {
      id: invId,
      user_id: req.userId,
      client_id: client.id,
      invoice_number,
      status: "draft",
      issue_date: new Date().toISOString().split("T")[0],
      due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      currency: "INR",
      subtotal,
      tax_rate: taxRate,
      tax_amount: taxAmount,
      discount: 0,
      total,
      notes: parsed.notes || "Auto-parsed draft via Promptbill AI engine.",
      terms: "Net 14 Days. Please submit payments in full.",
      paid_at: null,
      paid_amount: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    db.invoices.push(newInvoice);
    // Push items to DB
    parsedItems.forEach(item => db.invoiceItems.push(item));

    // Create Activity Log entry for AI Parse
    const actId = generateId("act");
    const activityNote: ActivityLog = {
      id: actId,
      user_id: req.userId,
      invoice_id: invId,
      action_type: "ai_parse",
      title: "AI Receipt Decodification",
      description: `Parsed layout and established initial high-fidelity blueprint parameters for invoice ${newInvoice.invoice_number}.`,
      created_at: new Date().toISOString()
    };
    if (!db.activityLogs) db.activityLogs = [];
    db.activityLogs.push(activityNote);

    saveDatabase(db);

    res.json({
      success: true,
      invoiceId: invId,
      client,
      invoice: {
        ...newInvoice,
        items: parsedItems
      }
    });

  } catch (error: any) {
    console.error("Gemini Invoicing Parsing Error:", error);
    res.status(500).json({ error: error?.message || "AI parsing error has occurred. Let's try typing line items manually." });
  }
});

// 2. Generate Professional Invoicing Email
app.post("/api/ai/generate-email", authenticate, async (req: any, res) => {
  const { invoiceId, isReminder } = req.body;
  if (!invoiceId) {
    res.status(400).json({ error: "Invoice ID required" });
    return;
  }

  try {
    const db = loadDatabase();
    const invoice = db.invoices.find(i => i.id === invoiceId && i.user_id === req.userId);
    if (!invoice) {
      res.status(404).json({ error: "Invoice not found" });
      return;
    }

    const client = db.clients.find(c => c.id === invoice.client_id) || { name: "Client", email: "billing@client.com" };
    const profile = db.profiles.find(p => p.id === req.userId) || { business_name: "Promptbill Billing Services", business_email: "support@promptbill.ai" };

    const ai = getGeminiClient();
    
    const contextPrompt = `Draft a professional business email.
    Sender: ${profile.business_name} (${profile.business_email})
    Recipient Name: ${client.name}
    Invoice Reference: ${invoice.invoice_number}
    Invoice Balance: ${invoice.currency} ${invoice.total.toFixed(2)}
    Due Date: ${invoice.due_date}
    Communication Purpose: ${isReminder ? "A polite, cyber-noir themed visual pending outstanding payment bill reminder." : "Initial delivery of bill and project completion notification."}
    Your Tone: Ultra-premium, polished, respectful, clear, with a very subtle touch of sleek high-end design craftsmanship. Do not include placeholders like "[Your Name]": write fully-authentic, ready-to-mail outputs.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contextPrompt,
      config: {
        systemInstruction: "Return a JSON container with a 'subject' property and a 'message' property. Keep greetings professional, sign off naturally using sender's business name.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["subject", "message"],
          properties: {
            subject: { type: Type.STRING },
            message: { type: Type.STRING }
          }
        }
      }
    });

    const outputText = response.text;
    if (!outputText) {
      throw new Error("No mail response output was synthesized.");
    }

    const parsed = JSON.parse(outputText.trim());
    res.json(parsed);

  } catch (error: any) {
    console.error("Gemini Email Writing Error:", error);
    // fallback clean template
    const db = loadDatabase();
    const invoice = db.invoices.find(i => i.id === invoiceId && i.user_id === req.userId) || { invoice_number: "INV-XXXX", currency: "INR", total: 0, due_date: "Soon" };
    res.json({
      subject: isReminder ? `Reminder: Invoice ${invoice.invoice_number} is pending payment` : `Invoice ${invoice.invoice_number} from Promptbill Studio`,
      message: `Dear Client,\n\nThis is a standard payment status notification for invoice ${invoice.invoice_number} with total balance ${invoice.currency} ${invoice.total.toFixed(2)} due on ${invoice.due_date}.\n\nPlease remit the balance at your earliest convenience.\n\nWarm regards,\nPromptbill Billing`
    });
  }
});


// ----------------------------------------------------
// DEV CLIENT ASSET AND ROUTING FALLBACKS
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Vite Dev Middleware Configuration
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Assets Build Path Serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Promptbill AI Server] Active on port ${PORT}`);
  });
}

startServer();
