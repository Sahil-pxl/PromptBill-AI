/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Building, CreditCard, ChevronRight, Check, Play, Plus, 
  HelpCircle, Bot, Sparkles, FolderUp, Trash2, Edit, Copy, 
  ArrowRight, FileText, CheckCircle2, TrendingUp, DollarSign, 
  Menu, X, ShieldAlert, Send, FileCode, AlertCircle, Settings,
  LogOut, User, Folder, Briefcase, Bell, Search, Star, Layers, Calendar,
  Users, ClipboardList, Eye, EyeOff, Sun, Moon
} from "lucide-react";

// Modals & subcomponents
import Navbar from "./components/Navbar";
import Marquee from "./components/Marquee";
import RevenueChart from "./components/RevenueChart";
import ClientsManager from "./components/ClientsManager";
import SettingsManager from "./components/SettingsManager";
import InvoiceEditor from "./components/InvoiceEditor";
import InvoiceDetailViewer from "./components/InvoiceDetailViewer";
import AiCreateDialog from "./components/AiCreateDialog";
import EmailGeneratorDialog from "./components/EmailGeneratorDialog";
import PublicInvoiceViewer from "./components/PublicInvoiceViewer";

import { Invoice, Client, Profile, formatCurrency, getCurrencySymbol, formatDate } from "./types";

