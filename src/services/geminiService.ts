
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
      throw new Error("AI_LIMIT_REACHED");
    }
    throw error;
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

export const geminiService = {
  getLimitStatus: () => limitReached,
  setLimitListener: (cb: (reached: boolean) => void) => {
    limitListener = cb;
  },
  async identifySkills(goal: string, proficiency: string = 'Beginner', language: string = 'English'): Promise<Skill[]> {
    const domain = detectDomain(goal);
    let domainSpecificInstruction = "";
    if (domain === "cyber") {
      domainSpecificInstruction = "Focus on security frameworks, threat landscapes, defense mechanisms, and investigative tools. Avoid pure programming skills unless they are security-focused like scripting for automation.";
    } else if (domain === "design") {
      domainSpecificInstruction = "Focus on visual hierarchy, accessibility, user psychology, prototyping tools, and design systems.";
    }

    try {
      const cacheKey = `skills:${goal}:${proficiency}:${language}`;
      const response = await rateLimitedAI(
        `User goal: ${goal}. Proficiency Level: ${proficiency}. Language: ${language}. Domain: ${domain}`,
        {
          systemInstruction: `You are a professional Course Planner specialized in ${domain}. Identify the core skills and knowledge areas required to master a specific goal for a ${proficiency} level student. ${domainSpecificInstruction} All descriptions must be in ${language}. Provide clear descriptions and logical dependencies. Return a JSON array of skill objects.`,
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
      // Enhanced Fallback
      return [
        { name: "Fundamentals", description: `Core concepts of ${goal}. (Offline Mode)`, level: 1, xp: 500, dependencies: [] },
        { name: "Practical Application", description: `Hands-on practice with ${goal}. (Offline Mode)`, level: 2, xp: 1000, dependencies: ["Fundamentals"] },
        { name: "Advanced Topics", description: `Complexity and edge cases in ${goal}. (Offline Mode)`, level: 3, xp: 1500, dependencies: ["Practical Application"] }
      ];
    }
  },

  async generateRoadmap(goal: string, skills: Skill[], proficiency: string = 'Beginner', language: string = 'English'): Promise<Roadmap> {
    const domain = detectDomain(goal);
    let domainSpecificInstruction = "";
    if (domain === "cyber") {
      domainSpecificInstruction = "Organize the roadmap from foundations to defense-in-depth and incident response. Focus on practical offensive and defensive modules.";
    } else if (domain === "design") {
      domainSpecificInstruction = "Organize from visual basics and color theory to advanced UX research and design systems.";
    }

    try {
      const cacheKey = `roadmap:${goal}:${proficiency}:${language}`;
      const response = await rateLimitedAI(
        `Goal: ${goal}. Skills: ${JSON.stringify(skills)}. Proficiency: ${proficiency}. Language: ${language}. Domain: ${domain}`,
        {
          systemInstruction: `You are a Senior Education Specialist specialized in ${domain}. Create a structured learning roadmap with 3 phases tuned for a ${proficiency} student. ${domainSpecificInstruction} All titles and descriptions must be in ${language}. Focus on clear module titles, helpful descriptions, and relevant topics. Use a professional and encouraging tone.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              goal: { type: Type.STRING },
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
            required: ["goal", "phases"],
          },
        },
        cacheKey
      );
      return safeJsonParse(response.text || "{}", { goal, phases: [] });
    } catch (err) {
      console.error("GenerateRoadmap failed:", err);
      return {
        goal,
        phases: [{
          title: "Introduction Phase (Offline)",
          description: "Foundational concepts to get you started.",
          modules: [
            { id: "m1", title: `Overview of ${goal}`, description: "Essential starting points.", topics: ["Introduction", "Core Principles"], difficulty: "Beginner" },
            { id: "m2", title: "Standard Practices", description: "Common industry patterns.", topics: ["Best Practices", "Common Workflows"], difficulty: "Intermediate" }
          ]
        }]
      };
    }
  },

  async generateLesson(topic: string, goal: string, memoryContext: string, language: string = 'English'): Promise<Lesson> {
    const domain = detectDomain(goal || topic);
    
    let domainSpecificInstruction = "Avoid all generic placeholders. Be domain-accurate.";
    if (domain === "programming") {
      domainSpecificInstruction = "Teach with code examples, syntax, and implementation details. Ensure code is high-quality and idiomatic.";
    } else if (domain === "cyber") {
      domainSpecificInstruction = "Teach with real-world scenarios, tools, threats, prevention techniques, and practical use cases. Avoid unnecessary coding unless strictly required for a security tool example.";
    } else if (domain === "design") {
      domainSpecificInstruction = "Teach with visual concepts, design principles, user psychology, and real-world UI/UX applications. Focus on aesthetics and usability.";
    }

    try {
      const cacheKey = `lesson:${topic}:${goal}:${language}`;
      const response = await rateLimitedAI(
        `Topic: ${topic}. Goal: ${goal}. Domain: ${domain}. Student Progress Context: ${memoryContext}. Language: ${language}`,
        {
          systemInstruction: `You are an expert Online Tutor specialized in ${domain}. Create a comprehensive, high-quality lesson in ${language} following this structure:
1. Definition: Concise but complete definition.
2. Content: Detailed teaching in Markdown. Use a professional, supportive teacher tone. ${domainSpecificInstruction}
3. Examples: At least 2 practical examples relevant to ${domain}.
4. Use Case: Real-world application of this concept.
5. Key Takeaways: 3 bullets summarizing the lesson.`,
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
      
      const result = safeJsonParse(response.text || "{}", null);
      if (!result || !result.content) {
        return generateStaticContent(topic, domain);
      }
      return result;
    } catch (err) {
      console.error("GenerateLesson failed:", err);
      return generateStaticContent(topic, domain);
    }
  },

  async generateQuestions(topic: string, difficulty: string, language: string = 'English'): Promise<QuizQuestion[]> {
    try {
      const cacheKey = `questions:${topic}:${difficulty}:${language}`;
      const response = await rateLimitedAI(
        `Topic: ${topic}. Difficulty: ${difficulty}. Language: ${language}`,
        {
          systemInstruction: `You are an Assessment Designer. Generate exactly 5 professional questions in ${language}:
- 3 Multiple Choice Questions (MCQs): Real, meaningful options. NO "Option A/B". Use domain-accurate wording.
- 1 Short Answer Question: Requires a conceptual explanation.
- 1 Practical Task: A small hands-on challenge or simulation goal.
Ensure options address common misconceptions. Provide clear explanations for correct answers. All text must be in ${language}.`,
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
      return [{
        id: "q_f",
        type: "mcq",
        question: `Define the primary role of ${topic} in a professional environment. (Offline)`,
        options: ["Foundational primitive", "Optional utility", "Deprecated pattern", "System overhead"],
        correctAnswer: "Foundational primitive",
        explanation: `${topic} is a core component that defines system behavior.`
      }];
    }
  },

  async evaluateAnswers(questions: QuizQuestion[], answers: string[], language: string = 'English'): Promise<{ score: number; feedback: string; nextStepDecision: string }> {
    try {
      const response = await rateLimitedAI(
        `Questions & User Answers: ${JSON.stringify({ questions, answers })}. Targeted Feedback Language: ${language}`,
        {
          systemInstruction: `You are a professional Evaluator. Calculate the score (0-100). Provide constructive, encouraging feedback in ${language}. Check for correctness and explain why the answer was right or wrong. Suggest specific improvements. Decide the nextStepDecision based on the score. Use a professional tone.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              nextStepDecision: { type: Type.STRING },
            },
            required: ["score", "feedback", "nextStepDecision"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { score: 70, feedback: "Attempt analyzed.", nextStepDecision: "Continuing to next module." });
    } catch (err) {
      console.error("EvaluateAnswers failed:", err);
      return { score: 75, feedback: "Evaluation pipeline bypass active. Good attempt.", nextStepDecision: "Advancing curriculum." };
    }
  },

  async analyzePerformance(performanceData: any[], goal: string): Promise<{ accuracy: number; speed: string; weakTopics: string[]; learningSpeed: string; strengths: string[] }> {
    try {
      const response = await rateLimitedAI(
        `Performance History for ${goal}: ${JSON.stringify(performanceData)}`,
        {
          systemInstruction: `You are a Performance Analyst. Analyze the learning history and return a structured profile of the student's progress and areas for improvement.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              accuracy: { type: Type.NUMBER },
              speed: { type: Type.STRING },
              weakTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
              learningSpeed: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["accuracy", "speed", "weakTopics", "learningSpeed", "strengths"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { accuracy: 0.5, speed: "moderate", weakTopics: [], learningSpeed: "normal", strengths: [] });
    } catch (err) {
      console.error("AnalyzePerformance failed:", err);
      return { accuracy: 0.7, speed: "normal", weakTopics: [], learningSpeed: "fast", strengths: ["Consistency"] };
    }
  },

  async decideStrategy(performanceData: any, userProfile: any, currentGoal: string): Promise<{ strategy: string; reason: string; nextStepAction: string; adjustmentMessage: string }> {
    try {
      const response = await rateLimitedAI(
        `Goal: ${currentGoal}. Performance: ${JSON.stringify(performanceData)}. Profile: ${JSON.stringify(userProfile)}`,
        {
          systemInstruction: `You are an Autonomous Learning Agent. Based on the student's performance and profile, decide the absolute BEST next action to take. 
Options for nextStepAction: "lesson", "quiz", "interview", "review", "capstone".
If student is weak, suggest "review". If performing very well, suggest "interview" or "capstone".
Output highly specific adjustmentMessage explaining WHY you chose this.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategy: { type: Type.STRING },
              reason: { type: Type.STRING },
              nextStepAction: { type: Type.STRING },
              adjustmentMessage: { type: Type.STRING },
            },
            required: ["strategy", "reason", "nextStepAction", "adjustmentMessage"],
          },
        }
      );
      return safeJsonParse(response.text || "{}", { strategy: "Standard", reason: "Default", nextStepAction: "lesson", adjustmentMessage: "Maintaining standard path." });
    } catch (err) {
      console.error("DecideStrategy failed:", err);
      return { strategy: "Fallback", reason: "API Error", nextStepAction: "lesson", adjustmentMessage: "Continuing lessons." };
    }
  },

  async generateFinalTask(goal: string, masteredSkills: string[]): Promise<{ title: string; description: string; requirements: string[] }> {
    try {
      const response = await rateLimitedAI(
        `Goal: ${goal}. Mastered Skills: ${masteredSkills.join(', ')}`,
        {
          systemInstruction: "Generate a real-world final project/task that demonstrates mastery of the goal.",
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
      return safeJsonParse(response.text || "{}", { score: 0, feedback: "Evaluation failed.", correct: false });
    } catch (err) {
      console.error("evaluateProject failed:", err);
      return { score: 50, feedback: "Service temporarily unavailable. Basic verification failed.", correct: false };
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

  async generateInterviewQuestions(goal: string, language: string = 'English'): Promise<string[]> {
    const domain = detectDomain(goal);
    try {
      const cacheKey = `interview:${goal}:${language}`;
      const response = await rateLimitedAI(
        `Goal: ${goal}. Domain: ${domain}. Language: ${language}`,
        {
          systemInstruction: `You are a Senior Technical Recruiter. Generate 5 targeted technical interview questions in ${language} for the following role/goal: ${goal}. The questions should range from conceptual to scenario-based. All questions must be in ${language}. Return a JSON array of strings.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        cacheKey
      );
      return safeJsonParse(response.text || "[]", []);
    } catch (err) {
      console.error("GenerateInterviewQuestions failed:", err);
      return [
        `What is your approach to learning ${goal} effectively?`,
        `Describe a common challenge when working with ${goal}.`,
        `How do you stay up-to-date with ${goal} best practices?`,
        `Explain a core technical concept fundamental to ${goal}.`,
        `How would you explain ${goal} to a non-technical stakeholder?`
      ];
    }
  },

  async evaluateInterviewAnswer(question: string, answer: string, goal: string, language: string = 'English'): Promise<{ score: number; feedback: string; missingPoints: string[]; isCorrect: boolean }> {
    try {
      const response = await rateLimitedAI(
        `Question: ${question}\nCandidate's Answer: ${answer}\nGoal: ${goal}\nLanguage: ${language}`,
        {
          systemInstruction: `You are a Technical Lead evaluating an interview candidate for ${goal}. Evaluate the provided answer critically in ${language}. Return a JSON object with:
- score: number (0-10)
- isCorrect: boolean
- feedback: string (2-3 lines of constructive feedback in ${language})
- missingPoints: string[] (list of technical details the candidate missed in ${language})`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              isCorrect: { type: Type.BOOLEAN },
              feedback: { type: Type.STRING },
              missingPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["score", "isCorrect", "feedback", "missingPoints"]
          }
        }
      );
      return safeJsonParse(response.text || "{}", {
        score: 5,
        isCorrect: false,
        feedback: "Could not evaluate automatically.",
        missingPoints: ["Technical details"]
      });
    } catch (err) {
      console.error("evaluateInterviewAnswer failed:", err);
      return { score: 0, feedback: "Evaluation service failed.", missingPoints: [], isCorrect: false };
    }
  },
  
  async chat(message: string, history: any[] = [], systemInstruction: string = ''): Promise<string> {
    const now = Date.now();
    
    // User requested pattern for rate limiting in chat
    if (now - lastCallTime < 2000) {
      return "Please wait...";
    }
    lastCallTime = Date.now();

    try {
      const chatSession = ai.chats.create({
        model: MODELS.BASIC,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        },
        history: history,
      });
      const result = await chatSession.sendMessage(message);
      return result.text || "I'm sorry, I couldn't generate a response.";
    } catch (error: any) {
      console.error("Gemini Chat Error:", error);
      if (error?.message?.includes("429") || error?.message?.includes("quota")) {
        limitReached = true;
        if (limitListener) limitListener(true);
        return "AI limit reached. Showing offline content.";
      }
      return "Service temporarily offline. Please try again later.";
    }
  }
};
