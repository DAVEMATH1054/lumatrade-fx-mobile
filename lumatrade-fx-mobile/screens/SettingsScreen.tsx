
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  User as UserIcon, LogOut, Terminal, Link2, Shield, Globe, Lock, Hash, 
  Loader2, CheckCircle2, ChevronRight, Bot, Cpu, Sliders, 
  Zap, Timer, Info, ShieldAlert, BadgeCheck, Activity,
  Wallet, Landmark, ArrowUpRight, SignalHigh, ShieldCheck,
  Smartphone, Database, RefreshCw, AlertCircle, FileText, Scale,
  Dna, Gavel, BarChart4, Gauge, Layers, MousePointer2, XCircle, MessageCircle,
  BookOpen, HelpCircle
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

type StrategyType = 'CONSERVATIVE' | 'BALANCED' | 'AGGRESSIVE' | 'CUSTOM';

const SettingsScreen: React.FC = () => {
  const { 
    user, 
    logout, 
    refreshUser,
    autoTradeEnabled, 
    setAutoTradeEnabled,
    aiConfidenceThreshold,
    setAiConfidenceThreshold,
    aiOrderTypePreference,
    setAiOrderTypePreference,
    aiMaxPositions,
    setAiMaxPositions,
    aiSlippageTolerance,
    setAiSlippageTolerance,
    accountMode,
    setAccountMode
  } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [isLinking, setIsLinking] = useState(false);
  const [isLinkingTg, setIsLinkingTg] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [linkData, setLinkData] = useState({ 
    login: localStorage.getItem('mt5_linked_login') || '', 
    password: '', 
    server: localStorage.getItem('mt5_linked_server') || 'Luma-Capital-Main' 
  });
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);

  const isLinked = !!user?.mt5_linked;
  const isTgLinked = !!user?.telegram_linked;

  const strategyType = useMemo<StrategyType>(() => {
    if (aiConfidenceThreshold === 95 && aiOrderTypePreference === 'LIMIT') return 'CONSERVATIVE';
    if (aiConfidenceThreshold === 88 && aiOrderTypePreference === 'MARKET') return 'BALANCED';
    if (aiConfidenceThreshold === 78 && aiOrderTypePreference === 'MARKET') return 'AGGRESSIVE';
    return 'CUSTOM';
  }, [aiConfidenceThreshold, aiOrderTypePreference]);

  const applyStrategyPreset = (type: StrategyType) => {
    switch (type) {
      case 'CONSERVATIVE':
        setAiConfidenceThreshold(95);
        setAiOrderTypePreference('LIMIT');
        setAiMaxPositions(2);
        break;
      case 'BALANCED':
        setAiConfidenceThreshold(88);
        setAiOrderTypePreference('MARKET');
        setAiMaxPositions(5);
        break;
      case 'AGGRESSIVE':
        setAiConfidenceThreshold(78);
        setAiOrderTypePreference('MARKET');
        setAiMaxPositions(10);
        break;
    }
  };

  const handleLinkMT5 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkData.login || !linkData.password) return;
    setIsLinking(true);
    try {
      await apiClient.post('/api/mt5/connect/', linkData);
      await refreshUser(); 
      setShowSuccessOverlay(true);
      setTimeout(() => setShowSuccessOverlay(false), 2000);
      setIsLinking(false);
    } catch (err) {
      alert("Failed to connect MT5 terminal. Verify credentials.");
      setIsLinking(false);
    }
  };

  const handleLinkTelegram = async () => {
    setIsLinkingTg(true);
    try {
      await new Promise(r => setTimeout(r, 1500));
      await apiClient.post('/api/telegram/connect/');
      await refreshUser();
      alert("Telegram notifications enabled. Alex will now route execution logs to your secure bot.");
    } catch (err) {
      alert("Telegram synchronization failed.");
    } finally {
      setIsLinkingTg(false);
    }
  };

  const handleUnlinkTg = async () => {
    if (confirm("Disable Telegram notifications?")) {
      await apiClient.post('/api/telegram/disconnect/');
      await refreshUser();
    }
  };

  const handleUnlink = async () => {
    if (confirm("Disconnect MT5 account? Real trading will be disabled.")) {
      localStorage.removeItem('mt5_linked_status');
      localStorage.removeItem('mt5_linked_login');
      localStorage.removeItem('mt5_linked_server');
      setAccountMode('DEMO');
      await refreshUser();
      queryClient.invalidateQueries();
    }
  };

  const handleModeSwitch = (mode: 'DEMO' | 'REAL') => {
    if (mode === accountMode) return;
    if (mode === 'REAL' && !isLinked) {
      alert("Terminal Authorization Required. Link an MT5 account to enable Real Mode.");
      return;
    }
    setTransitioning(true);
    setTimeout(() => {
      setAccountMode(mode);
      setTransitioning(false);
      queryClient.invalidateQueries();
    }, 800);
  };

  return (
    <div className="p-5 space-y-6 pb-32 relative">
      {transitioning && (
        <div className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center">
          <Loader2 className="w-16 h-16 text-blue-500 animate-spin mb-6" />
          <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] animate-pulse">Switching Terminal Context...</p>
        </div>
      )}

      {showSuccessOverlay && (
        <div className="fixed inset-0 z-[60] bg-emerald-600 flex flex-col items-center justify-center animate-in zoom-in-95 duration-500">
           <CheckCircle2 size={64} className="text-white animate-bounce mb-4" />
           <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Terminal Link Secure</h2>
           <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mt-2">Real mode authorized</p>
        </div>
      )}

      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black text-white uppercase tracking-tighter">Tools</h2>
        <button onClick={logout} className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl active:scale-95 transition-all">
          <LogOut size={16} />
        </button>
      </div>

      {/* Profile Card */}
      <button 
        onClick={() => navigate('/profile')}
        className="w-full bg-slate-900 border border-slate-800 rounded-3xl p-5 flex items-center gap-4 text-left shadow-lg active:scale-[0.98] transition-all"
      >
        <div className="w-14 h-14 bg-blue-600/10 rounded-2xl flex items-center justify-center text-blue-500 border border-blue-500/20">
          <UserIcon size={28} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-black text-white truncate">{user?.username || 'Institutional Trader'}</h3>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest truncate">{user?.email}</p>
        </div>
        <ChevronRight size={18} className="text-slate-700" />
      </button>

      {/* Guide Card */}
      <button 
        onClick={() => navigate('/tutorial')}
        className="w-full bg-gradient-to-r from-blue-600/20 to-indigo-600/20 border border-blue-500/30 rounded-3xl p-5 flex items-center gap-4 text-left shadow-xl active:scale-[0.98] transition-all"
      >
        <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/40">
          <BookOpen size={24} />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-black text-white uppercase tracking-widest">Learning Center</h3>
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Revisit terminal guides</p>
        </div>
        <ChevronRight size={18} className="text-slate-700" />
      </button>

      {/* Telegram Link Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-5 space-y-4 shadow-xl">
         <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
               <MessageCircle size={20} className="text-[#24A1DE]" />
               <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-widest">Telegram Intel</h3>
                  <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">Notification Bridge</p>
               </div>
            </div>
            {isTgLinked ? (
              <span className="flex items-center gap-1.5 px-2 py-0.5 bg-blue-500/10 rounded text-[8px] font-black text-[#24A1DE] uppercase">
                Active
              </span>
            ) : (
              <span className="text-[8px] font-black text-slate-600 uppercase">Disabled</span>
            )}
         </div>

         {isTgLinked ? (
           <div className="space-y-3">
              <div className="bg-slate-950 p-4 rounded-2xl flex justify-between items-center">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#24A1DE]/10 flex items-center justify-center text-[#24A1DE]">
                       <Bot size={20} />
                    </div>
                    <div>
                       <p className="text-[10px] font-black text-white">{user?.telegram_username || '@luma_terminal_bot'}</p>
                       <p className="text-[8px] font-bold text-slate-500 uppercase">Uplink: Live</p>
                    </div>
                 </div>
                 <button onClick={handleUnlinkTg} className="p-2 text-slate-600 hover:text-rose-500 transition-all"><XCircle size={18} /></button>
              </div>
           </div>
         ) : (
           <button 
            onClick={handleLinkTelegram}
            disabled={isLinkingTg}
            className="w-full bg-[#24A1DE] hover:bg-[#208fca] text-white font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-[#24A1DE]/20 active:scale-[0.98] flex items-center justify-center gap-2"
           >
             {isLinkingTg ? <Loader2 className="animate-spin" size={16} /> : <><MessageCircle size={14} /> Link Telegram Account</>}
           </button>
         )}
      </div>

      {/* Account Mode Switcher */}
      <div className={`bg-slate-900 border rounded-[2.5rem] p-5 space-y-5 transition-all duration-500 ${accountMode === 'REAL' ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-slate-800'}`}>
        <div className="flex justify-between items-center px-1">
          <div className="flex items-center gap-2">
            <Activity size={16} className={accountMode === 'REAL' ? 'text-emerald-500' : 'text-amber-500'} />
            <h3 className="text-xs font-black text-white uppercase tracking-widest">Account Mode</h3>
          </div>
          <div className="flex items-center gap-2">
            {!isLinked && <span className="text-[7px] font-black text-rose-500 uppercase tracking-widest">MT5 Required</span>}
            <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${accountMode === 'REAL' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-amber-500 text-white shadow-lg shadow-amber-500/20'}`}>
              {accountMode}
            </span>
          </div>
        </div>

        <div className="flex bg-slate-950 p-1.5 rounded-2xl gap-2">
          <button 
            onClick={() => handleModeSwitch('DEMO')} 
            className={`flex-1 py-4 rounded-xl text-[10px] font-black uppercase transition-all ${accountMode === 'DEMO' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-700 hover:text-slate-500'}`}
          >
            Demo Account
          </button>
          <button 
            disabled={!isLinked} 
            onClick={() => handleModeSwitch('REAL')} 
            className={`flex-1 py-4 rounded-xl text-[10px] font-black uppercase transition-all ${
              accountMode === 'REAL' 
                ? 'bg-emerald-600 text-white shadow-lg' 
                : isLinked 
                  ? 'text-slate-700 hover:text-slate-500' 
                  : 'text-slate-900 cursor-not-allowed'
            }`}
          >
            Real MT5 Account
          </button>
        </div>
        
        {accountMode === 'REAL' && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl animate-in slide-in-from-top-2 duration-300">
             <div className="flex items-center gap-2 text-emerald-500">
               <ShieldCheck size={14} />
               <span className="text-[9px] font-black uppercase tracking-widest">Institutional Liquidity active</span>
             </div>
          </div>
        )}
      </div>

      {/* MT5 Link Form / Status */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl">
        <div className="flex justify-between items-center mb-5">
           <h3 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-2">
             <Terminal size={14} className="text-blue-500" /> Connect To MT5 Account
           </h3>
           {isLinked && (
             <span className="flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 rounded-lg">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Authorized</span>
             </span>
           )}
        </div>

        {isLinked ? (
          <div className="space-y-4">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-4">
               <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">MT5 ID</p>
                    <p className="text-sm font-black text-white font-mono">{localStorage.getItem('mt5_linked_login') || '---'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">Server</p>
                    <p className="text-[10px] font-black text-slate-400">{localStorage.getItem('mt5_linked_server') || '---'}</p>
                  </div>
               </div>
               <div className="flex items-center gap-2 py-2 border-t border-slate-900">
                  <Database size={12} className="text-blue-500" />
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Bridge Latency: 4ms · Protocol: Secure-JSON</span>
               </div>
            </div>
            <button 
              onClick={handleUnlink}
              className="w-full py-4 border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <XCircle size={16} /> Terminate Bridge
            </button>
          </div>
        ) : (
          <form onSubmit={handleLinkMT5} className="space-y-4">
            <div className="space-y-1.5">
               <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest px-1">Login ID</label>
               <input 
                 type="text" 
                 placeholder="Institutional Login" 
                 className="w-full bg-slate-950 border border-slate-800 rounded-xl py-4 px-4 text-xs font-medium text-white focus:ring-1 focus:ring-blue-500 outline-none transition-all" 
                 value={linkData.login} 
                 onChange={e => setLinkData({...linkData, login: e.target.value})} 
               />
            </div>
            <div className="space-y-1.5">
               <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest px-1">Master Password</label>
               <input 
                 type="password" 
                 placeholder="••••••••" 
                 className="w-full bg-slate-950 border border-slate-800 rounded-xl py-4 px-4 text-xs font-medium text-white focus:ring-1 focus:ring-blue-500 outline-none transition-all" 
                 value={linkData.password} 
                 onChange={e => setLinkData({...linkData, password: e.target.value})} 
               />
            </div>
            <div className="space-y-1.5">
               <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest px-1">Gateway Server</label>
               <select 
                 className="w-full bg-slate-950 border border-slate-800 rounded-xl py-4 px-4 text-xs font-medium text-white focus:ring-1 focus:ring-blue-500 outline-none transition-all appearance-none"
                 value={linkData.server}
                 onChange={e => setLinkData({...linkData, server: e.target.value})}
               >
                  <option value="Luma-Capital-Main">Luma-Capital-Main</option>
                  <option value="Luma-FX-Tier1">Luma-FX-Tier1</option>
                  <option value="MetaQuotes-Demo">MetaQuotes-Demo</option>
               </select>
            </div>
            <button 
              type="submit" 
              disabled={isLinking || !linkData.login || !linkData.password} 
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl text-[10px] uppercase tracking-widest shadow-lg shadow-blue-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLinking ? <Loader2 className="animate-spin" size={16} /> : <><RefreshCw size={14} /> Synchronize Bridge</>}
            </button>
            <p className="text-[7px] text-center font-bold text-slate-600 uppercase tracking-[0.2em] pt-1">
               Secure encryption active. Credentials are never stored in plain text.
            </p>
          </form>
        )}
      </div>

      {/* AI TRADING ENGINE */}
      <div className={`bg-slate-900 border rounded-[2.5rem] p-6 space-y-6 shadow-2xl transition-all duration-700 relative overflow-hidden ${
        strategyType === 'CONSERVATIVE' ? 'border-cyan-500/30' : 
        strategyType === 'AGGRESSIVE' ? 'border-amber-500/30' : 'border-slate-800'
      }`}>
        <div className="flex justify-between items-center relative z-10">
          <div className="flex items-center gap-3">
            <Cpu size={20} className={autoTradeEnabled ? 'text-blue-400' : 'text-slate-600'} />
            <div>
              <h3 className="text-xs font-black text-white uppercase tracking-widest">Auto Execution Settings</h3>
              <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">Autonomous Strategy</p>
            </div>
          </div>
          <button 
            onClick={() => setAutoTradeEnabled(!autoTradeEnabled)}
            className={`w-14 h-7 rounded-full flex items-center px-1.5 transition-all ${autoTradeEnabled ? 'bg-blue-600' : 'bg-slate-800'}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white transition-all ${autoTradeEnabled ? 'translate-x-7' : 'translate-x-0'}`} />
          </button>
        </div>

        {autoTradeEnabled && (
          <div className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500 relative z-10">
            {/* Strategy Selectors */}
            <div className="grid grid-cols-3 gap-2">
              {(['CONSERVATIVE', 'BALANCED', 'AGGRESSIVE'] as StrategyType[]).map(type => (
                <button
                  key={type}
                  onClick={() => applyStrategyPreset(type)}
                  className={`py-3 rounded-2xl border text-[8px] font-black uppercase tracking-tighter transition-all ${
                    strategyType === type ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-950/50 border-slate-800 text-slate-600'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Confidence Slider */}
            <div className="space-y-4">
              <div className="flex justify-between items-end px-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Confidence Floor</span>
                <span className="text-xl font-black font-mono text-white">{aiConfidenceThreshold}%</span>
              </div>
              <input 
                type="range" min="70" max="98" step="1"
                className="w-full h-2 bg-slate-950 rounded-full appearance-none outline-none accent-blue-600"
                value={aiConfidenceThreshold}
                onChange={(e) => setAiConfidenceThreshold(parseInt(e.target.value, 10))}
              />
            </div>

            {/* Execution Protocol */}
            <div className="space-y-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Protocol Priority</span>
              <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-2xl">
                <button onClick={() => setAiOrderTypePreference('MARKET')} className={`py-4 rounded-xl text-[10px] font-black uppercase transition-all ${aiOrderTypePreference === 'MARKET' ? 'bg-blue-600 text-white' : 'text-slate-700'}`}>Instant Market</button>
                <button onClick={() => setAiOrderTypePreference('LIMIT')} className={`py-4 rounded-xl text-[10px] font-black uppercase transition-all ${aiOrderTypePreference === 'LIMIT' ? 'bg-blue-600 text-white' : 'text-slate-700'}`}>Precise Limit</button>
              </div>
            </div>

            {/* Institutional Guardrails */}
            <div className="space-y-4 pt-4 border-t border-slate-800">
               <div className="flex items-center gap-2 mb-2">
                 <Shield className="text-emerald-500" size={14} />
                 <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Institutional Guardrails</h4>
               </div>
               
               <div className="space-y-4">
                 <div className="flex justify-between items-center px-1">
                    <div className="flex items-center gap-2">
                      <Layers size={12} className="text-slate-500" />
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Max Open Positions</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => setAiMaxPositions(Math.max(1, aiMaxPositions - 1))} className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-white">-</button>
                      <span className="text-sm font-black text-white font-mono w-4 text-center">{aiMaxPositions}</span>
                      <button onClick={() => setAiMaxPositions(Math.min(20, aiMaxPositions + 1))} className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-white">+</button>
                    </div>
                 </div>

                 <div className="space-y-2">
                    <div className="flex justify-between items-center px-1">
                      <div className="flex items-center gap-2">
                        <MousePointer2 size={12} className="text-slate-500" />
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Slippage Tolerance</span>
                      </div>
                      <span className="text-xs font-black text-white font-mono">{aiSlippageTolerance} Pips</span>
                    </div>
                    <input 
                      type="range" min="0.5" max="10" step="0.5"
                      className="w-full h-1.5 bg-slate-950 rounded-full appearance-none outline-none accent-emerald-500"
                      value={aiSlippageTolerance}
                      onChange={(e) => setAiSlippageTolerance(parseFloat(e.target.value))}
                    />
                 </div>
               </div>
            </div>
          </div>
        )}
      </div>

      <div className="text-center pb-8 opacity-30">
        <p className="text-[7px] font-bold text-slate-700 uppercase tracking-widest">LumaTrade Terminal v3.4.772-PRO</p>
      </div>
    </div>
  );
};

export default SettingsScreen;
