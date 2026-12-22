import { useState, useMemo, useEffect, useRef } from 'react';
import { Maximize2, X } from 'lucide-react';

const PALETTE = [
  { from: "#667eea", to: "#764ba2" },
  { from: "#f093fb", to: "#f5576c" },
  { from: "#4facfe", to: "#00f2fe" },
  { from: "#43e97b", to: "#38f9d7" },
  { from: "#fa709a", to: "#fee140" },
  { from: "#a78bfa", to: "#818cf8" },
  { from: "#fb923c", to: "#f97316" },
  { from: "#34d399", to: "#059669" },
  { from: "#f472b6", to: "#ec4899" },
  { from: "#facc15", to: "#eab308" },
];

const COLORS = PALETTE.map((p) => p.from);

function readIsDark() {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

export default function PerformanceGraph({ data }) {
  const [view, setView] = useState('bar');
  const [isFocused, setIsFocused] = useState(false);
  const [isDark, setIsDark] = useState(readIsDark);
  const chartRef = useRef(null);
  const modalChartRef = useRef(null);
  const chartInstance = useRef(null);
  const modalChartInstance = useRef(null);
  const scrollRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(readIsDark()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    return data.map(c => ({
      name: c.name.replace(' Council', '').replace(' House', ''),
      score: c.impactScore || 0,
      color: c.color || COLORS[data.indexOf(c) % COLORS.length]
    })).sort((a, b) => b.score - a.score);
  }, [data]);

  const stats = useMemo(() => {
    if (chartData.length === 0) return [
      { label: "Average", value: "—", color: "#6366f1", icon: "◈" },
      { label: "Top Council", value: "—", color: "#10b981", icon: "★" },
      { label: "Peak Score", value: "—", color: "#8b5cf6", icon: "△" },
      { label: "Lowest", value: "—", color: "#ec4899", icon: "▽" },
    ];
    const vals = chartData.map(d => d.score);
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    const maxV = Math.max(...vals);
    const minV = Math.min(...vals);
    const topD = chartData.find(d => d.score === maxV);

    return [
      { label: "Average", value: `${avg}%`, color: isDark ? "#818cf8" : "#4f46e5", icon: "◈" },
      { label: "Top Council", value: (topD?.name || "—"), color: isDark ? "#34d399" : "#059669", icon: "★" },
      { label: "Peak Score", value: `${maxV}%`, color: isDark ? "#a78bfa" : "#7c3aed", icon: "△" },
      { label: "Lowest", value: `${minV}%`, color: isDark ? "#f472b6" : "#db2777", icon: "▽" },
    ];
  }, [chartData, isDark]);

  const avgValue = useMemo(() => {
    if (chartData.length === 0) return 0;
    const vals = chartData.map(d => d.score);
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }, [chartData]);

  const chartCeiling = useMemo(() => {
    const highest = chartData.reduce((max, item) => Math.max(max, item.score), 0);
    return highest >= 100 ? 100 : Math.max(5, highest * 1.12);
  }, [chartData]);

  const handleScroll = (e) => {
    const el = e.target;
    const denom = el.scrollWidth - el.clientWidth;
    const progress = denom > 0 ? (el.scrollLeft / denom) * 100 : 0;
    setScrollProgress(Number.isFinite(progress) ? progress : 0);
  };

  const getChartOptions = (height, isModal = false) => {
    const labels = chartData.map(d => d.name);
    const values = chartData.map(d => d.score);
    const count = labels.length;

    const theme = isDark ? {
      gridLine: "rgba(255,255,255,0.06)",
      textMuted: "rgba(255,255,255,0.55)",
      axisLabel: "rgba(255,255,255,0.55)",
      axisLabelFaint: "rgba(255,255,255,0.4)",
      tooltipBg: "rgba(15,17,24,0.96)",
      tooltipBorder: "rgba(255,255,255,0.12)",
      tooltipTitle: "rgba(255,255,255,0.5)",
      tooltipValue: "#ffffff",
      tooltipUnit: "rgba(255,255,255,0.5)",
      tooltipShadow: "0 12px 32px rgba(0,0,0,0.55)",
      radarStroke: "rgba(255,255,255,0.1)",
      radarConnector: "rgba(255,255,255,0.06)",
      radarFill1: "rgba(255,255,255,0.03)",
      radarFill2: "rgba(255,255,255,0.01)",
      legendLabel: "rgba(255,255,255,0.65)",
      dataLabelColor: "rgba(255,255,255,0.75)",
      donutNameColor: "rgba(255,255,255,0.55)",
      donutValueColor: "#ffffff",
      donutTotalColor: "rgba(255,255,255,0.5)"
    } : {
      gridLine: "rgba(15,23,42,0.08)",
      textMuted: "rgba(15,23,42,0.6)",
      axisLabel: "rgba(15,23,42,0.68)",
      axisLabelFaint: "rgba(15,23,42,0.5)",
      tooltipBg: "#ffffff",
      tooltipBorder: "rgba(15,23,42,0.12)",
      tooltipTitle: "rgba(15,23,42,0.55)",
      tooltipValue: "#0f172a",
      tooltipUnit: "rgba(15,23,42,0.5)",
      tooltipShadow: "0 12px 32px rgba(15,23,42,0.14)",
      radarStroke: "rgba(15,23,42,0.12)",
      radarConnector: "rgba(15,23,42,0.08)",
      radarFill1: "rgba(15,23,42,0.03)",
      radarFill2: "rgba(15,23,42,0.01)",
      legendLabel: "rgba(15,23,42,0.72)",
      dataLabelColor: "rgba(15,23,42,0.78)",
      donutNameColor: "rgba(15,23,42,0.55)",
      donutValueColor: "#0f172a",
      donutTotalColor: "rgba(15,23,42,0.5)"
    };

    const tooltipHTML = (name, val, color) => `
      <div style="background: ${theme.tooltipBg}; border: 1px solid ${theme.tooltipBorder}; border-radius: 12px; padding: 12px 16px; box-shadow: ${theme.tooltipShadow}; font-family: inherit; min-width: 130px;">
        <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: ${theme.tooltipTitle}; margin-bottom: 6px; font-weight: 700;">${name}</div>
        <div style="display:flex; align-items:center; gap:8px;">
          <div style="width:9px; height:9px; border-radius:50%; background:${color}; flex-shrink:0;"></div>
          <span style="font-size:22px; font-weight:700; color:${theme.tooltipValue}; line-height:1;">
            ${val}<span style="font-size:12px; color:${theme.tooltipUnit}; margin-left:2px;">%</span>
          </span>
        </div>
      </div>
    `;

    let opts = {
      series: view === 'donut' ? values : [{ name: 'Performance', data: values }],
      chart: {
        type: view === 'donut' ? 'donut' : view === 'radar' ? 'radar' : view,
        height,
        width: isModal ? "100%" : (view === 'bar' && count > 8 ? count * 80 : "100%"),
        background: "transparent",
        toolbar: { show: false },
        foreColor: theme.textMuted,
        fontFamily: "inherit",
        animations: { enabled: true, easing: "easeinout", speed: 500 },
      },
      colors: COLORS,
      grid: {
        borderColor: theme.gridLine,
        strokeDashArray: 4,
        yaxis: { lines: { show: view !== "radar" && view !== "donut" } },
      },
      tooltip: {
        theme: false,
        custom: ({ series, seriesIndex, dataPointIndex, w }) => {
          const val = view === 'donut' ? series[seriesIndex] : series[seriesIndex][dataPointIndex];
          const name = view === 'donut' ? w.globals.labels[seriesIndex] : (w.globals.labels?.[dataPointIndex] ?? labels[dataPointIndex] ?? "");
          const color = COLORS[(view === 'donut' ? seriesIndex : dataPointIndex) % COLORS.length];
          return tooltipHTML(name, val, color);
        }
      },
      xaxis: {
        categories: labels,
        labels: {
          rotate: count > 6 ? -35 : 0,
          rotateAlways: count > 6,
          style: { colors: labels.map(() => theme.axisLabel), fontSize: "11px" }
        },
        axisBorder: { show: false },
        axisTicks: { show: false }
      },
      yaxis: {
        min: 0,
        max: chartCeiling,
        tickAmount: 4,
        labels: {
          style: { colors: [theme.axisLabelFaint], fontSize: "11px" },
          formatter: (v) => `${v}%`
        }
      },
      dataLabels: { enabled: false },
      legend: {
        show: view === "donut" || view === "radar",
        position: "bottom",
        labels: { colors: theme.legendLabel },
        fontSize: "11px"
      }
    };

    if (view === "bar") {
      opts.plotOptions = {
        bar: { borderRadius: 7, borderRadiusApplication: "end", columnWidth: "50%", distributed: true, dataLabels: { position: "top" } }
      };
      opts.dataLabels = {
        enabled: true,
        formatter: (v) => `${v}%`,
        offsetY: -22,
        style: { fontSize: "10px", fontWeight: "600", colors: [theme.dataLabelColor] }
      };
    }

    if (view === "donut") {
      opts.labels = labels;
      opts.plotOptions = {
        pie: {
          donut: {
            size: "62%",
            labels: {
              show: true,
              name: { show: true, fontSize: "11px", color: theme.donutNameColor, offsetY: -6 },
              value: { show: true, fontSize: "24px", fontWeight: "700", color: theme.donutValueColor, offsetY: 4, formatter: (v) => `${Math.round(v)}%` },
              total: { show: true, label: "Average", color: theme.donutTotalColor, fontSize: "11px", formatter: () => `${avgValue}%` }
            }
          }
        }
      };
    }

    if (view === "radar") {
      opts.plotOptions = {
        radar: {
          polygons: {
            strokeColors: theme.radarStroke,
            connectorColors: theme.radarConnector,
            fill: { colors: [theme.radarFill1, theme.radarFill2] }
          }
        }
      };
    }

    return opts;
  };

  useEffect(() => {
    if (!window.ApexCharts || !chartRef.current || chartData.length === 0) return;
    if (chartInstance.current) chartInstance.current.destroy();
    chartInstance.current = new window.ApexCharts(chartRef.current, getChartOptions(340));
    chartInstance.current.render();
    return () => { if (chartInstance.current) chartInstance.current.destroy(); };
  }, [chartData, view, avgValue, chartCeiling, isDark]);

  useEffect(() => {
    if (!isFocused || !window.ApexCharts || !modalChartRef.current || chartData.length === 0) return;
    if (modalChartInstance.current) modalChartInstance.current.destroy();
    modalChartInstance.current = new window.ApexCharts(modalChartRef.current, getChartOptions(500, true));
    modalChartInstance.current.render();
    return () => { if (modalChartInstance.current) modalChartInstance.current.destroy(); };
  }, [isFocused, view, avgValue, chartCeiling, isDark]);

  if (chartData.length === 0) {
    return (
      <div className="bg-card text-foreground p-6 sm:p-8 rounded-3xl border border-border shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-6 w-48 bg-muted rounded-lg animate-pulse" />
          <div className="h-4 w-24 bg-muted rounded-full animate-pulse" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[1,2,3,4].map(i => <div key={i} className="h-16 bg-muted rounded-2xl animate-pulse" />)}
        </div>
        <div className="h-64 bg-muted/60 rounded-2xl animate-pulse flex items-center justify-center">
          <p className="text-muted-foreground text-sm">Loading council data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card text-foreground p-6 sm:p-8 rounded-3xl border border-border space-y-6 overflow-hidden relative shadow-sm">
      <div className="relative z-10 space-y-6 text-left">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Performance Insights</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">Compare real council scores on an adaptive 0–{Math.ceil(chartCeiling)} axis; each label remains out of 100.</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] bg-muted px-3 py-1.5 rounded-full border border-border flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Sync
          </div>
        </div>

        <div className="bg-muted/50 border border-border rounded-2xl px-4 py-3.5 flex items-center gap-3">
          <div className="flex-1 text-sm">
            <span className="font-semibold">{stats[1].value}</span> is currently leading with a performance score of <span className="font-semibold">{stats[2].value}</span>.
          </div>
        </div>

        <div className="bg-background/70 border border-border rounded-2xl p-4 sm:p-6 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="bg-muted p-1 rounded-xl flex gap-1 border border-border">
              <TabBtn id="bar" label="BAR" active={view} set={setView} icon="▦" />
              <TabBtn id="area" label="AREA" active={view} set={setView} icon="⌇" />
              <TabBtn id="radar" label="RADAR" active={view} set={setView} icon="◎" />
              <TabBtn id="donut" label="DONUT" active={view} set={setView} icon="◉" />
            </div>
            <button
              onClick={() => setIsFocused(true)}
              className="bg-muted p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground transition-colors hover:bg-muted/80 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider px-3"
            >
              <Maximize2 size={12} /> Focus
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 border-y border-border py-5 gap-y-5">
            {stats.map((s, i) => (
              <div key={i} className="flex flex-col items-center justify-center text-center px-3 md:border-r last:border-r-0 border-border">
                <div className="flex items-center gap-1.5 mb-1 justify-center">
                  <span style={{ color: s.color }} className="text-xs">{s.icon}</span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{s.label}</span>
                </div>
                <div className="text-xl md:text-2xl font-bold truncate w-full">{s.value}</div>
              </div>
            ))}
          </div>

          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="w-full relative overflow-x-auto scrollbar-hide py-2"
            style={{ scrollBehavior: 'smooth' }}
          >
            <div ref={chartRef} />
          </div>

          {view === 'bar' && chartData.length > 8 && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <div className="w-full h-1 bg-muted rounded-full relative overflow-hidden">
                <div
                  className="absolute top-0 h-full bg-foreground/25 rounded-full transition-all duration-300"
                  style={{ width: '33%', left: `${scrollProgress * 0.66}%` }}
                />
              </div>
              <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.25em] flex items-center gap-2">
                <span>←</span> Scroll to explore <span>→</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Focus Modal */}
      {isFocused && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setIsFocused(false)} />
          <div className="relative z-10 w-full max-w-5xl bg-card text-foreground border border-border rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Focus View</h2>
                <p className="text-xs sm:text-sm text-muted-foreground">Detailed performance analytics across all councils</p>
              </div>
              <button
                onClick={() => setIsFocused(false)}
                className="p-2.5 bg-muted rounded-xl hover:bg-muted/80 transition-colors border border-border"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <div ref={modalChartRef} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TabBtn({ id, label, active, set, icon }) {
  const isActive = active === id;
  return (
    <button
      onClick={() => set(id)}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-200 whitespace-nowrap ${
        isActive
          ? 'bg-background text-foreground shadow-sm'
          : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      <span className="text-xs">{icon}</span> {label}
    </button>
  );
}
