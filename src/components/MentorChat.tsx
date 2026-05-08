import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Sparkles, Clock, Reply, Mic, MicOff, Volume2 } from 'lucide-react';
import { dbService } from '../services/dbService';
import { geminiService } from '../services/geminiService';
import { useVoice } from '../hooks/useVoice';

import { TranslatableText } from './TranslatableText';

export const MentorChat = ({ 
  userId, 
  goal, 
  context, 
  t, 
  selectedLanguage 
}: { 
  userId: string; 
  goal: string; 
  context?: string; 
  t: any; 
  selectedLanguage?: string; 
}) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { isListening, startListening, stopListening, speak } = useVoice((text) => {
    setInput(text);
    sendMessage(text);
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const fetchHistory = async () => {
      const data = await dbService.getChatHistory(userId, 'mentor-main');
      if (data) setMessages(data.messages);
    };
    fetchHistory();
  }, [userId]);

  const sendMessage = async (presetText?: string) => {
    const text = presetText || input;
    if (!text.trim()) return;

    const userMsg = { role: 'user', content: text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput('');
    setIsLoading(true);

    try {
      // We pass selectedLanguage to the chat to get response in that language
      const languageInstruction = selectedLanguage && selectedLanguage !== 'English' 
        ? `Respond strictly in ${selectedLanguage}.` 
        : '';
        
      const data = await geminiService.chat(
        text,
        messages, 
        `${languageInstruction} Learning goal: ${goal}. ${context || ''}`
      );
      
      const assistantMsg = { role: 'assistant', content: data as string };
      const finalMessages = [...updated, assistantMsg];
      setMessages(finalMessages);
      
      if (autoSpeak) {
        speak(data as string);
      }

      await dbService.addChatMessage(userId, 'mentor-main', userMsg);
      await dbService.addChatMessage(userId, 'mentor-main', assistantMsg);
    } catch (e) {
      console.error(e);
      const errorMsg = "I'm still here to help. Let's look at this concept from another angle.";
      setMessages(prev => [...prev, { role: 'assistant', content: errorMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestedQuestions = [
    `How does ${goal} relate to real-world infrastructure?`,
    "Can you explain the previous lesson again?",
    "What are some advanced topics I should explore next?"
  ];

  return (
    <div className="flex flex-col h-[700px] bg-slate-900/60 rounded-[40px] border border-white/5 overflow-hidden shadow-2xl">
      <div className="p-8 border-b border-white/5 bg-slate-900/80 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-600/20 flex items-center justify-center border border-violet-500/30">
            <Bot className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <h4 className="text-white font-black uppercase tracking-tight"><TranslatableText text="SkillForge Mentor Pro" t={t} /></h4>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest"><TranslatableText text="Personalized Insight Active" t={t} /></span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setAutoSpeak(!autoSpeak)}
            className={`p-2 rounded-xl transition-all ${autoSpeak ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-500'}`}
            title="Auto-read responses"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <Clock className="w-5 h-5 text-slate-600" />
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-10 space-y-8 scroll-smooth">
        {messages.length === 0 && (
          <div className="text-center space-y-4 py-20 opacity-30">
            <Sparkles className="w-12 h-12 text-violet-400 mx-auto" />
            <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px]"><TranslatableText text="Awaiting Initialization" t={t} /></p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
            <div className={`max-w-[80%] flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-violet-600' : 'bg-slate-800'}`}>
                {msg.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-violet-400" />}
              </div>
              <div className={`p-6 rounded-2xl border ${msg.role === 'user' ? 'bg-violet-600/10 border-violet-500/20 text-white rounded-tr-none' : 'bg-white/5 border-white/5 text-slate-300 rounded-tl-none shadow-xl'}`}>
                 <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                 {msg.role === 'assistant' && (
                   <button 
                    onClick={() => speak(msg.content)}
                    className="mt-4 p-2 text-slate-500 hover:text-violet-400 transition-colors"
                   >
                     <Volume2 className="w-3 h-3" />
                   </button>
                 )}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start animate-pulse">
            <div className="flex gap-4 items-center p-6 bg-white/5 border border-white/5 rounded-2xl rounded-tl-none text-slate-500 text-xs font-black uppercase tracking-[0.2em]">
               <TranslatableText text="Optimizing Response..." t={t} />
            </div>
          </div>
        )}
      </div>

      <div className="p-8 bg-slate-900/80 border-t border-white/5 space-y-6">
        {messages.length === 0 && (
          <div className="flex gap-3 flex-wrap">
            {suggestedQuestions.map((q, i) => (
              <button 
                key={i} 
                onClick={() => sendMessage(q)} 
                className="px-4 py-2 bg-white/2 border border-white/5 rounded-xl text-[10px] font-bold text-slate-400 hover:text-white hover:border-violet-500/30 transition-all flex items-center gap-2"
              >
                <Reply className="w-3 h-3" />
                <TranslatableText text={q} t={t} />
              </button>
            ))}
          </div>
        )}
        <div className="relative flex gap-4">
          <div className="flex-1 relative">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder={isLoading ? "Analyzing..." : "Ask your mentor anything..."}
              className="w-full bg-[#030514] border border-white/10 rounded-2xl pl-6 pr-16 py-5 outline-none focus:border-violet-500/50 transition-all text-sm font-bold text-white placeholder:text-slate-700"
            />
            <button 
              onClick={() => sendMessage()}
              disabled={isLoading}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 bg-violet-600 rounded-xl text-white hover:bg-violet-500 transition-all shadow-xl shadow-violet-600/20 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <button 
            onClick={isListening ? stopListening : startListening}
            className={`p-5 rounded-2xl border transition-all ${isListening ? 'bg-red-500/20 border-red-500 text-red-500 animate-pulse' : 'bg-slate-800 border-white/10 text-slate-400 hover:border-violet-500/50'}`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
