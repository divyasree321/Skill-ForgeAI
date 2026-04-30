
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, User, Bot, Star, Play, SkipForward, Cpu } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { QuizQuestion } from '../types';

import { TranslatableText } from './TranslatableText';

interface Props {
  goal: string;
  onFinish: (score: number, feedback: string) => void;
  selectedLanguage?: string;
  t: any;
}

export const InterviewSimulator: React.FC<Props> = ({ goal, onFinish, selectedLanguage = 'English', t }) => {
  const [questions, setQuestions] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [messages, setMessages] = useState<{ role: 'user' | 'bot'; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalScore, setTotalScore] = useState(0);
  const [evaluations, setEvaluations] = useState<any[]>([]);
  const [lastEval, setLastEval] = useState<any>(null);

  const startInterview = async () => {
    try {
      setIsLoading(true);
      setError(null);
      setSessionActive(true);

      const res = await geminiService.generateInterviewQuestions(goal, selectedLanguage);

      if (!res || res.length === 0) {
        throw new Error("No questions received from AI");
      }

      setQuestions(res);
      setCurrentIdx(0);
      setMessages([{ 
        role: 'bot', 
        content: `Welcome to your ${goal} technical interview. I've prepared a series of questions to assess your depth. Let's start with the first one:\n\n${res[0]}` 
      }]);
    } catch (err) {
      console.error("Interview Init Error:", err);
      // Fallback strategy as requested
      const fallback = [
        `What are the core technical principles of ${goal} that you prioritize in production?`,
        `Describe a scenario where you had to debug a complex issue in a ${goal} environment.`,
        `How do you handle architectural scalability when working with ${goal}?`,
        `Explain the difference between common design patterns used in ${goal}.`,
        `What is one feature of ${goal} you think is often misunderstood?`
      ];
      setQuestions(fallback);
      setCurrentIdx(0);
      setMessages([{ 
        role: 'bot', 
        content: `I'm ready to begin the ${goal} assessment. Let's start with a foundational question:\n\n${fallback[0]}` 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    
    const userMsg = input;
    setInput('');
    const newMessages = [...messages, { role: 'user' as const, content: userMsg }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const currentQuestion = questions[currentIdx];
      const evaluation = await geminiService.evaluateInterviewAnswer(currentQuestion, userMsg, goal, selectedLanguage);
      
      setLastEval(evaluation);
      setTotalScore(prev => prev + evaluation.score);
      setEvaluations(prev => [...prev, evaluation]);

      const isLastQuestion = currentIdx === questions.length - 1;
      
      let nextContent = "";
      if (isLastQuestion) {
        const finalScore = Math.round(((totalScore + evaluation.score) / (evaluations.length + 1)) * 10);
        let weakAreasText = "";
        if (evaluation.missingPoints && evaluation.missingPoints.length > 0) {
          weakAreasText = `\n\n**Weak Areas to Improve:**\n- ${evaluation.missingPoints.join('\n- ')}`;
        }
        nextContent = `**Evaluation Score: ${evaluation.score}/10**\n\n${evaluation.feedback}${weakAreasText}\n\n**Assessment Complete.** Your overall performance score is ${finalScore}%. Thank you for your time.`;
        setMessages(prev => [...prev, { role: 'bot', content: nextContent }]);
        setTimeout(() => onFinish(finalScore, evaluation.feedback), 5000);
      } else {
        const nextQRaw = questions[currentIdx + 1];
        
        let difficultyInstruction = "maintain standard depth";
        if (evaluation.score < 5) difficultyInstruction = "provide a slightly easier, more foundational follow-up or simplify the next question";
        if (evaluation.score > 8) difficultyInstruction = "increase the technical depth and ask a more advanced version of the next question";

        let feedbackText = `**Score: ${evaluation.score}/10**\n${evaluation.feedback}`;
        if (evaluation.missingPoints && evaluation.missingPoints.length > 0) {
          feedbackText += `\n\n**Points missed:** ${evaluation.missingPoints.join(', ')}`;
        }

        nextContent = await geminiService.chat(
          `Candidate Score: ${evaluation.score}/10. Feedback: ${evaluation.feedback}. Missing Points: ${evaluation.missingPoints.join(', ')}.
          
          The next scheduled question is: "${nextQRaw}". 
          Instruction: ${difficultyInstruction}.
          
          Respond by acknowledging the previous answer with the feedback provided, then present the next adjusted question.`,
          newMessages.map(m => ({
            role: m.role === 'bot' ? 'model' as const : 'user' as const,
            parts: [{ text: m.content }]
          })).slice(-4),
          `You are a professional technical interviewer for ${goal}. Include the score and helpful feedback in your response.`
        );
        
        setMessages(prev => [...prev, { role: 'bot', content: nextContent }]);
        setCurrentIdx(prev => prev + 1);
      }
    } catch (err) {
      console.error("Interview flow error:", err);
      const isLastQuestion = currentIdx === questions.length - 1;
      if (isLastQuestion) {
        setMessages(prev => [...prev, { role: 'bot', content: "Thank you for your responses. This concludes our technical assessment for today." }]);
      } else {
        const nextQ = questions[currentIdx + 1];
        setMessages(prev => [...prev, { role: 'bot', content: `Understood. Let's move to the next question: ${nextQ}` }]);
        setCurrentIdx(prev => prev + 1);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-900/80 border border-white/5 rounded-[40px] p-8 max-w-2xl mx-auto min-h-[600px] flex flex-col shadow-2xl relative overflow-hidden">
      {/* Background Accents */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/5 blur-[60px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-600/5 blur-[60px] rounded-full pointer-events-none" />

      <div className="mb-8 text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 mb-3">
          <Cpu className="w-3 h-3 text-violet-400 animate-pulse" />
          <span className="text-[8px] font-black text-violet-400 uppercase tracking-widest"><TranslatableText text="Neural Assessment Protocol" t={t} /></span>
        </div>
        <h3 className="text-3xl font-black italic text-white uppercase tracking-tighter"><TranslatableText text="AI Interview" t={t} /> <span className="text-violet-500"><TranslatableText text="Prep" t={t} /></span></h3>
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] mt-2 italic"><TranslatableText text={goal} t={t} /></p>
      </div>

      {!sessionActive ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-10 text-center relative z-10">
          <motion.div 
            animate={{ 
              scale: [1, 1.05, 1],
              opacity: [0.5, 1, 0.5]
            }}
            transition={{ duration: 4, repeat: Infinity }}
            className="w-32 h-32 bg-violet-600/10 rounded-full flex items-center justify-center text-violet-400 relative"
          >
            <Play className="w-12 h-12 fill-current relative z-10 drop-shadow-[0_0_15px_rgba(124,58,237,0.5)]" />
          </motion.div>
          <div className="space-y-4 max-w-sm">
            <h4 className="text-white text-xl font-bold tracking-tight"><TranslatableText text="Technical Evaluation Ready" t={t} /></h4>
            <p className="text-slate-500 text-xs font-medium leading-relaxed italic">
              <TranslatableText text="Our AI agent has mapped the technical landscape for" t={t} /> <span className="text-white"><TranslatableText text={goal} t={t} /></span>. <TranslatableText text="Be prepared for conceptual depth and architectural scenarios." t={t} />
            </p>
          </div>
          <button 
            onClick={startInterview}
            disabled={isLoading}
            className="group relative px-12 py-5 bg-violet-600 hover:bg-violet-500 text-white font-black uppercase tracking-[0.2em] rounded-2xl transition-all shadow-[0_0_50px_rgba(124,58,237,0.4)] disabled:opacity-50 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-violet-400/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <span className="relative z-10">{isLoading ? <TranslatableText text="Initializing Neural Link..." t={t} /> : <TranslatableText text="Enter Simulation" t={t} />}</span>
          </button>
          {error && (
            <div className="flex items-center gap-2 text-amber-400/80 bg-amber-400/5 px-4 py-2 rounded-xl border border-amber-400/10 animate-in fade-in slide-in-from-bottom-2">
              <Star className="w-3 h-3" />
              <p className="text-[9px] font-black uppercase tracking-widest">{error}</p>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-8 px-2 relative z-10">
            <div className="flex flex-col gap-2">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Question {currentIdx + 1} of {questions.length || '?'}</span>
              <div className="flex gap-1.5">
                {Array.from({ length: Math.max(questions.length, 3) }).map((_, i) => (
                  <div 
                    key={i} 
                    className={`h-1.5 rounded-full transition-all duration-700 ${
                      i < currentIdx 
                        ? 'w-8 bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]' 
                        : i === currentIdx 
                        ? 'w-12 bg-violet-500 shadow-[0_0_15px_rgba(124,58,237,0.5)] animate-pulse' 
                        : 'w-8 bg-white/5'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-6 mb-8 custom-scrollbar pr-4 relative z-10">
            <AnimatePresence mode="popLayout">
              {messages.map((m, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: m.role === 'user' ? 20 : -20, y: 10 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  className={`flex gap-4 ${m.role === 'user' ? 'justify-end' : ''}`}
                >
                  {m.role === 'bot' && (
                    <div className="w-10 h-10 rounded-2xl bg-violet-600 flex items-center justify-center shrink-0 shadow-lg border border-white/10 group">
                      <Bot className="w-5 h-5 text-white group-hover:rotate-12 transition-transform" />
                    </div>
                  )}
                  <div className={`p-5 rounded-3xl text-sm leading-relaxed max-w-[85%] shadow-xl backdrop-blur-sm ${
                    m.role === 'user' 
                    ? 'bg-violet-600 text-white font-bold rounded-tr-sm border border-violet-400/30' 
                    : 'bg-white/5 text-slate-300 border border-white/10 rounded-tl-sm'
                  }`}>
                    {m.content.split('\n').map((line, li) => (
                      <p key={li} className={line.startsWith('**') ? 'font-black text-violet-400 mb-2' : 'mb-1'}>
                        {line}
                      </p>
                    ))}
                  </div>
                  {m.role === 'user' && (
                    <div className="w-10 h-10 rounded-2xl bg-slate-800 flex items-center justify-center shrink-0 border border-white/10 shadow-lg">
                      <User className="w-5 h-5 text-white" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            
            {isLoading && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-4"
              >
                <div className="w-10 h-10 rounded-2xl bg-violet-600/50 flex items-center justify-center animate-pulse">
                  <Bot className="w-5 h-5 text-white/50" />
                </div>
                <div className="p-5 rounded-3xl bg-white/5 text-slate-500 text-[10px] font-black uppercase tracking-widest border border-white/5 flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <span className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce" />
                  </div>
                  <span><TranslatableText text="Neural Agent processing..." t={t} /></span>
                </div>
              </motion.div>
            )}
            <div className="h-4" />
          </div>

          <div className="flex gap-4 items-end mt-auto relative z-20">
            <div className="flex-1 group">
              <textarea 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                disabled={isLoading}
                placeholder={isLoading ? "Neural sync in progress..." : "Submit your technical response..."}
                className="w-full bg-black/60 border border-white/10 rounded-[24px] px-6 py-5 outline-none focus:border-violet-500 focus:ring-4 ring-violet-500/10 transition-all text-white font-medium text-sm resize-none h-[64px] min-h-[64px] max-h-[150px] shadow-2xl custom-scrollbar disabled:opacity-50"
              />
            </div>
            <button 
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="w-16 h-16 bg-violet-600 rounded-[24px] flex items-center justify-center hover:bg-violet-500 transition-all shadow-xl shadow-violet-600/20 disabled:opacity-50 disabled:grayscale shrink-0 active:scale-95 group"
            >
              <Send className="w-6 h-6 text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </button>
            <button 
              onClick={() => onFinish(Math.min(100, Math.max(0, (currentIdx + 1) * 20)), "Assessment terminated. Generating partial report based on current depth.")}
              className="px-6 h-16 bg-white/5 border border-white/10 rounded-[24px] text-[9px] font-black uppercase tracking-widest text-slate-500 hover:text-red-400 hover:bg-red-400/5 hover:border-red-400/20 transition-all shrink-0 active:scale-95"
            >
              <TranslatableText text="End Call" t={t} />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
