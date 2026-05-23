import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Menu, X, Sun, Moon } from "lucide-react";

interface NavbarProps {
  onNavigate: (view: "landing" | "login" | "signup") => void;
  isAuthenticated: boolean;
  onLogout: () => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

export default function Navbar({ onNavigate, isAuthenticated, onLogout, theme, onToggleTheme }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => setIsOpen(!isOpen);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#000000] border-b border-emerald-500/20 px-6 md:px-10 py-6 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          className="flex items-center gap-3 cursor-pointer group select-none"
          onClick={() => onNavigate("landing")}
        >
          <div className="w-5 h-5 bg-[#10b981] rounded-full animate-pulse shadow-[0_0_12px_#10b981]"></div>
          <span className="font-heading font-black italic text-xl tracking-tighter uppercase text-white">
            PROMPTBILL<span className="text-[#10b981]">.AI</span>
          </span>
        </div>

        {/* Desktop Links (Right-aligned) */}
        <nav className="hidden lg:flex items-center gap-10 font-sans text-[11px] uppercase tracking-[0.3em] font-semibold">
          <a href="#features" className="text-gray-400 hover:text-[#10b981] transition-colors duration-200">Features</a>
          <a href="#integration" className="text-gray-400 hover:text-[#10b981] transition-colors duration-200">Productivity</a>
          <a href="#billing" className="text-gray-400 hover:text-[#10b981] transition-colors duration-200">Revenue</a>
          
          {/* Theme Switcher Button */}
          <button
            onClick={onToggleTheme}
            className="p-1.5 border border-emerald-500/20 hover:border-emerald-500/60 rounded-none text-[#10b981] hover:bg-emerald-950/10 transition-all cursor-pointer flex items-center justify-center shrink-0"
            title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          <div className="h-4 w-px bg-white/10"></div>

          {isAuthenticated ? (
            <>
              <button 
                onClick={() => onNavigate("login")} 
                className="px-6 py-2.5 border border-[#10b981]/40 hover:border-[#10b981] text-[#10b981] uppercase tracking-widest text-[10px] rounded-none hover:bg-[#10b981]/5 active:scale-95 transition-all"
              >
                Enter Terminal
              </button>
              <button 
                onClick={onLogout} 
                className="text-gray-400 hover:text-red-500 uppercase tracking-widest text-[10px] transition-colors"
              >
                Disconnect
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={() => onNavigate("login")} 
                className="text-white/85 hover:text-[#10b981] uppercase tracking-widest text-[10px] cursor-pointer active:scale-95 transition-all"
              >
                Login
              </button>
              <button 
                onClick={() => onNavigate("signup")} 
                className="px-6 py-2.5 bg-white text-black font-bold uppercase tracking-wider text-[10px] rounded-none hover:bg-[#10b981] hover:text-black hover:-translate-y-0.5 active:scale-95 active:translate-y-0 transition-all"
              >
                Sign Up
              </button>
            </>
          )}
        </nav>

        {/* Mobile Hamburger Trigger */}
        <button 
          onClick={toggleMenu} 
          className="lg:hidden text-[#10b981] p-1 cursor-pointer hover:bg-white/5 rounded-none transition-all"
          aria-label="Toggle navigation menu"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            transition={{ ease: "easeInOut", duration: 0.25 }}
            className="fixed inset-0 top-[77px] z-40 w-full h-[calc(100vh-77px)] bg-[#000000]/98 backdrop-blur-xl border-l border-emerald-500/20 flex flex-col px-8 py-12"
          >
            <nav className="flex flex-col gap-6 font-sans text-center items-center font-semibold uppercase tracking-[0.2em] text-sm">
              <a 
                href="#features" 
                onClick={() => setIsOpen(false)}
                className="text-gray-300 hover:text-[#10b981] py-3 w-full border-b border-emerald-500/10"
              >
                Features
              </a>
              <a 
                href="#integration" 
                onClick={() => setIsOpen(false)}
                className="text-gray-300 hover:text-[#10b981] py-3 w-full border-b border-emerald-500/10"
              >
                Productivity
              </a>
              <a 
                href="#billing" 
                onClick={() => setIsOpen(false)}
                className="text-gray-300 hover:text-[#10b981] py-3 w-full border-b border-emerald-500/10"
              >
                Revenue
              </a>

              <div className="w-16 h-px bg-emerald-500/20 my-4"></div>

              {/* Mobile Theme Switcher */}
              <button
                onClick={onToggleTheme}
                className="w-full max-w-xs py-2.5 border border-emerald-500/20 hover:border-[#10b981] text-[#10b981] text-xs font-bold uppercase tracking-widest bg-emerald-950/5 flex items-center justify-center gap-2 cursor-pointer"
              >
                {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
                <span>{theme === "dark" ? "Light Theme" : "Dark Theme"}</span>
              </button>

              <div className="w-16 h-px bg-emerald-500/20 my-2"></div>

              {isAuthenticated ? (
                <div className="flex flex-col gap-4 w-full max-w-xs">
                  <button 
                    onClick={() => { setIsOpen(false); onNavigate("login"); }} 
                    className="w-full py-3 border border-[#10b981]/40 hover:border-[#10b981] text-[#10b981] text-xs font-bold uppercase tracking-widest rounded-none bg-white/5 active:scale-95 transition-all"
                  >
                    Enter App Terminal
                  </button>
                  <button 
                    onClick={() => { setIsOpen(false); onLogout(); }} 
                    className="w-full py-3 text-red-500 text-[10px] uppercase font-bold tracking-widest hover:underline"
                  >
                    Disconnect Account
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-4 w-full max-w-xs">
                  <button 
                    onClick={() => { setIsOpen(false); onNavigate("login"); }} 
                    className="w-full py-3 border border-white/10 text-white rounded-none hover:text-[#10b981] hover:border-[#10b981]/40 active:scale-95 transition-all text-xs uppercase font-bold tracking-widest"
                  >
                    Login
                  </button>
                  <button 
                    onClick={() => { setIsOpen(false); onNavigate("signup"); }} 
                    className="w-full py-3 bg-white hover:bg-[#10b981] text-black font-bold rounded-none active:scale-95 transition-all text-xs uppercase tracking-widest"
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
