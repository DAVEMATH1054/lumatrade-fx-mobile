
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Newspaper, TrendingUp, TrendingDown, 
  Clock, Globe, ChevronRight, Filter, Search,
  Flame, AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';

interface NewsItem {
  id: number;
  title: string;
  summary: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  source: string;
  published_at: string;
  category: string;
}

const NewsScreen: React.FC = () => {
  // Mock news data
  const { data: news = [] } = useQuery<NewsItem[]>({
    queryKey: ['market-news'],
    queryFn: async () => {
      return [
        {
          id: 1,
          title: "Gold Surges as Central Banks Increase Reserves",
          summary: "XAUUSD hits new weekly highs as geopolitical tensions drive safe-haven demand and central banks continue aggressive gold acquisition programs.",
          impact: 'HIGH',
          source: "Bloomberg",
          published_at: "2026-02-21T10:30:00Z",
          category: "Commodities"
        },
        {
          id: 2,
          title: "ECB Signals Potential Rate Cut in Q3",
          summary: "European Central Bank officials hint at a more dovish stance as inflation figures across the Eurozone show significant cooling.",
          impact: 'MEDIUM',
          source: "Reuters",
          published_at: "2026-02-21T09:15:00Z",
          category: "Central Banks"
        },
        {
          id: 3,
          title: "Bitcoin Consolidates Near $95k Support",
          summary: "The leading cryptocurrency shows resilience as institutional inflows balance out short-term profit-taking from retail traders.",
          impact: 'HIGH',
          source: "CoinDesk",
          published_at: "2026-02-21T08:45:00Z",
          category: "Crypto"
        },
        {
          id: 4,
          title: "US Jobless Claims Lower Than Expected",
          summary: "Strong labor market data strengthens the USD as investors recalibrate expectations for the next Fed meeting.",
          impact: 'MEDIUM',
          source: "WSJ",
          published_at: "2026-02-21T07:20:00Z",
          category: "Economy"
        }
      ];
    }
  });

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'HIGH': return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      case 'MEDIUM': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
      default: return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-y-auto no-scrollbar pb-24">
      {/* Header */}
      <div className="px-5 py-4 flex justify-between items-center border-b border-slate-800/50 glass sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600/10 border border-blue-500/20 rounded-xl flex items-center justify-center text-blue-500">
            <Newspaper size={20} />
          </div>
          <h2 className="text-sm font-black text-white uppercase tracking-widest">Global Intel</h2>
        </div>
        <button className="w-10 h-10 flex items-center justify-center bg-slate-900 border border-slate-800 rounded-xl text-slate-400">
          <Filter size={18} />
        </button>
      </div>

      <div className="p-5 space-y-6">
        {/* Search Bar */}
        <div className="relative">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
          <input 
            type="text" 
            placeholder="Search Intelligence Feed..."
            className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-xs text-white focus:border-blue-500/50 outline-none transition-all placeholder:text-slate-700"
          />
        </div>

        {/* Breaking News Card */}
        <div className="bg-gradient-to-br from-rose-600 to-rose-900 rounded-[2rem] p-6 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700">
            <Flame size={120} />
          </div>
          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 bg-white/20 rounded-lg text-[8px] font-black text-white uppercase tracking-widest border border-white/20">Breaking</span>
              <span className="text-[8px] font-black text-white/60 uppercase tracking-widest">Just Now</span>
            </div>
            <h3 className="text-xl font-black text-white leading-tight">US Inflation Data Exceeds Forecasts, Markets React</h3>
            <p className="text-[11px] font-medium text-white/70 leading-relaxed">
              CPI figures for January come in at 3.1%, higher than the anticipated 2.9%, causing immediate volatility in USD pairs.
            </p>
            <button className="flex items-center gap-2 text-[9px] font-black text-white uppercase tracking-widest group">
              Full Analysis <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* News List */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Globe size={14} className="text-slate-500" />
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Market Feed</h3>
          </div>
          
          {news.map((item, i) => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-5 bg-slate-900/50 border border-slate-800 rounded-3xl space-y-3 active:scale-[0.98] transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border ${getImpactColor(item.impact)}`}>
                  {item.impact} Impact
                </div>
                <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-600 uppercase">
                  <Clock size={10} />
                  {new Date(item.published_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              
              <h4 className="text-sm font-black text-white leading-snug">{item.title}</h4>
              <p className="text-[11px] font-medium text-slate-500 leading-relaxed line-clamp-2">
                {item.summary}
              </p>
              
              <div className="flex justify-between items-center pt-2">
                <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">{item.source}</span>
                <span className="text-[9px] font-bold text-slate-700 uppercase tracking-widest">{item.category}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NewsScreen;
