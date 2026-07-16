
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  ArrowLeftRight, TrendingUp, TrendingDown, 
  Clock, History, Filter, Search,
  ChevronRight, Wallet, Activity,
  ArrowUpRight, ArrowDownRight, MoreVertical
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { apiClient } from '../api/client';
import { MT5Position } from '../api/types';

const TradesScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');

  const { data: positions = [], isLoading } = useQuery<MT5Position[]>({
    queryKey: ['positions-live'],
    queryFn: async () => {
      const res = await apiClient.get('/api/mt5_bridge/live/positions/');
      return Array.isArray(res.data) ? res.data : [];
    },
    refetchInterval: 5000
  });

  // Mock history data
  const history = [
    { id: 1, symbol: 'XAUUSD', type: 'BUY', volume: 0.1, profit: 125.50, time: '2026-02-21T08:30:00Z', status: 'CLOSED' },
    { id: 2, symbol: 'EURUSD', type: 'SELL', volume: 0.5, profit: -42.20, time: '2026-02-21T07:15:00Z', status: 'CLOSED' },
    { id: 3, symbol: 'BTCUSD', type: 'BUY', volume: 0.01, profit: 310.00, time: '2026-02-20T22:45:00Z', status: 'CLOSED' },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-y-auto no-scrollbar pb-24">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-800/50 glass sticky top-0 z-30">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600/10 border border-blue-500/20 rounded-xl flex items-center justify-center text-blue-500">
              <ArrowLeftRight size={20} />
            </div>
            <h2 className="text-sm font-black text-white uppercase tracking-widest">Order Book</h2>
          </div>
          <button className="w-10 h-10 flex items-center justify-center bg-slate-900 border border-slate-800 rounded-xl text-slate-400">
            <Filter size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800">
          <button 
            onClick={() => setActiveTab('ACTIVE')}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'ACTIVE' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500'}`}
          >
            Active ({positions.length})
          </button>
          <button 
            onClick={() => setActiveTab('HISTORY')}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'HISTORY' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500'}`}
          >
            History
          </button>
        </div>
      </div>

      <div className="p-5 space-y-6">
        <AnimatePresence mode="wait">
          {activeTab === 'ACTIVE' ? (
            <motion.div 
              key="active"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              {positions.length === 0 ? (
                <div className="py-20 flex flex-col items-center text-center space-y-4 opacity-40">
                  <Activity size={48} className="text-slate-700" />
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">No Active Positions</p>
                </div>
              ) : (
                positions.map((pos) => (
                  <div key={pos.ticket} className="bg-slate-900/50 border border-slate-800 rounded-[2rem] overflow-hidden shadow-xl">
                    <div className="p-5 space-y-4">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pos.type === 'BUY' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                            {pos.type === 'BUY' ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
                          </div>
                          <div>
                            <h4 className="text-sm font-black text-white uppercase tracking-wider">{pos.symbol}</h4>
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{pos.type} • {pos.volume} LOTS</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`text-lg font-black font-mono tracking-tighter ${pos.profit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {pos.profit >= 0 ? '+' : ''}{pos.profit.toFixed(2)}
                          </p>
                          <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Live P/L</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div className="space-y-1">
                          <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Entry Price</p>
                          <p className="text-xs font-bold text-slate-300 font-mono">{pos.open_price.toFixed(pos.symbol.includes('BTC') ? 2 : 5)}</p>
                        </div>
                        <div className="space-y-1 text-right">
                          <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Current Price</p>
                          <p className="text-xs font-bold text-slate-300 font-mono">{pos.current_price.toFixed(pos.symbol.includes('BTC') ? 2 : 5)}</p>
                        </div>
                      </div>
                    </div>
                    <div className="px-5 py-3 bg-slate-950/50 border-t border-slate-800 flex justify-between items-center">
                      <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-600 uppercase">
                        <Clock size={12} />
                        {new Date(pos.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <button className="text-[9px] font-black text-rose-500 uppercase tracking-widest px-3 py-1.5 bg-rose-500/10 rounded-lg border border-rose-500/20 active:scale-95 transition-all">
                        Liquidate
                      </button>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-3"
            >
              {history.map((item) => (
                <div key={item.id} className="p-4 bg-slate-900/30 border border-slate-800/50 rounded-2xl flex items-center justify-between group active:bg-slate-900 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.profit >= 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                      {item.type === 'BUY' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                    </div>
                    <div>
                      <h4 className="text-[11px] font-black text-white uppercase">{item.symbol}</h4>
                      <p className="text-[8px] font-bold text-slate-600 uppercase">{item.type} • {item.volume} LOTS</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-[11px] font-black font-mono ${item.profit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {item.profit >= 0 ? '+' : ''}{item.profit.toFixed(2)}
                    </p>
                    <p className="text-[8px] font-bold text-slate-700 uppercase">
                      {new Date(item.time).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TradesScreen;
