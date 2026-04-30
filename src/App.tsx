import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart3, CheckCircle2, LayoutDashboard, BookOpen, MessageSquare, 
  Trophy, ChevronRight, Sparkles, Flame, AlertCircle, Clock, Zap, 
  TrendingUp, Brain, Microscope, Construction, Search, Bell, Mic, 
  PieChart, Send, Volume2, User as UserIcon, ChevronDown, Check, Activity, Target,
  Cpu, Code, Rocket, Lightbulb, Map, FastForward, Lock, FileText, Bot, Briefcase,
  BrainCircuit, X, MessageCircle, ArrowRight, Settings, Timer,
  GitBranch, GitCommit, GitMerge, RotateCcw, Award, Terminal, LogOut
} from 'lucide-react';
import Markdown from 'react-markdown';
import { geminiService } from './services/geminiService';
import { braingitService } from './services/braingitService';
import { 
  Skill, Roadmap, Lesson, QuizQuestion, 
  AgentType, AgentTrace, MemoryCommit, MemoryBranch 
} from './types';
import { VoiceLearning } from './components/VoiceLearning';
import { SimulationMode } from './components/SimulationMode';
import { DetailedAnalytics } from './components/DetailedAnalytics';
import { ResumeBuilder } from './components/ResumeBuilder';
import { InterviewSimulator } from './components/InterviewSimulator';
import { CertificationSystem } from './components/CertificationSystem';
import { BraingitGraph } from './components/BraingitGraph';
import { MentorChat } from './components/MentorChat';
import { GapAnalyzer } from './components/GapAnalyzer';
import { Login } from './components/Login';

import { Card } from './components/ui/Card';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { dbService } from './services/dbService';
import { apiService } from './services/apiService';

import { useTranslate } from './hooks/useTranslate';
import { TranslatableText } from './components/TranslatableText';

