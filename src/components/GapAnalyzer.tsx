import React, { useState } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { Map, Target, Search, ArrowRight, Zap, Microscope, AlertCircle } from 'lucide-react';
import { geminiService } from '../services/geminiService';

export const GapAnalyzer = ({ currentSkills }: { currentSkills: { name: string; score: number }[] }) => {
  const [role, setRole] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const runAnalysis = async () => {
    if (!role) return;
    setIsLoading(true);
    try {
      const skillsList = currentSkills.map(s => s.name);
      const data = await geminiService.analyzeGap(skillsList, role);
      setAnalysis(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const radarData = currentSkills.map(s => ({
    subject: s.name,
    A: s.score,
    full: 100,
  }));

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      <div className="p-12 bg-slate-900/60 rounded-[50px] border border-white/5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-20 opacity-5 pointer-events-none rotate-12">
           <Target className="w-64 h-64 text-violet-500" />
        </div>
        <div className="relative z-10 flex flex-col lg:flex-row gap-12 items-center">
            <div className="flex-1 space-y-6">
                <div className="inline-flex items-center gap-3 px-4 py-2 bg-violet-500/10 border border-violet-500/20 rounded-full">
                  <Map className="w-4 h-4 text-violet-400" />
                  <span className="text-[10px] font-black text-violet-400 uppercase tracking-widest">Global Career Gap Analysis</span>
                </div>
                <h2 className="text-5xl font-black italic text-white tracking-tighter leading-none">
                  Align with <br/> <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-emerald-400">Industry Standards</span>
                </h2>
                <div className="relative">
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-500" />
                  <input 
                    type="text" 
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Enter target job role (e.g. Senior Frontend Developer)"
                    className="w-full bg-[#030514] border border-white/10 rounded-[32px] pl-16 pr-8 py-8 outline-none focus:border-violet-500/50 transition-all text-2xl font-bold text-white placeholder:text-slate-800"
                  />
                </div>
            </div>
            <button 
              onClick={runAnalysis}
              disabled={isLoading || !role}
              className="px-12 py-8 bg-violet-600 hover:bg-violet-500 disabled:opacity-30 text-white rounded-[32px] font-black text-2xl transition-all shadow-2xl shadow-violet-600/30 flex items-center justify-center gap-4 flex-shrink-0"
            >
              {isLoading ? <Microscope className="animate-spin w-8 h-8" /> : <Zap className="w-8 h-8" />}
              Analyze Gaps
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 h-[500px]">
        <Card className="p-10 flex flex-col items-center justify-center bg-slate-900/40">
           <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-8">Current Skill Geometry</h4>
           <div className="w-full h-full flex items-center justify-center">
             <ResponsiveContainer width="100%" height="100%">
               <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                 <PolarGrid stroke="#1e293b" />
                 <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10, fontWeight: '900' }} />
                 <Radar
                   name="Skills"
                   dataKey="A"
                   stroke="#7c3aed"
                   fill="#7c3aed"
                   fillOpacity={0.6}
                 />
               </RadarChart>
             </ResponsiveContainer>
           </div>
        </Card>

        <Card className="p-10 bg-slate-900/40 space-y-8 overflow-y-auto">
          {analysis ? (
            <div className="space-y-10 animate-in slide-in-from-right-4">
               <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xl font-black text-white italic uppercase">Missing Competencies</h4>
                    <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${analysis.priority === 'High' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                       Priority: {analysis.priority}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     {analysis.missingSkills.map((s: string, i: number) => (
                       <div key={i} className="p-4 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-4">
                          <AlertCircle className="w-4 h-4 text-red-400" />
                          <span className="text-xs font-bold text-slate-300">{s}</span>
                       </div>
                     ))}
                  </div>
               </div>

               <div className="space-y-4">
                  <h4 className="text-xl font-black text-white italic uppercase">Recommended Trajectory</h4>
                  <div className="space-y-3">
                     {analysis.roadmap.map((step: string, i: number) => (
                        <div key={i} className="p-6 bg-violet-600/5 border border-violet-500/10 rounded-2xl flex items-center gap-6 group hover:translate-x-2 transition-transform">
                           <div className="w-10 h-10 border border-violet-500/20 rounded-xl flex items-center justify-center text-xs font-black text-violet-400">
                              0{i+1}
                           </div>
                           <p className="text-sm font-bold text-slate-300">{step}</p>
                           <ArrowRight className="w-4 h-4 text-violet-600 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                     ))}
                  </div>
               </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-40 space-y-4">
               <Map className="w-16 h-16 text-slate-700" />
               <p className="text-xs font-black text-slate-600 uppercase tracking-widest">Input Target Role to Visualize Gap Matrix</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

const Card = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
  <div className={`bg-slate-900/50 backdrop-blur-3xl border border-white/5 rounded-3xl p-6 transition-all ${className}`}>
    {children}
  </div>
);
