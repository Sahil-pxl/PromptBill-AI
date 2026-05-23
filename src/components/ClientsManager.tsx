import React, { useState, useEffect } from "react";
import { 
  Users, Plus, Search, LayoutGrid, List, MessageSquare, 
  Trash2, Edit, X, User, Mail, Building, Phone, ArrowLeftRight, Check, AlertCircle 
} from "lucide-react";
import { Client } from "../types";

interface ClientsManagerProps {
  token: string;
}

export default function ClientsManager({ token }: ClientsManagerProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Dialog states
  const [showDialog, setShowDialog] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Form Fields State
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [formError, setFormError] = useState("");

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/clients", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setClients(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [token]);

  const handleOpenAdd = () => {
    setEditingClient(null);
    setFullName("");
    setEmail("");
    setCompany("");
    setPhone("");
    setAddress("");
    setFormError("");
    setShowDialog(true);
  };

  const handleOpenEdit = (client: Client) => {
    setEditingClient(client);
    setFullName(client.name);
    setEmail(client.email);
    setCompany(client.company || "");
    setPhone(client.phone || "");
    setAddress(client.address || "");
    setFormError("");
    setShowDialog(true);
  };

  const handleDelete = async (clientId: string) => {
    if (!confirm("Are you sure you want to delete this customer record?")) return;

    try {
      const res = await fetch(`/api/clients/${clientId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setClients(clients.filter(c => c.id !== clientId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!fullName.trim() || !email.trim() || !address.trim()) {
      setFormError("Full Name, Email Address, and Address are required fields.");
      return;
    }

    const payload = {
      name: fullName.trim(),
      email: email.trim(),
      company: company.trim(),
      phone: phone.trim(),
      address: address.trim(),
    };

    try {
      const url = editingClient ? `/api/clients/${editingClient.id}` : "/api/clients";
      const method = editingClient ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Save error occurred.");
      }

      setShowDialog(false);
      fetchClients();
    } catch (err: any) {
      setFormError(err?.message || "An error occurred saving customer card.");
    }
  };

  // Filter & Paginate
  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    (c.company && c.company.toLowerCase().includes(search.toLowerCase()))
  );

  const totalPages = Math.ceil(filteredClients.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentPageItems = filteredClients.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="font-sans py-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="text-[#10b981]" size={24} />
            <h2 className="text-white font-heading font-black italic uppercase text-2xl tracking-wide flex items-center">
              Clients
              <span className="text-[10px] bg-emerald-950/40 text-[#10b981] border border-emerald-500/30 px-2 py-0.5 rounded-none ml-3 font-mono font-bold uppercase tracking-wider">
                {clients.length} Registered
              </span>
            </h2>
          </div>
          <p className="text-xs text-stone-500 uppercase font-mono tracking-widest">// Recipient directory & communication logs</p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none shadow-[0_0_15px_rgba(16,185,129,0.2)] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer font-mono"
        >
          <Plus size={14} /> ADD CLIENT REGISTER
        </button>
      </div>

      {/* Search & Layout Toggle Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        {/* Search Bar */}
        <div className="relative w-full sm:max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
          <input
            type="text"
            placeholder="Search clients by name, company, routing email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-10 pr-4 py-2.5 text-white text-xs placeholder-stone-500 focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20 font-sans"
          />
        </div>

        {/* Layout Switcher */}
        <div className="flex items-center gap-1.5 bg-[#000000] border border-emerald-500/20 p-1 rounded-none shrink-0">
          <button
            onClick={() => setViewMode("list")}
            className={`p-2 rounded-none transition-all cursor-pointer font-mono text-xs ${viewMode === "list" ? "bg-[#10b981] text-black font-black" : "text-stone-400 hover:text-white"}`}
            title="Table List View"
          >
            <List size={14} />
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2 rounded-none transition-all cursor-pointer font-mono text-xs ${viewMode === "grid" ? "bg-[#10b981] text-black font-black" : "text-stone-400 hover:text-white"}`}
            title="Card Grid View"
          >
            <LayoutGrid size={14} />
          </button>
        </div>
      </div>

      {/* Clients view lists */}
      {loading ? (
        <div className="py-24 text-center">
          <p className="text-xs text-stone-500 font-mono uppercase tracking-[0.2em]">// Synthesizing client records...</p>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="glass-panel text-center py-16 rounded-none bg-[#000000] border border-emerald-500/20">
          <Search size={32} className="mx-auto text-[#10b981] mb-3 animate-pulse" />
          <h4 className="text-white font-heading font-black uppercase text-sm mb-1">No customers found</h4>
          <p className="text-stone-500 text-xs max-w-xs mx-auto mb-4 font-mono">// Validate search input credentials or add register profile cards manually.</p>
          {search && (
            <button 
              onClick={() => setSearch("")} 
              className="text-xs text-[#10b981] hover:underline font-mono"
            >
              Clear Filter
            </button>
          )}
        </div>
      ) : viewMode === "list" ? (
        /* View 1: Data Table layout */
        <div className="glass-panel rounded-none overflow-hidden bg-[#000000]/60 border border-emerald-500/10">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-emerald-500/20 bg-[#000000] text-[10px] uppercase font-mono tracking-wider text-stone-500">
                  <th className="py-4 px-6">Client</th>
                  <th className="py-4 px-6">Company</th>
                  <th className="py-4 px-6">Email Address</th>
                  <th className="py-4 px-6">Created Date</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-500/5 text-xs font-sans">
                {currentPageItems.map((c) => (
                  <tr 
                    key={c.id} 
                    className="hover:bg-emerald-950/20 group/row transition-all duration-300"
                  >
                    <td className="py-4 px-6 font-medium text-white flex items-center gap-3">
                      <img 
                        referrerPolicy="no-referrer"
                        src={c.avatar_url} 
                        alt={c.name} 
                        className="w-8 h-8 rounded-none border border-emerald-500/30 object-cover" 
                      />
                      <div>
                        <div className="font-heading font-semibold text-gray-200 group-hover/row:text-white">{c.name}</div>
                        <div className="text-[10px] text-[#10b981] font-mono mt-0.5">{c.phone || "// No phone record"}</div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-stone-300 font-heading font-medium">{c.company || "Independent"}</td>
                    <td className="py-4 px-6 text-stone-400 font-mono">{c.email}</td>
                    <td className="py-4 px-6 text-stone-500 font-mono">
                      {new Date(c.created_at).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-1.5 opacity-60 group-hover/row:opacity-100 transition-all">
                        <button 
                          onClick={() => handleOpenEdit(c)}
                          className="p-1.5 hover:text-[#10b981] hover:bg-stone-900 rounded-none transition-all cursor-pointer"
                          title="Edit Customer Profile"
                        >
                          <Edit size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(c.id)}
                          className="p-1.5 hover:text-red-400 hover:bg-stone-900 rounded-none transition-all cursor-pointer"
                          title="Delete Customer Profile"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* View 2: Client Grid layout */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {currentPageItems.map((c) => (
            <div 
              key={c.id} 
              className="glass-panel rounded-none p-5 bg-[#000000] border border-emerald-500/10 relative flex flex-col justify-between hover:border-[#10b981]/50 transition-all duration-300 group"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex gap-3">
                  <img 
                    referrerPolicy="no-referrer"
                    src={c.avatar_url} 
                    alt={c.name} 
                    className="w-12 h-12 rounded-none object-cover border border-emerald-500/20" 
                  />
                  <div>
                    <h4 className="text-white font-heading font-bold text-sm tracking-wide group-hover:text-[#10b981] transition-all">{c.name}</h4>
                    <p className="text-xs text-stone-500 font-mono mt-0.5">{c.company || "Independent"}</p>
                  </div>
                </div>
                
                {/* Active custom state dot */}
                <span className="text-[9px] font-mono tracking-wider bg-emerald-950/40 border border-emerald-500/20 text-[#10b981] px-1.5 py-0.5 rounded-none shrink-0">
                  ACTIVE
                </span>
              </div>

              <div className="space-y-1.5 font-sans text-[11px] text-stone-400 mb-4 border-t border-emerald-500/15 pt-3">
                <div className="flex items-center gap-1.5">
                  <Mail size={12} className="text-stone-500 shrink-0" />
                  <span className="truncate font-mono">{c.email}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone size={12} className="text-stone-500 shrink-0" />
                  <span>{c.phone || "No phone added"}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-emerald-500/10 pt-3">
                <span className="text-[9px] font-mono text-stone-500 uppercase">
                  Reg: {new Date(c.created_at).toLocaleDateString("en-US", { month: 'short', year: 'numeric' })}
                </span>
                
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={() => handleOpenEdit(c)}
                    className="p-1 text-stone-400 hover:text-[#10b981] rounded-none transition-all cursor-pointer"
                  >
                    <Edit size={13} />
                  </button>
                  <button 
                    onClick={() => handleDelete(c.id)}
                    className="p-1 text-stone-400 hover:text-red-500 rounded-none transition-all cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-4 border-t border-emerald-500/15">
          <div className="text-[11px] font-mono text-stone-500">
            // STATUS OUT: SHOWING {startIndex + 1} - {Math.min(startIndex + itemsPerPage, filteredClients.length)} OF {filteredClients.length} ENTRIES
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-1.5 bg-[#000000] border border-emerald-500/20 rounded-none text-xs font-semibold text-stone-400 hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer font-mono"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, idx) => (
              <button
                key={idx}
                onClick={() => handlePageChange(idx + 1)}
                 className={`w-8 h-8 rounded-none text-xs font-mono font-bold transition-all cursor-pointer ${currentPage === idx + 1 ? "bg-[#10b981] text-black font-extrabold" : "bg-[#000000] border border-emerald-500/20 text-stone-400 hover:text-white"}`}
              >
                {idx + 1}
              </button>
            ))}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 bg-[#000000] border border-emerald-500/20 rounded-none text-xs font-semibold text-stone-400 hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer font-mono"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add/Edit Client Dialog */}
      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
          <form 
            onSubmit={handleSave}
            className="w-full max-w-lg glass-panel bg-[#000000] rounded-none border border-emerald-500/20 overflow-hidden shadow-[0_0_50px_rgba(16,185,129,0.15)] animate-scaleIn"
          >
            <div className="p-5 border-b border-emerald-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <div className="w-8 h-8 rounded-none bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center">
                  <User className="text-[#10b981]" size={16} />
                </div>
                <h3 className="font-heading font-black italic uppercase text-lg">{editingClient ? "Edit Client Profile" : "Register New Client"}</h3>
              </div>
              <button 
                type="button"
                onClick={() => setShowDialog(false)} 
                className="text-stone-400 hover:text-white p-1 hover:bg-stone-900 rounded-none cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 font-sans text-xs">
              {formError && (
                <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-100 text-xs rounded-none flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0 text-red-400" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Full Name *</label>
                  <div className="relative">
                    <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      type="text"
                      required
                      placeholder="Jane Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-9 pr-3 py-2 text-white focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20 font-sans"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Email Address *</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      type="email"
                      required
                      placeholder="jane@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-9 pr-3 py-2 text-white focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20 font-sans"
                    />
                  </div>
                </div>

                {/* Company */}
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Company Name</label>
                  <div className="relative">
                    <Building size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      type="text"
                      placeholder="Cyber Labs Inc."
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-9 pr-3 py-2 text-white focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20 font-sans"
                    />
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Phone Number</label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      type="tel"
                      placeholder="+1 (555) 019-9944"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-9 pr-3 py-2 text-white focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20 font-sans"
                    />
                  </div>
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Billing Address *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Street and Sector Code details..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-[#000000] border border-emerald-500/20 rounded-none p-3 text-white focus:border-[#10b981] focus:outline-none focus:ring-1 focus:ring-emerald-500/20 resize-none font-sans"
                />
              </div>
            </div>

            <div className="p-5 border-t border-emerald-500/15 bg-black/40 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDialog(false)}
                className="px-4 py-2 border border-emerald-500/20 text-stone-400 text-xs font-semibold rounded-none hover:text-white hover:bg-stone-900 transition-all cursor-pointer font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all flex items-center gap-1 cursor-pointer font-mono"
              >
                <Check size={14} /> SAVE CUSTOMER CARD
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
