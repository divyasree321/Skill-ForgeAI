
import React from "react";

export const Card = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
  <div className={`bg-slate-900/50 backdrop-blur-3xl border border-white/5 rounded-3xl p-6 transition-all ${className}`}>
    {children}
  </div>
);