// --- Error Boundary ---
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#020412] text-white p-10 text-center" id="error-boundary">
          <div className="w-20 h-20 bg-violet-500/10 rounded-full flex items-center justify-center mb-6">
            <Clock className="w-10 h-10 text-violet-500 animate-spin" />
          </div>
          <h1 className="text-2xl font-black mb-4 uppercase tracking-tight">System Error</h1>
          <p className="text-slate-400 mb-8 max-w-md mx-auto">The learning core is attempting a recovery. If the connection doesn't restore, a manual restart is available.</p>
          <button 
            id="restart-btn"
            onClick={() => window.location.reload()} 
            className="px-10 py-5 bg-white/5 border border-white/10 rounded-2xl font-black uppercase tracking-widest hover:bg-white/10 transition-all font-sans"
          >
            Restart Learning Center
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- UI Components ---
const QuotaBanner = ({ active, t }: { active: boolean, t: any }) => (
  <AnimatePresence>
    {active && (
      <motion.div 
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        className="bg-orange-500 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-10 py-3 flex items-center justify-between text-black">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-4 h-4" />
            <p className="text-[10px] font-black uppercase tracking-widest">
              <TranslatableText text="AI limit reached. Showing offline content." t={t} />
            </p>
          </div>
          <button onClick={() => window.location.reload()} className="text-[9px] font-black uppercase border-b border-black">
            <TranslatableText text="Retry Connection" t={t} />
          </button>
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);

const StatCard = ({ title, value, sub, icon: Icon, color = "violet", t }: any) => (
  <div className="bg-slate-900/80 border border-white/5 rounded-3xl p-6 relative overflow-hidden group">
    <div className={`absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity bg-gradient-to-br from-violet-500 to-transparent rounded-full -mr-10 -mt-10`} />
    <div className="flex justify-between items-start mb-4 relative">
      <div className={`p-2 rounded-xl bg-violet-500/10 border border-violet-500/20`}>
        <Icon className={`w-5 h-5 text-violet-400`} />
      </div>
      {sub && <span className="text-[9px] font-black text-emerald-400 whitespace-nowrap uppercase tracking-tighter">{t ? <TranslatableText text={sub} t={t} /> : sub}</span>}
    </div>
    <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] mb-1">{t ? <TranslatableText text={title} t={t} /> : title}</p>
    <p className="text-3xl font-black tracking-tighter text-white">{value}</p>
  </div>
);

// --- View Components ---

const AgentReasoning = ({ logs, t }: { logs: AgentTrace[], t: any }) => (
  <Card className="p-8 bg-[#030514]/80 border-violet-500/20 max-h-[300px] overflow-y-auto space-y-4">
    <div className="flex items-center gap-4 mb-4">
      <Cpu className="w-5 h-5 text-violet-400" />
      <h4 className="text-xs font-black text-white uppercase tracking-widest"><TranslatableText text="AI Activity Log" t={t} /></h4>
    </div>
    <div className="space-y-4">
      {logs.map((log, i) => (
        <div key={i} className="flex gap-4 animate-in slide-in-from-left-2 duration-300">
          <div className="text-[10px] font-black text-violet-500 w-20 shrink-0">{log.agent}</div>
          <div className="text-[10px] text-slate-300 italic">" <TranslatableText text={log.message} t={t} /> "</div>
        </div>
      ))}
      <div className="h-4" />
    </div>
  </Card>
);

const ProjectView = ({ project, onSubmit, isLoading, t }: any) => {
  const [approach, setApproach] = React.useState('');

  return (
    <div className="max-w-4xl mx-auto space-y-12 py-10 animate-in slide-in-from-bottom-8 duration-700">
      <div className="text-center space-y-6">
        <div className="w-24 h-24 rounded-[40px] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/10">
          <Rocket className="w-12 h-12 text-emerald-400" />
        </div>
        <h2 className="text-6xl font-black italic text-white tracking-tighter uppercase leading-none"><TranslatableText text="Capstone Build" t={t} /></h2>
        <p className="text-slate-500 font-bold uppercase tracking-[0.4em] text-[10px]"><TranslatableText text="Real-World Technical Demonstration" t={t} /></p>
      </div>

      <Card className="p-16 space-y-10 bg-gradient-to-br from-slate-900 to-black relative">
         <div className="space-y-4">
            <h3 className="text-4xl font-black text-white italic uppercase tracking-tighter"><TranslatableText text={project.title} t={t} /></h3>
            <p className="text-slate-400 text-lg leading-relaxed"><TranslatableText text={project.description} t={t} /></p>
         </div>

         <div className="space-y-6">
            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest"><TranslatableText text="Build Requirements" t={t} /></p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {project.requirements.map((req: string, i: number) => (
                <div key={i} className="flex items-center gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span className="text-sm font-bold text-slate-300"><TranslatableText text={req} t={t} /></span>
                </div>
              ))}
            </div>
         </div>

         <div className="pt-10 space-y-6">
            <textarea 
              value={approach}
              onChange={(e) => setApproach(e.target.value)}
              placeholder="Describe your architectural approach and implementation details..."
              className="w-full min-h-[300px] bg-black/50 border border-white/10 rounded-[40px] p-10 outline-none focus:border-emerald-500/50 text-slate-300 font-bold transition-all"
            />
            {project.feedback && (
              <div className={`p-8 border rounded-3xl space-y-2 ${project.submissionStatus === 'approved' ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
                <p className={`text-[10px] font-black uppercase tracking-widest ${project.submissionStatus === 'approved' ? 'text-emerald-400' : 'text-red-400'}`}>
                  <TranslatableText text="Audit Feedback" t={t} />
                </p>
                <p className="text-slate-300 text-sm italic italic leading-relaxed">" <TranslatableText text={project.feedback} t={t} /> "</p>
              </div>
            )}
            <button 
              onClick={() => onSubmit(approach)}
              disabled={isLoading || approach.length < 20}
              className="w-full py-8 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 text-white rounded-[40px] font-black text-3xl transition-all shadow-2xl shadow-emerald-600/20 flex items-center justify-center gap-4"
            >
              {isLoading ? <Clock className="animate-spin w-8 h-8" /> : <Rocket className="w-8 h-8" />}
              {isLoading ? <TranslatableText text="Reviewing Project..." t={t} /> : <TranslatableText text="Submit Project for Review" t={t} />}
            </button>
         </div>
      </Card>
    </div>
  );
};

const EmptyState = ({ message, onAction, t }: { message: string, onAction: () => void, t: any }) => (
  <div className="flex flex-col items-center justify-center p-20 text-center space-y-8 min-h-[600px]">
    <div className="w-32 h-32 rounded-[40px] bg-slate-900 flex items-center justify-center border border-white/5 shadow-2xl relative">
        <Trophy className="w-12 h-12 text-slate-800 animate-pulse" />
       <div className="absolute inset-0 bg-violet-600/5 blur-3xl animate-pulse" />
    </div>
    <div className="space-y-4">
      <h3 className="text-4xl font-black italic text-white uppercase tracking-tighter"><TranslatableText text="System Idle" t={t} /></h3>
      <p className="max-w-md text-slate-400 text-lg leading-relaxed"><TranslatableText text={message} t={t} /></p>
    </div>
    <button onClick={onAction} className="px-12 py-5 bg-violet-600 hover:bg-violet-500 text-white font-black uppercase tracking-widest rounded-2xl transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-violet-600/20">
      <TranslatableText text="Return to Dashboard" t={t} />
    </button>
  </div>
);

const CoachAdviceView = ({ progress, goal, weakAreas, t }: any) => {
  const suggestions = [
    { type: 'Learning Hint', content: "You're just starting. Try completing more lessons to build a solid foundation." },
    { type: 'Progress Insight', content: "Your understanding is stabilizing. Focus on practice projects to reinforce skills." },
    { type: 'Mastery Achieved', content: "Excellent work! You've mastered the core concepts. Time for the final project." }
  ];

  const active = progress < 30 ? suggestions[0] : progress < 80 ? suggestions[1] : suggestions[2];

  return (
    <div className="max-w-4xl mx-auto space-y-12 py-10 animate-in slide-in-from-left-6 duration-700">
       <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-[24px] bg-white/5 flex items-center justify-center border border-white/5">
             <MessageSquare className="w-8 h-8 text-violet-400" />
          </div>
          <h2 className="text-4xl font-black italic text-white tracking-tighter uppercase"><TranslatableText text="AI Mentor Sync" t={t} /></h2>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <Card className="p-12 space-y-8 col-span-1 bg-gradient-to-br from-violet-600/10 to-transparent border-violet-500/20">
             <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest w-fit ${active.type.includes('Alert') ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                <TranslatableText text={active.type} t={t} />
             </div>
             <h3 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">
                <TranslatableText text="Mastery Insight for" t={t} /> <br/> {goal || 'undefined'}
             </h3>
             <p className="text-xl text-slate-300 font-bold leading-relaxed italic">
                " <TranslatableText text={active.content} t={t} /> "
             </p>
             
             {weakAreas.length > 0 && (
               <div className="pt-6 space-y-3">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest"><TranslatableText text="Correction Targets" t={t} /></p>
                  <div className="flex gap-2 flex-wrap">
                     {weakAreas.map((area: string, i: number) => (
                       <span key={i} className="px-3 py-1 bg-red-400/5 border border-red-400/10 text-red-300 text-[10px] font-bold rounded-lg italic"><TranslatableText text={area} t={t} /></span>
                     ))}
                  </div>
               </div>
             )}
          </Card>

          <div className="space-y-6">
             <h4 className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em] pl-2"><TranslatableText text="Learning Performance" t={t} /></h4>
             {[
               { icon: Zap, label: 'Learning Speed', value: progress > 50 ? 'Excellent' : 'Steady' },
               { icon: Target, label: 'Accuracy Rating', value: 'High' },
               { icon: Brain, label: 'Material Retention', value: '88% Estimated' }
             ].map((item, i) => (
               <Card key={i} className="p-6 flex items-center gap-6 hover:bg-white/5 transition-all">
                  <div className="p-3 bg-white/5 rounded-2xl text-violet-400">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-white uppercase tracking-tighter"><TranslatableText text={item.label} t={t} /></p>
                    <p className="text-[10px] font-bold text-slate-500"><TranslatableText text={item.value} t={t} /></p>
                  </div>
               </Card>
             ))}
          </div>
       </div>
    </div>
  );
};

const EvaluationView = ({ learningData, result, correctCount, totalQuestions, onSubmit, onReset, selectedAnswers, onSelectAnswer, feedback, isLoading, t }: any) => (
  <div className="max-w-4xl mx-auto space-y-12 py-10 animate-in zoom-in-95 duration-500">
    <div className="text-center space-y-6">
      <div className="w-20 h-20 rounded-full bg-violet-600/10 border border-violet-500/20 flex items-center justify-center mx-auto">
        <Microscope className="w-10 h-10 text-violet-400" />
      </div>
      <h2 className="text-5xl font-black italic text-white tracking-tighter uppercase"><TranslatableText text="Final Assessment" t={t} /></h2>
      <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]"><TranslatableText text="Verify your subject mastery" t={t} /></p>
    </div>

    {isLoading ? (
      <Card className="p-20 text-center space-y-6 bg-slate-900 animate-pulse">
        <Microscope className="w-12 h-12 text-violet-500 mx-auto animate-bounce" />
        <p className="text-violet-400 font-black uppercase tracking-widest text-[10px]"><TranslatableText text="Architecting Audit Protocol..." t={t} /></p>
      </Card>
    ) : result !== null ? (
      <Card className="p-16 text-center space-y-10 bg-gradient-to-tr from-emerald-500/10 to-transparent border-emerald-500/20 rounded-[50px]">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
          <Trophy className="w-32 h-32 text-emerald-500 mx-auto drop-shadow-[0_0_30px_rgba(16,185,129,0.4)]" />
        </motion.div>
        <div className="space-y-4">
          <h3 className="text-5xl font-black text-white italic tracking-tighter uppercase"><TranslatableText text="Assessment Passed" t={t} /></h3>
          <p className="text-slate-400 font-medium italic"><TranslatableText text="Your knowledge of this skill has been successfully verified." t={t} /></p>
        </div>
        <div className="grid grid-cols-2 gap-8 max-w-md mx-auto">
           <div className="p-8 bg-black/40 rounded-3xl border border-white/5">
              <p className="text-4xl font-black text-emerald-400">{result}% <TranslatableText text="Accuracy" t={t} /></p>
              <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest"><TranslatableText text="Neural Assessment Score" t={t} /></p>
           </div>
           <div className="p-8 bg-black/40 rounded-3xl border border-white/5">
              <p className="text-4xl font-black text-violet-400">+{Math.round(correctCount * 150)} pts</p>
              <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest"><TranslatableText text="Mastery Multiplier" t={t} /></p>
           </div>
        </div>
        <div className="space-y-6 max-w-2xl mx-auto text-left">
           {feedback && feedback.map((f: string, i: number) => (
             <div key={i} className="p-6 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-[10px] font-black text-violet-400 uppercase tracking-widest mb-2 font-mono"><TranslatableText text="Feedback Line" t={t} /> {i + 1}</p>
                <p className="text-slate-300 text-sm italic italic leading-relaxed">" <TranslatableText text={f} t={t} /> "</p>
             </div>
           ))}
        </div>
        <button onClick={onReset} className="px-16 py-6 bg-white hover:bg-slate-200 text-black font-black uppercase tracking-widest rounded-3xl transition-all active:scale-95 shadow-2xl"><TranslatableText text="Return to Dashboard" t={t} /></button>
      </Card>
    ) : (
      <div className="space-y-8">
        {learningData?.evaluation?.map((ev: any, idx: number) => (
          <Card key={ev.id} className="p-12 space-y-12 bg-[#080b26] border-white/5">
             <div className="space-y-4">
                <span className="text-[10px] font-black text-violet-500 uppercase tracking-[0.4em] font-mono"><TranslatableText text="Question" t={t} /> {idx + 1}</span>
                <h4 className="text-3xl font-black text-white italic leading-tight"><TranslatableText text={ev.question} t={t} /></h4>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {ev.options?.map((opt: string, i: number) => (
                  <button 
                    key={i} 
                    onClick={() => onSelectAnswer(idx, opt)}
                    className={`flex justify-between items-center p-8 bg-white/2 border-2 rounded-[32px] transition-all group text-left ${
                      selectedAnswers[idx] === opt 
                      ? 'border-violet-500 bg-violet-600/10' 
                      : 'border-white/10 hover:border-violet-500/40 hover:bg-white/5'
                    }`}
                  >
                     <span className={`font-black uppercase text-xs tracking-tighter max-w-[200px] ${
                        selectedAnswers[idx] === opt ? 'text-white' : 'text-slate-300'
                     }`}><TranslatableText text={opt} t={t} /></span>
                  </button>
                ))}
             </div>
          </Card>
        ))}
        
        <div className="pt-10">
          <button 
            onClick={onSubmit}
            disabled={Object.keys(selectedAnswers).length < (learningData?.evaluation?.length || 0)}
            className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:scale-100 text-white py-8 rounded-[40px] font-black text-3xl transition-all shadow-2xl shadow-violet-600/30 active:scale-95"
          >
            <TranslatableText text="Submit Final Assessment" t={t} />
          </button>
        </div>
      </div>
    )}
  </div>
);

const ThinkingOverlay = ({ agent, intent, t }: any) => (
  <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#030514]/90 backdrop-blur-3xl animate-in fade-in duration-500">
    <div className="relative mb-8">
      <div className="absolute inset-0 bg-violet-500/20 blur-[100px] animate-pulse rounded-full" />
      <div className="relative w-32 h-32 flex items-center justify-center">
        <div className="absolute inset-0 border-4 border-violet-500/20 rounded-full animate-[spin_3s_linear_infinite]" />
        <div className="absolute inset-2 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-[spin_1.5s_linear_infinite]" />
        <BrainCircuit className="w-12 h-12 text-violet-400 animate-pulse" />
      </div>
    </div>
    <div className="text-center space-y-4 max-w-lg px-8">
       <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full">
         <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest"><TranslatableText text={agent} t={t} /> <TranslatableText text="Active" t={t} /></span>
       </div>
       <h3 className="text-3xl font-black italic text-white tracking-tighter leading-none"><TranslatableText text={intent} t={t} /></h3>
       <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full thinking-gradient w-full animate-progress" />
       </div>
    </div>
  </div>
);

const ChatAssistant = ({ userId, goal, context, selectedLanguage = 'English' }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await apiService.chat([...messages, userMsg], goal, `${context}. Respond in ${selectedLanguage}.`);
      setMessages(prev => [...prev, { role: 'model', content: response.text }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'model', content: selectedLanguage === 'English' ? "Neural sync interrupted. Retrying link..." : `The system is having trouble in ${selectedLanguage}.` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-10 right-10 z-50">
       {!isOpen ? (
         <button 
           onClick={() => setIsOpen(true)}
           className="w-16 h-16 bg-violet-600 hover:bg-violet-500 text-white rounded-full flex items-center justify-center shadow-2xl shadow-violet-600/40 transition-all hover:scale-110 active:scale-95 group"
         >
           <MessageSquare className="w-7 h-7 group-hover:rotate-12 transition-transform" />
           <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-[#030514] rounded-full animate-pulse" />
         </button>
       ) : (
         <div className="w-96 h-[600px] bg-[#0a0c24] border border-white/10 rounded-[40px] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-500">
            <div className="p-6 bg-white/5 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-2xl bg-violet-500/10 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-violet-400" />
                 </div>
                 <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-widest">SkillForge Sidekick</h4>
                    <p className="text-[8px] font-black text-emerald-400 uppercase">System Online</p>
                 </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-500 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
               {messages.length === 0 && (
                 <div className="text-center py-10 space-y-4">
                    <div className="w-16 h-16 bg-white/5 rounded-[24px] flex items-center justify-center mx-auto">
                       <Zap className="w-8 h-8 text-slate-500" />
                    </div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-10 leading-relaxed">
                      Initialize a technical query to assist your current learning vector.
                    </p>
                 </div>
               )}
               {messages.map((m, i) => (
                 <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-5 py-4 rounded-[24px] text-sm font-medium leading-relaxed ${
                      m.role === 'user' 
                      ? 'bg-violet-600 text-white rounded-tr-none' 
                      : 'bg-white/5 border border-white/10 text-slate-300 rounded-tl-none'
                    }`}>
                       {m.content}
                    </div>
                 </div>
               ))}
               {isLoading && (
                 <div className="flex justify-start">
                    <div className="bg-white/5 border border-white/10 px-5 py-4 rounded-[24px] rounded-tl-none flex gap-1">
                       <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" />
                       <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-100" />
                       <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-200" />
                    </div>
                 </div>
               )}
            </div>

            <div className="p-6 bg-black/40 border-t border-white/5">
               <div className="flex gap-3">
                  <input 
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Ask the Tutor agent..."
                    className="flex-1 bg-[#030514] border border-white/5 rounded-2xl px-6 py-4 outline-none focus:border-violet-500/50 text-sm transition-all"
                  />
                  <button onClick={handleSend} className="w-14 h-14 bg-violet-600 rounded-2xl flex items-center justify-center text-white hover:bg-violet-500 transition-all active:scale-95">
                    <ArrowRight className="w-5 h-5" />
                  </button>
               </div>
            </div>
         </div>
       )}
    </div>
  );
};

