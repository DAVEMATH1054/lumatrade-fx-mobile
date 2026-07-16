
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, Activity, Globe, Wallet, ChevronRight, Zap, 
  BarChart3, Clock, Maximize2, RefreshCw, Landmark, History,
  ArrowRight, ArrowUpRight, ArrowDownRight, Flame, Download, Loader2, CheckCircle2, ZapOff,
  BookOpen, Sparkles, TrendingDown, ShieldAlert, LogOut
} from 'lucide-react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, Time, ColorType } from 'lightweight-charts';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { MarketData, MT5Position } from '../api/types';

const DASHBOARD_SYMBOLS = ['XAUUSD', 'BTCUSD', 'EURUSD'];

const DAILY_OPENS: Record<string, number> = {
  'XAUUSD': 2715.00,
  'EURUSD': 1.0550,
  'BTCUSD': 95800.0,
  'GBPUSD': 1.2680,
  'USDJPY': 150.80,
  'NAS100': 20450.0,
  'SPX500': 5980.0
};

const DashboardScreen: React.FC = () => {
  const { user, accountMode, triggerPanic, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [isPanicking, setIsPanicking] = useState(false);
  const [chartSymbol, setChartSymbol] = useState('XAUUSD');
  const [chartTimeframe, setChartTimeframe] = useState('5m');
  
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const lastPriceRef = useRef<Record<string, number>>({});

  const { data: marketData, isLoading: isMarketLoading } = useQuery<MarketData[]>({
    queryKey: ['market-live'],
    queryFn: async () => {
      const res = await apiClient.get('/api/mt5_bridge/market/live/');
      return Array.isArray(res.data) ? res.data : [];
    },
    refetchInterval: 1000
  });

  const { data: historyData } = useQuery<CandlestickData[]>({
    queryKey: ['market-history', chartSymbol, chartTimeframe],
    queryFn: async () => {
      const res = await apiClient.get(`/api/mt5_bridge/market/history?symbol=${chartSymbol}&timeframe=${chartTimeframe}`);
      return Array.isArray(res.data) ? res.data : [];
    }
  });

  const topMovers = useMemo(() => {
    if (!Array.isArray(marketData)) return [];
    
    return [...marketData]
      .map(m => {
        const open = DAILY_OPENS[m.symbol] || (m.bid * 0.995);
        const price = (m.bid + m.ask) / 2;
        const changePercent = ((price - open) / open) * 100;
        return { ...m, changePercent };
      })
      .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
      .slice(0, 6);
  }, [marketData]);

  const activePrice = useMemo(() => 
    Array.isArray(marketData) ? marketData.find(m => m.symbol === chartSymbol) : undefined,
    [marketData, chartSymbol]
  );
  
  const currentPrice = activePrice ? (activePrice.bid + activePrice.ask) / 2 : null;

  const { data: positions } = useQuery<MT5Position[]>({
    queryKey: ['positions-live'],
    queryFn: async () => {
      const res = await apiClient.get('/api/mt5_bridge/live/positions/');
      return Array.isArray(res.data) ? res.data : [];
    },
    refetchInterval: 5000
  });

  const { balance, profit, equity } = useMemo(() => {
    const baseBalance = accountMode === 'REAL' ? 42500.50 : 12450.82;
    const currentProfit = Array.isArray(positions) ? positions.reduce((acc, pos) => acc + pos.profit, 0) : 0;
    return { balance: baseBalance, profit: currentProfit, equity: baseBalance + currentProfit };
  }, [accountMode, positions]);

  useEffect(() => {
    if (seriesRef.current && chartRef.current && currentPrice !== null) {
      try {
        const now = Math.floor(Date.now() / 1000) as Time;
        const lastP = lastPriceRef.current[chartSymbol] || currentPrice;
        
        if (seriesRef.current && chartRef.current) {
          seriesRef.current.update({
            time: now,
            open: lastP,
            high: Math.max(lastP, currentPrice),
            low: Math.min(lastP, currentPrice),
            close: currentPrice,
          });
          lastPriceRef.current[chartSymbol] = currentPrice;
        }
      } catch (e) {}
    }
  }, [currentPrice, chartSymbol]);

  useEffect(() => {
    if (!chartContainerRef.current) return;
    
    let isDisposed = false;
    const chart = createChart(chartContainerRef.current, {
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#64748b', fontSize: 10, fontFamily: 'Inter' },
      grid: { vertLines: { visible: false }, horzLines: { color: 'rgba(30, 41, 59, 0.1)' } },
      timeScale: { borderColor: 'rgba(30, 41, 59, 0.2)', timeVisible: true },
      rightPriceScale: { borderColor: 'rgba(30, 41, 59, 0.2)', autoScale: true },
      handleScroll: false,
      handleScale: false,
    });
    
    const series = (chart as any).addCandlestickSeries({
      upColor: '#10b981', downColor: '#ef4444', borderVisible: false, wickUpColor: '#10b981', wickDownColor: '#ef4444'
    });
    
    if (Array.isArray(historyData)) series.setData(historyData);
    
    chartRef.current = chart;
    seriesRef.current = series;
    
    const ro = new ResizeObserver(e => {
      if (isDisposed) return;
      if (e[0].contentRect && chartRef.current) {
        try {
          chartRef.current.applyOptions({ width: e[0].contentRect.width, height: e[0].contentRect.height });
          chartRef.current.timeScale().fitContent();
        } catch (err) {}
      }
    });
    
    ro.observe(chartContainerRef.current);
    
    return () => {
      isDisposed = true;
      ro.disconnect();
      if (chartRef.current) {
        try { chartRef.current.remove(); } catch (e) {}
        chartRef.current = null;
        seriesRef.current = null;
      }
    };
  }, [chartSymbol, chartTimeframe, historyData]);

  const handlePanic = () => {
    if (confirm("INITIATE EMERGENCY LIQUIDATION? All active positions will be terminated and neural uplink will be severed.")) {
      setIsPanicking(true);
      setTimeout(() => {
        triggerPanic();
        navigate('/login');
      }, 2000);
    }
  };

  const handleLogout = () => {
    if (confirm("Terminate session and disconnect from neural uplink?")) {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="p-5 space-y-6 pb-20">
      {isPanicking && (
        <div className="fixed inset-0 z-[100] bg-rose-600 flex flex-col items-center justify-center space-y-6 p-10 text-center animate-in fade-in duration-300">
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center text-rose-600 animate-pulse">
            <ShieldAlert size={60} />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Panic Protocol Active</h1>
            <p className="text-white/80 text-sm font-bold uppercase tracking-widest">Liquidating all positions...</p>
          </div>
          <div className="w-full max-w-xs h-1 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-white animate-progress" style={{ width: '100%' }} />
          </div>
        </div>
      )}

      <div className="flex justify-between items-center px-1">
        <div className="flex flex-col">
          <h2 className="text-sm font-black text-white uppercase tracking-[0.2em]">Terminal Node</h2>
          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Operator: {user?.username}</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleLogout}
            className="w-10 h-10 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center text-slate-400 active:scale-90 transition-all"
            title="Logout"
          >
            <LogOut size={18} />
          </button>
          <button 
            onClick={handlePanic}
            className="w-10 h-10 bg-rose-600/10 border border-rose-500/20 rounded-xl flex items-center justify-center text-rose-500 active:scale-90 transition-all"
            title="Panic Protocol"
          >
            <ShieldAlert size={20} />
          </button>
        </div>
      </div>

      <button onClick={() => navigate('/tutorial')} className="w-full bg-blue-600/10 border border-blue-500/20 rounded-3xl p-4 flex items-center justify-between group active:scale-[0.98] transition-all">
        <div className="flex items-center gap-3 text-left">
           <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-500 border border-blue-500/20 group-hover:bg-blue-600 group-hover:text-white transition-all">
              <BookOpen size={20} />
           </div>
           <div>
              <h4 className="text-[11px] font-black text-white uppercase tracking-widest">Quick Start</h4>
              <p className="text-[9px] font-bold text-slate-500 uppercase mt-0.5">Terminal Initialization</p>
           </div>
        </div>
        <ChevronRight size={18} className="text-slate-700" />
      </button>

      <div className={`rounded-[2rem] p-6 shadow-2xl relative overflow-hidden transition-all duration-500 ${accountMode === 'REAL' ? 'bg-gradient-to-br from-emerald-600 to-teal-700' : 'bg-gradient-to-br from-indigo-600 to-blue-700'}`}>
        <div className="absolute top-0 right-0 p-8 opacity-10"><Wallet size={120} /></div>
        <div className="relative z-10">
          <div className="flex justify-between items-center mb-6">
            <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.2em]">Live HUD</span>
            <div className="px-2 py-1 bg-white/10 rounded-lg text-[9px] font-bold text-white uppercase flex items-center gap-1.5 border border-white/10">
              <div className={`w-1 h-1 rounded-full animate-pulse ${accountMode === 'REAL' ? 'bg-white' : 'bg-emerald-400'}`} />
              {accountMode}
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">Total Equity</p>
              <h2 className="text-4xl font-black text-white tracking-tighter mb-2">${equity.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
            </div>
            <div className="text-right">
               <p className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">P/L</p>
               <p className={`text-xl font-black font-mono tracking-tighter ${profit >= 0 ? 'text-white' : 'text-rose-200'}`}>{profit >= 0 ? '+' : ''}{profit.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Top 6 Movers Section */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <Flame size={16} className="text-orange-500" />
          <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Hot Movers</h3>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {topMovers.map((mover) => (
            <button 
              key={mover.symbol} 
              onClick={() => navigate(`/chart/${mover.symbol}`)}
              className="bg-slate-900/50 border border-slate-800 p-4 rounded-3xl flex items-center justify-between hover:border-slate-700 transition-colors group"
            >
              <div className="flex flex-col">
                <span className="text-[11px] font-black text-white uppercase">{mover.symbol}</span>
                <span className="text-[9px] font-bold text-slate-500 font-mono tracking-tight">${mover.bid.toFixed(mover.symbol.includes('BTC') ? 2 : 4)}</span>
              </div>
              <div className={`flex items-center gap-1 text-[11px] font-black font-mono tabular-nums ${mover.changePercent >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {mover.changePercent >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {mover.changePercent.toFixed(2)}%
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-[2rem] overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/10">
          <div className="flex items-center gap-3">
             <BarChart3 size={16} className="text-blue-500" />
             <h3 className="text-xs font-black text-white uppercase tracking-widest">Market Feed</h3>
          </div>
          <div className="flex p-1 bg-slate-950 rounded-xl gap-1">
             {DASHBOARD_SYMBOLS.map(sym => (
               <button key={sym} onClick={() => setChartSymbol(sym)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black ${chartSymbol === sym ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>{sym}</button>
             ))}
           </div>
        </div>
        <div className="h-56 relative"><div ref={chartContainerRef} className="w-full h-full" /></div>
      </section>
    </div>
  );
};

export default DashboardScreen;
