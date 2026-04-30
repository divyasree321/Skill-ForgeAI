
import React from 'react';
import { motion } from 'motion/react';
import { Trophy, Download, Share2, ShieldCheck, Award } from 'lucide-react';
import { jsPDF } from 'jspdf';

import { TranslatableText } from './TranslatableText';

interface Props {
  goal: string;
  userName: string;
  date: string;
  isEligible?: boolean;
  score?: number;
  t: any;
}

export const CertificationSystem: React.FC<Props> = ({ goal, userName, date, isEligible = false, score = 0, t }) => {
  const downloadPDF = async () => {
    if (!isEligible) return;
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const titleText = await t('CERTIFICATE OF COMPLETION');
    const certText = await t('This is to certify that');
    const successText = await t('has successfully completed the studies in');
    const issuedText = await t('Issued by SkillForge Unified Agent on');
    const translatedGoal = await t(goal);

    doc.setFillColor(3, 5, 20); // Brand BG
    doc.rect(0, 0, 297, 210, 'F');
    
    doc.setDrawColor(124, 58, 237); // Violet 600
    doc.setLineWidth(2);
    doc.rect(10, 10, 277, 190);
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(40);
    doc.text(titleText.toUpperCase(), 148.5, 60, { align: 'center' });
    
    doc.setFontSize(20);
    doc.text(certText, 148.5, 90, { align: 'center' });
    
    doc.setFontSize(30);
    doc.setTextColor(16, 185, 129); // Emerald 500
    doc.text(userName.toUpperCase(), 148.5, 110, { align: 'center' });
    
    doc.setFontSize(20);
    doc.setTextColor(255, 255, 255);
    doc.text(successText, 148.5, 130, { align: 'center' });
    
    doc.setFontSize(25);
    doc.text(translatedGoal, 148.5, 150, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);
    doc.text(`${issuedText} ${date}`, 148.5, 180, { align: 'center' });

    doc.save(`SkillForge_Certificate_${goal.replace(/\s+/g, '_')}.pdf`);
  };

  if (!isEligible) {
    return (
      <div className="max-w-3xl mx-auto space-y-12 py-10 animate-in fade-in duration-1000">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-slate-900 border border-white/5 rounded-full flex items-center justify-center mx-auto grayscale opacity-50">
            < Award className="w-10 h-10 text-slate-500" />
          </div>
          <h2 className="text-4xl font-black italic text-white tracking-tighter uppercase opacity-50"><TranslatableText text="Achievement Locked" t={t} /></h2>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs"><TranslatableText text="Verify your competency to earn the official credential" t={t} /></p>
        </div>

        <div className="bg-slate-900/40 border border-white/5 rounded-[40px] p-20 text-center space-y-8 backdrop-blur-3xl relative overflow-hidden">
           <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-violet-600/5 blur-[120px] rounded-full" />
           
           <div className="space-y-4 relative z-10">
              <h3 className="text-2xl font-black text-white italic uppercase tracking-tighter"><TranslatableText text="Requirements Pending" t={t} /></h3>
              <div className="max-w-md mx-auto space-y-3">
                 <div className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/5">
                    <span className="text-[10px] font-black text-slate-400 uppercase"><TranslatableText text="Current Mastery XP" t={t} /></span>
                    <span className="text-sm font-black text-white">{score} / 1500</span>
                 </div>
                 <div className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/5">
                    <span className="text-[10px] font-black text-slate-400 uppercase"><TranslatableText text="Skill Baseline" t={t} /></span>
                    <span className="text-sm font-black text-white">{">"}70% <TranslatableText text="for all topics" t={t} /></span>
                 </div>
              </div>
           </div>

           <p className="text-slate-500 max-w-xs mx-auto text-sm font-medium italic">
             Complete advanced simulations and maintain a high accuracy record in the Practice Lab to unlock your certificate.
           </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-12 py-10 animate-in slide-in-from-bottom-8 duration-700">
      <div className="text-center space-y-4">
        <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/10">
          <Award className="w-10 h-10 text-emerald-400" />
        </div>
            <h2 className="text-4xl font-black italic text-white tracking-tighter uppercase"><TranslatableText text="Certification Earned" t={t} /></h2>
        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs"><TranslatableText text="Proof of Achievement" t={t} /></p>
      </div>

      <div className="aspect-[1.414/1] bg-slate-900 border-2 border-violet-500/30 rounded-[40px] p-16 flex flex-col items-center justify-center text-center space-y-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-violet-500 to-transparent opacity-50" />
        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-50" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-violet-600/5 blur-[120px] rounded-full pointer-events-none" />

        <div className="space-y-2">
          <p className="text-xs font-black text-violet-400 uppercase tracking-[0.3em]"><TranslatableText text="Official Document" t={t} /></p>
          <h1 className="text-5xl font-black text-white italic uppercase tracking-tighter"><TranslatableText text="Certificate of Completion" t={t} /></h1>
        </div>

        <div className="space-y-1">
          <p className="text-lg text-slate-400"><TranslatableText text="Awarded to" t={t} /></p>
          <p className="text-3xl font-black text-emerald-400 uppercase tracking-tight">{userName}</p>
        </div>

        <div className="space-y-4">
          <p className="text-lg text-slate-400"><TranslatableText text="For demonstrating excellence in" t={t} /></p>
          <p className="text-2xl font-black text-white uppercase italic"><TranslatableText text={goal} t={t} /></p>
        </div>

        <div className="flex items-center gap-4 text-slate-500 font-mono text-[10px] uppercase">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Verifiable ID: {Math.random().toString(36).substring(2, 10).toUpperCase()}</span>
          <span>•</span>
          <span>{date}</span>
        </div>
      </div>

      <div className="flex gap-4 justify-center">
        <button 
          onClick={downloadPDF}
          className="px-10 py-5 bg-violet-600 hover:bg-violet-500 text-white font-black uppercase tracking-widest rounded-2xl transition-all shadow-2xl shadow-violet-600/20 flex items-center gap-3"
        >
          <Download className="w-5 h-5" />
          Generate PDF
        </button>
        <button className="px-10 py-5 bg-white/5 border border-white/10 text-slate-300 font-black uppercase tracking-widest rounded-2xl transition-all hover:bg-white/10 flex items-center gap-3">
          <Share2 className="w-5 h-5" />
          Share achievement
        </button>
      </div>
    </div>
  );
};
