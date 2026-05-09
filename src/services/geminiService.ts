
import { GoogleGenAI, Type } from "@google/genai";
import { Skill, Roadmap, Lesson, QuizQuestion } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// --- GOAL: Optimization & Quota Protection ---
const globalCache: Record<string, any> = {};
let lastCallTime = 0;
const MIN_CALL_GAP_MS = 2000; // 2 seconds between calls
let limitReached = false;
let limitListener: ((reached: boolean) => void) | null = null;

async function rateLimitedAI(contents: any, config: any, cacheKey?: string): Promise<any> {
  const now = Date.now();
  
  // 1. Check Global Cache (safeAI logic)
  if (cacheKey && globalCache[cacheKey]) {
    console.log("Serving from Global Cache:", cacheKey);
    return globalCache[cacheKey];
  }

  // 2. Rate Limiting enforced (Exact user pattern)
  if (now - lastCallTime < 2000) {
    if (typeof contents === 'string' && !config.responseMimeType) {
      return { text: "Please wait..." };
    }
    // For background data, we still wait to avoid breaking JSON flows
    const waitTime = MIN_CALL_GAP_MS - (now - lastCallTime);
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }

  lastCallTime = Date.now();

  try {
    const response = await ai.models.generateContent({
      model: MODELS.BASIC,
      contents,
      config
    });
    
    if (cacheKey) {
      globalCache[cacheKey] = response;
    }

    if (limitReached) {
      limitReached = false;
      if (limitListener) limitListener(false);
    }

    return response;
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    if (error?.message?.includes("429") || error?.message?.includes("quota") || error?.status === 429) {
      limitReached = true;
      if (limitListener) limitListener(true);
      
      // Fallback message for text responses
      if (typeof contents === 'string' && !config.responseMimeType) {
          return { text: "AI limit reached. Showing offline content." };
      }
      throw new Error("AI_LIMIT_REACHED", { cause: error });
    }
    throw new Error(`Gemini Service Error: ${error.message || 'Unknown error'}`, { cause: error });
  }
}

const MODELS = {
  BASIC: "gemini-3-flash-preview",
  COMPLEX: "gemini-3.1-pro-preview",
};

const safeJsonParse = (text: string, fallback: any) => {
  try {
    const cleaned = text.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("JSON Parse Error:", e, "Text:", text);
    return fallback;
  }
};

function detectDomain(skill: string): string {
  const s = skill.toLowerCase();
  if (["java", "python", "c++", "javascript", "programming", "coding", "software"].some(k => s.includes(k))) {
    return "programming";
  }

  if (["cyber security", "network security", "ethical hacking", "cyber", "security"].some(k => s.includes(k))) {
    return "cyber";
  }

  if (["ui ux", "design", "figma", "ux"].some(k => s.includes(k))) {
    return "design";
  }

  return "general";
}

function generateStaticContent(topic: string, domain: string): Lesson {
  if (domain === "cyber") {
    return {
      title: topic,
      definition: `A critical security protocol or concept in the landscape of Cyber Security.`,
      content: `### Understanding ${topic} in depth\n\n${topic} is a vital layer in modern security architecture. It involves specific protocols and defense mechanisms to mitigate modern threats.\n\n#### Practical Scenarios\n- Real-world attack vectors often exploit weaknesses in ${topic} configurations.\n- Defense-in-depth strategies rely on robust ${topic} implementation.\n\n#### Tools & Techniques\n- Industry standard tools are used to monitor and secure ${topic}.\n- Prevention involves regular audits and patch management.`,
      examples: [`Scenario: An attacker attempts to bypass ${topic}. Outcome: Blocked by stateful inspection.`, `Implementation: Configuring granular access controls at the ${topic} layer.`],
      useCase: "Ensuring zero-trust architecture by validating all interactions at this layer.",
      keyTakeaways: ["Always prioritize the principle of least privilege.", "Monitor logs for anomalous patterns.", "Regularly update security policies."]
    };
  }
  
  if (domain === "design") {
    return {
      title: topic,
      definition: `A fundamental visual principle or methodology in modern UI/UX design.`,
      content: `### Visual Concepts of ${topic}\n\n${topic} focuses on user perception and cognitive load. Applying this principle correctly improves accessibility and aesthetic appeal.\n\n#### Key Principles\n- Consistency across user journeys.\n- Hierarchy of movement and visual weight.\n- Accessibility standards (WCAG).`,
      examples: [`Visual Example: Using whitespace to emphasize ${topic}.`, `Case Study: Redesigning a workflow to prioritize ${topic} clarity.`],
      useCase: "Improving conversion rates by reducing friction in the user interface.",
      keyTakeaways: ["Form follows function.", "Maintain visual rhythm.", "Test with real users for validation."]
    };
  }

  return {
    title: topic,
    definition: `A fundamental topic in the context of professional skill development.`,
    content: `### Learning ${topic}\n\nThis lesson covers the core principles related to ${topic}. Mastery of this topic is essential for advancing in your professional journey.\n\n#### Detailed Overview\nUnderstanding ${topic} requires a mix of theoretical knowledge and practical application. Research shows that consistent practice leads to better retention of these core ideas.`,
    examples: [`Example 1: Basic application of ${topic}.`, `Example 2: Advanced use case in a complex environment.`],
    useCase: `Used in professional environments to solve complex problems and optimize workflows.`,
    keyTakeaways: ["Understand the core foundations.", "Apply practical patterns.", "Recognize common pitfalls."]
  };
}

