
import React from 'react';
import { motion } from 'motion/react';
import { GitCommit, GitBranch, GitMerge, RotateCcw } from 'lucide-react';
import { MemoryCommit, MemoryBranch } from '../types';

interface Props {
  commits: MemoryCommit[];
  branches: MemoryBranch[];
  headCommitId: string;
  onRollback: () => void;
  onCheckout: (branchName: string) => void;
}

export const BraingitGraph: React.FC<Props> = ({ commits, branches, headCommitId, onRollback, onCheckout }) => {
  return (
    <div className="bg-slate-900/50 backdrop-blur-3xl border border-white/5 rounded-3xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GitBranch className="w-5 h-5 text-violet-400" />
          <h3 className="text-sm font-black text-white uppercase tracking-widest">Learning History</h3>
        </div>
        <button 
          onClick={onRollback}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-[10px] font-black text-red-400 uppercase tracking-widest hover:bg-red-500/20 transition-all"
        >
          <RotateCcw className="w-3 h-3" />
          Undo Progress
        </button>
      </div>

      <div className="space-y-4">
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Learning Paths</p>
        <div className="flex flex-wrap gap-2">
          {branches.map(branch => (
            <button
              key={branch.id}
              onClick={() => onCheckout(branch.name)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                branch.headCommitId === headCommitId 
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/20' 
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              <GitBranch className="w-3 h-3 inline mr-2" />
              {branch.name}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Commit History (Last 5)</p>
        <div className="space-y-2">
          {commits.slice(-5).reverse().map((commit, idx) => (
            <div 
              key={commit.id} 
              className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                commit.id === headCommitId 
                ? 'bg-violet-500/10 border-violet-500/30' 
                : 'bg-white/5 border-white/5 opacity-60'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${commit.id === headCommitId ? 'bg-violet-500' : 'bg-slate-800'}`}>
                <GitCommit className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">{commit.message}</p>
                <p className="text-[10px] text-slate-500 font-mono">{commit.id.substring(0, 7)} • {new Date(commit.timestamp).toLocaleTimeString()}</p>
              </div>
              {commit.id === headCommitId && (
                <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase rounded-md">Head</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
