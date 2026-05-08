
import React from 'react';
import { motion } from 'motion/react';
import { Briefcase, BrainCircuit, ExternalLink } from 'lucide-react';
import { Skill } from '../types';

import { TranslatableText } from './TranslatableText';

interface Props {
  skills: Skill[];
  goal: string;
  projects?: string[];
  userName: string;
  t: any;
}

export const ResumeBuilder: React.FC<Props> = ({ skills, goal, projects = [], userName = 'Learner', t }) => {
  const safeUserName = userName || 'Learner';
  const displayGoal = goal || 'Professional';

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-10">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-black italic text-white uppercase tracking-tighter"><TranslatableText text="AI-Enhanced Portfolio" t={t} /></h2>
        <button className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest shadow-xl shadow-violet-600/20 transition-all">
          <ExternalLink className="w-3 h-3" />
          <TranslatableText text="Export Live Link" t={t} />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Sidebar */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-white/5 rounded-3xl p-8 space-y-6 text-center">
            <div className="w-24 h-24 bg-gradient-to-br from-violet-500 to-emerald-500 rounded-[40px] mx-auto flex items-center justify-center text-4xl font-black text-white italic">
              {safeUserName[0]}
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-black text-white uppercase tracking-tight">{safeUserName}</h3>
              <p className="text-xs font-bold text-violet-400 uppercase tracking-widest italic"><TranslatableText text={displayGoal} t={t} /> <TranslatableText text="Specialist" t={t} /></p>
            </div>
          </div>

          <div className="bg-slate-900 border border-white/5 rounded-3xl p-8 space-y-6">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest"><TranslatableText text="Skill Matrix" t={t} /></p>
            <div className="space-y-4">
              {skills.map((skill, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-tight">
                    <span className="text-slate-300"><TranslatableText text={skill.name} t={t} /></span>
                    <span className="text-emerald-400"><TranslatableText text="Lvl" t={t} /> {skill.level}</span>
                  </div>
                  <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (skill.xp / 1000) * 100)}%` }}
                      className="h-full bg-gradient-to-r from-violet-500 to-emerald-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-slate-900 border border-white/5 rounded-3xl p-10 space-y-8">
            <div className="flex items-center gap-4">
              <BrainCircuit className="w-6 h-6 text-violet-400" />
              <h3 className="text-xl font-black text-white uppercase tracking-tight"><TranslatableText text="Professional Summary" t={t} /></h3>
            </div>
            <p className="text-slate-400 leading-relaxed italic text-lg">
              "<TranslatableText text="Dedicated professional with verified expertise in" t={t} /> <TranslatableText text={displayGoal} t={t} />, <TranslatableText text="demonstrated through a structured 3-phase curriculum and real-world project builds." t={t} />"
            </p>
          </div>

          <div className="bg-slate-900 border border-white/5 rounded-3xl p-10 space-y-8">
            <div className="flex items-center gap-4">
              <Briefcase className="w-6 h-6 text-emerald-400" />
              <h3 className="text-xl font-black text-white uppercase tracking-tight"><TranslatableText text="Verified Projects" t={t} /></h3>
            </div>
            <div className="space-y-6">
              {(projects.length > 0 ? projects : ['Smart Data Engine', 'Neural Hub Client', 'Legacy Core Migration']).map((proj, i) => (
                <div key={i} className="group p-6 bg-white/5 rounded-2xl border border-white/5 hover:border-emerald-500/30 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-lg font-black text-white group-hover:text-emerald-400 transition-colors uppercase italic"><TranslatableText text={proj} t={t} /></h4>
                    <span className="bg-emerald-500/10 text-emerald-400 text-[8px] font-black uppercase px-2 py-1 rounded"><TranslatableText text="Verified Build" t={t} /></span>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed"><TranslatableText text="Completed as capstone demonstration for advanced" t={t} /> <TranslatableText text={displayGoal} t={t} /> <TranslatableText text="certification." t={t} /></p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
