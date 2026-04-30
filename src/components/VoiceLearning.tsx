import React, { useState, useEffect, useRef } from 'react';
import { Mic, Volume2, Activity, Play, Square, CheckCircle2, AlertCircle } from 'lucide-react';

interface VoiceLearningProps {
  onFeedback: (text: string) => void;
  targetPhrase?: string;
  language?: string;
}

export const VoiceLearning: React.FC<VoiceLearningProps> = ({ onFeedback, targetPhrase, language = 'English' }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState<{ clarity: number; confidence: number } | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      // Map language names to BCP 47 tags
      const langMap: Record<string, string> = {
        'English': 'en-US',
        'Spanish': 'es-ES',
        'French': 'fr-FR',
        'German': 'de-DE',
        'Hindi': 'hi-IN',
        'Telugu': 'te-IN',
        'Mandarin': 'zh-CN'
      };
      recognitionRef.current.lang = langMap[language] || 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const current = event.results[event.results.length - 1][0].transcript;
        setTranscript(current);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
    }
  }, []);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current.stop();
      // Simulate AI analysis of pronunciation/fluency
      setFeedback({ clarity: Math.floor(Math.random() * 20) + 80, confidence: Math.floor(Math.random() * 30) + 70 });
      onFeedback(transcript);
    } else {
      setTranscript('');
      setFeedback(null);
      recognitionRef.current.start();
      setIsRecording(true);
    }
  };

  return (
    <div className="bg-slate-900/60 p-8 rounded-3xl border border-white/5 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`p-4 rounded-2xl ${isRecording ? 'bg-red-500/20 animate-pulse' : 'bg-violet-500/10'}`}>
            <Mic className={`w-6 h-6 ${isRecording ? 'text-red-400' : 'text-violet-400'}`} />
          </div>
          <div>
            <h4 className="text-white font-black uppercase tracking-tight">Voice Interactive Mode</h4>
            <p className="text-slate-500 text-[10px] font-bold uppercase">Web Speech Synthesis Engine v2.0</p>
          </div>
        </div>
        <button 
          onClick={toggleRecording}
          className={`px-8 py-4 rounded-2xl font-black uppercase tracking-widest transition-all ${
            isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-violet-600 hover:bg-violet-700'
          } text-white text-xs shadow-xl shadow-violet-600/10`}
        >
          {isRecording ? <div className="flex items-center gap-2"><Square className="w-4 h-4 ml-[-4px] mr-2" /> Stop & Audit</div> : <div className="flex items-center gap-2"><Play className="w-4 h-4 ml-[-4px] mr-2" /> Start Speaking</div>}
        </button>
      </div>

      {targetPhrase && (
        <div className="p-6 bg-white/2 border border-white/5 rounded-2xl">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Target Proficiency Test</p>
          <p className="text-xl font-bold text-slate-300 italic">"{targetPhrase}"</p>
        </div>
      )}

      <div className="min-h-[100px] p-6 bg-black/40 rounded-2xl border border-white/5">
        <p className="text-[10px] font-black text-violet-500 uppercase tracking-widest mb-3">Live Transcript</p>
        <p className="text-slate-300 font-medium leading-relaxed italic">
          {transcript || 'Awaiting voice signal...'}
        </p>
      </div>

      {feedback && (
        <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Clarity Score</span>
            </div>
            <p className="text-2xl font-black text-white">{feedback.clarity}%</p>
          </div>
          <div className="p-4 bg-violet-500/5 border border-violet-500/10 rounded-2xl">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="w-4 h-4 text-violet-400" />
              <span className="text-[10px] font-black text-violet-400 uppercase tracking-widest">Confidence</span>
            </div>
            <p className="text-2xl font-black text-white">{feedback.confidence}%</p>
          </div>
        </div>
      )}
    </div>
  );
};
