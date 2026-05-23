import React from "react";

export default function Marquee() {
  const brands = [
    { name: "Vapor Design", symbol: "✦ VAPOR" },
    { name: "Grid Sector", symbol: "▣ GRID_SEC" },
    { name: "Phantom Lab", symbol: "▲ PHNTM" },
    { name: "Aether Edge", symbol: "◆ AETHER" },
    { name: "Satori Global", symbol: "◉ SATORI" },
    { name: "Vector Nine", symbol: "▼ VECT_9" },
    { name: "Cyber Shell", symbol: "⬢ CYBERSHL" },
    { name: "Zenith Studio", symbol: "◈ ZENITH" }
  ];

  // Duplicate list to achieve seamless infinite looping
  const duplicatedBrands = [...brands, ...brands, ...brands];

  return (
    <section className="py-12 bg-black border-y border-emerald-500/10 relative overflow-hidden w-full">
      <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-black to-transparent z-10 pointer-events-none"></div>
      <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black to-transparent z-10 pointer-events-none"></div>

      <p className="text-stone-500 font-mono uppercase text-[9px] tracking-[0.4em] text-center mb-8">
        // INTEGRATED SECTOR ALLIES & CONSORTIUMS
      </p>

      {/* Looping Marquee container */}
      <div className="flex w-full overflow-hidden">
        <div className="flex gap-16 animate-marquee whitespace-nowrap min-w-full">
          {duplicatedBrands.map((brand, index) => (
            <div 
              key={index} 
              className="flex items-center gap-3 cursor-pointer transition-all duration-350 filter grayscale hover:grayscale-0 opacity-40 hover:opacity-100 group"
            >
              <span className="font-mono text-xs font-black text-stone-400 group-hover:text-[#10b981] transition-colors">
                {brand.symbol}
              </span>
              <span className="font-heading font-black italic uppercase tracking-wider text-white text-xs">
                [{brand.name}]
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Inlining the keyframes directly in style tag since Tailwind V4 handles custom animations cleanly via standard CSS inline declarations */}
      <style>{`
        @keyframes marquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-33.3333%);
          }
        }
        .animate-marquee {
          animation: marquee 35s linear infinite;
        }
      `}</style>
    </section>
  );
}
