
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react';

const TermsScreen: React.FC = () => {
  const navigate = useNavigate();

  const sections = [
    {
      title: "1. Neural Uplink Agreement",
      content: "By accessing the LumaTrade terminal, you acknowledge that trading involves significant risk. Alex Core provides probabilistic analysis, not financial advice."
    },
    {
      title: "2. Data Encryption",
      content: "All communications between your node and our central servers are encrypted using AES-256 standards. We do not store your master keys."
    },
    {
      title: "3. Execution Protocols",
      content: "Market conditions can change rapidly. LumaTrade is not responsible for slippage or execution delays during periods of extreme volatility."
    },
    {
      title: "4. Privacy Standards",
      content: "Your trading data is used solely to improve Alex Core's neural models. We never sell operator identities to third-party institutions."
    }
  ];

  return (
    <div className="flex flex-col h-full bg-slate-950 overflow-y-auto no-scrollbar">
      {/* Header */}
      <div className="px-5 py-4 flex items-center gap-4 border-b border-slate-800/50 glass sticky top-0 z-30">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 flex items-center justify-center bg-slate-900 border border-slate-800 rounded-xl text-slate-400 active:scale-95 transition-all"
        >
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-sm font-black text-white uppercase tracking-widest">Legal Protocols</h2>
      </div>

      <div className="p-6 space-y-8">
        <div className="flex flex-col items-center text-center space-y-4 py-8">
          <div className="w-16 h-16 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-center text-blue-500">
            <Shield size={32} />
          </div>
          <h1 className="text-xl font-black text-white uppercase tracking-widest">Operator Terms</h1>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Last Updated: Feb 2026</p>
        </div>

        <div className="space-y-8">
          {sections.map((section, i) => (
            <div key={i} className="space-y-3">
              <h3 className="text-[11px] font-black text-blue-500 uppercase tracking-widest">{section.title}</h3>
              <p className="text-xs font-medium text-slate-400 leading-relaxed">
                {section.content}
              </p>
            </div>
          ))}
        </div>

        <div className="p-6 bg-amber-500/5 border border-amber-500/10 rounded-[2rem] space-y-4">
          <div className="flex items-center gap-2 text-amber-500">
            <AlertTriangle size={18} />
            <span className="text-[10px] font-black uppercase tracking-widest">Risk Warning</span>
          </div>
          <p className="text-[11px] font-medium text-amber-500/70 leading-relaxed">
            Forex trading carries a high level of risk to your capital and you should only trade with money you can afford to lose. Ensure you fully understand the risks involved.
          </p>
        </div>

        <div className="py-8">
          <button 
            onClick={() => navigate(-1)}
            className="w-full py-4 bg-slate-900 border border-slate-800 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 active:scale-95 transition-all"
          >
            <CheckCircle2 size={16} />
            Acknowledge Protocols
          </button>
        </div>
      </div>
    </div>
  );
};

export default TermsScreen;
