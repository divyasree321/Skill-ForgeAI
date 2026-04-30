import React, { useState } from 'react';
import { Rocket, Construction, Code, CheckCircle2, Trophy, ArrowRight, Zap } from 'lucide-react';
import { apiService } from '../services/apiService';

interface SimulationTask {
  title: string;
  description: string;
  tasks: string[];
  xpReward: number;
}

export const SimulationMode = ({ goal, onComplete }: { goal: string; onComplete: (xp: number) => void }) => {
  const [task, setTask] = useState<SimulationTask | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<number[]>([]);

  const startSimulation = async () => {
    setIsLoading(true);
    try {
      const data = await apiService.simulate(goal, 'Senior Architect');
      setTask(data);
      setProgress([]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTask = (index: number) => {
    setProgress(prev => 
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const submitSimulation = () => {
    if (task && progress.length === task.tasks.length) {
      onComplete(task.xpReward);
      setTask(null);
    }
  };

  return (
    <div className="space-y-10 py-6 animate-in slide-in-from-bottom-4">
      {!task ? (
        <div className="text-center space-y-8 p-12 bg-slate-900/60 rounded-[40px] border border-white/10 shadow-2xl">
          <div className="w-24 h-24 bg-violet-600/10 rounded-[30px] flex items-center justify-center mx-auto border border-violet-500/20 shadow-2xl shadow-violet-600/10">
            <Rocket className="w-12 h-12 text-violet-400" />
          </div>
          <div className="space-y-4">
            <h2 className="text-4xl font-black italic text-white uppercase tracking-tighter">Enter Immersion Core</h2>
            <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] max-w-sm mx-auto">
              Simulate actual technical missions tailored to your current trajectory
            </p>
          </div>
          <button 
            onClick={startSimulation}
            disabled={isLoading}
            className="px-12 py-6 bg-violet-600 hover:bg-violet-500 text-white font-black uppercase tracking-widest rounded-3xl transition-all shadow-2xl shadow-violet-600/20 active:scale-95 disabled:opacity-50"
          >
            {isLoading ? 'Decrypting Mission...' : 'Generate New Mission'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-8">
            <div className="p-10 bg-slate-900/80 rounded-[40px] border border-white/5 space-y-8">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest font-mono">Mission Protocol Active</span>
                  <h3 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">{task.title}</h3>
                </div>
                <div className="p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 flex flex-col items-center">
                  <Zap className="w-5 h-5 text-emerald-400 mb-1" />
                  <span className="text-xs font-black text-white">+{task.xpReward} XP</span>
                </div>
              </div>
              
              <p className="text-slate-400 text-lg font-medium leading-relaxed italic border-l-4 border-violet-500/30 pl-6">
                "{task.description}"
              </p>

                <div className="space-y-4 pt-4">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Operational Tasks</p>
                <div className="space-y-3">
                  {task.tasks?.map((t, i) => (
                    <button 
                      key={i} 
                      onClick={() => toggleTask(i)}
                      className={`w-full p-6 flex justify-between items-center bg-white/2 border-2 rounded-2xl transition-all ${
                        progress.includes(i) ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/5 hover:border-white/20'
                      }`}
                    >
                      <span className={`font-bold transition-colors ${progress.includes(i) ? 'text-white' : 'text-slate-400'}`}>{t}</span>
                      {progress.includes(i) ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <ArrowRight className="w-5 h-5 text-slate-600" />}
                    </button>
                  ))}
                  {(!task.tasks || task.tasks.length === 0) && (
                    <div className="p-10 text-center border-2 border-dashed border-white/5 rounded-2xl">
                      <p className="text-slate-500 text-sm font-bold uppercase">No tasks generated for this mission.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="p-8 bg-slate-900/60 rounded-[30px] border border-white/5 space-y-6">
              <h4 className="text-xs font-black text-white uppercase tracking-widest">In-Mission Performance</h4>
              <div className="space-y-4">
                 <div>
                    <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase mb-2">
                       <span>Completion Status</span>
                       <span>{task.tasks?.length ? Math.round((progress.length / task.tasks.length) * 100) : 0}%</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                       <div 
                         className="h-full bg-emerald-500 transition-all duration-300" 
                         style={{ width: `${task.tasks?.length ? (progress.length / task.tasks.length) * 100 : 0}%` }} 
                       />
                    </div>
                 </div>
                 <div className="pt-4 grid grid-cols-2 gap-4">
                    <div className="text-center p-4 bg-white/5 rounded-2xl">
                       <p className="text-xl font-black text-white">{progress.length}</p>
                       <p className="text-[9px] font-black text-slate-600 uppercase">Deployed</p>
                    </div>
                    <div className="text-center p-4 bg-white/5 rounded-2xl">
                       <p className="text-xl font-black text-slate-400">{(task.tasks?.length || 0) - progress.length}</p>
                       <p className="text-[9px] font-black text-slate-600 uppercase">Remaining</p>
                    </div>
                 </div>
              </div>
              <button 
                onClick={submitSimulation}
                disabled={!task.tasks || progress.length < task.tasks.length}
                className="w-full py-5 bg-white text-black font-black uppercase tracking-widest rounded-3xl transition-all shadow-xl shadow-white/5 disabled:opacity-20 flex items-center justify-center gap-3"
              >
                <Trophy className="w-5 h-5" />
                Audit & Finalize
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
