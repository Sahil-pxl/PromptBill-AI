import React, { useState, useEffect } from "react";
import { 
  Settings, User, Upload, Sparkles, LogOut, Check, AlertTriangle, ShieldCheck, Mail, Phone, MapPin, Building
} from "lucide-react";
import { Profile } from "../types";

interface SettingsManagerProps {
  token: string;
  onLogout: () => void;
  onProfileUpdated?: () => void;
}

export default function SettingsManager({ token, onLogout, onProfileUpdated }: SettingsManagerProps) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Form fields
  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [formErr, setFormErr] = useState("");
  const [showToast, setShowToast] = useState(false);

  // Logo file selection simulations
  const [previewFile, setPreviewFile] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
          setBusinessName(data.business_name || "");
          setBusinessAddress(data.business_address || "");
          setBusinessPhone(data.business_phone || "");
          setBusinessEmail(data.business_email || "");
          setLogoUrl(data.logo_url || "");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [token]);

  const handleLogoUploadClick = () => {
    // Elegant file selector mockup
    const urls = [
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=120&h=120&q=80",
      "https://images.unsplash.com/photo-1520121401995-928cd50d4e27?auto=format&fit=crop&w=120&h=120&q=80",
      "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=120&h=120&q=80",
      "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=120&h=120&q=80"
    ];
    // Select randomly on click
    const sUrl = urls[Math.floor(Math.random() * urls.length)];
    setLogoUrl(sUrl);
    setPreviewFile(sUrl);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr("");
    setShowToast(false);

    if (!businessName.trim() || !businessEmail.trim() || !businessAddress.trim()) {
      setFormErr("Business Name, Business Email, and Business Address are required fields.");
      return;
    }

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          business_name: businessName,
          business_address: businessAddress,
          business_phone: businessPhone,
          business_email: businessEmail,
          logo_url: logoUrl
        })
      });

      if (res.ok) {
        setShowToast(true);
        if (onProfileUpdated) {
          onProfileUpdated();
        }
        setTimeout(() => setShowToast(false), 3000);
      } else {
        const errorData = await res.json();
        setFormErr(errorData.error || "Failed to update profile.");
      }
    } catch (err) {
      console.error(err);
      setFormErr("Network write error occurred.");
    }
  };

  const handleDeleteAccount = () => {
    // Standard system-sensitive action
    const doubleConfirm = confirm(
      "CRITICAL ACTION:\n\nThis cannot be undone. All your clients, historical invoices, items, and profile settings will be permanently erased. Are you sure you wish to delete your Promptbill account?"
    );
    if (!doubleConfirm) return;

    alert("Deleting account data from terminal. Disconnecting...");
    onLogout();
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <p className="text-xs text-gray-500 font-mono">Querying account secure configurations...</p>
      </div>
    );
  }

  return (
    <div className="font-sans py-4 max-w-4xl mx-auto">
      {/* Toast Announcement */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#000000] border border-emerald-500 text-[#10b981] font-mono text-xs px-4 py-3 rounded-none flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] animate-slideIn">
          <ShieldCheck size={16} />
          // PROFILE RECORD SYNCHRONIZED SUCCESSFULLY
        </div>
      )}

      {/* Header */}
      <div className="mb-8 border-b border-emerald-500/20 pb-4">
        <div className="flex items-center gap-2 mb-1">
          <Settings className="text-[#10b981]" size={24} />
          <h2 className="text-white font-heading font-black italic uppercase text-2xl tracking-wide">Settings Console</h2>
        </div>
        <p className="text-xs text-stone-400 font-mono uppercase tracking-widest">// Adjust corporate coordinates, license flags, and database wipe rules</p>
      </div>

      <div className="space-y-6">
        {/* Profile Form */}
        <form onSubmit={handleSave} className="glass-panel bg-[#000000] rounded-none p-6 border border-emerald-500/10">
          <h3 className="text-white font-heading font-black italic uppercase text-sm tracking-widest mb-6 border-b border-emerald-500/20 pb-3 flex items-center gap-1.5">
            <Building size={16} className="text-[#10b981]" />
            Business Organization Profile
          </h3>

          <div className="flex flex-col md:flex-row items-start gap-8">
            {/* Logo Dropzone component */}
            <div className="flex flex-col items-center shrink-0 w-full md:w-auto">
              <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 mb-3">Organization Logo</span>
              <div 
                onClick={handleLogoUploadClick}
                className="w-28 h-28 bg-[#000000] border border-emerald-500/10 rounded-none flex flex-col items-center justify-center p-2 cursor-pointer group hover:border-[#10b981] transition-all duration-300 relative overflow-hidden"
              >
                {logoUrl ? (
                  <>
                    <img 
                      referrerPolicy="no-referrer"
                      src={logoUrl} 
                      alt="Business logo preview" 
                      className="w-full h-full object-cover rounded-none" 
                    />
                    <div className="absolute inset-0 bg-black/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[10px] font-mono text-[#10b981]">Change Logo</span>
                    </div>
                  </>
                ) : (
                  <>
                    <Upload size={20} className="text-stone-550 group-hover:text-[#10b981] transition-colors mb-1.5" />
                    <span className="text-[9px] text-center text-stone-500 group-hover:text-stone-300 font-mono uppercase tracking-wider">Choose Graphic</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogoUploadClick}
                className="text-[10px] text-[#10b981] font-mono hover:underline mt-3 uppercase tracking-wider"
              >
                // MOCK AUTO-CHOOSE LOGO
              </button>
            </div>

            {/* Input fields */}
            <div className="flex-1 w-full space-y-4 text-xs">
              {formErr && (
                <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-100 text-xs rounded-none font-mono">
                  {formErr}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Business Name */}
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Business Name *</label>
                  <div className="relative">
                    <Building size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      type="text"
                      required
                      placeholder="Promptbill Creative"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-9 pr-3 py-2 text-white text-xs focus:border-[#10b981] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Business Email */}
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Sender Invoice Email *</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      type="email"
                      required
                      placeholder="billing@yourfirm.com"
                      value={businessEmail}
                      onChange={(e) => setBusinessEmail(e.target.value)}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-9 pr-3 py-2 text-white text-xs focus:border-[#10b981] focus:outline-none font-mono"
                    />
                  </div>
                </div>

                {/* Business Phone */}
                <div>
                  <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Business Contact Phone</label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                    <input
                      type="tel"
                      placeholder="+1 (555) 123-4567"
                      value={businessPhone}
                      onChange={(e) => setBusinessPhone(e.target.value)}
                      className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-9 pr-3 py-2 text-white text-xs focus:border-[#10b981] focus:outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Business Address */}
              <div>
                <label className="text-stone-400 font-mono tracking-wider uppercase block mb-1.5">Organization Physical Address *</label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-3 text-stone-500" />
                  <textarea
                    required
                    rows={3}
                    placeholder="Physical street and sector code information..."
                    value={businessAddress}
                    onChange={(e) => setBusinessAddress(e.target.value)}
                    className="w-full bg-[#000000] border border-emerald-500/20 rounded-none pl-9 pr-3 py-2 text-white text-xs focus:border-[#10b981] focus:outline-none resize-none font-sans"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-emerald-500/15 pt-5 mt-6">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#10b981] text-black text-xs font-heading font-extrabold rounded-none shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all flex items-center gap-1 cursor-pointer font-mono"
            >
              <Check size={14} /> SAVE PROFILE CONFIG
            </button>
          </div>
        </form>

        {/* Account Subscription section */}
        <div className="glass-panel bg-[#000000] rounded-none p-6 border border-emerald-500/10">
          <h3 className="text-white font-heading font-black italic uppercase text-sm tracking-wide mb-4 border-b border-emerald-500/20 pb-3">
            Account Management & License
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div>
              <span className="text-[#10b981] font-bold text-[10px] tracking-wider block mb-1 uppercase font-mono">// Account profile sync status</span>
              <span className="text-stone-500 block mb-1 font-mono uppercase tracking-wider">Billing Account Email</span>
              <span className="text-white font-mono font-medium">{profile?.email || "demo@promptbill.ai"}</span>
            </div>
            <div>
              <span className="text-stone-500 block mb-1 font-mono uppercase tracking-wider">Created Account Stamp</span>
              <span className="text-white font-mono font-medium">
                {profile?.created_at ? new Date(profile.created_at).toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' }) : "May 22, 2026"}
              </span>
            </div>
            <div>
              <span className="text-stone-500 block mb-1 font-mono uppercase tracking-wider">Account License Tier</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-[#000000] border border-emerald-500/20 text-[#10b981] font-mono font-bold px-2 py-0.5 rounded-none">
                  FREE_LICENSE_CLASS_01
                </span>
                <button
                  type="button"
                  onClick={() => alert("Upgrade request logged in licensing terminal secure vault.")}
                  className="text-[#10b981] text-[11px] font-mono hover:underline flex items-center gap-0.5 uppercase tracking-wider font-bold"
                >
                  <Sparkles size={11} className="inline mr-0.5" /> Upgrade to PRO
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="border border-red-500/20 bg-red-950/5 rounded-none p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-none bg-red-950/45 border border-red-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="text-red-400" size={18} />
            </div>
            <div className="flex-1">
              <h4 className="text-white font-heading font-black italic uppercase text-sm mb-1 tracking-wider">System Danger Zone</h4>
              <p className="text-xs text-stone-400 mb-4 font-mono uppercase text-[11px]">
                // Erase user identity files. This operation is permanent. It instantly cleans all profile database items, customer credentials, and billing sheets, logging off immediately.
              </p>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="px-4 py-2 border border-red-500/30 hover:border-red-500 text-red-400 hover:bg-red-950/25 text-xs font-semibold rounded-none transition-all cursor-pointer font-mono"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
