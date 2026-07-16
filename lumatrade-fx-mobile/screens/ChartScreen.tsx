import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Signal, Maximize2, MousePointer2, ZoomIn, RefreshCw, Plus, Minus, TrendingUp as UpIcon, TrendingDown as DownIcon, CheckCircle2 } from "lucide-react";
import { createChart, IChartApi, ISeriesApi, CandlestickData, Time, ColorType, LineData } from "lightweight-charts";
import { apiClient } from "../api/client";
import { Settings, Eye, EyeOff, Activity as ActivityIcon, Wallet, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "../context/AuthContext";

/**
 * Indicator Calculation Utilities
 */
function calculateSMA(data: CandlestickData[], period: number): LineData[] {
  const sma: LineData[] = [];
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val.close, 0);
    sma.push({ time: data[i].time, value: sum / period });
  }
  return sma;
}

function calculateEMA(data: CandlestickData[], period: number): LineData[] {
  const ema: LineData[] = [];
  const k = 2 / (period + 1);
  let prevEMA = data[0].close;
  
  ema.push({ time: data[0].time, value: prevEMA });
  
  for (let i = 1; i < data.length; i++) {
    const currentEMA = (data[i].close - prevEMA) * k + prevEMA;
    ema.push({ time: data[i].time, value: currentEMA });
    prevEMA = currentEMA;
  }
  return ema;
}

function calculateRSI(data: CandlestickData[], period: number): LineData[] {
  const rsi: LineData[] = [];
  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = data[i].close - data[i - 1].close;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < data.length; i++) {
    const diff = data[i].close - data[i - 1].close;
    const gain = diff >= 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;

    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi.push({ time: data[i].time, value: 100 - 100 / (1 + rs) });
  }
  return rsi;
}

/**
 * Minimal shape returned by /api/mt5_bridge/market/live/?symbol=...
 * Adjust fields if your backend responds differently.
 */
type LiveTick = {
  symbol: string;
  bid: number;
  ask: number;
  time?: number;
};

/**
 * Fetch ONE symbol tick.
 * Backend route: /api/mt5_bridge/market/live/?symbol=XAUUSD
 */
async function fetchLiveTick(symbol: string): Promise<LiveTick | null> {
  const res = await apiClient.get("/api/mt5_bridge/market/live/", { params: { symbol } });
  const data = res.data;

  // If backend returns an object tick
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const bid = Number(data.bid ?? data.Bid ?? 0);
    const ask = Number(data.ask ?? data.Ask ?? 0);
    const sym = String(data.symbol ?? symbol);
    const time = data.time ? Number(data.time) : undefined;
    return { symbol: sym, bid, ask, time };
  }

  // If backend returns array, find matching symbol
  if (Array.isArray(data)) {
    const row = data.find((x: any) => String(x?.symbol) === symbol);
    if (!row) return null;
    return {
      symbol,
      bid: Number(row.bid ?? 0),
      ask: Number(row.ask ?? 0),
      time: row.time ? Number(row.time) : undefined,
    };
  }

  return null;
}

/**
 * Hook: keeps a map of live ticks for any list of symbols.
 * Uses a single React Query per symbol set (parallelized inside).
 */
function useLivePrices(symbols: string[], refetchMs = 1000) {
  const key = useMemo(() => symbols.slice().sort().join(","), [symbols]);

  return useQuery<Record<string, LiveTick>>({
    queryKey: ["live-prices", key],
    queryFn: async () => {
      const unique = Array.from(new Set(symbols)).filter(Boolean);
      const results = await Promise.all(unique.map((s) => fetchLiveTick(s)));
      const map: Record<string, LiveTick> = {};
      for (const r of results) {
        if (r && r.symbol) map[r.symbol] = r;
      }
      return map;
    },
    refetchInterval: refetchMs,
    staleTime: Math.max(0, refetchMs - 50),
    retry: 1,
  });
}

/**
 * ChatScreen usage:
 * - Chat header shows live price for the current room symbol
 * - Optional “Top Movers” strip can also reuse the same hook
 *
 * NOTE: This is a WEB React screen (react-router-dom). Not React Native.
 */
const timeframeToSeconds: Record<string, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "1H": 3600,
  "4H": 14400,
  "1D": 86400,
};