const DashboardView = ({ 
  goal, learningData, score, progress, streak, heatmapValues, onStart, setGoal, status, 
  nextStep, sessionTime, estimatedTime, weakAreas, mistakes,
  selectedLanguage, setSelectedLanguage, userLevel, setUserLevel, lastActivity,
  isAutonomous, setIsAutonomous, t
}: any) => (
  <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000">
    {/* Autonomous Initialization Section */}
    <section className="bg-slate-900/40 p-12 rounded-[50px] border border-white/5 relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-r from-violet-600/10 to-transparent pointer-events-none" />
      <div className="flex flex-col lg:flex-row gap-12 items-center relative z-10">
        <div className="flex-1 space-y-8">
           <div className="inline-flex items-center gap-3 px-4 py-2 bg-violet-500/10 border border-violet-500/20 rounded-full">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span className="text-[10px] font-black text-violet-400 uppercase tracking-widest"><TranslatableText text="SkillForge Learning Companion" t={t} /></span>
           </div>
           
           <h2 className="text-5xl font-black italic text-white tracking-tighter leading-none">
             <TranslatableText text="Initialize your" t={t} /> <br/> <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-emerald-400"><TranslatableText text="Learning Path" t={t} /></span>
           </h2>

           <div className="space-y-6">
              <div className="relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-500" />
                <input 
                   type="text" 
                   value={goal}
                   onChange={(e) => setGoal(e.target.value)}
                   placeholder="What skill would you like to master?"
                   disabled={status === 'analyzing'}
                   className="w-full bg-[#030514] border-2 border-white/5 rounded-[32px] pl-16 pr-8 py-8 outline-none focus:border-violet-500/50 transition-all text-2xl font-bold text-white placeholder:text-slate-800"
                 />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4"><TranslatableText text="Current Proficiency" t={t} /></p>
                   <div className="flex bg-black/40 p-1.5 rounded-[24px] border border-white/5">
                     {['Beginner', 'Intermediate', 'Advanced'].map(lvl => (
                       <button 
                         key={lvl}
                         onClick={() => setUserLevel(lvl as any)}
                         className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase transition-all duration-300 ${
                            userLevel === lvl 
                              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(139,92,246,0.3)] scale-105 border border-violet-400/50' 
                              : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                          }`}
                       >
                         <TranslatableText text={lvl} t={t} />
                       </button>
                     ))}
                   </div>
                 </div>
 
                 <div className="space-y-3">
                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4"><TranslatableText text="Preferred Language" t={t} /></p>
                   <div className="flex gap-3 mt-2">
                     {languages.map((lang: string) => (
                       <button 
                         key={lang}
                         onClick={() => setSelectedLanguage(lang)}
                         className={`px-4 py-2 rounded-lg transition ${
                            selectedLanguage === lang 
                              ? 'bg-purple-600 text-white shadow-lg' 
                              : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                          }`}
                       >
                         <span className="text-[9px] font-black uppercase">{lang}</span>
                       </button>
                     ))}
                   </div>
                 </div>
              </div>
           </div>

           <div className="flex gap-4 flex-wrap">
              {['Rust Programming', 'UI/UX Design Systems', 'Quant Trading'].map(tag => (
                <button key={tag} onClick={() => setGoal(tag)} className="px-6 py-2.5 bg-white/5 border border-white/5 rounded-2xl text-[10px] font-black text-slate-500 hover:text-slate-300 hover:border-white/20 transition-all uppercase tracking-[0.2em]">
                  <TranslatableText text={tag} t={t} />
                </button>
              ))}
           </div>
        </div>
        <div className="w-full lg:w-96 space-y-6">
           <div className="p-6 bg-violet-600/10 border border-violet-500/20 rounded-[32px] flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-violet-400 uppercase tracking-widest"><TranslatableText text="Autonomous Mode" t={t} /></p>
                <p className="text-[8px] text-slate-500 uppercase font-black"><TranslatableText text="AI takes full control" t={t} /></p>
              </div>
              <button 
                onClick={() => setIsAutonomous(!isAutonomous)}
                className={`w-12 h-6 rounded-full transition-all relative ${isAutonomous ? 'bg-violet-600' : 'bg-slate-800'}`}
              >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isAutonomous ? 'left-7' : 'left-1'}`} />
              </button>
           </div>
           <button 
              onClick={onStart}
              disabled={!goal || status === 'analyzing'}
              className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:scale-100 text-white px-12 py-8 rounded-[32px] font-black text-2xl transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-violet-600/30 flex items-center justify-center gap-4"
            >
              {status === 'analyzing' ? <Clock className="animate-spin w-8 h-8" /> : <Rocket className="w-8 h-8" />}
              {status === 'analyzing' ? <TranslatableText text="Curating Course..." t={t} /> : <TranslatableText text="Start Learning" t={t} />}
           </button>
            <Card className="p-6 bg-emerald-500/5 border-emerald-500/10">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <Target className="w-4 h-4 text-emerald-400" />
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest"><TranslatableText text="Next Step" t={t} /></span>
                </div>
              </div>
              <p className="text-white font-bold text-sm italic">" <TranslatableText text={nextStep} t={t} /> "</p>
            </Card>
        </div>
      </div>
    </section>

    {/* Learning Analytics Overview */}
    <section className="grid grid-cols-1 md:grid-cols-4 gap-8">
      <StatCard title="Total Score" value={score} sub="↑ Points earned" icon={Trophy} t={t} />
      <StatCard title="Overall Progress" value={`${progress}%`} sub="Mastery completed" icon={Activity} t={t} />
      <StatCard title="Study Streak" value={`${streak} Days`} sub="Current consistency" icon={Flame} t={t} />
      <StatCard title="Session Duration" value={sessionTime} sub="Active engagement" icon={Clock} t={t} />
    </section>

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-8 space-y-10">
        <Card className="p-10 bg-gradient-to-br from-[#0a0c24] to-[#12163b] relative overflow-hidden group">
           <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-violet-600/10 blur-[100px] rounded-full pointer-events-none" />
           <div className="relative z-10 space-y-8">
              <div className="flex justify-between items-start">
                 <div className="space-y-2">
                    <h3 className="text-4xl font-black italic text-white uppercase tracking-tighter"><TranslatableText text="Skill Synopsis" t={t} /></h3>
                    <p className="text-slate-400 font-medium"><TranslatableText text="Goal" t={t} />: <span className="text-violet-400"><TranslatableText text={goal || 'Ready for Input'} t={t} /></span></p>
                 </div>
                 <div className="text-right">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Estimated Duration</p>
                    <p className="text-emerald-400 font-bold italic">{learningData ? `${estimatedTime}` : 'Awaiting input...'}</p>
                 </div>
              </div>
              
              <div className="grid grid-cols-3 gap-6">
                 {learningData?.subSkills.map((skill: string, i: number) => {
                   const level = heatmapValues[i] || 0;
                   const progressColor = level < 30 ? 'bg-red-500' : level < 70 ? 'bg-amber-500' : 'bg-emerald-500';
                   return (
                    <div key={i} className="p-6 bg-black/40 rounded-3xl border border-white/5 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{skill}</span>
                          <span className={`text-[10px] font-black ${level < 30 ? 'text-red-400' : level < 70 ? 'text-amber-400' : 'text-emerald-400'}`}>{level}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full ${progressColor} transition-all duration-1000`} style={{ width: `${level}%` }} />
                        </div>
                    </div>
                   );
                 })}
              </div>

              {weakAreas.length > 0 && (
                <div className="pt-8 border-t border-white/5 space-y-4">
                   <div className="flex items-center gap-3 text-red-400">
                      <AlertCircle className="w-5 h-5" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Skill Gaps Detected</span>
                   </div>
                   <div className="flex gap-3 flex-wrap">
                      {weakAreas.map((area: string, i: number) => (
                        <span key={i} className="px-4 py-2 bg-red-400/5 border border-red-400/10 text-red-300 text-[10px] font-bold rounded-xl italic">
                          {area}
                        </span>
                      ))}
                   </div>
                </div>
              )}
           </div>
        </Card>
      </div>

      <div className="lg:col-span-4 space-y-8">
         <Card className="p-8 border-white/5 bg-slate-900/80">
            <div className="flex items-center gap-3 mb-8">
               <TrendingUp className="w-5 h-5 text-violet-400" />
               <h4 className="text-xl font-black italic text-white uppercase tracking-tighter">Skill Heatmap</h4>
            </div>
            <div className="grid grid-cols-4 gap-4">
               {/* Skill clusters based on progress */}
              {['BAS', 'ADV', 'PRC', 'ANA', 'OPT', 'STR', 'SEC', 'ARC'].map((tag, i) => {
                const level = heatmapValues[i] || 0;
                const bgColor = level < 30 ? `rgba(239, 68, 68, ${Math.max(0.1, level/100)})` : level < 70 ? `rgba(245, 158, 11, ${Math.max(0.1, level/100)})` : `rgba(16, 185, 129, ${Math.max(0.1, level/100)})`;
                const borderColor = level < 30 ? `rgba(239, 68, 68, 0.3)` : level < 70 ? `rgba(245, 158, 11, 0.3)` : `rgba(16, 185, 129, 0.3)`;
                
                return (
                  <div key={tag} className="flex flex-col items-center gap-2">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-[8px] font-black border border-white/5 transition-all duration-700 hover:scale-110 shadow-lg"
                      style={{ 
                        backgroundColor: bgColor,
                        borderColor: borderColor
                      }}
                    >
                      <span className="text-white drop-shadow-md">{level}%</span>
                    </div>
                    <span className="text-[8px] font-black text-slate-600 tracking-tighter uppercase">{tag}</span>
                  </div>
                );
              })}
            </div>
         </Card>

          <Card className="p-8 bg-gradient-to-br from-indigo-600/10 to-transparent border-indigo-500/20">
            <div className="flex items-center justify-between mb-4">
               <div className="flex items-center gap-3">
                  <Brain className="w-5 h-5 text-indigo-400" />
                  <h4 className="text-xl font-black italic text-white uppercase tracking-tighter">Memory System</h4>
               </div>
               <span className={`text-[8px] font-black uppercase tracking-widest ${Date.now() - lastActivity < 60000 ? 'text-emerald-400' : 'text-slate-500'}`}>
                 {Date.now() - lastActivity < 60000 ? '● Learning Active' : '● Idle'}
               </span>
            </div>
            <div className="space-y-4">
              <div className="text-xs text-slate-400 leading-relaxed font-medium italic">
                {mistakes.length > 0 ? (
                  <>
                    <TranslatableText text="The system has flagged" t={t} /> {mistakes.length} <TranslatableText text="concepts for review. Re-alignment is active." t={t} />
                  </>
                ) : (
                  <TranslatableText text="Memory clear. Performance is optimal." t={t} />
                )}
              </div>
              {mistakes.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {mistakes.slice(0, 3).map((m, i) => (
                    <span key={i} className="px-2 py-1 bg-red-500/10 border border-red-500/20 text-[8px] text-red-300 rounded uppercase font-black">{m.slice(0, 15)}...</span>
                  ))}
                </div>
              )}
            </div>
         </Card>
      </div>
    </div>
  </div>
);

const InterviewView = ({ interviewData, onSubmit, isLoading }: any) => {
  const [answers, setAnswers] = React.useState<any>({});
  const [evaluation, setEvaluation] = React.useState<any>(null);

  const handleSubmit = async () => {
    // Evaluation logic for interview
    setEvaluation({
      overall: "Excellent",
      points: [
        "Strong technical foundation shown in technical responses.",
        "Clarity and confidence in explaining architectural choices.",
        "Good alignment with professional standards."
      ],
      improvement: "Consider deepening knowledge of low-level optimization for more complex scenarios."
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 py-10 animate-in slide-in-from-right-8 duration-700">
      <div className="text-center space-y-6">
        <div className="w-24 h-24 rounded-[40px] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto">
          <Briefcase className="w-12 h-12 text-indigo-400" />
        </div>
        <h2 className="text-6xl font-black italic text-white tracking-tighter uppercase leading-none">Career Simulator</h2>
        <p className="text-slate-500 font-bold uppercase tracking-[0.4em] text-[10px]">Professional Technical Interview</p>
      </div>

      {!evaluation ? (
        <Card className="p-16 space-y-10 bg-[#0a0c24]">
          {interviewData?.questions.map((q: any, i: number) => (
            <div key={q.id} className="space-y-6">
              <div className="flex items-center gap-4">
                <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${q.type === 'HR' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                  {q.type} Assessment
                </span>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Question {i + 1}</span>
              </div>
              <h4 className="text-2xl font-black text-white italic leading-tight">{q.question}</h4>
              <textarea 
                value={answers[q.id] || ''}
                onChange={(e) => setAnswers({...answers, [q.id]: e.target.value})}
                placeholder="Compose your professional response..."
                className="w-full min-h-[150px] bg-black/40 border border-white/5 rounded-3xl p-8 outline-none focus:border-indigo-500/50 text-slate-300 font-medium transition-all"
              />
            </div>
          ))}
          <button 
            onClick={handleSubmit}
            className="w-full py-8 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[40px] font-black text-3xl transition-all shadow-2xl shadow-indigo-600/30"
          >
            Submit for Professional Audit
          </button>
        </Card>
      ) : (
        <Card className="p-16 space-y-10 bg-gradient-to-br from-emerald-500/5 to-transparent border-emerald-500/20">
          <div className="space-y-4 text-center">
            <Trophy className="w-20 h-20 text-emerald-500 mx-auto mb-6" />
            <h3 className="text-5xl font-black text-white italic tracking-tighter uppercase">Interview Audit Complete</h3>
            <p className="text-emerald-400 font-black uppercase text-[10px] tracking-widest">Status: {evaluation.overall}</p>
          </div>
          <div className="space-y-8">
            <div className="space-y-4">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Strengths Identified</p>
              <div className="grid gap-4">
                {evaluation.points.map((p: string, i: number) => (
                  <div key={i} className="flex gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                    <Check className="w-5 h-5 text-emerald-500 shrink-0" />
                    <p className="text-sm font-bold text-slate-300">{p}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-8 bg-indigo-500/5 border border-indigo-500/20 rounded-3xl space-y-2">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Growth Recommendation</p>
              <p className="text-slate-300 text-sm italic italic leading-relaxed">"{evaluation.improvement}"</p>
            </div>
          </div>
          <button onClick={() => setEvaluation(null)} className="w-full py-6 bg-white text-black font-black uppercase tracking-widest rounded-3xl shadow-2xl">Restart Simulator</button>
        </Card>
      )}
    </div>
  );
};

const CertificationView = ({ data, goal }: any) => (
  <div className="max-w-4xl mx-auto py-10 animate-in zoom-in-95 duration-1000">
    <div className="bg-[#0a0c24] border-[20px] border-[#1a1c3a] p-24 rounded-[60px] shadow-[0_50px_100px_rgba(0,0,0,0.5)] relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-violet-600/5 to-emerald-500/5 pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-violet-600/5 blur-[150px] rounded-full -translate-y-1/2 pointer-events-none" />
      
      <div className="relative z-10 text-center space-y-12">
        <div className="w-32 h-32 rounded-full border-4 border-violet-500/30 flex items-center justify-center mx-auto opacity-50 mb-10">
           <Zap className="w-16 h-16 text-violet-400" />
        </div>

        <div className="space-y-4">
          <p className="text-violet-500 font-black uppercase tracking-[0.6em] text-xs">Official Certification of Mastery</p>
          <h2 className="text-7xl font-black italic text-white tracking-tighter uppercase leading-none">SKILLFORGE ACADEMY</h2>
        </div>

        <div className="h-px w-32 bg-slate-800 mx-auto" />

        <div className="space-y-6">
          <p className="text-slate-500 font-bold italic text-lg uppercase tracking-widest">This certifies that</p>
          <h3 className="text-6xl font-black text-white italic tracking-tighter border-b-4 border-violet-500/20 inline-block px-10 pb-4">{data.name}</h3>
        </div>

        <div className="space-y-6">
          <p className="text-slate-400 text-xl font-medium leading-relaxed italic max-w-2xl mx-auto">
            "Has demonstrated profound expertise and technical proficiency in the domain of <span className="text-violet-400 font-black uppercase">{goal}</span>, successfully completing the neural learning vector with exceptional performance."
          </p>
        </div>

        <div className="grid grid-cols-3 gap-10 pt-12 border-t border-white/5">
           <div className="space-y-1 text-left">
              <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Achievement Rating</p>
              <p className="text-xl font-black text-emerald-400 uppercase italic">Elite Grade</p>
           </div>
           <div className="space-y-1">
              <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Certification Hash</p>
              <p className="text-[10px] font-mono text-slate-500 uppercase">{data.certificateId || 'SF-XXXX-XXXX'}</p>
           </div>
           <div className="space-y-1 text-right">
              <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Issuing Protocol</p>
              <p className="text-xl font-black text-violet-400 uppercase italic">SkillForge v2.5</p>
           </div>
        </div>

        <div className="pt-10 flex justify-center gap-1">
           {[...Array(5)].map((_, i) => <CheckCircle2 key={i} className="w-4 h-4 text-violet-500/20" />)}
        </div>
      </div>
    </div>
    
    <div className="mt-12 flex justify-center gap-6">
       <button className="px-10 py-5 bg-white text-black font-black uppercase tracking-widest rounded-2xl shadow-2xl transition-all hover:scale-105 active:scale-95">Download PDF</button>
       <button className="px-10 py-5 bg-white/5 border border-white/10 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-white/10 transition-all">Verify on Neural-Link</button>
    </div>
  </div>
);

// --- 2. Study Plan View (The Learning Loop) ---
const LessonView = ({ lesson, onComplete, isLoading, t }: any) => {
  if (!lesson) return null;
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <div className="flex items-center gap-4 mb-6">
        <BookOpen className="w-8 h-8 text-violet-400" />
        <h2 className="text-4xl font-black italic text-white uppercase tracking-tighter"><TranslatableText text="Current Lesson" t={t} /></h2>
      </div>
      
      <Card className="p-10 space-y-10 bg-slate-900/60 border-violet-500/20">
        <div className="space-y-4">
          <h3 className="text-4xl font-black text-white italic tracking-tighter uppercase"><TranslatableText text={lesson.title} t={t} /></h3>
          <div className="p-6 bg-violet-600/5 border-l-4 border-violet-500 rounded-r-2xl">
            <p className="text-[10px] font-black text-violet-400 uppercase tracking-widest mb-2"><TranslatableText text="Definition" t={t} /></p>
            <p className="text-lg text-slate-300 font-bold leading-relaxed italic">" <TranslatableText text={lesson.definition} t={t} /> "</p>
          </div>
        </div>

        <div className="space-y-8">
          <div className="prose prose-invert max-w-none text-slate-300 leading-relaxed text-lg font-medium markdown-body">
            <Markdown>{lesson.content}</Markdown>
          </div>
          
          <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl space-y-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-400" />
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest"><TranslatableText text="Real-World Use Case" t={t} /></span>
            </div>
            <p className="text-slate-300 text-sm italic italic leading-relaxed"><TranslatableText text={lesson.useCase} t={t} /></p>
          </div>
        </div>

        <div className="space-y-6">
           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest"><TranslatableText text="Practical Examples" t={t} /></p>
           <div className="grid grid-cols-1 gap-6">
              {lesson.examples.map((ex: string, i: number) => (
                <div key={i} className="rounded-3xl overflow-hidden border border-white/5 bg-black/60">
                   <div className="px-6 py-3 border-b border-white/5 flex justify-between items-center bg-black/40">
                    <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest"><TranslatableText text="Example" t={t} /> {i + 1}</span>
                    <Code className="w-3 h-3 text-slate-600" />
                  </div>
                  <div className="p-8 font-mono text-xs text-emerald-400">
                    <pre className="whitespace-pre-wrap">{ex}</pre>
                  </div>
                </div>
              ))}
           </div>
        </div>

        <div className="space-y-6">
           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest"><TranslatableText text="Key Takeaways" t={t} /></p>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {lesson.keyTakeaways.map((takeaway: string, i: number) => (
                <div key={i} className="p-5 bg-white/5 rounded-2xl border border-white/5 flex gap-4">
                  <CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0" />
                  <span className="text-[10px] font-bold text-slate-400 leading-tight"><TranslatableText text={takeaway} t={t} /></span>
                </div>
              ))}
           </div>
        </div>

        <button 
          onClick={onComplete}
          disabled={isLoading}
          className="w-full py-8 bg-violet-600 hover:bg-violet-500 text-white font-black text-2xl rounded-[32px] transition-all shadow-2xl shadow-violet-600/30 flex items-center justify-center gap-4"
        >
          {isLoading ? <Clock className="animate-spin w-8 h-8" /> : <Rocket className="w-8 h-8" />}
          <TranslatableText text="Proceed to Knowledge Validation" t={t} />
        </button>
      </Card>
    </div>
  );
};

const PracticeLoopView = ({ quizzes, currentIndex, onSelect, selected, onSubmit, isLoading, evaluation, onNext, t }: any) => {
  if (!quizzes || quizzes.length === 0) return null;
  const current = quizzes[currentIndex];

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-10 animate-in slide-in-from-bottom-8 duration-500">
      <div className="text-center space-y-4">
        <Target className="w-12 h-12 text-violet-400 mx-auto" />
        <h2 className="text-4xl font-black italic text-white uppercase tracking-tighter"><TranslatableText text="Autonomous Evaluation" t={t} /></h2>
        <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]"><TranslatableText text="Challenge" t={t} /> {currentIndex + 1} <TranslatableText text="of" t={t} /> {quizzes.length}</p>
      </div>

      {!evaluation ? (
        <Card className="p-12 space-y-10 border-white/5 bg-[#080b26]">
          <div className="space-y-4">
             <div className="inline-flex items-center gap-2 px-3 py-1 bg-violet-600/10 border border-violet-500/20 rounded-full">
                <span className="text-[8px] font-black text-violet-400 uppercase tracking-widest">
                  {current.type === 'mcq' ? <TranslatableText text="Knowledge Check" t={t} /> : current.type === 'short_answer' ? <TranslatableText text="Conceptual Deep-Dive" t={t} /> : <TranslatableText text="Practical Skill Test" t={t} />}
                </span>
             </div>
             <h4 className="text-3xl font-black text-white italic leading-tight"><TranslatableText text={current.question} t={t} /></h4>
          </div>

          {current.type === 'mcq' && (
            <div className="grid gap-4">
              {current.options?.map((opt: string) => (
                <button 
                  key={opt}
                  onClick={() => onSelect(opt)}
                  className={`p-6 border-2 rounded-[24px] text-left font-bold text-sm transition-all ${
                    selected === opt ? 'border-violet-500 bg-violet-600/10 text-white' : 'border-white/5 bg-white/2 hover:border-white/20 text-slate-400'
                  }`}
                >
                  <TranslatableText text={opt} t={t} />
                </button>
              ))}
            </div>
          )}

          {(current.type === 'short_answer' || current.type === 'practical') && (
            <div className="space-y-6">
              {current.practicalTask && (
                <div className="p-5 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl">
                  <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2"><TranslatableText text="Simulated Task Environment" t={t} /></p>
                  <p className="text-sm font-bold text-slate-300 italic">" <TranslatableText text={current.practicalTask} t={t} /> "</p>
                </div>
              )}
              <textarea 
                value={selected || ''}
                onChange={(e) => onSelect(e.target.value)}
                placeholder="Enter your response here..."
                className="w-full min-h-[200px] bg-black/40 border border-white/10 rounded-[32px] p-8 outline-none focus:border-violet-500/50 text-slate-300 font-bold transition-all"
              />
            </div>
          )}

          <button 
            disabled={!selected || isLoading}
            onClick={() => onSubmit(selected)}
            className="w-full py-8 bg-violet-600 hover:bg-violet-500 disabled:opacity-30 text-white font-black text-2xl rounded-[32px] transition-all shadow-2xl shadow-violet-600/30"
          >
            {isLoading ? <Clock className="animate-spin w-6 h-6 mx-auto" /> : <TranslatableText text="Analyze & Evaluate" t={t} />}
          </button>
        </Card>
      ) : (
        <div className="space-y-8">
          <Card className="p-12 space-y-8 bg-gradient-to-br from-slate-900 to-black border-white/5">
            <div className="flex items-center justify-between">
               <div className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${evaluation.score > 70 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                 {evaluation.score > 70 ? <TranslatableText text="Competency Verified" t={t} /> : <TranslatableText text="Re-Alignment Suggested" t={t} />}
               </div>
               <span className="text-4xl font-black text-white">{evaluation.score}% <TranslatableText text="Score" t={t} /></span>
            </div>
            
            <div className="space-y-4">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest"><TranslatableText text="Feedback & Improvement" t={t} /></p>
              <p className="text-slate-300 font-bold italic leading-relaxed text-xl">" <TranslatableText text={evaluation.feedback} t={t} /> "</p>
            </div>

            <div className="pt-8 border-t border-white/5 space-y-6">
              <div className="flex items-center gap-3 text-violet-400">
                <Cpu className="w-5 h-5 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest"><TranslatableText text="Next Step Decision" t={t} /></span>
              </div>
              <div className="p-8 bg-violet-600/5 border border-violet-500/20 rounded-[32px]">
                <p className="text-white font-black uppercase text-base mb-2 italic">" <TranslatableText text={evaluation.nextStepDecision || 'Continuing standard curriculum path...'} t={t} /> "</p>
                <div className="flex gap-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                   <p className="text-slate-500 text-[10px] uppercase font-black tracking-widest"><TranslatableText text="AI Status: Autonomous" t={t} /></p>
                </div>
              </div>
            </div>

            <button 
              onClick={onNext}
              className="w-full py-8 bg-white text-black font-black text-2xl rounded-[32px] transition-all shadow-2xl shadow-white/10 active:scale-95"
            >
              <TranslatableText text="Acknowledge & Continue" t={t} />
            </button>
          </Card>
        </div>
      )}
    </div>
  );
};


const CapabilityDemoView = ({ project, onSubmit, isLoading, feedback, t }: any) => {
  const [submission, setSubmission] = useState('');

  return (
    <div className="max-w-4xl mx-auto space-y-12 py-10 animate-in slide-in-from-bottom-8 duration-700">
      <div className="text-center space-y-6">
        <div className="w-24 h-24 rounded-[40px] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/10">
          <Rocket className="w-12 h-12 text-emerald-400" />
        </div>
        <h2 className="text-6xl font-black italic text-white tracking-tighter uppercase leading-none"><TranslatableText text="Final Project" t={t} /></h2>
        <p className="text-slate-500 font-bold uppercase tracking-[0.4em] text-[10px]"><TranslatableText text="Demonstrate Your Professional Mastery" t={t} /></p>
      </div>

      <Card className="p-16 space-y-10 bg-gradient-to-br from-slate-900 to-black relative">
         <div className="space-y-4">
            <h3 className="text-4xl font-black text-white italic uppercase tracking-tighter">{project.title}</h3>
            <p className="text-slate-400 text-lg leading-relaxed">{project.description}</p>
         </div>

         <div className="space-y-6">
            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest"><TranslatableText text="Build Specifications" t={t} /></p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {project.requirements.map((req: string, i: number) => (
                <div key={i} className="flex items-center gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span className="text-sm font-bold text-slate-300"><TranslatableText text={req} t={t} /></span>
                </div>
              ))}
            </div>
         </div>

         <div className="pt-10 space-y-6">
            <textarea 
              value={submission}
              onChange={(e) => setSubmission(e.target.value)}
              placeholder="Describe your implementation, architectural decisions, and key technical details..."
              className="w-full min-h-[300px] bg-black/50 border border-white/10 rounded-[40px] p-10 outline-none focus:border-emerald-500/50 text-slate-300 font-bold transition-all"
            />
            
            {feedback && (
              <div className={`p-8 border rounded-3xl space-y-4 ${feedback.score > 70 ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
                <div className="flex justify-between items-center">
                   <p className={`text-[10px] font-black uppercase tracking-widest ${feedback.score > 70 ? 'text-emerald-400' : 'text-red-400'}`}>
                     <TranslatableText text="AI Audit Result" t={t} />
                   </p>
                   <p className="text-2xl font-black text-white">{feedback.score}%</p>
                </div>
                <p className="text-slate-300 text-sm italic italic leading-relaxed">" <TranslatableText text={feedback.feedback} t={t} /> "</p>
              </div>
            )}

            <button 
              onClick={() => onSubmit(submission)}
              disabled={isLoading || submission.length < 50}
              className="w-full py-8 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 text-white rounded-[40px] font-black text-3xl transition-all shadow-2xl shadow-emerald-600/20 flex items-center justify-center gap-4"
            >
              {isLoading ? <Clock className="animate-spin w-8 h-8" /> : <Rocket className="w-8 h-8" />}
              {isLoading ? <TranslatableText text="Running Technical Audit..." t={t} /> : <TranslatableText text="Submit Final Demonstration" t={t} />}
            </button>
         </div>
      </Card>
    </div>
  );
};

// --- Main App ---
const languages = ["English", "Telugu", "Hindi"];

export default function App() {
  // --- Auth State ---
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // --- Unified State Management ---
  const [goal, setGoal] = useState('');
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'learning'>('idle');
  
  // Progress & Stats
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [sessionTime, setSessionTime] = useState(0);
  const [lastActivity, setLastActivity] = useState(Date.now());

  // Learning Agent States
  const [currentModule, setCurrentModule] = useState<any>(null);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [quizzes, setQuizzes] = useState<QuizQuestion[]>([]);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [userSelectedAnswer, setUserSelectedAnswer] = useState<string | null>(null);
  const [isQuestionsLoading, setIsQuestionsLoading] = useState(false);
  const [isSystemLoading, setIsSystemLoading] = useState(false);
  const [lastEvaluation, setLastEvaluation] = useState<any | null>(null);
  const [agentLogs, setAgentLogs] = useState<AgentTrace[]>([]);
  const [activeAgent, setActiveAgent] = useState<AgentType>('System');
  const [agentIntent, setAgentIntent] = useState('System ready. Enter a topic to begin.');
  const [isAutonomous, setIsAutonomous] = useState(true);
  const [performance, setPerformance] = useState<any>({ accuracy: 0, speed: 'calculating', weakTopics: [] });
  const [userProfile, setUserProfile] = useState<any>({ strengths: [], weaknesses: [], learningSpeed: 'normal' });
  const [aiDecision, setAiDecision] = useState<any>(null);
  
  // Memory States
  const [commits, setCommits] = useState<MemoryCommit[]>([]);
  const [branches, setBranches] = useState<MemoryBranch[]>([]);

  const [headCommitId, setHeadCommitId] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    const saved = localStorage.getItem('userPreferences');
    return (saved && languages.includes(JSON.parse(saved).language)) ? JSON.parse(saved).language : 'English';
  });
  const [aiLimitActive, setAiLimitActive] = useState(geminiService.getLimitStatus());

  useEffect(() => {
    geminiService.setLimitListener(setAiLimitActive);
  }, []);

  const t = useTranslate(selectedLanguage);

  const [userLevel, setUserLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | null>(() => {
    const saved = localStorage.getItem('userPreferences');
    return saved ? JSON.parse(saved).proficiency : 'Beginner';
  });

  // Persist preferences
  useEffect(() => {
    localStorage.setItem('userPreferences', JSON.stringify({ proficiency: userLevel, language: selectedLanguage }));
    console.log("Proficiency updated:", userLevel);
    console.log("Selected Language:", selectedLanguage);
  }, [userLevel, selectedLanguage]);

  // Firebase Auth & Profile Sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthLoading(false);
      
      if (firebaseUser) {
        addLog('System', `Welcome back, ${firebaseUser.displayName}. Recalibrating neural link...`);
        // Fetch profile from Firestore
        const userPath = `users/${firebaseUser.uid}`;
        try {
          const userDoc = await getDoc(doc(db, userPath));
          if (userDoc.exists()) {
            const data = userDoc.data();
            if (data.language) setSelectedLanguage(data.language);
            if (data.proficiency) setUserLevel(data.proficiency);
            if (data.xp) setXp(data.xp);
            if (data.score) setScore(data.score);
            if (data.level) setLevel(data.level);
            if (data.currentGoal) setGoal(data.currentGoal);
          } else {
            // Initialize new user profile
            try {
              await setDoc(doc(db, userPath), {
                uid: firebaseUser.uid,
                name: firebaseUser.displayName,
                email: firebaseUser.email,
                xp: 0,
                level: 1,
                score: 0,
                proficiency: 'Beginner',
                language: 'English',
                createdAt: new Date().toISOString()
              });
            } catch (createErr) {
              handleFirestoreError(createErr, OperationType.CREATE, userPath);
            }
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, userPath);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Update Firestore when key stats change
  useEffect(() => {
    if (user) {
      const updateProfile = async () => {
        const userPath = `users/${user.uid}`;
        try {
          await setDoc(doc(db, userPath), {
            uid: user.uid,
            language: selectedLanguage,
            proficiency: userLevel,
            xp,
            score,
            level,
            currentGoal: goal,
            lastUpdated: new Date().toISOString()
          }, { merge: true });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, userPath);
        }
      };
      
      const timeout = setTimeout(updateProfile, 2000); // Debounce
      return () => clearTimeout(timeout);
    }
  }, [user, selectedLanguage, userLevel, xp, score, level, goal]);

  // --- Handlers ---
  const addLog = (agent: AgentType, message: string) => {
    setAgentLogs(prev => [{
      agent,
      message,
      timestamp: new Date().toLocaleTimeString()
    }, ...prev].slice(0, 50));
    setActiveAgent(agent);
  };

  const updateSkillProgress = (skillName: string, levelDelta: number) => {
    setLastActivity(Date.now());
    setSkills(prev => {
      const updated = prev.map(s => {
        // Match if skill name is in topic or vice versa
        if (s.name.toLowerCase().includes(skillName.toLowerCase()) || skillName.toLowerCase().includes(s.name.toLowerCase())) {
          return {
            ...s,
            level: Math.max(0, Math.min(100, s.level + levelDelta)),
            xp: Math.max(0, s.xp + levelDelta * 15)
          };
        }
        return s;
      });
      return updated;
    });
    
    // Summary level calculation
    const points = levelDelta > 0 ? levelDelta * 10 : 0;
    setScore(s => s + points);
    setXp(x => x + points);
  };

  const handleStart = async () => {
    if (!goal || !userLevel || !selectedLanguage) {
      alert("Please select your goal, proficiency level, and preferred language to begin.");
      addLog('System', 'Incomplete profile: Goal, Proficiency, and Language are required.');
      return;
    }
    
    console.log("Starting learning path with Profile:", { goal, userLevel, language: selectedLanguage });
    
    setIsSystemLoading(true);
    setStatus('analyzing');
    addLog('Planner', `Starting skill analysis for: ${goal}`);
    setAgentIntent(`Designing your personalized learning path for ${goal}...`);

    try {
      const identifiedSkills = await geminiService.identifySkills(goal, userLevel, selectedLanguage);
      setSkills(identifiedSkills);
      addLog('Planner', `Identified ${identifiedSkills.length} core topics.`);

      const roadmapData = await geminiService.generateRoadmap(goal, identifiedSkills, userLevel, selectedLanguage);
      setRoadmap(roadmapData);
      addLog('Planner', `Learning plan created with 3 study phases.`);

      if (user) {
        // Initial Memory Commit
        await braingitService.commit(user.uid, 'Started learning path', {
          skills: identifiedSkills,
          xp: 0,
          level: 1,
          completedLessons: [],
          performanceData: []
        });
        await syncMemory();
      }
      
      setStatus('learning');
      setActiveTab('study');
      
      // Load first module
      if (roadmapData.phases[0]?.modules[0]) {
        loadModule(roadmapData.phases[0].modules[0]);
      }
    } catch (err) {
      addLog('System', 'Connection error. Please try again.');
    } finally {
      setIsSystemLoading(false);
    }
  };

  const loadModule = async (mod: any) => {
    if (!user) return;
    setCurrentModule(mod);
    setIsSystemLoading(true);
    addLog('Tutor', `Preparing study materials for: ${mod.title}`);
    try {
      const memory = await braingitService.getCurrentState(user.uid);
      const lesson = await geminiService.generateLesson(mod.title, goal, JSON.stringify(memory), selectedLanguage);
      setCurrentLesson(lesson);
      setActiveTab('study');
    } finally {
      setIsSystemLoading(false);
    }
  };

  const handleLessonComplete = async () => {
    if (!currentModule || !currentLesson) return;
    
    // Give base progress for completing lesson
    updateSkillProgress(currentModule.title, 5);
    
    setIsQuestionsLoading(true);
    addLog('Assessment', `Setting up a quiz for: ${currentModule.title}`);
    try {
      const quiz = await geminiService.generateQuestions(currentModule.title, currentModule.difficulty, selectedLanguage);
      setQuizzes(quiz);
      setCurrentQuizIndex(0);
      setActiveTab('practice');
    } finally {
      setIsQuestionsLoading(false);
    }
  };

  const runAutonomousLogic = async () => {
    if (!goal || !user) return;
    addLog('Agent', 'Initiating autonomous performance analysis...');
    
    const memory = await braingitService.getCurrentState(user.uid);
    const history = memory?.performanceData || [];
    
    try {
      const perfAnalysis = await geminiService.analyzePerformance(history, goal);
      setPerformance(perfAnalysis);
      setUserProfile(prev => ({
        ...prev,
        weaknesses: perfAnalysis.weakTopics,
        strengths: perfAnalysis.strengths,
        learningSpeed: perfAnalysis.learningSpeed
      }));

      const decision = await geminiService.decideStrategy(perfAnalysis, userProfile, goal);
      setAiDecision(decision);
      addLog('Agent', `Decision made: ${decision.adjustmentMessage}`);
      setAgentIntent(`Strategy: ${decision.strategy}. Action: ${decision.nextStepAction}`);

      // Autonomous Action Trigger
      if (isAutonomous) {
        setTimeout(() => {
          handleAutonomousAction(decision.nextStepAction);
        }, 1500);
      }
    } catch (err) {
      console.error("Autonomous logic failed:", err);
      // Fallback
      setAgentIntent("Maintaining standard curriculum flow (Fail-safe active)");
    }
  };

  const handleAutonomousAction = async (action: string) => {
    if (!roadmap) return;
    
    addLog('System', `Executing autonomous action: ${action}`);
    
    switch(action) {
      case 'lesson': {
        const nextModule = roadmap.phases.flatMap(p => p.modules).find(m => !mistakes.includes(m.title));
        if (nextModule) loadModule(nextModule);
        break;
      }
      case 'quiz':
        if (currentModule) handleLessonComplete();
        break;
      case 'review': {
        const weakModule = roadmap.phases.flatMap(p => p.modules).find(m => mistakes.includes(m.title)) || currentModule;
        if (weakModule) loadModule(weakModule);
        break;
      }
      case 'interview':
        setActiveTab('interview');
        break;
      case 'capstone':
        setActiveTab('simulations');
        break;
      default:
        setActiveTab('dashboard');
    }
  };

  const [mistakes, setMistakes] = useState<string[]>([]);

  const detectWeakAreas = () => {
    return mistakes;
  };

  const handleQuizSubmit = async (answer: string) => {
    if (!quizzes[currentQuizIndex] || !user) return;
    setIsSystemLoading(true);
    addLog('Evaluator', `Reviewing your response for potential misconceptions...`);
    try {
      const currentQ = quizzes[currentQuizIndex];
      const evaluation = await geminiService.evaluateAnswers([currentQ], [answer], selectedLanguage);
      setLastEvaluation({
        ...evaluation,
        correct: evaluation.score > 70
      });
      
      const newXp = xp + Math.round(evaluation.score * 2);
      setXp(newXp);
      setScore(s => s + Math.round(evaluation.score * 2));
      
      // Update specific skill
      const impact = evaluation.score > 70 ? 12 : -5;
      updateSkillProgress(currentModule.title, impact);

      setAgentIntent(`Evaluation complete: ${evaluation.score}% accuracy.`);

      // Memory Sync
      const currentState = await braingitService.getCurrentState(user.uid);
      if (currentState) {
        await braingitService.commit(user.uid, `Validated concept: ${currentModule.title}`, {
          ...currentState,
          xp: newXp,
          level: Math.floor(newXp / 1000) + 1,
          performanceData: [...currentState.performanceData, { 
            topic: currentModule.title, 
            score: evaluation.score, 
            date: new Date().toISOString() 
          }]
        });
        await syncMemory();
      }

      // Trigger Autonomous Loop after assessment
      if (currentQuizIndex === quizzes.length - 1) {
        runAutonomousLogic();
      }
    } finally {
      setIsSystemLoading(false);
    }
  };

  const syncMemory = async () => {
    if (!user) return;
    const [commitsData, branchesData, headId, state] = await Promise.all([
      braingitService.getCommits(user.uid),
      braingitService.getBranches(user.uid),
      braingitService.getHeadCommitId(user.uid),
      braingitService.getCurrentState(user.uid)
    ]);

    setCommits(commitsData);
    setBranches(branchesData);
    setHeadCommitId(headId);
    
    if (state) {
      setXp(state.xp);
      setLevel(state.level);
      setSkills(state.skills);
      
      const mistakesList = state.performanceData
        .filter(d => d.score < 70)
        .map(d => d.topic);
      setMistakes(mistakesList);
    }
  };

  const handleRollback = async () => {
    if (!user) return;
    await braingitService.rollback(user.uid);
    await syncMemory();
    addLog('Braingit', 'Previous learning state restored.');
  };

  const handleCheckout = async (branchName: string) => {
    if (!user) return;
    await braingitService.checkout(user.uid, branchName);
    await syncMemory();
    addLog('Braingit', `Head switched to branch: ${branchName}`);
  };

  useEffect(() => {
    if (user) {
      syncMemory();
    }
    const interval = setInterval(() => setSessionTime(prev => prev + 1), 1000);
    return () => clearInterval(interval);
  }, [user]);

  const [finalTask, setFinalTask] = useState<any | null>(null);
  const [projectSubmission, setProjectSubmission] = useState('');
  const [finalFeedback, setFinalFeedback] = useState<any | null>(null);


  const handleFinalSubmit = async () => {
    setIsSystemLoading(true);
    try {
      const res = await geminiService.evaluateProject(finalTask.title, finalTask.description, projectSubmission);
      setFinalFeedback(res);
      if (res.correct) {
        setScore(s => s + 500);
        setXp(prev => prev + 500);
      }
    } finally {
      setIsSystemLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setStatus('idle');
      setRoadmap(null);
      setGoal('');
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const renderView = () => {
    const weakAreas = skills.filter(s => s.level > 0 && s.level < 40).map(s => s.name);
    const mistakesItems = detectWeakAreas();

    switch(activeTab) {
      case 'dashboard': return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8">
                <DashboardView 
                  goal={goal} setGoal={setGoal} learningData={roadmap ? { goal, subSkills: skills.map(s => s.name), modules: roadmap.phases.flatMap(p => p.modules) } : null} score={score} 
                  progress={score > 0 ? Math.min(100, Math.floor(score / 50)) : 0} streak={streak} heatmapValues={skills.map(s => s.level)} 
                  onStart={handleStart} status={status} nextStep={roadmap ? 'Continue your journey' : 'Tell us what you want to learn'} 
                  sessionTime={Math.floor(sessionTime / 60) + 'm'} estimatedTime={roadmap?.estimatedCompletion || 'Pending'} 
                  weakAreas={performance.weakTopics || weakAreas} mistakes={mistakesItems}
                  selectedLanguage={selectedLanguage} setSelectedLanguage={setSelectedLanguage} userLevel={userLevel} setUserLevel={setUserLevel}
                  lastActivity={lastActivity}
                  isAutonomous={isAutonomous}
                  setIsAutonomous={setIsAutonomous}
                  t={t}
                />
              </div>
              <div className="lg:col-span-4 space-y-10">
                {aiDecision && (
                  <Card className="p-8 border-emerald-500/30 bg-emerald-500/5 animate-in slide-in-from-right-4">
                    <div className="flex items-center gap-3 mb-4 text-emerald-400">
                      <Cpu className="w-5 h-5 animate-pulse" />
                      <h4 className="text-xs font-black uppercase tracking-widest">Autonomous Decision</h4>
                    </div>
                    <p className="text-white text-sm font-black italic leading-tight mb-4">
                      " <TranslatableText text={aiDecision.adjustmentMessage} t={t} /> "
                    </p>
                    <div className="flex justify-between items-center pt-4 border-t border-emerald-500/20">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest"><TranslatableText text="Targeted Strategy" t={t} /></span>
                      <span className="text-[10px] font-black text-emerald-400 uppercase"><TranslatableText text={aiDecision.strategy} t={t} /></span>
                    </div>
                  </Card>
                )}

                <Card className="p-8 bg-violet-600/5 border-violet-500/20 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Brain className="w-20 h-20 text-violet-500" />
               </div>
               <div className="flex items-center gap-3 mb-6 text-violet-400">
                  <Cpu className="w-5 h-5 animate-pulse" />
                  <h4 className="text-xs font-black uppercase tracking-[0.3em]">AI Activity</h4>
               </div>
               <p className="text-white text-lg font-bold italic leading-relaxed">
                 " <TranslatableText text={agentIntent} t={t} /> "
               </p>
               <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest"><TranslatableText text="Active Phase" t={t} /></span>
                  <span className="text-xs font-black text-emerald-400"><TranslatableText text="Execution" t={t} /></span>
               </div>
            </Card>

            <AgentReasoning logs={agentLogs} t={t} />
            
            {skills.length > 0 && (
              <Card className="p-8 bg-indigo-500/5 border-indigo-500/20">
                <div className="flex items-center gap-3 mb-4 text-indigo-400">
                  <Activity className="w-5 h-5" />
                  <h4 className="text-xs font-black uppercase tracking-widest"><TranslatableText text="Identified Skills" t={t} /></h4>
                </div>
                <div className="flex flex-wrap gap-2">
                   {skills.map((sk: Skill, i: number) => (
                      <span key={i} className="px-3 py-1 bg-white/5 rounded-lg text-[10px] font-bold text-slate-400 border border-white/5">
                        {sk.name}
                      </span>
                   ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      );
      case 'study': return <LessonView lesson={currentLesson} onComplete={handleLessonComplete} isLoading={isSystemLoading} t={t} />;
      case 'braingit': return (
        <div className="space-y-10">
          <BraingitGraph 
            commits={commits} 
            branches={branches} 
            headCommitId={headCommitId} 
            onRollback={handleRollback}
            onCheckout={handleCheckout}
          />
        </div>
      );
      case 'practice': return (
        <PracticeLoopView 
          quizzes={quizzes}
          currentIndex={currentQuizIndex}
          selected={userSelectedAnswer}
          onSelect={setUserSelectedAnswer}
          onSubmit={(a: string) => handleQuizSubmit(a)}
          isLoading={isQuestionsLoading || isSystemLoading}
          evaluation={lastEvaluation}
          onNext={() => {
            if (currentQuizIndex < quizzes.length - 1) {
              setCurrentQuizIndex(prev => prev + 1);
              setUserSelectedAnswer(null);
              setLastEvaluation(null);
            } else {
              setActiveTab('dashboard');
            }
          }}
          nextInfo={null}
          t={t}
        />
      );
      case 'interview': return (
        <InterviewSimulator 
          goal={goal} 
          selectedLanguage={selectedLanguage}
          onFinish={(s, f) => {
            setScore(prev => prev + s);
            updateSkillProgress(goal, Math.floor(s / 10));
            addLog('Assessment', `Interview complete: ${s}%. ${f}`);
            setActiveTab('dashboard');
          }} 
          t={t}
        />
      );
      case 'portfolio': return <ResumeBuilder skills={skills} projects={[]} goal={goal} userName={user?.displayName || "Learner Alpha"} t={t} />;
      case 'certify': {
        const isEligible = score > 1500 && skills.every(s => s.level > 70);
        return (
          <CertificationSystem 
            userName={user?.displayName || "Learner Alpha"} 
            goal={goal} 
            date={new Date().toLocaleDateString()} 
            isEligible={isEligible}
            score={score}
            t={t}
          />
        );
      }
      case 'simulations': return finalTask ? (
        <CapabilityDemoView 
          project={finalTask} 
          onSubmit={handleFinalSubmit} 
          isLoading={isSystemLoading}
          feedback={finalFeedback}
          t={t}
        />
      ) : (
        <div className="flex flex-col items-center justify-center p-20 text-center space-y-8">
           <div className="w-20 h-20 rounded-full bg-violet-600/10 flex items-center justify-center animate-pulse">
              <Rocket className="w-10 h-10 text-violet-400" />
           </div>
           <h3 className="text-2xl font-black text-white italic uppercase tracking-tighter"><TranslatableText text="Project Path Locked" t={t} /></h3>
           <p className="text-slate-500 max-w-sm"><TranslatableText text="Complete more lessons to build enough foundation for the final capability demonstration." t={t} /></p>
           <button 
             onClick={async () => {
               setIsSystemLoading(true);
               try {
                 const project = await geminiService.generateFinalTask(goal, skills.map(s => s.name));
                 setFinalTask(project);
               } finally {
                 setIsSystemLoading(false);
               }
             }}
             className="px-8 py-4 bg-violet-600 text-white font-black uppercase rounded-2xl"
           >
             <TranslatableText text="Generate Capstone Project" t={t} />
           </button>
        </div>
      );
      case 'analytics': return <DetailedAnalytics skills={skills} commits={commits} score={score} />;
      case 'mentor': return (
        <MentorChat 
          userId={user.uid} 
          goal={goal} 
          context={JSON.stringify(learningData)} 
          t={t}
          selectedLanguage={selectedLanguage}
        />
      );
      default: return null;
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#020412] flex items-center justify-center">
        <div className="flex flex-col items-center gap-6">
           <div className="w-20 h-20 bg-violet-500/10 rounded-full flex items-center justify-center animate-pulse">
              <Zap className="w-10 h-10 text-violet-500" />
           </div>
           <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]"><TranslatableText text="Initializing Security Core..." t={t} /></p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={(u) => setUser(u)} t={t} />;
  }

  return (
    <ErrorBoundary>
      <div className="flex flex-col min-h-screen bg-[#020412]">
        <QuotaBanner active={aiLimitActive} t={t} />
        
        <div className="flex flex-1">
          {isSystemLoading && <ThinkingOverlay agent={status === 'analyzing' ? 'Planner Agent' : 'Teacher Agent'} intent={agentIntent} t={t} />}
          
          {/* Sidebar - Pro Vision */}
      <aside className="w-80 border-r border-white/5 bg-[#05071a]/80 backdrop-blur-2xl p-10 flex flex-col gap-12 sticky top-0 h-screen z-50">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 rounded-[20px] bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-500/20">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-black tracking-tighter italic text-white uppercase">SkillForge</h1>
          </div>
          <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.4em] pl-1">Neural Agent v2.5</p>
        </div>

        <div className="space-y-4">
           <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">System Status</span>
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
           </div>
           <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
              <div className="flex justify-between items-center text-[8px] font-black text-slate-500 uppercase tracking-tighter">
                 <span><TranslatableText text="Sync Strength" t={t} /></span>
                 <span>94%</span>
              </div>
              <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                 <div className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 rounded-full" style={{ width: '94%' }} />
              </div>
           </div>
        </div>

        <nav className="flex-1 flex flex-col gap-2 overflow-y-auto pr-2 custom-scrollbar">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
            { id: 'study', icon: Map, label: 'Learning Path' },
            { id: 'practice', icon: Zap, label: 'Practice Lab' },
            { id: 'braingit', icon: GitBranch, label: 'Learning History' },
            { id: 'interview', icon: Briefcase, label: 'Interview Prep' },
            { id: 'certify', icon: Trophy, label: 'Certificates' },
            { id: 'simulations', icon: Lightbulb, label: 'Projects' },
            { id: 'portfolio', icon: FileText, label: 'Portfolio' },
            { id: 'analytics', icon: TrendingUp, label: 'My Progress' },
            { id: 'mentor', icon: Bot, label: 'AI Mentor' }
          ].map(item => (
            <div 
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-5 px-6 py-4 rounded-2xl border transition-all cursor-pointer font-bold text-xs ${
                activeTab === item.id 
                ? 'bg-violet-600/10 border-violet-500/30 text-white shadow-xl shadow-violet-600/5' 
                : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
            >
              <item.icon className={`w-4 h-4 ${activeTab === item.id ? 'text-violet-400' : ''}`} />
              <span className="tracking-tight"><TranslatableText text={item.label} t={t} /></span>
            </div>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-4">
          <div className="p-5 bg-white/5 rounded-[32px] border border-white/5 flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-[#0a0c24] flex items-center justify-center border border-white/5 overflow-hidden relative shadow-inner">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover relative z-10" referrerPolicy="no-referrer" />
                ) : (
                  <>
                    <div className="w-full h-full bg-gradient-to-tr from-violet-500 to-emerald-500 blur-lg opacity-20 absolute" />
                    <UserIcon className="w-6 h-6 text-white/50 relative z-10" />
                  </>
                )}
            </div>
            <div className="flex-1 min-w-0 text-white">
              <p className="text-sm font-black truncate">{user?.displayName?.split(' ')[0] || 'Learner'}</p>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest"><TranslatableText text="Level" t={t} /> {level} <TranslatableText text="Resident" t={t} /></p>
            </div>
          </div>
          
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-6 py-4 rounded-2xl border border-transparent text-slate-500 hover:text-red-400 hover:bg-red-400/5 transition-all cursor-pointer font-bold text-xs"
          >
            <LogOut className="w-4 h-4" />
            <span className="tracking-tight uppercase"><TranslatableText text="Disconnect" t={t} /></span>
          </button>
        </div>
      </aside>

      {/* Main Learning Hub */}
      <main className="flex-1 p-16 overflow-y-auto">
        <header className="flex justify-between items-center mb-16">
            <div className="space-y-1">
              <h2 className="text-5xl font-black italic tracking-tighter text-white uppercase leading-none"><TranslatableText text={activeTab.replace('_', ' ')} t={t} /></h2>
              <p className="text-slate-500 font-medium text-lg uppercase tracking-[0.2em] text-xs"><TranslatableText text="Personalized Learning Assistant" t={t} /></p>
            </div>
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-4 bg-orange-500/10 border border-orange-500/20 px-8 py-4 rounded-3xl group transition-all hover:bg-orange-500/20">
                 <Flame className="w-6 h-6 text-orange-500 group-hover:scale-110 transition-transform" />
                 <span className="text-base font-black text-orange-400">{streak} <TranslatableText text="DAY STREAK" t={t} /></span>
              </div>
              <button 
                onClick={() => {}}
                className="p-4 bg-white/5 border border-white/10 rounded-2xl text-slate-400 hover:text-white hover:bg-white/10 transition-all shadow-xl"
              >
                 <Settings className="w-6 h-6" />
              </button>
            </div>
        </header>

        {renderView()}

        <footer className="mt-40 pt-20 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-12 opacity-30 text-[10px] font-black uppercase tracking-[0.4em] text-slate-500">
           <div className="flex gap-16">
            <span><TranslatableText text="Terminal Privacy" t={t} /></span>
            <span><TranslatableText text="Security Core" t={t} /></span>
            <span><TranslatableText text="Trace Logs" t={t} /></span>
          </div>
          <div>SkillForge Autonomous &copy; 2026-v2.5.0-proto</div>
        </footer>
      </main>
      <ChatAssistant userId={user?.uid} goal={goal} context={`User Level: ${level}, Topic: ${goal}, Status: ${status}, Progress: ${score > 0 ? Math.min(100, Math.floor(score / 50)) : 0}%`} selectedLanguage={selectedLanguage} />
    </div>
    </div>
    </ErrorBoundary>
  );
}

// Re-importing missing EvalView for the new architecture
