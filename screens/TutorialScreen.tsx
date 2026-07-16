
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronRight, ChevronLeft, Zap, BrainCircuit, 
  ShieldCheck, BarChart3, Rocket, Check
} from 'lucide-react';

const TutorialScreen: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: Rocket,
      title: "Terminal Online",
      description: "Welcome to LumaTrade FX. You are now connected to the most advanced neural trading node in the network.",
      color: "text-blue-500",
      bg: "bg-blue-500/10"
    },
    {
      icon: BrainCircuit,
      title: "Meet Alex Core",
      description: "Alex is your AI co-pilot. He interrogates live market data to provide grounded analysis and execution strategies.",
      color: "text-purple-500",
      bg: "bg-purple-500/10"
    },
    {
      icon: BarChart3,
      title: "Live Market HUD",
      description: "Monitor real-time price action across major pairs. Our low-latency bridge ensures you see what the institutions see.",
      color: "text-emerald-500",
      bg: "bg-emerald-500/10"
    },
    {
      icon: ShieldCheck,
      title: "Risk Protocols",
      description: "Every trade is analyzed for risk. Set your confidence thresholds in settings to allow Alex to protect your capital.",
      color: "text-orange-500",
      bg: "bg-orange-500/10"
    }
  ];

  const next = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      navigate('/');
    }
  };

  const prev = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col p-8 overflow-hidden">
      <div className="flex-1 flex flex-col justify-center items-center text-center space-y-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8 flex flex-col items-center"
          >
            <div className={`w-24 h-24 ${steps[step].bg} rounded-[2.5rem] flex items-center justify-center ${steps[step].color} shadow-2xl`}>
              {React.createElement(steps[step].icon, { size: 48 })}
            </div>
            <div className="space-y-4">
              <h2 className="text-2xl font-black text-white uppercase tracking-[0.1em]">{steps[step].title}</h2>
              <p className="text-sm font-medium text-slate-400 leading-relaxed max-w-[280px]">
                {steps[step].description}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Progress Dots */}
        <div className="flex gap-2">
          {steps.map((_, i) => (
            <div 
              key={i} 
              className={`h-1 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-blue-600' : 'w-2 bg-slate-800'}`} 
            />
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-4 pb-8">
        {step > 0 && (
          <button 
            onClick={prev}
            className="w-16 h-16 flex items-center justify-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 active:scale-95 transition-all"
          >
            <ChevronLeft size={24} />
          </button>
        )}
        <button 
          onClick={next}
          className="flex-1 h-16 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[11px] flex items-center justify-center gap-2 shadow-xl shadow-blue-600/20 active:scale-95 transition-all"
        >
          {step === steps.length - 1 ? (
            <>
              Initialize Terminal
              <Check size={18} />
            </>
          ) : (
            <>
              Next Protocol
              <ChevronRight size={18} />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default TutorialScreen;
