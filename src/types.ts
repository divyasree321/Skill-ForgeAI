
export interface Skill {
  name: string;
  description: string;
  level: number;
  xp: number;
  dependencies: string[];
}

export interface Module {
  id: string;
  title: string;
  description: string;
  topics: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface Roadmap {
  goal: string;
  phases: {
    title: string;
    description: string;
    modules: Module[];
  }[];
}

export interface Lesson {
  title: string;
  definition: string;
  content: string; // Detailed teaching content in Markdown
  examples: string[]; // Practical code or text examples
  useCase: string; // Real-world application
  keyTakeaways: string[];
}

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'short_answer' | 'practical';
  question: string;
  options?: string[]; // Only for MCQ
  correctAnswer?: string; // For MCQ and short answer
  practicalTask?: string; // Goal for practical simulation
  explanation: string;
}

export interface MemoryCommit {
  id: string;
  parentId: string | null;
  message: string;
  timestamp: string;
  state: {
    skills: Skill[];
    xp: number;
    level: number;
    completedLessons: string[];
    performanceData: { topic: string; score: number; date: string }[];
  };
}

export interface MemoryBranch {
  id: string;
  name: string;
  headCommitId: string;
  createdAt: string;
}

export type AgentType = 'Planner' | 'Tutor' | 'Assessment' | 'Adaptive' | 'Braingit' | 'System';

export interface AgentTrace {
  agent: AgentType;
  message: string;
  timestamp: string;
}