export default function App() {
  // Global Theme Toggling State
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    return (localStorage.getItem("promptbill_theme") as "dark" | "light") || "dark";
  });

  useEffect(() => {
    localStorage.setItem("promptbill_theme", theme);
    const root = document.documentElement;
    if (theme === "light") {
      root.classList.add("light");
      document.body.classList.add("light");
    } else {
      root.classList.remove("light");
      document.body.classList.remove("light");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === "dark" ? "light" : "dark"));
  };

  // Routing & Session
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("promptbill_token"));
  const [route, setRoute] = useState<"landing" | "login" | "signup" | "app" | "public-invoice">(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "public-invoice" && params.get("id")) {
      return "public-invoice";
    }
    const saved = localStorage.getItem("promptbill_token");
    return saved ? "app" : "landing";
  });

  // Inner App view routing
  const [appView, setAppView] = useState<"dashboard" | "invoices" | "clients" | "settings" | "edit-invoice" | "invoice-detail">("dashboard");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  // Loaded Inner App Stats
  const [profile, setProfile] = useState<Profile | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [invoiceCount, setInvoiceCount] = useState(0);

  // Global Dialog triggers
  const [showAiParser, setShowAiParser] = useState(false);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [emailDialogInvoiceId, setEmailDialogInvoiceId] = useState("");
  const [emailDialogIsReminder, setEmailDialogIsReminder] = useState(false);

  // Authentication Fields
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authName, setAuthName] = useState("");
  const [authError, setAuthError] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [authSuccess, setAuthSuccess] = useState(false);

  // Invoices Table filtering & Pagination
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "unpaid" | "paid">("all");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoicePage, setInvoicePage] = useState(1);
  const invoicesPerPage = 5;

  // Mobile App Sidebar navigation trigger
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Fetch authed workspace context
  const fetchWorkspace = async () => {
    if (!token) return;
    try {
      // 1. Profile metadata
      const resMe = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resMe.ok) {
        const data = await resMe.json();
        setProfile(data);
      } else {
        // Token stale, logout
        handleLogout();
        return;
      }

      // 2. Invoices list
      const resInvs = await fetch("/api/invoices", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resInvs.ok) {
        const data = await resInvs.json();
        setInvoices(data);
        setInvoiceCount(data.length);
      }

      // 3. Clients directory
      const resClients = await fetch("/api/clients", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resClients.ok) {
        const data = await resClients.json();
        setClients(data);
      }

    } catch (err) {
      console.error("Workspace synchronization failed:", err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchWorkspace();
    }
  }, [token, route]);

  const handleLoginSuccess = (newToken: string) => {
    localStorage.setItem("promptbill_token", newToken);
    setToken(newToken);
    setRoute("app");
    setAppView("dashboard");
    // Clear credentials
    setAuthEmail("");
    setAuthPassword("");
    setAuthName("");
    setAuthError("");
  };

  const handleLogout = () => {
    localStorage.removeItem("promptbill_token");
    setToken(null);
    setRoute("landing");
  };

  // Auth Submit Handlers
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess(false);

    if (!authEmail.trim() || !authPassword.trim() || !authName.trim()) {
      setAuthError("Fill in all credentials parameter inputs.");
      return;
    }

    if (!agreeTerms) {
      setAuthError("Check Terms representation agreement authorization.");
      return;
    }

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
          full_name: authName
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Signup error occured.");
      }

      setAuthSuccess(true);
      setTimeout(() => {
        handleLoginSuccess(data.token);
      }, 1000);

    } catch (err: any) {
      setAuthError(err?.message || "Internal registration vault failure.");
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError("Email and Password required.");
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication login rejected.");
      }

      handleLoginSuccess(data.token);
    } catch (err: any) {
      setAuthError(err?.message || "Invalid credentials.");
    }
  };

  // Duplicate Invoice
  const handleDuplicateInvoice = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/invoices/${id}/duplicate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchWorkspace(); // trigger reload
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Invoice
  const handleDeleteInvoice = async (id: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to delete this invoice?")) return;

    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchWorkspace(); // trigger reload
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Mark Unpaid Invoice as Paid
  const handleMarkAsPaid = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/invoices/${id}/mark-paid`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchWorkspace(); // reload
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger Email dialog
  const handleTriggerEmailDialog = (invoiceId: string, isReminder: boolean) => {
    setEmailDialogInvoiceId(invoiceId);
    setEmailDialogIsReminder(isReminder);
    setShowEmailDialog(true);
  };

  // Callback on Email modal success send
  const handleEmailDialogSentSuccess = async () => {
    if (!token || !emailDialogInvoiceId) return;
    // Auto transition draft to unpaid on client send
    if (!emailDialogIsReminder) {
      try {
        await fetch(`/api/invoices/${emailDialogInvoiceId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status: "unpaid" })
        });
        fetchWorkspace(); // Reload
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Compute stats metrics
  const totalRevenue = invoices
    .filter(i => i.status === "paid")
    .reduce((sum, i) => sum + Number(i.total), 0);

  const issuedCount = invoices.length;
  const paidCount = invoices.filter(i => i.status === "paid").length;
  const unpaidCount = invoices.filter(i => i.status === "unpaid").length;

  if (route === "public-invoice") {
    return <PublicInvoiceViewer />;
  }

  return (
    <div className="min-h-screen bg-[#000000] text-stone-200 flex flex-col justify-between selection:bg-[#10b981] selection:text-black">
      
      {/* ----------------------------------------------------------------- */}
      {/* RENDER VIEW 1: LANDING SITE */}
      {/* ----------------------------------------------------------------- */}
      {route === "landing" && (
        <div className="flex-1 flex flex-col justify-between overflow-x-hidden relative">
          
          {/* Radial Plasma Light Leaks bg decoration */}
          <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] plasma-beam-1 rounded-full filter blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] plasma-beam-2 rounded-full filter blur-3xl pointer-events-none"></div>

          {/* Navigation Bar */}
          <Navbar 
            isAuthenticated={!!token}
            onNavigate={(dest) => {
              if (dest === "login") {
                setRoute("login");
              } else if (dest === "signup") {
                setRoute("signup");
              } else {
                setRoute("landing");
              }
            }}
            onLogout={handleLogout}
            theme={theme}
            onToggleTheme={toggleTheme}
          />

          {/* Hero section */}
          <main className="flex-1 w-full max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
              
              {/* Left description column 55% */}
              <div className="lg:col-span-7 flex flex-col space-y-8 text-left">
                
                {/* Micro tech badge */}
                <div className="text-[#10b981] text-xs font-mono tracking-[0.5em] uppercase font-semibold">
                  // Station Status: Operational
                </div>

                <h1 className="font-heading font-black text-[60px] sm:text-[84px] xl:text-[105px] leading-[0.85] tracking-tighter uppercase italic text-stone-100">
                  Limitless<span className="text-[#10b981]">.</span>
                </h1>

                <p className="text-stone-400 font-sans text-sm sm:text-base leading-relaxed max-w-md font-light italic">
                  Redefining the boundaries of digital finance. Create industrial-strength invoices in seconds. Track real-time payments. Perfect brutalist precision with absolute neon aesthetics.
                </p>

                {/* Main CTA */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-6 pt-4">
                  <button
                    onClick={() => {
                      if (token) {
                        setRoute("app");
                        setAppView("dashboard");
                      } else {
                        setRoute("signup");
                      }
                    }}
                    className="px-8 py-4 bg-[#10b981] text-black font-semibold uppercase tracking-[0.2em] text-[11px] rounded-none shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_35px_rgba(16,185,129,0.5)] active:scale-95 transition-all cursor-pointer"
                  >
                    Portal Access →
                  </button>
                  <a
                    href="#features"
                    className="px-8 py-4 border border-white/20 text-white font-semibold uppercase tracking-[0.2em] text-[11px] rounded-none hover:bg-white/5 text-center transition-all"
                  >
                    Manifesto Detail
                  </a>
                </div>

                {/* Trust badges */}
                <div className="flex items-center gap-6 pt-6 text-[10px] uppercase tracking-widest font-mono text-stone-500">
                  <div className="flex items-center gap-2">
                    <Check size={14} className="text-[#10b981]" /> No Card Required
                  </div>
                  <div className="flex items-center gap-2">
                    <Check size={14} className="text-[#10b981]" /> Free Forever
                  </div>
                </div>

              </div>

              {/* Right column dashboard mockup 45% */}
              <div className="lg:col-span-5 flex justify-center relative group">
                <div className="absolute inset-0 bg-emerald-500/5 rounded-2xl filter blur-2xl pointer-events-none group-hover:scale-110 transition-transform duration-500"></div>
                
                {/* Immersive Terminal Mockup with 3D Depth rotation */}
                <div className="w-full max-w-md glass-panel bg-neutral-900 rounded-2xl border border-emerald-500/20 p-4 shadow-[0_0_40px_rgba(16,185,129,0.1)] group-hover:shadow-[0_0_60px_rgba(16,185,129,0.25)] transform lg:perspective-1000 lg:rotate-y-[-10deg] lg:rotate-x-[5deg] lg:hover:rotate-0 transition-all duration-500 relative">
                  
                  {/* Top terminal bar ornament */}
                  <div className="flex items-center justify-between border-b border-neutral-850 pb-3 mb-4 text-[10px] uppercase font-mono text-gray-500">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500/60"></span>
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60"></span>
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/60"></span>
                    </div>
                    <span>promptbill-terminal.json</span>
                  </div>

                  {/* Mock dashboard content */}
                  <div className="space-y-4 text-xs font-sans">
                    {/* Mock headers */}
                    <div className="flex justify-between items-center bg-black/60 p-3 rounded-xl border border-neutral-850">
                      <div>
                        <p className="text-[9px] text-gray-500 font-mono">NET SETTLED MONTHLY</p>
                        <p className="text-sm font-heading font-bold text-white">₹12,45,000.00</p>
                      </div>
                      <span className="text-[9px] font-mono tracking-wider bg-emerald-950/40 text-emerald-400 px-2 py-0.5 border border-emerald-500/20 rounded-md">
                        +14.2% FLOW
                      </span>
                    </div>

                    {/* Small layout mock list */}
                    <div className="space-y-2">
                      <span className="text-[9px] font-mono tracking-wider text-gray-500 uppercase">Recent Transactions</span>
                      <div className="flex items-center justify-between bg-black/30 p-2.5 rounded-lg border border-neutral-900">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-neutral-800 flex items-center justify-center font-bold text-[9px] text-gray-400">HT</div>
                          <div>
                            <p className="text-[10px] text-gray-200 font-heading font-medium">Hana Takahashi</p>
                            <p className="text-[8px] text-gray-500 font-mono">INV-2026-001</p>
                          </div>
                        </div>
                        <span className="text-[8px] font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded-sm">PAID</span>
                      </div>
                      <div className="flex items-center justify-between bg-black/30 p-2.5 rounded-lg border border-neutral-900">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-neutral-800 flex items-center justify-center font-bold text-[9px] text-gray-400">VV</div>
                          <div>
                            <p className="text-[10px] text-gray-200 font-heading font-medium">Viktor Vance</p>
                            <p className="text-[8px] text-gray-500 font-mono">INV-2026-002</p>
                          </div>
                        </div>
                        <span className="text-[8px] font-mono font-bold bg-red-950 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded-sm">UNPAID</span>
                      </div>
                    </div>

                  </div>

                </div>
              </div>

            </div>

          </main>

          {/* Scrolling Marquee */}
          <Marquee />

          {/* Features Bento Grid Section */}
          <section id="features" className="py-24 bg-black/60 relative border-t border-white/10">
            <div className="max-w-7xl mx-auto px-6 md:px-10">
              
              <div className="text-center max-w-2xl mx-auto mb-20">
                <span className="text-[11px] font-mono uppercase tracking-[0.4em] text-[#10b981] block mb-3 font-semibold">// AUTONOMOUS MODULES</span>
                <h2 className="text-white font-heading font-black italic uppercase text-3xl sm:text-4xl tracking-tight mb-4">Engineering Financial Velocity</h2>
                <div className="w-16 h-[1px] bg-[#10b981] mx-auto"></div>
              </div>

              {/* 3-Column Bento Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                
                {/* Card 1 Wide: Smart Automation */}
                <div className="glass-panel bg-[#000000] rounded-none p-6 md:p-8 border border-emerald-500/20 flex flex-col justify-between hover:border-emerald-500/40 transition-all duration-300 relative overflow-hidden group">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-stone-500 block mb-2">01 / Automata</span>
                    <h3 className="text-white font-heading font-black italic uppercase text-lg mb-4">Smart Automation</h3>
                    <p className="text-stone-400 text-xs mb-6 font-sans font-light leading-relaxed">
                      AI parses raw chat inputs into client cards and bills, compiling structured draft invoices autonomously.
                    </p>
                  </div>
                  
                  {/* Abstract green data flow visual */}
                  <div className="h-28 bg-[#000000] rounded-none border border-emerald-500/10 p-4 flex flex-col justify-center gap-2 relative overflow-hidden">
                    <div className="flex gap-1.5 items-center">
                      <div className="h-1.5 w-1.5 rounded-full bg-[#10b981] animate-pulse"></div>
                      <span className="text-[8px] font-mono text-[#10b981] tracking-widest uppercase">// NLP Engine : Reading</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <code className="text-[7.5px] font-mono text-[#f5f5f4]/40 max-w-xs truncate">"Draft bill for Hana Takahashi of total ₹3,15,000.00..."</code>
                      <code className="text-[7.5px] font-mono text-[#10b981]">✓ Extracted structured JSON target (INV-2026-001)</code>
                    </div>
                  </div>
                </div>

                {/* Card 2: Instant Analytics */}
                <div className="glass-panel bg-[#000000] rounded-none p-6 md:p-8 border border-emerald-500/20 flex flex-col justify-between hover:border-emerald-500/40 transition-all duration-300 relative overflow-hidden group">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-stone-500 block mb-2">02 / Visualization</span>
                    <h3 className="text-white font-heading font-black italic uppercase text-lg mb-4">Instant Analytics</h3>
                    <p className="text-stone-400 text-xs mb-6 font-sans font-light leading-relaxed">
                      Visualize revenue patterns with pristine, auto-scaling grids showing paid versus unpaid.
                    </p>
                  </div>

                  {/* Bezier SVG Line chart visual */}
                  <div className="h-28 bg-[#000000] rounded-none border border-emerald-500/10 p-2 flex items-center justify-center">
                    <svg width="100%" height="80" className="overflow-visible">
                      <defs>
                        <filter id="neon-small" x="-10%" y="-10%" width="120%" height="120%">
                          <feGaussianBlur stdDeviation="3" result="blur" />
                          <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>
                      <path d="M 10 60 C 40 40, 60 10, 100 30 C 130 45, 165 -10, 200 15 C 240 40, 280 10, 320 50" fill="none" stroke="#10b981" strokeWidth={2} filter="url(#neon-small)" />
                      {/* Grid nodes */}
                      <circle cx="100" cy="30" r="3" fill="#10b981" />
                      <circle cx="200" cy="15" r="3" fill="#10b981" />
                      <circle cx="280" cy="10" r="3" fill="#10b981" />
                    </svg>
                  </div>
                </div>

                {/* Card 3: Global Payments */}
                <div className="glass-panel bg-[#000000] rounded-none p-6 md:p-8 border border-emerald-500/20 flex flex-col justify-between hover:border-emerald-500/40 transition-all duration-300 relative overflow-hidden group">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-stone-500 block mb-2">03 / Multi-Nation</span>
                    <h3 className="text-white font-heading font-black italic uppercase text-lg mb-4">Global Payments</h3>
                    <p className="text-stone-400 text-xs mb-6 font-sans font-light leading-relaxed">
                      Operate multi-currency invoices. Streamlined and scalable across boundaries.
                    </p>
                  </div>

                  {/* Floating currency icon elements */}
                  <div className="h-28 bg-[#000000] rounded-none border border-emerald-500/10 p-2 flex items-center justify-around">
                    <div className="flex flex-col items-center">
                      <span className="w-12 h-12 rounded-none bg-[#000000] border border-emerald-500/15 flex items-center justify-center font-bold font-mono text-[10px] text-white hover:text-[#10b981] hover:border-[#10b981]/30 transition-all duration-200">
                        INR
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="w-12 h-12 rounded-none bg-[#000000] border border-emerald-500/15 flex items-center justify-center font-bold font-mono text-[10px] text-white hover:text-[#10b981] hover:border-[#10b981]/30 transition-all duration-200">
                        EUR
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="w-12 h-12 rounded-none bg-[#000000] border border-emerald-500/15 flex items-center justify-center font-bold font-mono text-[10px] text-white hover:text-[#10b981] hover:border-[#10b981]/30 transition-all duration-200">
                        GBP
                      </span>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </section>

          {/* Revenue Tracking Two Column Section */}
          <section id="integration" className="py-24 bg-[#000000] relative overflow-hidden border-t border-emerald-500/20">
            <div className="max-w-7xl mx-auto px-6 md:px-10">
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                
                {/* Left Side text list columns */}
                <div className="space-y-8 text-left">
                  <span className="text-[11px] font-mono text-[#10b981] block tracking-[0.4em] uppercase font-semibold">// REVENUE ENGINE</span>
                  
                  <h2 className="text-white font-heading font-black italic uppercase text-3xl sm:text-4xl leading-tight">
                    Revenue tracking,<br />simplified.
                  </h2>

                  <p className="text-stone-400 font-sans text-xs sm:text-sm font-light leading-relaxed max-w-md italic">
                    Take control of cash flows. Monitor payments overdue, track receipts history, and balance invoice statuses with high-fidelity analytical lines.
                  </p>

                  {/* Bullet Highlights */}
                  <ul className="space-y-4 text-xs text-[#f5f5f4] font-medium font-mono uppercase tracking-wider">
                    <li className="flex items-center gap-4">
                      <span className="w-6 h-6 border border-emerald-500/30 flex items-center justify-center text-[#10b981] shrink-0 select-none rounded-none bg-[#000000]">
                        +
                      </span>
                      <span>Stripe / ACH wire accounts details included</span>
                    </li>
                    <li className="flex items-center gap-4">
                      <span className="w-6 h-6 border border-emerald-500/30 flex items-center justify-center text-[#10b981] shrink-0 select-none rounded-none bg-[#000000]">
                        +
                      </span>
                      <span>Real-time Gemini AI professional email generation</span>
                    </li>
                    <li className="flex items-center gap-4">
                      <span className="w-6 h-6 border border-emerald-500/30 flex items-center justify-center text-[#10b981] shrink-0 select-none rounded-none bg-[#000000]">
                        +
                      </span>
                      <span>Centered print vector export optimization</span>
                    </li>
                  </ul>
                </div>

                {/* Right Side: Bento Mockup of Invoice with glowing emerald elements */}
                <div className="relative group">
                  <div className="w-full max-w-md mx-auto bg-[#000000] border border-emerald-500/20 p-6 rounded-none relative shadow-[0_0_30px_rgba(16,185,129,0.05)]">
                    <div className="flex items-center justify-between border-b border-emerald-500/10 pb-4 mb-4">
                      <div>
                        <span className="text-[9px] font-mono text-stone-500 uppercase tracking-widest block">PRO FORMA COPIES</span>
                        <h4 className="text-white font-heading font-black italic uppercase text-xs">INV-2026-001</h4>
                      </div>
                      <span className="text-[9px] font-mono font-bold bg-[#10b981] text-black px-2 py-0.5 rounded-none uppercase tracking-wider">
                        PAID ENGINE
                      </span>
                    </div>

                    <div className="space-y-4 font-sans text-xs">
                      <div className="flex justify-between text-stone-400">
                        <span className="font-mono text-[10px] uppercase tracking-wider">Recipient:</span>
                        <span className="text-white font-mono">hana@neomart.net</span>
                      </div>
                      <div className="flex justify-between border-b border-emerald-500/10 pb-3 text-stone-400">
                        <span className="font-mono text-[10px] uppercase tracking-wider">Organization:</span>
                        <span className="text-white">NeoMart Synergies</span>
                      </div>

                      {/* Glowing table 1px borders mock */}
                      <div className="border border-emerald-500/15 rounded-none p-3.5 bg-[#000000]">
                        <div className="flex justify-between text-[10px] text-stone-500 pb-2 border-b border-emerald-500/10 font-mono uppercase tracking-widest">
                          <span>Description</span>
                          <span>Total</span>
                        </div>
                        <div className="flex justify-between text-stone-200 pt-2 font-semibold">
                          <span>Holographic Eng. Services</span>
                          <span className="text-[#10b981] font-mono">₹3,15,000.00</span>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>

              </div>

            </div>
          </section>

          {/* Call to Action section */}
          <section id="billing" className="py-24 bg-black relative border-t border-emerald-500/20">
            <div className="max-w-4xl mx-auto px-6 text-center space-y-8 relative">
              
              <span className="text-[11px] uppercase font-mono tracking-[0.4em] text-[#10b981] block font-semibold">// SYSTEM INGRESS ONBOARDING</span>
              <h2 className="text-white font-heading font-black italic uppercase text-[40px] sm:text-[54px] leading-tight">Ready to activate billing?</h2>
              
              <div className="pt-2">
                <button
                  onClick={() => {
                    if (token) {
                      setRoute("app");
                      setAppView("dashboard");
                    } else {
                      setRoute("signup");
                    }
                  }}
                  className="px-10 py-5 bg-[#10b981] hover:bg-white text-black font-black uppercase tracking-[0.3em] text-xs rounded-none shadow-[0_0_30px_rgba(16,185,129,0.35)] hover:shadow-[0_0_40px_rgba(255,255,255,0.3)] transition-all cursor-pointer inline-block"
                >
                  Start Billing Now ↗
                </button>
              </div>
            </div>
          </section>

          {/* Standard Page Footer */}
          <footer className="py-16 bg-[#000000] border-t border-emerald-500/20 text-xs text-stone-500 relative shrink-0">
            <div className="max-w-7xl mx-auto px-6 md:px-10 grid grid-cols-1 sm:grid-cols-4 gap-12">
              
              {/* Col 1 Brand */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 bg-[#10b981] rounded-full"></div>
                  <span className="font-heading font-black italic text-md text-white uppercase tracking-tighter">PROMPTBILL.AI</span>
                </div>
                <p className="font-light text-stone-600 leading-relaxed max-w-xs text-[11px] italic">
                  Next generation cyber noir invoicing engine for digital nomads and sovereign entities.
                </p>
              </div>

              {/* Col 2 Product */}
              <div className="flex flex-col gap-2.5 font-mono text-[11px] uppercase tracking-wider">
                <span className="text-[#10b981] font-bold text-[10px] tracking-[0.2em] mb-1.5">// Product</span>
                <a href="#features" className="hover:text-[#10b981] transition-colors">Terminals</a>
                <a href="#integration" className="hover:text-[#10b981] transition-colors">AI Parsers</a>
                <a href="#billing" className="hover:text-[#10b981] transition-colors">Security</a>
              </div>

              {/* Col 3 Company */}
              <div className="flex flex-col gap-2.5 font-mono text-[11px] uppercase tracking-wider">
                <span className="text-[#10b981] font-bold text-[10px] tracking-[0.2em] mb-1.5">// legal</span>
                <a href="#features" className="hover:text-[#10b981] transition-colors">Terms of Use</a>
                <a href="#features" className="hover:text-[#10b981] transition-colors">Privacy Clause</a>
                <a href="#features" className="hover:text-[#10b981] transition-colors">Sub-Processors</a>
              </div>

              {/* Col 4 System status right */}
              <div className="flex flex-col items-start gap-4 sm:items-end">
                <span className="text-stone-400 font-bold uppercase tracking-wider text-[10px] tracking-[0.2em]">// Grid Systems</span>
                <div className="inline-flex items-center gap-2.5 bg-[#000000] border border-emerald-500/10 px-4 py-2 rounded-none font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse"></span>
                  <span className="text-[10px] uppercase text-[#10b981] tracking-widest">Systems: Operational</span>
                </div>
              </div>

            </div>
          </footer>

        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* RENDER VIEW 2: AUTH SIGN IN PAGE */}
      {/* ----------------------------------------------------------------- */}
      {route === "login" && (
        <main className="flex-1 flex items-center justify-center px-4 py-16 relative">
          <div className="absolute inset-0 bg-emerald-500/5 rounded-full filter blur-3xl saturate-150 pointer-events-none"></div>

          <div className="w-full max-w-md glass-panel bg-neutral-900 rounded-2xl border border-emerald-500/20 p-8 shadow-[0_0_50px_rgba(16,185,129,0.15)] animate-scaleIn text-xs relative">
            <button 
              onClick={() => setRoute("landing")} 
              className="absolute top-5 left-5 text-gray-500 hover:text-white flex items-center gap-1 font-mono hover:underline cursor-pointer"
            >
              ← Back
            </button>

            {/* Glowing Logo at top */}
            <div className="flex flex-col items-center mb-6 pt-2">
              <div className="w-10 h-10 rounded-xl bg-black border border-emerald-500/30 flex items-center justify-center mb-2 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                <span className="text-emerald-400 font-heading font-black text-lg">A</span>
              </div>
              <h3 className="text-white font-heading font-extrabold text-xl tracking-wide">Welcome Back</h3>
              <p className="text-gray-500 mt-1 font-sans">Sign in to manage your invoices</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              
              {/* Errors panel */}
              {authError && (
                <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 text-[11px] rounded-lg">
                  {authError}
                </div>
              )}

              {/* Email */}
              <div>
                <label className="text-gray-400 block mb-1.5 font-medium">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Password */}
              <div>
                <label className="text-gray-400 block mb-1.5 font-medium">Account Access Seal (Password)</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg pl-3 pr-10 py-2 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-gray-500 text-[11px] pt-1 pt-0">
                <label className="flex items-center gap-1.5 cursor-pointer hover:text-gray-300">
                  <input type="checkbox" className="accent-emerald-500" defaultChecked /> Remember term log
                </label>
                <a href="#reset" className="hover:text-emerald-400 font-mono" onClick={() => alert("Please register a free demo instead or check demo credential settings.")}>Forgot Shield?</a>
              </div>

              {/* Sign In Trigger */}
              <button
                type="submit"
                className="w-full py-3 bg-emerald-500 text-black font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] active:scale-95 transition-all mt-2 cursor-pointer"
              >
                Sign In
              </button>

              <div className="relative flex py-4 items-center">
                <div className="flex-grow border-t border-neutral-850"></div>
                <span className="flex-shrink mx-3 text-gray-600 font-mono uppercase text-[9px] tracking-wider">Or continue with</span>
                <div className="flex-grow border-t border-neutral-850"></div>
              </div>

              {/* Mock Google OAuth button */}
              <button
                type="button"
                onClick={() => handleLoginSuccess("user-cyber-noir-demo")}
                className="w-full py-2.5 bg-neutral-950 border border-neutral-800 hover:border-emerald-500/30 rounded-xl text-xs text-white hover:text-emerald-400 font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.51 0-6.36-2.85-6.36-6.36 0-3.51 2.85-6.36 6.36-6.36 1.583 0 3.03.58 4.158 1.536l3.111-3.11A11.9 11.9 0 0 0 12.24 2C6.6 2 2 6.6 2 12.24s4.6 10.24 10.24 10.24c5.795 0 10.24-4.11 10.24-10.24 0-.648-.05-1.29-.15-1.935H12.24z"/>
                </svg>
                Continue with Google Demo
              </button>

              {/* Redirect Footer */}
              <p className="text-center text-gray-500 text-[11px] pt-4 leading-relaxed font-sans">
                Don't have an account?{" "}
                <button 
                  type="button" 
                  onClick={() => setRoute("signup")} 
                  className="text-emerald-400 hover:underline font-heading font-semibold"
                >
                  Sign up
                </button>
              </p>

            </form>
          </div>
        </main>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* RENDER VIEW 3: AUTH SIGN UP PAGE */}
      {/* ----------------------------------------------------------------- */}
      {route === "signup" && (
        <main className="flex-1 flex items-center justify-center px-4 py-16 relative">
          <div className="absolute inset-0 bg-emerald-500/5 rounded-full filter blur-3xl saturate-150 pointer-events-none"></div>

          <div className="w-full max-w-md glass-panel bg-neutral-900 rounded-2xl border border-emerald-500/20 p-8 shadow-[0_0_50px_rgba(16,185,129,0.15)] animate-scaleIn text-xs relative">
            <button 
              onClick={() => setRoute("landing")} 
              className="absolute top-5 left-5 text-gray-500 hover:text-white flex items-center gap-1 font-mono hover:underline cursor-pointer"
            >
              ← Back
            </button>

            {/* Glowing Logo */}
            <div className="flex flex-col items-center mb-6 pt-2">
              <div className="w-10 h-10 rounded-xl bg-black border border-emerald-500/30 flex items-center justify-center mb-2 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                <span className="text-emerald-400 font-heading font-black text-lg">A</span>
              </div>
              <h3 className="text-white font-heading font-extrabold text-xl tracking-wide">Get Started</h3>
              <p className="text-gray-500 mt-1 font-sans font-light">Create your free financial billing profile</p>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              
              {/* Auth Errors Dashboard */}
              {authError && (
                <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 text-[11px] rounded-lg">
                  {authError}
                </div>
              )}

              {/* Success validation animation mock */}
              {authSuccess && (
                <div className="p-3 bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 text-[11px] rounded-lg flex items-center gap-2 animate-bounce">
                  <CheckCircle2 size={16} /> Welcome to the Grid! Dispatching...
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="text-gray-400 block mb-1.5 font-medium">Business / Personal Name</label>
                <input
                  type="text"
                  required
                  placeholder="Jane Doe"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Email */}
              <div>
                <label className="text-gray-400 block mb-1.5 font-medium">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="connor@novacorp.net"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Password */}
              <div>
                <label className="text-gray-400 block mb-1.5 font-medium">Account Access Seal (Password)</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Minimum 6 characters"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg pl-3 pr-10 py-2 text-white font-mono focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </div>
                
                {/* Strength Validator Indicator */}
                {authPassword.length > 0 && (
                  <div className="flex items-center gap-1.5 mt-2 text-[10px] font-mono text-gray-500 transition-all">
                    <span>Integrity security:</span>
                    {authPassword.length < 6 ? (
                      <span className="text-red-500 font-bold uppercase tracking-wider">WEAK / SECURING...</span>
                    ) : (
                      <span className="text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-0.5">
                        <Check size={10} /> ROBUST SHIELDED
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Terms Checkbox */}
              <div className="pt-1">
                <label className="flex items-start gap-2 cursor-pointer text-gray-500 text-[11px] leading-relaxed select-none hover:text-gray-400">
                  <input 
                    type="checkbox" 
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="accent-emerald-500 mt-0.5 shrink-0" 
                  />
                  <span>I agree to Terms of Service and Privacy Policy regulations.</span>
                </label>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                className="w-full py-3 bg-emerald-500 text-black font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] active:scale-95 transition-all mt-2 cursor-pointer"
              >
                Create Account
              </button>

              <div className="relative flex py-4 items-center">
                <div className="flex-grow border-t border-neutral-850"></div>
                <span className="flex-shrink mx-3 text-gray-600 font-mono uppercase text-[9px] tracking-wider">Or register with</span>
                <div className="flex-grow border-t border-neutral-850"></div>
              </div>

              {/* Quick Google mock trigger */}
              <button
                type="button"
                onClick={() => handleLoginSuccess("user-cyber-noir-demo")}
                className="w-full py-2.5 bg-neutral-950 border border-neutral-800 hover:border-emerald-500/30 rounded-xl text-xs text-white hover:text-emerald-400 font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.51 0-6.36-2.85-6.36-6.36 0-3.51 2.85-6.36 6.36-6.36 1.583 0 3.03.58 4.158 1.536l3.111-3.11A11.9 11.9 0 0 0 12.24 2C6.6 2 2 6.6 2 12.24s4.6 10.24 10.24 10.24c5.795 0 10.24-4.11 10.24-10.24 0-.648-.05-1.29-.15-1.935H12.24z"/>
                </svg>
                Sign Up with Google Demo
              </button>

              {/* Login redirection */}
              <p className="text-center text-gray-500 text-[11px] pt-4 font-sans leading-relaxed">
                Already have an account?{" "}
                <button 
                  type="button" 
                  onClick={() => setRoute("login")} 
                  className="text-emerald-400 hover:underline font-heading font-semibold"
                >
                  Sign in
                </button>
              </p>

            </form>
          </div>
        </main>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* RENDER VIEW 4: FULL INNER AUTHENTICATED WORKSPACE TERMINAL */}
      {/* ----------------------------------------------------------------- */}
      {route === "app" && (
        <div className="flex-1 flex max-w-7xl mx-auto w-full font-sans print:p-0">
          
          {/* Sub-modals for Ai Generation parsing pasted briefs */}
          {showAiParser && (
            <AiCreateDialog
              token={token || ""}
              onClose={() => setShowAiParser(false)}
              onInvoiceCreated={(draftId) => {
                setShowAiParser(false);
                setSelectedInvoiceId(draftId);
                setAppView("edit-invoice");
              }}
            />
          )}

          {/* Submodal for generic AI Emails compilation */}
          {showEmailDialog && (
            <EmailGeneratorDialog
              invoiceId={emailDialogInvoiceId}
              isReminder={emailDialogIsReminder}
              token={token || ""}
              onClose={() => setShowEmailDialog(false)}
              onSentSuccess={handleEmailDialogSentSuccess}
            />
          )}

          {/* NAVIGATION 1: SIDEBAR ON VIEWPORTS */}
          {/* Narrow fixed sidebar in solid pitch black with right emerald thin separation border */}
          <aside className="print:hidden hidden lg:flex flex-col justify-between w-64 bg-[#050505] border-r border-emerald-950/20 p-5 shrink-0 select-none">
            
            <div className="space-y-8">
              {/* Logo block */}
              <div 
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => { setAppView("dashboard"); }}
              >
                <div className="w-8 h-8 rounded-lg bg-black border border-emerald-500/40 flex items-center justify-center font-bold font-heading text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.15)]">
                  P
                </div>
                <span className="font-heading font-extrabold text-base tracking-widest text-white uppercase font-black">
                  promptbill<span className="text-emerald-500">.ai</span>
                </span>
              </div>

              {/* Side controls menu */}
              <nav className="flex flex-col gap-1.5 text-xs text-gray-400 font-medium font-sans">
                
                {/* 1. Terminal Console Home */}
                <button
                  onClick={() => setAppView("dashboard")}
                  className={`w-full py-3 px-4 rounded-xl text-left flex items-center justify-between transition-all cursor-pointer ${appView === "dashboard" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]" : "hover:text-white"}`}
                >
                  <span className="flex items-center gap-2.5">
                    <TrendingUp size={15} /> Terminal Consoles
                  </span>
                  <ChevronRight size={12} className="opacity-40" />
                </button>

                {/* 2. Invoices Database */}
                <button
                  onClick={() => setAppView("invoices")}
                  className={`w-full py-3 px-4 rounded-xl text-left flex items-center justify-between transition-all cursor-pointer ${appView === "invoices" || appView === "invoice-detail" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]" : "hover:text-white"}`}
                >
                  <span className="flex items-center gap-2.5">
                    <FileText size={15} /> All Invoices
                  </span>
                  <ChevronRight size={12} className="opacity-40" />
                </button>

                {/* 3. Clients database directory */}
                <button
                  onClick={() => setAppView("clients")}
                  className={`w-full py-3 px-4 rounded-xl text-left flex items-center justify-between transition-all cursor-pointer ${appView === "clients" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]" : "hover:text-white"}`}
                >
                  <span className="flex items-center gap-2.5">
                    <Users size={15} /> Clients Directory
                  </span>
                  <ChevronRight size={12} className="opacity-40" />
                </button>

                {/* 4. Settings Gear configuration */}
                <button
                  onClick={() => setAppView("settings")}
                  className={`w-full py-3 px-4 rounded-xl text-left flex items-center justify-between transition-all cursor-pointer ${appView === "settings" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]" : "hover:text-white"}`}
                >
                  <span className="flex items-center gap-2.5">
                    <Settings size={15} /> Core Settings
                  </span>
                  <ChevronRight size={12} className="opacity-40" />
                </button>

              </nav>
            </div>

            {/* User Profile Info on Bottom with PRO upgrade indicators */}
            <div className="border-t border-neutral-900 pt-5 space-y-4 font-sans text-xs select-none">
              <div className="flex items-center justify-between gap-3 bg-neutral-950 p-2.5 rounded-xl border border-neutral-900">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full border border-emerald-500/20 flex items-center justify-center bg-emerald-950/20 text-emerald-400 font-bold">
                    D
                  </div>
                  <div className="text-left font-sans text-xs">
                    <p className="text-white font-semibold font-heading shrink-0 overflow-hidden max-w-[100px] truncate">{profile?.business_name || "Demo Studio"}</p>
                    <p className="text-[10px] text-gray-500 font-mono tracking-tighter shrink-0 max-w-[100px] truncate">Licensed Developer</p>
                  </div>
                </div>

                <span className="text-[8px] bg-emerald-500 text-black px-1.5 py-0.5 font-mono font-black tracking-wide rounded-sm shadow-[0_0_8px_#10B981]">
                  PRO
                </span>
              </div>

              {/* Theme Toggling Control */}
              <button
                onClick={toggleTheme}
                className="w-full py-2 bg-neutral-950 border border-neutral-900/80 hover:border-emerald-500/20 text-gray-400 hover:text-[#10b981] font-medium rounded-lg text-[11px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {theme === "dark" ? <Sun size={12} /> : <Moon size={12} />}
                <span>Active: {theme === "dark" ? "Dark Theme" : "Light Theme"}</span>
              </button>

              {/* Logout button below avatar */}
              <button
                onClick={handleLogout}
                className="w-full py-2 bg-neutral-950 border border-neutral-900/80 hover:border-red-500/20 text-gray-400 hover:text-red-400 font-medium rounded-lg text-[11px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut size={12} /> Disconnect account
              </button>
            </div>

          </aside>


          {/* inner workspace view-ports body */}
          <div className="flex-1 flex flex-col p-4 md:p-8 min-w-0 font-sans print:p-0">
            
            {/* Header elements controls triggers on Mobile viewport */}
            <header className="print:hidden flex lg:hidden items-center justify-between pb-4 border-b border-neutral-900 mb-6 font-sans">
              
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)} 
                  className="p-1.5 border border-neutral-850 hover:bg-neutral-900 text-emerald-400 rounded-md shrink-0 cursor-pointer"
                >
                  <Menu size={18} />
                </button>
                <span className="font-heading font-extrabold text-sm tracking-wide text-white uppercase">Promptbill Dashboard</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowAiParser(true)}
                  className="p-1 px-2.5 bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold rounded-lg cursor-pointer"
                >
                  AI Parse
                </button>
                <button
                  onClick={() => { setSelectedInvoiceId(null); setAppView("edit-invoice"); }}
                  className="p-1 bg-emerald-500 text-black text-[10px] font-bold rounded-lg cursor-pointer px-2.5"
                >
                  + New
                </button>
              </div>

              {/* Mobile slide out sidebar */}
              <AnimatePresence>
                {mobileSidebarOpen && (
                  <motion.div 
                    initial={{ opacity: 0, x: -150 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -150 }}
                    className="fixed inset-y-0 left-0 w-64 bg-black border-r border-neutral-850 z-50 p-6 flex flex-col justify-between"
                  >
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <span className="font-heading font-bold text-xs text-white">Menu Navigation</span>
                        <button onClick={() => setMobileSidebarOpen(false)} className="text-gray-500 hover:text-white p-1">
                          <X size={18} />
                        </button>
                      </div>

                      <nav className="flex flex-col gap-2 font-mono text-[11px] text-gray-400">
                        <button onClick={() => { setAppView("dashboard"); setMobileSidebarOpen(false); }} className={`p-2 rounded text-left ${appView === "dashboard" ? "bg-emerald-950/40 text-emerald-400" : ""}`}>Terminal Home</button>
                        <button onClick={() => { setAppView("invoices"); setMobileSidebarOpen(false); }} className={`p-2 rounded text-left ${appView === "invoices" || appView === "invoice-detail" ? "bg-emerald-950/40 text-emerald-400" : ""}`}>Invoices index</button>
                        <button onClick={() => { setAppView("clients"); setMobileSidebarOpen(false); }} className={`p-2 rounded text-left ${appView === "clients" ? "bg-emerald-950/40 text-emerald-400" : ""}`}>Clients table</button>
                        <button onClick={() => { setAppView("settings"); setMobileSidebarOpen(false); }} className={`p-2 rounded text-left ${appView === "settings" ? "bg-emerald-950/40 text-emerald-400" : ""}`}>Account settings</button>
                      </nav>

                      {/* Mobile Theme Toggle in Slide-out Sidebar */}
                      <div className="pt-2">
                        <button
                          onClick={() => { toggleTheme(); }}
                          className="w-full py-2 bg-neutral-950 hover:bg-neutral-900 border border-neutral-900 text-gray-400 hover:text-[#10b981] font-medium rounded-lg text-[10px] transition-all flex items-center justify-center gap-1.5 cursor-pointer font-mono"
                        >
                          {theme === "dark" ? <Sun size={11} /> : <Moon size={11} />}
                          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                        </button>
                      </div>
                    </div>

                    <button 
                      onClick={() => { handleLogout(); setMobileSidebarOpen(false); }}
                      className="w-full py-2 bg-neutral-950 hover:bg-neutral-900 border border-neutral-900 text-gray-500 hover:text-red-400 text-[10px] uppercase font-mono tracking-wider rounded-lg"
                    >
                      Disconnect Account
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

            </header>


            {/* SUBRULER INNER CONTENT SWITCHES */}
            <AnimatePresence mode="wait">
              
              {/* ----------------- SUBVIEW 1: OVERVIEW HOME DASHBOARD ----------------- */}
              {appView === "dashboard" && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="space-y-6"
                >
                  
                  {/* Dashboard top Actions Header */}
                  <div className="print:hidden hidden lg:flex items-center justify-between gap-4 mb-4 select-none">
                    <div>
                      <h2 className="text-white font-heading font-extrabold text-2xl tracking-wide select-all">Dashboard console</h2>
                      <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-mono">Operations metrics index</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      
                      {/* Pasted text to AI parsing draft triggers */}
                      <button
                        onClick={() => setShowAiParser(true)}
                        className="px-4 py-2 border border-emerald-500/20 hover:border-emerald-500 hover:bg-emerald-950/20 text-emerald-400 text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-[0_0_10px_rgba(16,185,129,0.05)]"
                      >
                        <Sparkles size={13} />
                        Create with AI
                      </button>

                      <button
                        onClick={() => { setSelectedInvoiceId(null); setAppView("edit-invoice"); }}
                        className="px-4 py-2.5 bg-emerald-500 text-black text-xs font-heading font-extrabold rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] hover:bg-emerald-400 hover:-translate-y-0.5 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={14} /> New Invoice
                      </button>
                    </div>
                  </div>

                  {/* STATS COUNTER GLASS CARDS ROW */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    
                    {/* Stat Card 1 -- Revenue */}
                    <div className="glass-panel bg-[#000000] p-4 rounded-none border border-emerald-500/20 flex justify-between items-center relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-400/5 rounded-full filter blur-xl"></div>
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-bold block mb-1">Total Revenue</span>
                        <h4 className="text-white font-heading font-extrabold text-base md:text-lg">{formatCurrency(totalRevenue, "INR")}</h4>
                      </div>
                      <div className="w-8 h-8 rounded-none bg-stone-950/40 flex items-center justify-center border border-emerald-500/10 text-[#10b981] group-hover:scale-105 transition-transform">
                        <span className="font-heading font-extrabold text-[13px] text-[#10b981]">₹</span>
                      </div>
                    </div>

                    {/* Stat Card 2 -- Issued Count */}
                    <div className="glass-panel bg-[#000000] p-4 rounded-none border border-emerald-500/20 flex justify-between items-center relative overflow-hidden group">
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-bold block mb-1">Issued Bills</span>
                        <h4 className="text-white font-heading font-extrabold text-lg">{issuedCount}</h4>
                      </div>
                      <div className="w-8 h-8 rounded-none bg-stone-950/40 flex items-center justify-center border border-emerald-500/10 text-[#10b981] group-hover:scale-105 transition-transform">
                        <FileText size={14} />
                      </div>
                    </div>

                    {/* Stat Card 3 -- Paid invoices */}
                    <div className="glass-panel bg-[#000000] p-4 rounded-none border border-emerald-500/20 flex justify-between items-center relative overflow-hidden group">
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-bold block mb-1">Paid Invoices</span>
                        <h4 className="text-[#10b981] font-heading font-extrabold text-lg">{paidCount}</h4>
                      </div>
                      <div className="w-8 h-8 rounded-none bg-emerald-950/40 flex items-center justify-center border border-emerald-500/10 text-[#10b981] group-hover:scale-105 transition-transform">
                        <CheckCircle2 size={14} />
                      </div>
                    </div>

                    {/* Stat Card 4 -- Overdue Pending unpaid */}
                    <div className="glass-panel bg-[#000000] p-4 rounded-none border border-emerald-500/20 flex justify-between items-center relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-red-400/5 rounded-full filter blur-xl"></div>
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-bold block mb-1">Unpaid Pending</span>
                        <h4 className="text-red-400 font-heading font-extrabold text-lg">{unpaidCount}</h4>
                      </div>
                      <div className="w-8 h-8 rounded-none bg-red-950/40 flex items-center justify-center border border-red-500/20 text-red-400 group-hover:scale-105 transition-transform">
                        <ShieldAlert size={14} />
                      </div>
                    </div>

                  </div>

                  {/* MAIN SECTION GRID layout 70/30 split */}
                  <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
                    
                    {/* Left: 70% Over Time Chart representing Revenue paths */}
                    <div className="lg:col-span-7">
                      <RevenueChart invoices={invoices} />
                    </div>

                    {/* Right: 30% AI Action options Bot launcher callouts */}
                    <div className="lg:col-span-3">
                      <div className="glass-panel bg-[#000000] rounded-none p-5 border border-emerald-500/20 h-full flex flex-col justify-between relative overflow-hidden group">
                        
                        {/* Plasma emerald leakage decoration */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full filter blur-2xl pointer-events-none"></div>

                        <div>
                          {/* Bot circle header icon */}
                          <div className="w-10 h-10 rounded-none border border-emerald-500/30 bg-emerald-950/30 flex items-center justify-center mb-4 text-[#10b981] animate-pulse-glow">
                            <Bot size={18} />
                          </div>

                          <h3 className="text-white font-heading font-extrabold text-sm tracking-wide mb-1">AI-Powered Invoicing</h3>
                          <p className="text-stone-400 text-xs mb-6 font-sans leading-relaxed">
                            Promptbill AI operates autonomous document schema extraction from conversation logs.
                          </p>

                          {/* Options points */}
                          <ul className="space-y-3 font-sans text-xs text-stone-300">
                            <li className="flex items-center gap-2">
                              <Sparkles size={12} className="text-[#10b981]" />
                              <span>Paste copy lists to draft invoices</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <Bell size={12} className="text-emerald-500" />
                              <span>Auto-generate delivery emails</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <CheckCircle2 size={12} className="text-[#10b981]" />
                              <span>Optimize Net terms calculation specs</span>
                            </li>
                          </ul>
                        </div>

                        <div className="pt-8 shrink-0">
                          <button
                            onClick={() => setShowAiParser(true)}
                            className="w-full py-2.5 bg-[#10b981] text-black font-heading font-extrabold text-xs uppercase tracking-wider rounded-none hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:-translate-y-0.5 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Sparkles size={12} />
                            Try It Now
                          </button>
                        </div>

                      </div>
                    </div>

                  </div>

                  {/* RECENT INVOICES CONSOLE */}
                  <div className="glass-panel overflow-hidden rounded-2xl border border-neutral-900">
                    <div className="p-5 border-b border-neutral-900 bg-neutral-950/60 flex items-center justify-between">
                      <h3 className="text-white font-heading font-bold text-sm tracking-wide flex items-center gap-1.5">
                        <ClipboardList size={16} className="text-emerald-500" />
                        Recent Invoices Log
                      </h3>
                      <button
                        onClick={() => setAppView("invoices")}
                        className="text-[11px] font-mono text-emerald-400 hover:underline flex items-center gap-0.5"
                      >
                        View all <ArrowRight size={10} />
                      </button>
                    </div>

                    <div className="overflow-x-auto text-xs">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-neutral-850 bg-black/40 text-[9px] uppercase font-mono tracking-wider text-gray-500">
                            <th className="py-3 px-6">Invoice Serial</th>
                            <th className="py-3 px-6">Client</th>
                            <th className="py-3 px-6">Issue Date</th>
                            <th className="py-3 px-6">Amount due</th>
                            <th className="py-3 px-6">Status</th>
                            <th className="py-3 px-6 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-900 font-sans">
                          {invoices.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-gray-500 italic">No invoices drafted. Pick New Invoice to begin.</td>
                            </tr>
                          ) : (
                            invoices.slice(0, 5).map((inv) => (
                              <tr 
                                key={inv.id}
                                className="hover:bg-neutral-900/30 group/invrow transition-all"
                              >
                                <td 
                                  onClick={() => { setSelectedInvoiceId(inv.id); setAppView("invoice-detail"); }}
                                  className="py-3.5 px-6 font-mono text-emerald-400 font-bold hover:underline cursor-pointer"
                                >
                                  {inv.invoice_number}
                                </td>
                                <td className="py-3.5 px-6">
                                  {inv.client ? (
                                    <div className="flex items-center gap-2">
                                      <img 
                                        referrerPolicy="no-referrer"
                                        src={inv.client.avatar_url} 
                                        alt="" 
                                        className="w-5 h-5 rounded-full object-cover border border-neutral-800" 
                                      />
                                      <span className="font-heading font-semibold text-gray-200">{inv.client.name}</span>
                                    </div>
                                  ) : (
                                    <span className="text-gray-400 italic">Unspecified recipient</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-6 text-gray-400 font-mono whitespace-nowrap">{formatDate(inv.issue_date)}</td>
                                <td className="py-3.5 px-6 text-gray-200 font-mono font-semibold">{formatCurrency(inv.total || 0, inv.currency)}</td>
                                <td className="py-3.5 px-6">
                                  {inv.status === "paid" ? (
                                    <span className="text-[9px] font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded-sm">PAID</span>
                                  ) : inv.status === "unpaid" ? (
                                    <span className="text-[9px] font-mono font-bold bg-red-950 text-red-500 border border-red-500/20 px-1.5 py-0.5 rounded-sm animate-pulse">UNPAID</span>
                                  ) : (
                                    <span className="text-[9px] font-mono font-bold bg-neutral-900 text-gray-500 border border-neutral-850 px-1.5 py-0.5 rounded-sm">DRAFT</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-6 text-right">
                                  {/* Quick row dropdown mocks buttons */}
                                  <div className="inline-flex items-center gap-1 relative opacity-50 group-hover/invrow:opacity-100 transition-opacity">
                                    <button 
                                      onClick={() => { setSelectedInvoiceId(inv.id); setAppView("invoice-detail"); }}
                                      className="px-2 py-1 border border-neutral-850 hover:bg-neutral-800 rounded font-semibold text-[10px]"
                                    >
                                      Console View
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </motion.div>
              )}

              {/* ----------------- SUBVIEW 2: ALL INVOICES DIALOG CONTROL INDEX ----------------- */}
              {appView === "invoices" && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="space-y-6"
                >
                  {/* Page header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 select-none">
                    <div>
                      <h2 className="text-white font-heading font-extrabold text-2xl tracking-wide select-all">Invoices index</h2>
                      <p className="text-xs text-gray-400 font-sans">Full transactional table including historical and drafted bills.</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowAiParser(true)}
                        className="px-4 py-2 border border-emerald-500/20 hover:border-emerald-500 hover:bg-emerald-950/20 text-emerald-400 text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-[0_0_10px_rgba(16,185,129,0.05)]"
                      >
                        <Sparkles size={13} />
                        Create with AI
                      </button>

                      <button
                        onClick={() => { setSelectedInvoiceId(null); setAppView("edit-invoice"); }}
                        className="px-4 py-2.5 bg-emerald-500 text-black text-xs font-heading font-extrabold rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] hover:bg-emerald-400 hover:-translate-y-0.5 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={14} /> New Invoice
                      </button>
                    </div>
                  </div>

                  {/* Filter bar & table header card */}
                  <div className="glass-panel overflow-hidden rounded-2xl border border-neutral-900 bg-neutral-950/10">
                    <div className="p-4 bg-[#050505] flex flex-col md:flex-row items-center justify-between gap-4 border-b border-neutral-900 select-none">
                      
                      {/* Filter pills on left */}
                      <div className="flex flex-wrap items-center gap-1 bg-neutral-950 border border-neutral-850 p-1 rounded-xl text-[10px] uppercase font-mono font-bold">
                        <button 
                          onClick={() => { setStatusFilter("all"); setInvoicePage(1); }}
                          className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${statusFilter === "all" ? "bg-emerald-500 text-black" : "text-gray-500 hover:text-white"}`}
                        >
                          All ({invoices.length})
                        </button>
                        <button 
                          onClick={() => { setStatusFilter("draft"); setInvoicePage(1); }}
                          className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${statusFilter === "draft" ? "bg-emerald-500 text-black" : "text-gray-500 hover:text-white"}`}
                        >
                          Draft ({invoices.filter(i => i.status === "draft").length})
                        </button>
                        <button 
                          onClick={() => { setStatusFilter("unpaid"); setInvoicePage(1); }}
                          className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${statusFilter === "unpaid" ? "bg-emerald-500 text-black" : "text-gray-500 hover:text-white"}`}
                        >
                          Unpaid ({invoices.filter(i => i.status === "unpaid").length})
                        </button>
                        <button 
                          onClick={() => { setStatusFilter("paid"); setInvoicePage(1); }}
                          className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${statusFilter === "paid" ? "bg-emerald-500 text-black" : "text-gray-500 hover:text-white"}`}
                        >
                          Paid ({invoices.filter(i => i.status === "paid").length})
                        </button>
                      </div>

                      {/* Wide search bar on right */}
                      <div className="relative w-full md:max-w-xs text-xs">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input
                          type="text"
                          placeholder="Search by client name, company, id..."
                          value={invoiceSearch}
                          onChange={(e) => { setInvoiceSearch(e.target.value); setInvoicePage(1); }}
                          className="w-full bg-neutral-950 border border-neutral-850 rounded-xl pl-9 pr-3 py-2 text-white placeholder-gray-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Table listing */}
                    <div className="overflow-x-auto text-xs">
                      {/* Filter logic */}
                      {(() => {
                        const filtered = invoices.filter(inv => {
                          const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
                          const name = inv.client ? inv.client.name.toLowerCase() : "";
                          const company = inv.client && inv.client.company ? inv.client.company.toLowerCase() : "";
                          const serial = inv.invoice_number.toLowerCase();
                          const matchesSearch = name.includes(invoiceSearch.toLowerCase()) || 
                                                company.includes(invoiceSearch.toLowerCase()) || 
                                                serial.includes(invoiceSearch.toLowerCase());
                          return matchesStatus && matchesSearch;
                        });

                        const totalPages = Math.ceil(filtered.length / invoicesPerPage) || 1;
                        const startIndex = (invoicePage - 1) * invoicesPerPage;
                        const pageItems = filtered.slice(startIndex, startIndex + invoicesPerPage);

                        if (filtered.length === 0) {
                          return (
                            <div className="text-center py-16">
                              <Search size={32} className="mx-auto text-emerald-400 mb-3 animate-bounce" />
                              <h4 className="text-white font-heading font-bold text-sm mb-1">No invoices found</h4>
                              <p className="text-gray-500 text-xs px-4">Clear filters or typing presets to generate document indices.</p>
                              <button 
                                onClick={() => { setStatusFilter("all"); setInvoiceSearch(""); }}
                                className="px-3.5 py-1.5 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold rounded-lg mt-4 cursor-pointer"
                              >
                                Clear Filters
                              </button>
                            </div>
                          );
                        }

                        return (
                          <>
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-neutral-850 bg-black/40 text-[9px] uppercase font-mono tracking-wider text-gray-500">
                                  <th className="py-3 px-6">Invoice ID</th>
                                  <th className="py-3 px-6">Recipient Customer</th>
                                  <th className="py-3 px-6">Issued Stamp</th>
                                  <th className="py-3 px-6">Due Stamp</th>
                                  <th className="py-3 px-6">Amount</th>
                                  <th className="py-3 px-6">Status</th>
                                  <th className="py-3 px-6 text-right">Actions Operations</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-neutral-900 font-sans">
                                {pageItems.map((inv) => (
                                  <tr 
                                    key={inv.id}
                                    className="hover:bg-neutral-900/30 group/allinvrow transition-all"
                                  >
                                    <td 
                                      onClick={() => { setSelectedInvoiceId(inv.id); setAppView("invoice-detail"); }}
                                      className="py-4 px-6 font-mono text-emerald-400 font-bold hover:underline cursor-pointer"
                                      title="Click to view details, action log, and audit trail"
                                    >
                                      {inv.invoice_number}
                                    </td>
                                    <td className="py-4 px-6 font-heading font-semibold text-gray-200">
                                      {inv.client ? (
                                        <div className="flex items-center gap-2">
                                          <img 
                                            referrerPolicy="no-referrer"
                                            src={inv.client.avatar_url} 
                                            alt="" 
                                            className="w-5 h-5 rounded-full object-cover" 
                                          />
                                          <span>{inv.client.name}</span>
                                        </div>
                                      ) : (
                                        <span className="text-gray-500 italic">Unassigned Client</span>
                                      )}
                                    </td>
                                    <td className="py-4 px-6 text-gray-400 font-mono whitespace-nowrap">{formatDate(inv.issue_date)}</td>
                                    <td className="py-4 px-6 text-gray-400 font-mono whitespace-nowrap">{formatDate(inv.due_date)}</td>
                                    <td className="py-4 px-6 font-mono font-semibold text-white">{formatCurrency(inv.total || 0, inv.currency)}</td>
                                    <td className="py-4 px-6">
                                      {inv.status === "paid" ? (
                                        <span className="text-[9px] font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded-sm">PAID</span>
                                      ) : inv.status === "unpaid" ? (
                                        <span className="text-[9px] font-mono font-bold bg-red-950 text-red-500 border border-red-500/20 px-1.5 py-0.5 rounded-sm">UNPAID</span>
                                      ) : (
                                        <span className="text-[9px] font-mono font-bold bg-neutral-900 text-gray-500 border border-neutral-850 px-1.5 py-0.5 rounded-sm">DRAFT</span>
                                      )}
                                    </td>
                                    <td className="py-4 px-6 text-right">
                                      {/* Quick controls triggers */}
                                      <div className="inline-flex gap-1.5 items-center opacity-60 group-hover/allinvrow:opacity-100 transition-opacity">
                                        
                                        <button
                                          onClick={() => { setSelectedInvoiceId(inv.id); setAppView("invoice-detail"); }}
                                          className="p-1 px-1.5 border border-emerald-500/30 text-emerald-400 rounded hover:bg-emerald-950/20 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer shrink-0"
                                          title="View invoice details, real-time activities trail & email ledger logs"
                                        >
                                          <Eye size={11} />
                                          <span>View</span>
                                        </button>

                                        {/* Actions per state */}
                                        {inv.status === "draft" && (
                                          <button
                                            onClick={() => handleTriggerEmailDialog(inv.id, false)}
                                            className="p-1 px-1.5 border border-emerald-500/20 text-emerald-400 rounded hover:bg-emerald-950/10 text-[10px] font-mono font-medium shrink-0"
                                            title="Generate transmittal dispatch email"
                                          >
                                            Send
                                          </button>
                                        )}

                                        {inv.status === "unpaid" && (
                                          <>
                                            <button
                                              onClick={() => handleTriggerEmailDialog(inv.id, true)}
                                              className="p-1 px-1.5 border border-red-500/20 text-red-400 hover:bg-red-950/20 rounded text-[10px] font-mono"
                                              title="Generate overdue payment prompt"
                                            >
                                              Remind
                                            </button>
                                            <button
                                              onClick={() => handleMarkAsPaid(inv.id)}
                                              className="p-1 px-1.5 border border-neutral-800 text-gray-400 hover:text-emerald-400 rounded text-[10px]"
                                            >
                                              Remit
                                            </button>
                                          </>
                                        )}

                                        <button
                                          onClick={() => { setSelectedInvoiceId(inv.id); setAppView("edit-invoice"); }}
                                          className="p-1 text-gray-400 hover:text-white"
                                          title="Modify Specification"
                                        >
                                          <Edit size={12} />
                                        </button>
                                        <button
                                          onClick={() => handleDuplicateInvoice(inv.id)}
                                          className="p-1 text-gray-400 hover:text-white"
                                          title="Duplicate Invoice record"
                                        >
                                          <Copy size={12} />
                                        </button>
                                        <button
                                          onClick={() => handleDeleteInvoice(inv.id)}
                                          className="p-1 text-gray-400 hover:text-red-500"
                                          title="Erase Record"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            {/* Pagination matrix footer */}
                            {totalPages > 1 && (
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border-t border-neutral-900 bg-black/20 select-none">
                                <span className="text-[11px] font-mono text-gray-500">
                                  Showing {startIndex + 1} - {Math.min(startIndex + invoicesPerPage, filtered.length)} of {filtered.length} invoice records
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => setInvoicePage(Math.max(invoicePage - 1, 1))}
                                    disabled={invoicePage === 1}
                                    className="px-2.5 py-1 bg-neutral-950 border border-neutral-850 hover:text-white text-gray-400 text-xs rounded disabled:opacity-35"
                                  >
                                    Prev
                                  </button>
                                  {Array.from({ length: totalPages }, (_, i) => (
                                    <button
                                      key={i}
                                      onClick={() => setInvoicePage(i + 1)}
                                      className={`w-7 h-7 rounded text-xs font-mono font-extrabold ${invoicePage === i + 1 ? "bg-emerald-500 text-black" : "bg-neutral-950 border border-neutral-850 text-gray-500"}`}
                                    >
                                      {i + 1}
                                    </button>
                                  ))}
                                  <button
                                    onClick={() => setInvoicePage(Math.min(invoicePage + 1, totalPages))}
                                    disabled={invoicePage === totalPages}
                                    className="px-2.5 py-1 bg-neutral-950 border border-neutral-850 hover:text-white text-gray-400 text-xs rounded disabled:opacity-35"
                                  >
                                    Next
                                  </button>
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>

                </motion.div>
              )}

              {/* ----------------- SUBVIEW 3: CLIENT DIRECTORY ----------------- */}
              {appView === "clients" && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="font-sans"
                >
                  <ClientsManager token={token || ""} />
                </motion.div>
              )}

              {/* ----------------- SUBVIEW 4: PROFILE SETTINGS GEAR ----------------- */}
              {appView === "settings" && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="font-sans"
                >
                  <SettingsManager 
                    token={token || ""} 
                    onLogout={handleLogout}
                    onProfileUpdated={fetchWorkspace}
                  />
                </motion.div>
              )}

              {/* ----------------- SUBVIEW 5: INVOICE EDITOR CREATE / EDIT ----------------- */}
              {appView === "edit-invoice" && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="font-sans"
                >
                  <InvoiceEditor
                    token={token || ""}
                    invoiceId={selectedInvoiceId || undefined}
                    onBack={() => { setSelectedInvoiceId(null); setAppView("invoices"); }}
                    onInvoiceSaved={() => { setSelectedInvoiceId(null); setAppView("invoices"); fetchWorkspace(); }}
                  />
                </motion.div>
              )}

              {/* ----------------- SUBVIEW 6: DETAIL PDF SHEETS VIEWER ----------------- */}
              {appView === "invoice-detail" && selectedInvoiceId && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="font-sans"
                >
                  <InvoiceDetailViewer
                    invoiceId={selectedInvoiceId}
                    token={token || ""}
                    onBack={() => { setSelectedInvoiceId(null); setAppView("invoices"); }}
                    onEdit={(id) => { setSelectedInvoiceId(id); setAppView("edit-invoice"); }}
                  />
                </motion.div>
              )}

            </AnimatePresence>

          </div>

        </div>
      )}

    </div>
  );
}
