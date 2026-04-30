
import React from 'react';
import { Card } from './ui/Card';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { Skill, MemoryCommit } from '../types';
import { GitPullRequest, Award, Zap, TrendingUp, Target, ShieldAlert, AlertCircle, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';

interface DetailedAnalyticsProps {
  skills: Skill[];
  commits: MemoryCommit[];
  score: number;
}

export const DetailedAnalytics: React.FC<DetailedAnalyticsProps> = ({ skills, commits, score }) => {
  // Process mastery data for the chart
  const masteryData = commits
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    .map(c => ({
      time: new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      xp: c.state.xp,
      level: c.state.level,
      score: c.state.xp // Using XP as a proxy for cumulative performance score in historical commits
    }));

  // Analyze weak areas from performanceData across all commits
  const performanceTrends: Record<string, { totalScore: number, count: number }> = {};
  
  commits.forEach(commit => {
    commit.state.performanceData?.forEach(pd => {
      if (!performanceTrends[pd.topic]) {
        performanceTrends[pd.topic] = { totalScore: 0, count: 0 };
      }
      performanceTrends[pd.topic].totalScore += pd.score;
      performanceTrends[pd.topic].count += 1;
    });
  });

  const weakAreas = Object.entries(performanceTrends)
    .map(([topic, data]) => ({
      topic,
      averageScore: Math.round(data.totalScore / data.count),
      frequency: data.count
    }))
    .filter(a => a.averageScore < 75) // Threshold for "weak area"
    .sort((a, b) => a.averageScore - b.averageScore);

  // Simple Skill Tree grouping (by dependencies)
  // We'll group skills that have no dependencies as "Roots" and others as children
  const roots = skills.filter(s => !s.dependencies || s.dependencies.length === 0);
  const children = skills.filter(s => s.dependencies && s.dependencies.length > 0);

  return (
    <div className="space-y-12 pb-20 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      <div className="flex items-center gap-6">
         <div className="w-16 h-16 rounded-3xl bg-violet-500/10 flex items-center justify-center border border-violet-500/20 shadow-2xl shadow-violet-500/10">
            <TrendingUp className="w-8 h-8 text-violet-400" />
         </div>
         <h2 className="text-4xl font-black italic text-white tracking-tighter uppercase">Advanced Learning Insights</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Mastery Over Time Graph */}
        <Card className="lg:col-span-8 p-8 bg-slate-900/40 border-white/5 space-y-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h4 className="text-lg font-black text-white italic uppercase tracking-tighter">Mastery Velocity</h4>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Growth in XP and verified competencies</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-violet-500" />
                <span className="text-[8px] font-black text-slate-400 uppercase">XP Growth</span>
              </div>
            </div>
          </div>
          
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={masteryData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorXp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" vertical={false} />
                <XAxis 
                  dataKey="time" 
                  stroke="#4a5568" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  stroke="#4a5568" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ fontSize: '10px', fontWeight: 'bold' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="xp" 
                  stroke="#8b5cf6" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorXp)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Level Stats */}
        <Card className="lg:col-span-4 p-8 flex flex-col justify-between border-violet-500/10 bg-gradient-to-tr from-violet-500/5 to-transparent">
           <div className="space-y-8">
              <h4 className="text-lg font-black text-white italic uppercase tracking-tighter">Engagement Metrics</h4>
              <div className="space-y-10">
                 {[
                   { label: 'Neural Activity', val: 0.85, color: 'bg-violet-500', icon: Zap },
                   { label: 'Memory Retention', val: 0.92, color: 'bg-emerald-500', icon: Target },
                   { label: 'Strategic Alignment', val: 0.78, color: 'bg-blue-500', icon: GitPullRequest }
                 ].map((item, i) => (
                   <div key={i} className="space-y-4">
                     <div className="flex justify-between items-center text-[10px] font-black uppercase">
                        <div className="flex items-center gap-2 text-slate-400">
                          <item.icon className="w-3 h-3" />
                          <span>{item.label}</span>
                        </div>
                        <span className="text-white">{Math.round(item.val * 100)}%</span>
                     </div>
                     <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${item.val * 100}%` }}
                          transition={{ duration: 1.5, delay: i * 0.2 }}
                          className={`h-full ${item.color} rounded-full shadow-[0_0_10px_rgba(139,92,246,0.3)]`} 
                        />
                     </div>
                   </div>
                 ))}
              </div>
           </div>
           <div className="pt-10 border-t border-white/5 space-y-4">
              <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Mastery Multiplier</p>
              <div className="flex items-baseline gap-2">
                <p className="text-6xl font-black text-white italic tracking-tighter">x{((score / 1000) + 1).toFixed(1)}</p>
                <span className="text-emerald-400 text-xs font-black uppercase animate-pulse">Optimal</span>
              </div>
           </div>
        </Card>
      </div>

      {/* Weak Areas / Growth Opportunities */}
      {weakAreas.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            <h4 className="text-xl font-black text-white italic uppercase tracking-tighter">Strategic Growth Opportunities</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {weakAreas.map((area, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="p-6 bg-amber-500/5 border-amber-500/20 space-y-4 hover:bg-amber-500/10 transition-colors group">
                  <div className="flex justify-between items-start">
                    <div className="p-2 bg-amber-500/20 rounded-lg">
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-black text-white italic">{area.averageScore}%</p>
                      <p className="text-[8px] font-bold text-amber-500/60 uppercase tracking-widest">Avg Efficiency</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h5 className="text-sm font-black text-white uppercase tracking-tight line-clamp-1">{area.topic}</h5>
                    <p className="text-[10px] text-slate-500 font-medium italic">Analyzed through {area.frequency} evaluation snapshots</p>
                  </div>
                  <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Priority: {area.averageScore < 50 ? 'Critical' : 'Moderate'}</span>
                    <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-amber-400 transition-colors" />
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Skill Progression Tree */}
      <Card className="p-10 bg-slate-900/40 border-white/5 space-y-10">
        <div className="space-y-2">
          <h4 className="text-lg font-black text-white italic uppercase tracking-tighter">Skill Acquisition Tree</h4>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Dependency mapping and hierarchical mastery</p>
        </div>

        <div className="flex flex-col gap-12 relative">
          {/* Roots */}
          <div className="flex flex-wrap justify-center gap-8">
            {roots.map((root, i) => (
              <div key={i} className="flex flex-col items-center gap-4 relative">
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="px-6 py-4 bg-violet-600/10 border border-violet-500/30 rounded-2xl flex items-center gap-3 shadow-xl backdrop-blur-sm z-10"
                >
                  <Award className="w-4 h-4 text-violet-400" />
                  <span className="text-xs font-black text-white uppercase tracking-wider">{root.name}</span>
                </motion.div>
                
                {/* Connecting Lines for children */}
                {children.some(child => child.dependencies?.includes(root.name)) && (
                   <div className="w-0.5 h-12 bg-gradient-to-b from-violet-500/30 to-transparent" />
                )}
              </div>
            ))}
          </div>

          {/* Children (1st Level) */}
          <div className="flex flex-wrap justify-center gap-6">
            {children.map((child, i) => (
              <motion.div 
                key={i}
                whileHover={{ scale: 1.05 }}
                className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl flex items-center gap-2 shadow-lg backdrop-blur-sm"
              >
                <div className={`w-2 h-2 rounded-full ${child.level > 50 ? 'bg-emerald-500' : 'bg-slate-500 opacity-30'}`} />
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-tight">{child.name}</span>
                <span className="text-[8px] font-black text-slate-600 ml-2">{child.level}%</span>
              </motion.div>
            ))}
          </div>

          {/* Decorative background grid */}
          <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" 
            style={{ 
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '40px 40px'
            }} 
          />
        </div>
      </Card>
    </div>
  );
};
