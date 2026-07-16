
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  User, Mail, Phone, Globe, 
  Shield, LogOut, ChevronRight, 
  CreditCard, Bell, Moon, Languages,
  Camera, Edit3, Award
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';

const ProfileScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, accountMode, setAccountMode } = useAuth();

  const handleLogout = () => {
    if (confirm("Terminate session and disconnect from neural uplink?")) {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-y-auto no-scrollbar pb-24">
      {/* Header */}
      <div className="px-5 py-8 flex flex-col items-center space-y-4 bg-gradient-to-b from-slate-900 to-slate-950 border-b border-slate-800/50">
        <div className="relative">
          <div className="w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center text-white shadow-2xl shadow-blue-600/20 overflow-hidden">
            <User size={48} />
          </div>
          <button className="absolute bottom-0 right-0 w-8 h-8 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center text-blue-500 shadow-lg active:scale-90 transition-all">
            <Camera size={16} />
          </button>
        </div>
        
        <div className="text-center space-y-1">
          <h2 className="text-xl font-black text-white uppercase tracking-widest">{user?.username || 'Operator'}</h2>
          <div className="flex items-center gap-2 justify-center">
            <Award size={12} className="text-blue-500" />
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Elite Tier Member</span>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-8">
        {/* Account Mode Switcher */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-[2rem] p-1 flex">
          <button 
            onClick={() => setAccountMode('DEMO')}
            className={`flex-1 py-3 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${accountMode === 'DEMO' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-500'}`}
          >
            Demo Node
          </button>
          <button 
            onClick={() => setAccountMode('REAL')}
            className={`flex-1 py-3 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${accountMode === 'REAL' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'text-slate-500'}`}
          >
            Live Node
          </button>
        </div>

        {/* Settings Groups */}
        <div className="space-y-6">
          <section className="space-y-3">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Personal Protocols</h3>
            <div className="space-y-2">
              {[
                { icon: Mail, label: "Email Identity", value: user?.email || "Not Set" },
                { icon: Phone, label: "Telegram Uplink", value: "Linked" },
                { icon: Globe, label: "Regional Node", value: "London (LD4)" }
              ].map((item, i) => (
                <div key={i} className="p-4 bg-slate-900/30 border border-slate-800/50 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <item.icon size={18} className="text-slate-600" />
                    <div className="flex flex-col">
                      <span className="text-[11px] font-black text-white uppercase">{item.label}</span>
                      <span className="text-[9px] font-bold text-slate-600 uppercase">{item.value}</span>
                    </div>
                  </div>
                  <Edit3 size={14} className="text-slate-800" />
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Preferences</h3>
            <div className="space-y-2">
              {[
                { icon: Bell, label: "Notification Matrix" },
                { icon: CreditCard, label: "Withdrawal Methods" },
                { icon: Moon, label: "Interface Theme" },
                { icon: Languages, label: "System Language" }
              ].map((item, i) => (
                <button key={i} className="w-full p-4 bg-slate-900/30 border border-slate-800/50 rounded-2xl flex items-center justify-between active:bg-slate-900 transition-colors group">
                  <div className="flex items-center gap-3">
                    <item.icon size={18} className="text-slate-600 group-hover:text-blue-500 transition-colors" />
                    <span className="text-[11px] font-black text-white uppercase">{item.label}</span>
                  </div>
                  <ChevronRight size={16} className="text-slate-800" />
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Logout */}
        <button 
          onClick={handleLogout}
          className="w-full py-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-500 text-[11px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2 active:bg-rose-500 active:text-white transition-all"
        >
          <LogOut size={16} />
          Terminate Session
        </button>

        <div className="text-center pt-4">
          <p className="text-[9px] font-bold text-slate-800 uppercase tracking-[0.3em]">
            LumaTrade Global • Member since 2026
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProfileScreen;
