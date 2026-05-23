import React, { useState, useRef, useEffect } from "react";
import { TrendingUp, FileText, BarChart3, AlertCircle } from "lucide-react";
import { Invoice } from "../types";

interface RevenueChartProps {
  invoices: Invoice[];
}

interface ChartPoint {
  label: string;
  paidAmount: number;
  unpaidAmount: number;
  paidCount: number;
  unpaidCount: number;
}

export default function RevenueChart({ invoices }: RevenueChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 280 });
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Update sizes responsively
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width } = entry.contentRect;
        setDimensions({
          width: Math.max(width, 300),
          height: 280
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Process invoices into months: Jan - Jun (or relevant dates)
  const getProcessedData = (): ChartPoint[] => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const currentYear = new Date().getFullYear();
    
    // Create map of last 6 months (up to current month)
    const dataMap: { [key: string]: { paid: number; unpaid: number; paidCount: number; unpaidCount: number } } = {};
    const monthsToShow: string[] = [];
    
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const mLabel = `${months[d.getMonth()]} ${d.getFullYear() % 100}`;
      monthsToShow.push(mLabel);
      dataMap[mLabel] = { paid: 0, unpaid: 0, paidCount: 0, unpaidCount: 0 };
    }

    invoices.forEach(inv => {
      if (!inv.issue_date) return;
      const invDate = new Date(inv.issue_date);
      const mLabel = `${months[invDate.getMonth()]} ${invDate.getFullYear() % 100}`;
      
      if (dataMap[mLabel]) {
        const amt = Number(inv.total) || 0;
        if (inv.status === "paid") {
          dataMap[mLabel].paid += amt;
          dataMap[mLabel].paidCount += 1;
        } else if (inv.status === "unpaid") {
          dataMap[mLabel].unpaid += amt;
          dataMap[mLabel].unpaidCount += 1;
        }
      }
    });

    return monthsToShow.map(m => ({
      label: m,
      paidAmount: dataMap[m].paid,
      unpaidAmount: dataMap[m].unpaid,
      paidCount: dataMap[m].paidCount,
      unpaidCount: dataMap[m].unpaidCount,
    }));
  };

  const chartPoints = getProcessedData();
  const hasData = invoices.some(i => i.status === "paid" || i.status === "unpaid");

  // If no data exists, show empty state
  if (!hasData) {
    return (
      <div className="glass-panel p-6 md:p-8 bg-[#000000] border border-emerald-500/20 flex flex-col justify-center items-center h-[380px] text-center relative overflow-hidden group rounded-none">
        <div className="w-16 h-16 border border-emerald-500/20 flex items-center justify-center bg-black mb-4 animate-pulse rounded-none">
          <BarChart3 className="text-[#10b981]" size={28} />
        </div>
        <h4 className="text-white font-heading font-black italic uppercase text-lg mb-1">Paid Invoices Over Time</h4>
        <p className="text-stone-400 text-sm max-w-xs mb-4 italic">No paid invoices yet. Generate or record payments to visualize analytics.</p>
      </div>
    );
  }

  // Calculate SVG Coordinates
  const margin = { top: 50, right: 40, bottom: 40, left: 60 };
  const chartWidth = dimensions.width - margin.left - margin.right;
  const chartHeight = dimensions.height - margin.top - margin.bottom;

  // Find max value to scale Y axis
  const maxVal = Math.max(
    ...chartPoints.flatMap(p => [p.paidAmount, p.unpaidAmount]),
    1000 // default minimum scale upper bound
  );
  const roundedMaxVal = Math.ceil(maxVal / 500) * 500;

  const pointsCount = chartPoints.length;
  const xStep = chartWidth / (pointsCount - 1);

  // Helper to convert data values to SVG relative coordinates
  const getX = (index: number) => margin.left + index * xStep;
  const getY = (value: number) => {
    const scale = value / roundedMaxVal;
    return margin.top + chartHeight - scale * chartHeight;
  };

  // Build SVG Path strings for lines
  let paidPath = "";
  let unpaidPath = "";

  chartPoints.forEach((p, idx) => {
    const px = getX(idx);
    const pyPaid = getY(p.paidAmount);
    const pyUnpaid = getY(p.unpaidAmount);

    if (idx === 0) {
      paidPath = `M ${px} ${pyPaid}`;
      unpaidPath = `M ${px} ${pyUnpaid}`;
    } else {
      // Bezier curve calculations for organic looking waves
      const prevX = getX(idx - 1);
      const cpX1 = prevX + xStep / 2;
      const cpX2 = px - xStep / 2;
      const prevPyPaid = getY(chartPoints[idx - 1].paidAmount);
      const prevPyUnpaid = getY(chartPoints[idx - 1].unpaidAmount);

      paidPath += ` C ${cpX1} ${prevPyPaid}, ${cpX2} ${pyPaid}, ${px} ${pyPaid}`;
      unpaidPath += ` C ${cpX1} ${prevPyUnpaid}, ${cpX2} ${pyUnpaid}, ${px} ${pyUnpaid}`;
    }
  });

  // Handle MouseMove index tracking
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!containerRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left - margin.left;
    
    // Project mouse onto step index
    let activeIdx = Math.round(mouseX / xStep);
    if (activeIdx < 0) activeIdx = 0;
    if (activeIdx >= pointsCount) activeIdx = pointsCount - 1;

    setHoverIndex(activeIdx);
    
    // Set Tooltip location
    const px = getX(activeIdx);
    const pyP = getY(chartPoints[activeIdx].paidAmount);
    const pyU = getY(chartPoints[activeIdx].unpaidAmount);
    const midY = (pyP + pyU) / 2;
    
    setTooltipPos({
      x: px,
      y: Math.min(midY, rect.height - 130)
    });
  };

  return (
    <div 
      className="glass-panel p-6 bg-[#000000] border border-emerald-500/20 relative overflow-hidden group rounded-none" 
      ref={containerRef}
    >
      {/* Title & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse"></div>
            <h3 className="text-white font-heading font-black italic uppercase text-lg tracking-wide">Paid Invoices Over Time</h3>
          </div>
          <p className="text-stone-400 text-xs font-sans">Dual-data analysis detailing settled vs outstanding accounts.</p>
        </div>

        {/* Custom Legend */}
        <div className="flex items-center gap-4 text-xs font-bold font-mono text-stone-400 uppercase tracking-widest">
          <div className="flex items-center gap-1.5 cursor-pointer">
            <span className="w-3 h-3 bg-[#10b981] shadow-[0_0_8px_#10b981] rounded-none"></span>
            <span>Paid Revenue</span>
          </div>
          <div className="flex items-center gap-1.5 cursor-pointer">
            <span className="w-3 h-3 bg-dashed border border-red-500 rounded-none bg-red-500/10"></span>
            <span>Unpaid Pending</span>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <svg 
        width="100%" 
        height={dimensions.height} 
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIndex(null)}
        className="overflow-visible select-none cursor-crosshair"
      >
        <defs>
          {/* Neon line glow filter */}
          <filter id="neon-glow-emerald" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <feDropShadow id="soft-shadow-red" dx="0" dy="2" stdDeviation="4" floodColor="#EF4444" floodOpacity="0.4" />
        </defs>

        {/* Y-Axis Gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((scale, i) => {
          const y = margin.top + scale * chartHeight;
          const val = roundedMaxVal * (1 - scale);
          return (
            <g key={i} className="opacity-40">
              <line 
                x1={margin.left} 
                y1={y} 
                x2={dimensions.width - margin.right} 
                y2={y} 
                className="stroke-neutral-800/60" 
                strokeWidth={1}
                strokeDasharray="4 4" 
              />
              <text 
                x={margin.left - 12} 
                y={y + 4} 
                textAnchor="end" 
                className="fill-gray-500 font-mono text-[9px]"
              >
                ₹{val.toLocaleString()}
              </text>
            </g>
          );
        })}

        {/* X-Axis labels */}
        {chartPoints.map((p, idx) => {
          const x = getX(idx);
          return (
            <text 
              key={idx}
              x={x} 
              y={dimensions.height - margin.bottom + 20} 
              textAnchor="middle" 
              className="fill-gray-400 font-sans text-[10px]"
            >
              {p.label}
            </text>
          );
        })}

        {/* Vertical pointer trigger tracking */}
        {hoverIndex !== null && (
          <line 
            x1={getX(hoverIndex)} 
            y1={margin.top} 
            x2={getX(hoverIndex)} 
            y2={margin.top + chartHeight} 
            className="stroke-emerald-500/20" 
            strokeWidth={1.5}
            strokeDasharray="2 2"
          />
        )}

        {/* Unpaid Pending - Dashed Red Area Line */}
        <path 
          d={unpaidPath} 
          fill="none" 
          stroke="#EF4444" 
          strokeWidth={3} 
          strokeDasharray="6 3"
          className="opacity-75"
          filter="url(#soft-shadow-red)"
        />

        {/* Paid Revenue - Emerald Solid Line */}
        <path 
          d={paidPath} 
          fill="none" 
          stroke="#10b981" 
          strokeWidth={3} 
          filter="url(#neon-glow-emerald)" 
        />

        {/* Active Hover Nodes on lines */}
        {chartPoints.map((p, idx) => {
          const px = getX(idx);
          const pyPaid = getY(p.paidAmount);
          const pyUnpaid = getY(p.unpaidAmount);
          const isCurrent = hoverIndex === idx;

          return (
            <g key={idx}>
              {/* Paid Dot */}
              <circle 
                cx={px} 
                cy={pyPaid} 
                r={isCurrent ? 6 : 4} 
                fill="#10b981" 
                className="stroke-black/80 transition-all duration-200"
                strokeWidth={isCurrent ? 2.5 : 1.5}
              />
              {/* Unpaid Dot */}
              <circle 
                cx={px} 
                cy={pyUnpaid} 
                r={isCurrent ? 6 : 4} 
                fill="#EF4444" 
                className="stroke-black/80 transition-all duration-200"
                strokeWidth={isCurrent ? 2.5 : 1.5}
              />
            </g>
          );
        })}
      </svg>

      {/* Floating Glassmorphic Tooltip */}
      {hoverIndex !== null && (
        <div 
          className="absolute z-20 transition-all duration-150 ease-out bg-[#000000]/95 pointer-events-none border border-emerald-500/20 text-left font-sans text-xs rounded-none p-4"
          style={{ 
            left: `${tooltipPos.x + 12}px`, 
            top: `${tooltipPos.y - 40}px`,
            transform: tooltipPos.x + 224 > dimensions.width ? "translateX(-110%)" : "none"
          }}
        >
          {/* Header */}
          <div className="font-heading font-black italic uppercase text-gray-200 text-xs border-b border-emerald-500/10 pb-2 mb-3 flex items-center justify-between tracking-wide">
            <span>{chartPoints[hoverIndex].label}</span>
            <span className="text-[9px] font-mono text-[#10b981] uppercase tracking-widest">// Record Stats</span>
          </div>

          {/* Paid Row */}
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[#10b981] font-semibold flex items-center gap-1.5 uppercase font-mono tracking-wider text-[10px]">
              <span className="w-1.5 h-1.5 rounded-none bg-[#10b981]"></span>
              Paid Revenue
            </span>
            <span className="font-mono text-[#10b981] font-bold text-[11px]">
              ₹{chartPoints[hoverIndex].paidAmount.toFixed(2)}
            </span>
          </div>
          <div className="text-[9px] text-stone-500 font-mono mb-2.5 pl-3">
            {chartPoints[hoverIndex].paidCount} INVOICES
          </div>

          {/* Unpaid Row */}
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-red-400 font-semibold flex items-center gap-1.5 uppercase font-mono tracking-wider text-[10px]">
              <span className="w-1.5 h-1.5 rounded-none bg-red-400"></span>
              Unpaid Pending
            </span>
            <span className="font-mono text-red-500 font-bold text-[11px]">
              ₹{chartPoints[hoverIndex].unpaidAmount.toFixed(2)}
            </span>
          </div>
          <div className="text-[9px] text-stone-500 font-mono pl-3">
            {chartPoints[hoverIndex].unpaidCount} INVOICES
          </div>
        </div>
      )}
    </div>
  );
}
