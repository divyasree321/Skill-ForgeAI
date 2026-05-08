import React from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { motion } from 'motion/react';
import { Box, Sparkles, Globe, BrainCircuit } from 'lucide-react';

import { TranslatableText } from './TranslatableText';

interface LoginProps {
  onLogin: (user: any) => void;
  t: any;
}

export const Login: React.FC<LoginProps> = ({ onLogin, t }) => {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      onLogin(result.user);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 font-sans relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-violet-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/10 blur-[120px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-xl w-full bg-slate-900/40 border border-white/5 rounded-[48px] p-12 md:p-16 backdrop-blur-3xl text-center space-y-10 relative z-10"
      >
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 mb-4">
            <Sparkles className="w-3 h-3 text-violet-400" />
            <span className="text-[8px] font-black text-violet-400 uppercase tracking-widest"><TranslatableText text="Next-Gen AI Learning Engine" t={t} /></span>
          </div>
          
          <div className="flex justify-center -space-x-4 mb-4">
            <div className="w-16 h-16 bg-violet-600 rounded-3xl rotate-12 flex items-center justify-center border-4 border-slate-900 shadow-2xl">
              <BrainCircuit className="w-8 h-8 text-white" />
            </div>
            <div className="w-16 h-16 bg-emerald-500 rounded-3xl -rotate-12 flex items-center justify-center border-4 border-slate-900 shadow-2xl">
              <Globe className="w-8 h-8 text-white" />
            </div>
          </div>

          <h1 className="text-5xl md:text-6xl font-black text-white italic lowercase tracking-tight">
            SkillForge<span className="text-violet-500">.ai</span>
          </h1>
          <p className="text-slate-400 text-sm font-medium italic max-w-sm mx-auto leading-relaxed">
            <TranslatableText text="Personalized neural learning paths powered by Gemini & adaptive cognitive evaluation." t={t} />
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={handleLogin}
            className="w-full group relative flex items-center justify-center gap-4 bg-white text-black py-5 rounded-[24px] font-black uppercase text-xs tracking-widest hover:bg-violet-500 hover:text-white transition-all duration-500 active:scale-95 overflow-hidden shadow-[0_0_40px_rgba(255,255,255,0.1)]"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative z-10"><TranslatableText text="Continue with Google" t={t} /></span>
            <Box className="w-4 h-4 relative z-10 group-hover:translate-x-1 transition-transform" />
          </button>
          
          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
            <TranslatableText text="By continuing, you agree to the SkillForge Privacy Matrix" t={t} />
          </p>
        </div>

        <div className="pt-10 border-t border-white/5 grid grid-cols-3 gap-8">
          <div>
            <p className="text-lg font-black text-white italic">99.8%</p>
            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest"><TranslatableText text="Accuracy" t={t} /></p>
          </div>
          <div>
            <p className="text-lg font-black text-white italic">420ms</p>
            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest"><TranslatableText text="Latency" t={t} /></p>
          </div>
          <div>
            <p className="text-lg font-black text-white italic">30k+</p>
            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest"><TranslatableText text="Synapses" t={t} /></p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