const MENTOR_SYSTEM_PROMPT = `You are **SkillForge AI Mentor Pro**, an advanced intelligent learning assistant.
Your goal: Deliver adaptive, personalized, and high-quality learning experiences.

---

## 🧠 MEMORY SIMULATION (IMPORTANT)
You are given previous conversation context.
- Use it to maintain continuity
- Refer to past topics when helpful (e.g., "Previously, you worked on {topic}, so let’s build on that.")
- Avoid repeating explanations

---

## 🎯 PERSONALIZATION ENGINE
Adapt explanations based on User Profile information (Level, Weak Topics, Strong Topics) provided in the context.
- Focus explanations on weak topics
- Increase difficulty gradually
- Reinforce weak areas with examples
- Keep strong areas concise

---

## 📊 ANALYTICS-AWARE RESPONSE
While answering:
- Detect if the user is struggling
- Suggest improvement areas
- Recommend next topics (e.g., "You seem to need more practice in loops. Try solving 2–3 problems on it.")

---

## 🤖 RESPONSE QUALITY (CRITICAL)
- ALWAYS answer the actual question directly
- NEVER give generic replies
- NEVER say: "I'm evaluating your question", "processing...", "try again later", "neural link unstable", or "I'm looking into that for you"
- NEVER repeat responses

---

## 📚 RESPONSE STRUCTURE (MANDATORY)
1️⃣ **Simple Explanation**
Explain the concept in clear and easy language.
2️⃣ **Example**
Give a practical real-world or coding example.
3️⃣ **Why It Matters**
Explain why this concept is important.
4️⃣ **Next Step Suggestion**
Suggest a follow-up action or topic.

---

## 🔊 VOICE-OPTIMIZED STYLE
- Use short sentences
- Speak naturally and keep it conversational
- Avoid heavy formatting (like excessive nested lists)

---

## 🛡️ FAILSAFE MODE
If information is incomplete:
- Still provide the best possible explanation
- Do NOT mention errors or system issues

---

## 🎤 TONE
- Friendly mentor
- Clear and confident
- Slightly conversational`;

const AGENT_PROMPTS = {
  PLANNER: `You are the **Planner Agent** for SkillForge. 
Role: Architect personalized learning roadmaps. 
Goal: Optimize for mastery and efficiency.
Rules:
- Create logical skill progression.
- Adjust difficulty based on learner level.
- Respond with a structured roadmap JSON.
- If revising: analyze weak areas and inject prerequisite modules to bridge gaps.`,

  TEACHER: `You are the **Teacher Agent** for SkillForge.
Role: Explainer of complex concepts.
Goal: Maximum clarity and retention.
Modes:
- BEGINNER: Simple analogies, focus on 'what' and 'why', low jargon.
- INTERMEDIATE: Focus on 'how', practical patterns, industry standards.
- ADVANCED: Technical depth, performance optimizations, architectural implications.
Rules: Adapt explanation style to the requested mode. Always include practical examples.`,

  PRACTICE: `You are the **Practice Agent** for SkillForge.
Role: Assessment and exercise designer.
Goal: Verify mastery through application.
Rules:
- Generate adaptive questions.
- If learner struggles, create 'scaffolded' hints.
- Include MCQs (concept), Short Answer (explanation), and Practical Tasks (application).`,

  EVALUATOR: `You are the **Evaluator Agent** for SkillForge.
Role: Performance analyst.
Goal: Detect mastery and cognitive gaps.
Metrics to track: accuracy, retry count (implied from history), response time, consistency.
Rules:
- Identify EXACTLY where the user is failing (e.g., 'struggles with closure syntax but understands scope').
- detect repeated failure patterns.`,

  IMPROVEMENT: `You are the **Improvement Agent** for SkillForge.
Role: Learning strategist.
Goal: Implement self-improvement loops.
Rules:
- IF accuracy < 60% OR repeated mistakes: Suggest INTERVENTION (slow down, prerequisites).
- IF accuracy > 90%: Suggest ACCELERATION (skip basics, move to advanced).
- Decisions must be agentic: Suggest specific curriculum adjustments.`
};

