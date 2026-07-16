
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  ShieldCheck, ShieldAlert, Lock, Globe, 
  Clock, AlertTriangle, CheckCircle2, 
  Activity, Terminal, Database, Fingerprint
} from 'lucide-react';
import { motion } from 'motion/react';

interface AuditLog {
  id: number;
  event: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILURE';
  ip: string;
  time: string;
  location: string;
}

const AuditScreen: React.FC = () => {
  const { data: logs = [] } = useQuery<AuditLog[]>({
    queryKey: ['audit-logs'],
    queryFn: async () => {
      return [
        { id: 1, event: 'Neural Uplink Established', status: 'SUCCESS', ip: '192.168.1.105', time: '2026-02-21T11:30:00Z', location: 'London, UK' },
        { id: 2, event: 'Biometric Verification', status: 'SUCCESS', ip: '192.168.1.105', time: '2026-02-21T11:29:45Z', location: 'London, UK' },
        { id: 3, event: 'Unauthorized Access Attempt', status: 'FAILURE', ip: '45.12.88.21', time: '2026-02-21T04:12:10Z', location: 'Moscow, RU' },
        { id: 4, event: 'API Key Rotation', status: 'SUCCESS', ip: 'SYSTEM', time: '2026-02-20T00:00:00Z', location: 'Cloud Node' },
        { id: 5, event: 'High Volatility Alert', status: 'WARNING', ip: 'ALEX_CORE', time: '2026-02-19T15:20:00Z', location: 'Market Feed' },
      ];
    }
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUCCESS': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      case 'WARNING': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'FAILURE': return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      default: return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SUCCESS': return <CheckCircle2 size={14} />;
      case 'WARNING': return <AlertTriangle size={14} />;
      case 'FAILURE': return <ShieldAlert size={14} />;
      default: return <Activity size={14} />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-y-auto no-scrollbar pb-24">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-800/50 glass sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600/10 border border-blue-500/20 rounded-xl flex items-center justify-center text-blue-500">
            <ShieldCheck size={20} />
          </div>
          <h2 className="text-sm font-black text-white uppercase tracking-widest">Security Audit</h2>
        </div>
      </div>

      <div className="p-5 space-y-8">
        {/* Security Score */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-[2rem] p-6 space-y-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Node Integrity</p>
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">Optimal</h3>
            </div>
            <div className="w-16 h-16 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 flex items-center justify-center">
              <span className="text-sm font-black text-emerald-500">98%</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
              <Fingerprint size={16} className="text-blue-500" />
              <p className="text-[9px] font-black text-slate-500 uppercase">Biometrics</p>
              <p className="text-xs font-bold text-white uppercase">Active</p>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
              <Lock size={16} className="text-blue-500" />
              <p className="text-[9px] font-black text-slate-500 uppercase">Encryption</p>
              <p className="text-xs font-bold text-white uppercase">AES-256</p>
            </div>
          </div>
        </div>

        {/* Audit Logs */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Terminal size={14} className="text-slate-500" />
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">System Logs</h3>
          </div>

          <div className="space-y-3">
            {logs.map((log, i) => (
              <motion.div 
                key={log.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="p-4 bg-slate-900/30 border border-slate-800/50 rounded-2xl space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${getStatusColor(log.status)}`}>
                      {getStatusIcon(log.status)}
                    </div>
                    <div>
                      <h4 className="text-[11px] font-black text-white uppercase">{log.event}</h4>
                      <p className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">{log.location} • {log.ip}</p>
                    </div>
                  </div>
                  <div className="text-[9px] font-bold text-slate-700 uppercase">
                    {new Date(log.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Database Status */}
        <div className="p-4 bg-blue-600/5 border border-blue-500/10 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database size={16} className="text-blue-500" />
            <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Neural Cache Status</span>
          </div>
          <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
            Synchronized
          </span>
        </div>
      </div>
    </div>
  );
};

export default AuditScreen;
