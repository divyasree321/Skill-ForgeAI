export const apiService = {
  async analyze(goal: string) {
    const res = await fetch("/api/ai/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal })
    });
    return res.json();
  },

  async roadmap(goal: string, currentLevel: string, language: string = "English") {
    const res = await fetch("/api/ai/roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal, currentLevel, language })
    });
    return res.json();
  },

  async interview(goal: string, difficulty: string, language: string = "English") {
    const res = await fetch("/api/ai/interview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal, difficulty, language })
    });
    return res.json();
  },

  async certify(goal: string, name: string, score: number, date: string) {
    const res = await fetch("/api/ai/certify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal, name, score, date })
    });
    return res.json();
  },

  async generateLesson(topic: string, goal: string, difficulty?: string) {
    const res = await fetch("/api/ai/lesson", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, goal, difficulty })
    });
    return res.json();
  },

  async generateQuestions(topic: string, goal: string, difficulty?: string) {
    const res = await fetch("/api/ai/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, goal, difficulty })
    });
    return res.json();
  },

  async simulate(goal: string, role?: string) {
    const res = await fetch("/api/ai/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal, role })
    });
    return res.json();
  },

  async analyzeGap(skills: string[], targetRole: string) {
    const res = await fetch("/api/ai/analyze-gap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skills, targetRole })
    });
    return res.json();
  },

  async evaluate(question: string, userAnswer: string, correctAnswer: string) {
    const res = await fetch("/api/ai/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, userAnswer, correctAnswer })
    });
    return res.json();
  },

  async getImprovement(goal: string, topic: string, score: number) {
    const res = await fetch("/api/ai/improve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal, topic, score })
    });
    return res.json();
  },

  async generateFinalTask(goal: string) {
    const res = await fetch("/api/ai/final-task", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goal })
    });
    return res.json();
  },

  async chat(messages: any[], goal: string, context?: string) {
    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, goal, context })
    });
    return res.json();
  }
};