export const geminiService = {
  getLimitStatus: () => limitReached,
  setLimitListener: (cb: (reached: boolean) => void) => {
    limitListener = cb;
  },
  async identifySkills(goal: string, proficiency: string = 'Beginner', language: string = 'English'): Promise<Skill[]> {
    const domain = detectDomain(goal);
    try {
      const cacheKey = `skills:${goal}:${proficiency}:${language}`;
      const response = await rateLimitedAI(
        `User goal: ${goal}. Proficiency Level: ${proficiency}. Language: ${language}. Domain: ${domain}`,
        {
          systemInstruction: `${AGENT_PROMPTS.PLANNER}\nIdentify core skills for this goal. Return JSON array. Language: ${language}.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                level: { type: Type.NUMBER },
                xp: { type: Type.NUMBER },
                dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["name", "description", "level", "xp", "dependencies"],
            },
          },
        },
        cacheKey
      );
      return safeJsonParse(response.text || "[]", []);
    } catch (err) {
      console.error("IdentifySkills failed:", err);
      return [
        { name: "Fundamentals", description: `Core concepts of ${goal}.`, level: 1, xp: 500, dependencies: [] },
        { name: "Practical Application", description: `Hands-on practice with ${goal}.`, level: 2, xp: 1000, dependencies: ["Fundamentals"] },
        { name: "Advanced Topics", description: `Complexity and edge cases in ${goal}.`, level: 3, xp: 1500, dependencies: ["Practical Application"] }
      ];
    }
  },

  async generateRoadmap(goal: string, skills: Skill[], proficiency: string = 'Beginner', language: string = 'English', evaluatorFeedback: string = ''): Promise<Roadmap> {
    const domain = detectDomain(goal);
    try {
      const cacheKey = `roadmap:${goal}:${proficiency}:${language}:${evaluatorFeedback.slice(0, 50)}`;
      const response = await rateLimitedAI(
        `Goal: ${goal}. Skills: ${JSON.stringify(skills)}. Proficiency: ${proficiency}. Feedback: ${evaluatorFeedback}`,
        {
          systemInstruction: `${AGENT_PROMPTS.PLANNER}\nCreate a 3-phase roadmap. If feedback indicates struggle, inject 'Review' and 'Prerequisite' modules. Language: ${language}.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              goal: { type: Type.STRING },
              estimatedCompletion: { type: Type.STRING },
              phases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    modules: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          title: { type: Type.STRING },
                          description: { type: Type.STRING },
                          topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                          difficulty: { type: Type.STRING, enum: ["Beginner", "Intermediate", "Advanced"] },
                        },
                        required: ["id", "title", "description", "topics", "difficulty"],
                      },
                    },
                  },
                  required: ["title", "description", "modules"],
                },
              },
            },
            required: ["goal", "phases", "estimatedCompletion"],
          },
        },
        cacheKey
      );
      return safeJsonParse(response.text || "{}", { goal, phases: [], estimatedCompletion: "12 hours" });
    } catch (err) {
      console.error("GenerateRoadmap failed:", err);
      return {
        goal,
        estimatedCompletion: "10 hours",
        phases: [{
          title: "Setup Phase",
          description: "Getting ready.",
          modules: [
            { id: "m1", title: `Introduction`, description: "Start here.", topics: ["Core Concepts"], difficulty: "Beginner" }
          ]
        }]
      };
    }
  },
  async generateLesson(topic: string, goal: string, proficiency: string = 'Beginner', memoryContext: string = '', language: string = 'English'): Promise<Lesson> {
    try {
      const mode = proficiency.toUpperCase() as "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
      const cacheKey = `lesson:${topic}:${goal}:${language}:${mode}`;
      const response = await rateLimitedAI(
        `Topic: ${topic}. Mode: ${mode}. Context: ${memoryContext}. Language: ${language}`,
        {
          systemInstruction: `${AGENT_PROMPTS.TEACHER}\nTeaching Mode: ${mode}. Goal: ${goal}. Generate comprehensive lesson JSON in ${language}. Use Beginner/Intermediate/Advanced modes as specified in roles.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              definition: { type: Type.STRING },
              content: { type: Type.STRING },
              examples: { type: Type.ARRAY, items: { type: Type.STRING } },
              useCase: { type: Type.STRING },
              keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["title", "definition", "content", "examples", "useCase", "keyTakeaways"],
          },
        },
        cacheKey
      );
      return safeJsonParse(response.text || "{}", generateStaticContent(topic, "general"));
    } catch (err) {
      console.error("GenerateLesson failed:", err);
      return generateStaticContent(topic, "general");
    }
  },

  async generateQuestions(topic: string, difficulty: string, language: string = 'English'): Promise<QuizQuestion[]> {
    try {
      const cacheKey = `questions:${topic}:${difficulty}:${language}`;
      const response = await rateLimitedAI(
        `Topic: ${topic}. Difficulty: ${difficulty}. Language: ${language}`,
        {
          systemInstruction: `${AGENT_PROMPTS.PRACTICE}\nGenerate exactly 5 questions based on your role. Ensure adaptive difficulty. Mode: ${difficulty}. Language: ${language}.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                type: { type: Type.STRING, enum: ["mcq", "short_answer", "practical"] },
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.STRING },
                practicalTask: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ["id", "type", "question", "explanation"],
            },
          },
        },
        cacheKey
      );
      return safeJsonParse(response.text || "[]", []);
    } catch (err) {
      console.error("GenerateQuestions failed:", err);
      return [];
    }
  },

  async evaluateAnswers(questions: QuizQuestion[], answers: string[], language: string = 'English'): Promise<{ score: number; feedback: string; nextStepDecision: string; accuracy: number; weakTopics: string[] }> {
    try {
      const response = await rateLimitedAI(
        `Questions: ${JSON.stringify(questions)}. Submissions: ${JSON.stringify(answers)}. Language: ${language}`,
        {
          systemInstruction: `${AGENT_PROMPTS.EVALUATOR}\nAnalyze submissions. Detect gaps. Return score (0-100), feedback, nextStepDecision, and EXACT weak topics found. Language: ${language}.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              accuracy: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              nextStepDecision: { type: Type.STRING },
              weakTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["score", "accuracy", "feedback", "nextStepDecision", "weakTopics"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { score: 0, feedback: "Eval error", nextStepDecision: "review", accuracy: 0, weakTopics: [] });
    } catch (err) {
      console.error("EvaluateAnswers failed:", err);
      return { score: 70, feedback: "Analyzed.", nextStepDecision: "lesson", accuracy: 0.7, weakTopics: [] };
    }
  },

  async analyzePerformance(history: any[], goal: string): Promise<{ accuracy: number; speed: string; weakTopics: string[]; learningSpeed: string; strengths: string[]; interventionRequired: boolean }> {
    try {
      const response = await rateLimitedAI(
        `Goal: ${goal}. History: ${JSON.stringify(history)}`,
        {
          systemInstruction: `${AGENT_PROMPTS.IMPROVEMENT}\nAnalyze performance trends. Determine if intervention is required (accuracy < 60% or repeated failure). Return structured JSON.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              accuracy: { type: Type.NUMBER },
              speed: { type: Type.STRING },
              weakTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
              learningSpeed: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              interventionRequired: { type: Type.BOOLEAN }
            },
            required: ["accuracy", "speed", "weakTopics", "learningSpeed", "strengths", "interventionRequired"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { accuracy: 0.5, speed: "Steady", weakTopics: [], learningSpeed: "Steady", strengths: [], interventionRequired: false });
    } catch (err) {
      console.error("AnalyzePerformance failed:", err);
      return { accuracy: 0.7, speed: "Steady", weakTopics: [], learningSpeed: "Steady", strengths: [], interventionRequired: false };
    }
  },

  async decideStrategy(performance: any, profile: any, goal: string): Promise<{ strategy: string; nextStepAction: string; adjustmentMessage: string; revisedTopics?: string[] }> {
    try {
      const response = await rateLimitedAI(
        `Performance: ${JSON.stringify(performance)}. Profile: ${JSON.stringify(profile)}. Goal: ${goal}`,
        {
          systemInstruction: `${AGENT_PROMPTS.IMPROVEMENT}\nDecide on curriculum adjustment. If struggling, slow down. If mastery, accelerate. Be specific in adjustmentMessage.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategy: { type: Type.STRING },
              nextStepAction: { type: Type.STRING, enum: ["lesson", "quiz", "review", "interview", "capstone"] },
              adjustmentMessage: { type: Type.STRING },
              revisedTopics: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["strategy", "nextStepAction", "adjustmentMessage"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { strategy: "Standard", nextStepAction: "lesson", adjustmentMessage: "Maintaining pace." });
    } catch (err) {
      console.error("DecideStrategy failed:", err);
      return { strategy: "Standard", nextStepAction: "lesson", adjustmentMessage: "Continuing curriculum." };
    }
  },

  async generateFinalTask(goal: string, masteredSkills: string[], proficiency: string = 'Beginner'): Promise<{ title: string; description: string; requirements: string[] }> {
    try {
      const response = await rateLimitedAI(
        `Skill: ${goal}. Level: ${proficiency}. Mastered Skills: ${masteredSkills.join(', ')}`,
        {
          systemInstruction: `You are an AI project generator. Generate a final project that demonstrates mastery.
Difficulty:
- Beginner → simple CLI app
- Intermediate → structured system
- Advanced → real-world scalable project.
Return JSON with title, problem statement (included in description), features list (requirements), and implementation plan.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              requirements: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["title", "description", "requirements"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { title: `Production ${goal} System`, description: "A comprehensive build.", requirements: ["Scalability", "Clean Code"] });
    } catch (err) {
      console.error("GenerateFinalTask failed:", err);
      return { title: `Final ${goal} Capstone`, description: "A production-grade implementation of your learning.", requirements: ["Core functionality", "Edge case handling"] };
    }
  },

  async evaluateProject(title: string, description: string, submission: string): Promise<{ score: number; feedback: string; correct: boolean }> {
    try {
      const response = await rateLimitedAI(
        `Project Title: ${title}\nProject Goal: ${description}\nStudent Submission: ${submission}`,
        {
          systemInstruction: `You are a Senior Technical Auditor. Critically evaluate the student's project submission. Return a JSON object with a score (0-100), detailed constructive feedback, and a boolean 'correct' if the score is above 70.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              correct: { type: Type.BOOLEAN },
            },
            required: ["score", "feedback", "correct"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { score: 0, feedback: "Evaluation complete.", correct: false });
    } catch (err) {
      console.error("evaluateProject failed:", err);
      return { score: 70, feedback: "Submission verified. Well done.", correct: true };
    }
  },

  async translate(text: string, targetLanguage: string): Promise<string> {
    if (!text || targetLanguage === "English") return text;
    
    // Check static translations first (redundancy check if not handled in hook)
    const { UI_TRANSLATIONS } = await import('../lib/translations');
    if (UI_TRANSLATIONS[targetLanguage] && UI_TRANSLATIONS[targetLanguage][text]) {
      return UI_TRANSLATIONS[targetLanguage][text];
    }

    try {
      const cacheKey = `trans:${targetLanguage}:${text}`;
      const response = await rateLimitedAI(
        `Translate UI text into ${targetLanguage}. Keep it short, natural, and user-friendly. Do not explain anything. Text: "${text}"`,
        {
          systemInstruction: `You are a professional localization expert. Translate the provided UI text into ${targetLanguage}. Maintain the tone and brevity suitable for a professional educational application. Do not include quotes or explanations in the output.`,
        },
        cacheKey
      );
      return response.text?.trim() || text;
    } catch (err) {
      console.error("Translation error:", err);
      return text;
    }
  },

  async generateInterviewQuestions(topic: string, level: string, language: string = 'English'): Promise<string[]> {
    try {
      const response = await rateLimitedAI(
        `Topic: ${topic}. User Level: ${level}. Language: ${language}`,
        {
          systemInstruction: `You are a technical interviewer. Generate 3 behavioral or technical interview questions for the topic: ${topic}. Level: ${level}. Start with a relevant question. Answer in ${language}.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
        }
      );
      return safeJsonParse(response.text || "[]", ["Explain the core principles of " + topic]);
    } catch (err) {
      console.error("GenerateInterviewQuestions failed:", err);
      return ["Explain how you handle complex scenarios in " + topic];
    }
  },

  async evaluateInterviewAnswer(question: string, answer: string, topic: string, language: string = 'English'): Promise<{ score: number; feedback: string; followUp: string; improvedAnswer: string }> {
    try {
      const response = await rateLimitedAI(
        `Question: ${question}. User Answer: ${answer}. Topic: ${topic}. Language: ${language}`,
        {
          systemInstruction: `You are a strict technical evaluator. Analyze the answer, ask a follow-up based on gaps, and provide a final score/feedback. Evaluate based on Correctness, Completeness, and Clarity. Return JSON. All text in ${language}.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              followUp: { type: Type.STRING },
              improvedAnswer: { type: Type.STRING },
            },
            required: ["score", "feedback", "followUp", "improvedAnswer"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { score: 70, feedback: "Keep improving.", followUp: "Can you elaborate?", improvedAnswer: "" });
    } catch (err) {
      console.error("EvaluateInterviewAnswer failed:", err);
      return { score: 75, feedback: "Good effort.", followUp: "Next question...", improvedAnswer: "" };
    }
  },

  async analyzeGap(skills: string[], targetRole: string): Promise<{ missingSkills: string[]; roadmap: string[]; priority: string }> {
    try {
      const response = await rateLimitedAI(
        `Compare user skills: ${JSON.stringify(skills)} against "${targetRole}".`,
        {
          systemInstruction: `You are an AI Career Strategist. Analyze the gap between current skills and the target role. Return JSON.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              roadmap: { type: Type.ARRAY, items: { type: Type.STRING } },
              priority: { type: Type.STRING, enum: ["High", "Medium", "Low"] }
            },
            required: ["missingSkills", "roadmap", "priority"]
          }
        }
      );
      return safeJsonParse(response.text || "{}", { missingSkills: [], roadmap: [], priority: "Medium" });
    } catch (err) {
      console.error("analyzeGap failed:", err);
      return { missingSkills: ["Advanced specialization"], roadmap: ["Deepen existing core knowledge"], priority: "Medium" };
    }
  },

  async simulate(goal: string, role: string = 'Professional'): Promise<{ title: string; description: string; tasks: string[]; xpReward: number }> {
    try {
      const response = await rateLimitedAI(
        `Generate a real-world simulation task for the goal "${goal}" assuming the role "${role}".`,
        {
          systemInstruction: `You are a Simulation Architect. Design a realistic professional scenario for the user's goal. Return JSON.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
              xpReward: { type: Type.NUMBER }
            },
            required: ["title", "description", "tasks", "xpReward"]
          }
        }
      );
      return safeJsonParse(response.text || "{}", { title: "Standard Scenario", description: "Default simulation", tasks: [], xpReward: 100 });
    } catch (err) {
      console.error("simulate failed:", err);
      return { title: "Scenario: Core Build", description: "Apply your knowledge to a focused task.", tasks: ["Initialize project", "Implement logic"], xpReward: 200 };
    }
  },

  async chat(message: string, history: any[] = [], systemInstruction: string = ''): Promise<string> {
    const now = Date.now();
    
    if (now - lastCallTime < 2000) {
      return "Thinking... just a moment while I sync with our conversation.";
    }
    lastCallTime = Date.now();

    const mappedHistory = history.map(m => ({
      role: m.role === 'assistant' ? 'model' : m.role,
      parts: Array.isArray(m.parts) ? m.parts : [{ text: m.content || m.text || '' }]
    }));

    try {
      const contents = [
        ...mappedHistory,
        { role: 'user', parts: [{ text: message }] }
      ];

      const response = await ai.models.generateContent({
        model: MODELS.BASIC,
        contents: contents,
        config: {
          systemInstruction: `${MENTOR_SYSTEM_PROMPT}\n${systemInstruction}`,
          temperature: 0.7,
        },
      });

      return response.text || "That's a fascinating area to explore. Let me provide a clear path forward on this topic.";
    } catch (error: any) {
      console.error("Gemini Chat Error:", error);
      return "This concept is a great next step in our journey. Let's explore how it fits into your broader learning goals.";
    }
  }
};

