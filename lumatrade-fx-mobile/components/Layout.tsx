
import React, { useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LayoutDashboard, MessageSquare, Newspaper, TrendingUp, Settings, CheckCircle2, ShieldAlert, ZapOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LumaIcon } from './Branding';

const Layout: React.FC = () => {
  const { accountMode, setAccountMode, triggerPanic, user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [isPanicking, setIsPanicking] = useState(false);

  const navItems = [
    { icon: LayoutDashboard, path: '/', label: 'Home' },
    { icon: MessageSquare, path: '/chat', label: 'AI' },
    { icon: Newspaper, path: '/news', label: 'News' },
    { icon: TrendingUp, path: '/trades', label: 'Trades' },
    { icon: Settings, path: '/settings', label: 'Tools' },
  ];

  const getPageTitle = () => {
    const active = navItems.find(item => item.path === location.pathname);
    return active ? active.label : 'Terminal';
  };

  const isRealAvailable = !!user?.mt5_linked;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#020617] overflow-hidden">
      {/* Persistent Header */}
      <header className="sticky top-0 z-40 glass-dark border-b border-slate-900/50 px-4 py-3 flex justify-between items-center h-16 shrink-0">
        <div className="flex items-center gap-3">
          <LumaIcon size={32} />
          <div className="flex flex-col">
            <h1 className="text-sm font-black tracking-tighter uppercase leading-none text-white">LumaTrade</h1>
            <span className="text-[9px] text-blue-500 font-bold uppercase tracking-widest mt-1">{getPageTitle()}</span>
          </div>
        </div>

        <div className="flex items-center bg-slate-900/50 p-1 rounded-xl border border-slate-800 h-9">
          <button 
            onClick={() => setAccountMode('DEMO')}
            className={`px-3 h-full rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${accountMode === 'DEMO' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-500'}`}
          >
            Demo
          </button>
          <button 
            disabled={!isRealAvailable}
            onClick={() => setAccountMode('REAL')}
            className={`px-3 h-full rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${accountMode === 'REAL' ? 'bg-emerald-600 text-white shadow-lg' : isRealAvailable ? 'text-slate-500' : 'text-slate-800'}`}
          >
            Real
          </button>
        </div>
      </header>

      {/* Main Internal Scroll Area */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden relative scroll-smooth -webkit-overflow-scrolling-touch">
        <div className="min-h-full">
          <Outlet />
        </div>
      </main>

      {/* Persistent Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 glass-dark border-t border-slate-900/50 px-6 pt-2 pb-8 flex justify-between items-center z-50 h-24 shrink-0 safe-bottom">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `flex flex-col items-center group relative transition-all duration-300 ${isActive ? 'text-blue-500' : 'text-slate-600'}`}
          >
            {({ isActive }) => (
              <>
                {isActive && <div className="absolute -top-3 w-8 h-1 bg-blue-500 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.6)]" />}
                <item.icon size={20} className={isActive ? 'scale-110' : ''} />
                <span className="text-[8px] mt-1.5 uppercase font-black tracking-widest">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default Layout;