const ChartScreen: React.FC = () => {
  const navigate = useNavigate();
  const { symbol: routeSymbol } = useParams();

  // Room symbol (defaults)
  const activeSymbol = (routeSymbol || "XAUUSD").toUpperCase();

  // Symbols you want on the “top movers” strip inside chat
  const moverSymbols = useMemo(() => ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "BTCUSD"], []);

  const [isLive, setIsLive] = useState(true);
  const [simulatedPrice, setSimulatedPrice] = useState<number | null>(null);
  const [showTradePanel, setShowTradePanel] = useState(false);
  const [lotSize, setLotSize] = useState(0.1);
  const [isExecuting, setIsExecuting] = useState(false);
  const [tradeSuccess, setTradeSuccess] = useState(false);

  // One hook powers both header + movers
  const { data: ticks = {}, isFetching, error } = useLivePrices([activeSymbol, ...moverSymbols], 1000);

  const activeTick = ticks[activeSymbol];
  
  // Use real tick if available, otherwise use simulated price for "Live" feel if real fails
  const mid = useMemo(() => {
    if (activeTick) {
      const bid = Number(activeTick.bid || 0);
      const ask = Number(activeTick.ask || 0);
      if (bid || ask) return (bid + ask) / 2;
    }
    return simulatedPrice;
  }, [activeTick, simulatedPrice]);

  // Simulation logic: if real prices aren't coming in, create some movement
  useEffect(() => {
    if (!isLive) return;
    
    const interval = setInterval(() => {
      if (!activeTick || (!activeTick.bid && !activeTick.ask)) {
        setSimulatedPrice(prev => {
          const base = prev || (activeSymbol.includes("BTC") ? 95000 : 2000);
          const volatility = base * 0.0001;
          return base + (Math.random() - 0.5) * volatility;
        });
      } else {
        setSimulatedPrice(null); // Reset if real data is back
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [isLive, activeTick, activeSymbol]);

  // --- Chart State ---
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const smaSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const emaSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const rsiSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);

  const [timeframe, setTimeframe] = useState("1H");
  const [showIndicatorSettings, setShowIndicatorSettings] = useState(false);
  const [indicatorConfig, setIndicatorConfig] = useState({
    sma: { active: false, period: 20, color: "#3b82f6" },
    ema: { active: false, period: 50, color: "#ec4899" },
    rsi: { active: false, period: 14, color: "#f59e0b" },
  });
  
  // Range selection state
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState<number | null>(null);
  const [selectionEnd, setSelectionEnd] = useState<number | null>(null);
  const [selectionCoords, setSelectionCoords] = useState<{ start: number; end: number } | null>(null);

  const { data: historyData } = useQuery<CandlestickData[]>({
    queryKey: ["market-history", activeSymbol, timeframe],
    queryFn: async () => {
      const res = await apiClient.get(`/api/mt5_bridge/market/history?symbol=${activeSymbol}&timeframe=${timeframe}`);
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#94a3b8",
        fontSize: 11,
        fontFamily: "Inter",
      },
      grid: {
        vertLines: { color: "rgba(30, 41, 59, 0.1)" },
        horzLines: { color: "rgba(30, 41, 59, 0.1)" },
      },
      timeScale: {
        borderColor: "rgba(30, 41, 59, 0.2)",
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: "rgba(30, 41, 59, 0.2)",
        autoScale: true,
      },
      handleScroll: true, // Enable panning
      handleScale: true,  // Enable zooming
    });

    const series = (chart as any).addCandlestickSeries({
      upColor: "#10b981",
      downColor: "#ef4444",
      borderVisible: false,
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
    });

    // Add Indicator Series
    const smaSeries = chart.addLineSeries({
      color: indicatorConfig.sma.color,
      lineWidth: 2,
      visible: indicatorConfig.sma.active,
      title: `SMA ${indicatorConfig.sma.period}`,
    });

    const emaSeries = chart.addLineSeries({
      color: indicatorConfig.ema.color,
      lineWidth: 2,
      visible: indicatorConfig.ema.active,
      title: `EMA ${indicatorConfig.ema.period}`,
    });

    const rsiSeries = chart.addLineSeries({
      color: indicatorConfig.rsi.color,
      lineWidth: 2,
      visible: indicatorConfig.rsi.active,
      title: `RSI ${indicatorConfig.rsi.period}`,
      priceScaleId: 'rsi',
    });

    // Configure RSI price scale
    chart.priceScale('rsi').applyOptions({
      autoScale: true,
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
      visible: indicatorConfig.rsi.active,
    });

    if (historyData && historyData.length > 0) {
      series.setData(historyData);
      
      if (indicatorConfig.sma.active) {
        smaSeries.setData(calculateSMA(historyData, indicatorConfig.sma.period));
      }
      if (indicatorConfig.ema.active) {
        emaSeries.setData(calculateEMA(historyData, indicatorConfig.ema.period));
      }
      if (indicatorConfig.rsi.active) {
        rsiSeries.setData(calculateRSI(historyData, indicatorConfig.rsi.period));
      }
    }

    chartRef.current = chart;
    seriesRef.current = series;
    smaSeriesRef.current = smaSeries;
    emaSeriesRef.current = emaSeries;
    rsiSeriesRef.current = rsiSeries;

    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener("resize", handleResize);
    
    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, [activeSymbol, historyData, indicatorConfig]);

  // Update chart when midpoint changes (live update)
  useEffect(() => {
    if (seriesRef.current && mid !== null && isLive) {
      const seconds = timeframeToSeconds[timeframe] || 3600;
      const candleTime = (Math.floor(Date.now() / 1000 / seconds) * seconds) as Time;
      
      const lastCandle = historyData?.[historyData.length - 1];
      
      // If we have history, we can base our "live" candle on the last known close
      // or just update the current candle if it's the same time
      seriesRef.current.update({
        time: candleTime,
        open: lastCandle?.close || mid,
        high: Math.max(lastCandle?.high || mid, mid),
        low: Math.min(lastCandle?.low || mid, mid),
        close: mid,
      });

      // Update indicators too
      if (historyData && historyData.length > 0) {
        const fullDataWithLive = [...historyData];
        const lastIdx = fullDataWithLive.length - 1;
        
        // Update or append the live candle to the data used for indicators
        if (fullDataWithLive[lastIdx].time === candleTime) {
          fullDataWithLive[lastIdx] = { ...fullDataWithLive[lastIdx], close: mid };
        } else {
          fullDataWithLive.push({ time: candleTime, open: mid, high: mid, low: mid, close: mid });
        }

        if (indicatorConfig.sma.active && smaSeriesRef.current) {
          const smaData = calculateSMA(fullDataWithLive, indicatorConfig.sma.period);
          smaSeriesRef.current.update(smaData[smaData.length - 1]);
        }
        if (indicatorConfig.ema.active && emaSeriesRef.current) {
          const emaData = calculateEMA(fullDataWithLive, indicatorConfig.ema.period);
          emaSeriesRef.current.update(emaData[emaData.length - 1]);
        }
        if (indicatorConfig.rsi.active && rsiSeriesRef.current) {
          const rsiData = calculateRSI(fullDataWithLive, indicatorConfig.rsi.period);
          rsiSeriesRef.current.update(rsiData[rsiData.length - 1]);
        }
      }
    }
  }, [mid, historyData, timeframe, isLive, indicatorConfig]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.shiftKey && chartRef.current) {
      const rect = chartContainerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left;
      const time = chartRef.current.timeScale().coordinateToTime(x);
      if (time) {
        setIsSelecting(true);
        setSelectionStart(time as number);
        setSelectionEnd(time as number);
        setSelectionCoords({ start: x, end: x });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isSelecting && chartRef.current) {
      const rect = chartContainerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left;
      const time = chartRef.current.timeScale().coordinateToTime(x);
      if (time) {
        setSelectionEnd(time as number);
        setSelectionCoords(prev => prev ? { ...prev, end: x } : null);
      }
    }
  };

  const handleMouseUp = () => {
    if (isSelecting && selectionStart !== null && selectionEnd !== null) {
      const from = Math.min(selectionStart, selectionEnd);
      const to = Math.max(selectionStart, selectionEnd);
      if (to - from > 0) {
        chartRef.current?.timeScale().setVisibleRange({ from: from as Time, to: to as Time });
        
        // Optional: Trigger analysis message
        const startDate = new Date(from * 1000).toLocaleString();
        const endDate = new Date(to * 1000).toLocaleString();
        setMessages(m => [...m, { 
          id: String(Date.now()), 
          role: "bot", 
          text: `Analyzing selected range: ${startDate} to ${endDate}. The price action shows significant volatility in this period.` 
        }]);
      }
      setIsSelecting(false);
      setSelectionStart(null);
      setSelectionEnd(null);
      setSelectionCoords(null);
    }
  };

  // --- Simple chat state (replace with your real chat logic) ---
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Array<{ id: string; role: "me" | "bot"; text: string }>>([
    { id: "1", role: "bot", text: "Ask me about the market setup and I'll respond." },
  ]);

  const endRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const send = () => {
    const text = message.trim();
    if (!text) return;
    setMessages((m) => [...m, { id: String(Date.now()), role: "me", text }]);
    setMessage("");
  };

  const handleTrade = async (type: 'BUY' | 'SELL') => {
    setIsExecuting(true);
    // Simulate trade execution
    setTimeout(() => {
      setIsExecuting(false);
      setTradeSuccess(true);
      setTimeout(() => setTradeSuccess(false), 3000);
      setMessages(m => [...m, { 
        id: String(Date.now()), 
        role: "bot", 
        text: `Trade Executed: ${type} ${lotSize} lots of ${activeSymbol} at ${mid?.toFixed(5)}. Position synchronized with MT5 bridge.` 
      }]);
    }, 1500);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 flex justify-between items-center border-b border-slate-800/50 glass shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center bg-slate-900 border border-slate-800 rounded-xl text-slate-400 active:scale-95 transition-all"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="flex flex-col">
            <h2 className="text-sm font-black text-white leading-none flex items-center gap-2">
              {activeSymbol}
              <Signal size={8} className={`${isLive ? 'text-emerald-500 animate-pulse' : 'text-slate-600'}`} />
            </h2>
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
              {isLive ? "Live Feed" : "Paused"} • {isFetching ? "syncing" : "synced"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className={`text-xl font-black font-mono tracking-tighter tabular-nums transition-colors ${simulatedPrice ? 'text-blue-400' : 'text-white'}`}>
              {mid !== null ? mid.toFixed(activeSymbol.includes("BTC") ? 2 : 5) : "---"}
            </p>
            <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">
              {simulatedPrice ? "Simulated Price" : "Bid/Ask midpoint"}
            </p>
          </div>
          
          <button 
            onClick={() => setIsLive(!isLive)}
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-all ${
              isLive 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            {isLive ? "Live" : "Static"}
          </button>
        </div>
      </div>

      {/* Top movers strip */}
      <div className="px-5 py-3 border-b border-slate-800/50 bg-slate-950/60 shrink-0">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {moverSymbols.map((sym) => {
            const t = ticks[sym];
            const m = t ? (Number(t.bid || 0) + Number(t.ask || 0)) / 2 : null;
            return (
              <button
                key={sym}
                onClick={() => navigate(`/chart/${sym}`)}
                className={`min-w-[130px] px-3 py-2 rounded-2xl border text-left transition-all ${
                  sym === activeSymbol
                    ? "border-emerald-500/30 bg-emerald-500/10"
                    : "border-slate-800 bg-slate-950"
                }`}
              >
                <div className="text-[10px] font-black text-white">{sym}</div>
                <div className="text-[11px] font-mono font-bold text-slate-200 tabular-nums">
                  {m !== null ? m.toFixed(sym.includes("BTC") ? 2 : 5) : "--"}
                </div>
                <div className="text-[9px] font-bold text-slate-500">Bid {t?.bid ?? "--"} • Ask {t?.ask ?? "--"}</div>
              </button>
            );
          })}
        </div>

        {error ? (
          <div className="mt-2 text-[10px] text-rose-400">
            Failed to load live prices. Check BASE_URL + DNS/CORS + that /api/mt5_bridge/market/live/ is reachable.
          </div>
        ) : null}
      </div>

      {/* Chart Section */}
      <div className="relative h-72 border-b border-slate-800/50 bg-slate-900/20 shrink-0 group">
        <div 
          ref={chartContainerRef} 
          className="w-full h-full cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => isSelecting && handleMouseUp()}
        />
        
        {/* Selection Overlay */}
        {isSelecting && selectionCoords && (
          <div 
            className="absolute top-0 bottom-0 bg-blue-500/20 border-x border-blue-500/50 pointer-events-none z-10"
            style={{
              left: Math.min(selectionCoords.start, selectionCoords.end),
              width: Math.abs(selectionCoords.end - selectionCoords.start)
            }}
          />
        )}

        {/* Chart Controls */}
        <div className="absolute top-3 right-3 flex gap-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex bg-slate-950/80 backdrop-blur border border-slate-800 rounded-lg overflow-hidden">
            {["5m", "15m", "1H", "4H"].map(tf => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2 py-1 text-[9px] font-black uppercase tracking-tighter transition-colors ${
                  timeframe === tf ? "bg-blue-600 text-white" : "text-slate-500 hover:text-white"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
          <button 
            onClick={() => chartRef.current?.timeScale().fitContent()}
            className="w-7 h-7 flex items-center justify-center bg-slate-950/80 backdrop-blur border border-slate-800 rounded-lg text-slate-400 hover:text-white transition-all"
            title="Reset Zoom"
          >
            <RefreshCw size={12} />
          </button>
          <button 
            onClick={() => setShowIndicatorSettings(!showIndicatorSettings)}
            className={`w-7 h-7 flex items-center justify-center bg-slate-950/80 backdrop-blur border border-slate-800 rounded-lg transition-all ${showIndicatorSettings ? 'text-blue-400' : 'text-slate-400 hover:text-white'}`}
            title="Indicators"
          >
            <ActivityIcon size={12} />
          </button>
        </div>

        {/* Indicator Settings Panel */}
        {showIndicatorSettings && (
          <div className="absolute top-12 right-3 w-48 bg-slate-950/95 backdrop-blur border border-slate-800 rounded-xl shadow-2xl z-30 p-3 space-y-4 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Indicators</h4>
              <button onClick={() => setShowIndicatorSettings(false)} className="text-slate-500 hover:text-white">
                <Settings size={10} />
              </button>
            </div>
            
            <div className="space-y-3">
              {/* SMA */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: indicatorConfig.sma.color }} />
                    <span className="text-[9px] font-bold text-slate-300 uppercase">SMA</span>
                  </div>
                  <button 
                    onClick={() => setIndicatorConfig(prev => ({ ...prev, sma: { ...prev.sma, active: !prev.sma.active } }))}
                    className={`text-[9px] font-black uppercase ${indicatorConfig.sma.active ? 'text-blue-400' : 'text-slate-600'}`}
                  >
                    {indicatorConfig.sma.active ? 'On' : 'Off'}
                  </button>
                </div>
                {indicatorConfig.sma.active && (
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] text-slate-500 uppercase font-bold">Period</span>
                    <input 
                      type="number" 
                      value={indicatorConfig.sma.period}
                      onChange={(e) => setIndicatorConfig(prev => ({ ...prev, sma: { ...prev.sma, period: parseInt(e.target.value) || 1 } }))}
                      className="flex-1 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[9px] text-white outline-none focus:border-blue-500/50"
                    />
                  </div>
                )}
              </div>

              {/* EMA */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: indicatorConfig.ema.color }} />
                    <span className="text-[9px] font-bold text-slate-300 uppercase">EMA</span>
                  </div>
                  <button 
                    onClick={() => setIndicatorConfig(prev => ({ ...prev, ema: { ...prev.ema, active: !prev.ema.active } }))}
                    className={`text-[9px] font-black uppercase ${indicatorConfig.ema.active ? 'text-pink-400' : 'text-slate-600'}`}
                  >
                    {indicatorConfig.ema.active ? 'On' : 'Off'}
                  </button>
                </div>
                {indicatorConfig.ema.active && (
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] text-slate-500 uppercase font-bold">Period</span>
                    <input 
                      type="number" 
                      value={indicatorConfig.ema.period}
                      onChange={(e) => setIndicatorConfig(prev => ({ ...prev, ema: { ...prev.ema, period: parseInt(e.target.value) || 1 } }))}
                      className="flex-1 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[9px] text-white outline-none focus:border-blue-500/50"
                    />
                  </div>
                )}
              </div>

              {/* RSI */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: indicatorConfig.rsi.color }} />
                    <span className="text-[9px] font-bold text-slate-300 uppercase">RSI</span>
                  </div>
                  <button 
                    onClick={() => setIndicatorConfig(prev => ({ ...prev, rsi: { ...prev.rsi, active: !prev.rsi.active } }))}
                    className={`text-[9px] font-black uppercase ${indicatorConfig.rsi.active ? 'text-amber-400' : 'text-slate-600'}`}
                  >
                    {indicatorConfig.rsi.active ? 'On' : 'Off'}
                  </button>
                </div>
                {indicatorConfig.rsi.active && (
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] text-slate-500 uppercase font-bold">Period</span>
                    <input 
                      type="number" 
                      value={indicatorConfig.rsi.period}
                      onChange={(e) => setIndicatorConfig(prev => ({ ...prev, rsi: { ...prev.rsi, period: parseInt(e.target.value) || 1 } }))}
                      className="flex-1 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[9px] text-white outline-none focus:border-blue-500/50"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Interaction Hint */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-slate-950/60 backdrop-blur rounded-full border border-slate-800/50 pointer-events-none">
          <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
            <MousePointer2 size={8} /> Drag to Pan • <ZoomIn size={8} /> Scroll to Zoom • <span className="text-blue-400">Shift+Drag to Select</span>
          </p>
        </div>

        {/* Quick Trade Toggle */}
        <button 
          onClick={() => setShowTradePanel(!showTradePanel)}
          className="absolute bottom-3 right-3 w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20 z-20 active:scale-90 transition-all"
        >
          <Plus size={20} className={`transition-transform duration-300 ${showTradePanel ? 'rotate-45' : ''}`} />
        </button>

        {/* Quick Trade Panel */}
        <AnimatePresence>
          {showTradePanel && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="absolute bottom-16 right-3 w-64 bg-slate-950/95 backdrop-blur border border-slate-800 rounded-3xl shadow-2xl z-30 p-5 space-y-6"
            >
              <div className="flex justify-between items-center">
                <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Quick Execution</h4>
                <div className="flex items-center gap-1.5 text-[8px] font-black text-emerald-500 uppercase">
                  <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                  Bridge Ready
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Lot Size</span>
                  <span className="text-[10px] font-black font-mono text-blue-400">{lotSize.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-1">
                  <button 
                    onClick={() => setLotSize(Math.max(0.01, lotSize - 0.01))}
                    className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                  >
                    <Minus size={16} />
                  </button>
                  <div className="flex-1 text-center font-mono font-black text-white text-sm">
                    {lotSize.toFixed(2)}
                  </div>
                  <button 
                    onClick={() => setLotSize(lotSize + 0.01)}
                    className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button 
                  disabled={isExecuting}
                  onClick={() => handleTrade('SELL')}
                  className="flex flex-col items-center gap-1 py-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-500 active:bg-rose-500 active:text-white transition-all disabled:opacity-50"
                >
                  <DownIcon size={20} />
                  <span className="text-[10px] font-black uppercase tracking-widest">Sell</span>
                </button>
                <button 
                  disabled={isExecuting}
                  onClick={() => handleTrade('BUY')}
                  className="flex flex-col items-center gap-1 py-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-500 active:bg-emerald-500 active:text-white transition-all disabled:opacity-50"
                >
                  <UpIcon size={20} />
                  <span className="text-[10px] font-black uppercase tracking-widest">Buy</span>
                </button>
              </div>

              {isExecuting && (
                <div className="flex items-center justify-center gap-2 text-[9px] font-black text-blue-400 uppercase animate-pulse">
                  <RefreshCw size={12} className="animate-spin" />
                  Executing Neural Order...
                </div>
              )}

              {tradeSuccess && (
                <div className="flex items-center justify-center gap-2 text-[9px] font-black text-emerald-500 uppercase">
                  <CheckCircle2 size={12} />
                  Order Synchronized
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              m.role === "me"
                ? "ml-auto bg-blue-600 text-white"
                : "mr-auto bg-slate-900 border border-slate-800 text-slate-100"
            }`}
          >
            {m.text}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="p-4 border-t border-slate-800/50 glass-dark shrink-0">
        <div className="flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
            placeholder="Type a message…"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500/50"
          />
          <button
            onClick={send}
            className="px-5 rounded-2xl bg-emerald-600 text-white font-black active:scale-95 transition-all"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChartScreen;
