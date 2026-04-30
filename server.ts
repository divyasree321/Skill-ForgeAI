import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import dotenv from "dotenv";
import cors from "cors";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

dotenv.config();

let genAI: GoogleGenerativeAI | null = null;
let model: any = null;

function getModel() {
  if (!model) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("[ AI Setup ] GEMINI_API_KEY is missing from environment variables.");
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    console.log("[ AI Setup ] Initializing GoogleGenerativeAI with key:", apiKey.substring(0, 4) + "****");
    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });
  }
  return model;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // AI Analysis routes
  app.post("/api/ai/roadmap", async (req, res) => {
    const { goal, currentLevel, language = "English" } = req.body;
    console.log(`[ Roadmap API ] Request started for goal: "${goal}" (Level: ${currentLevel}, Lang: ${language})`);

    const fallbackRoadmap = {
      difficulty: currentLevel || "Intermediate",
      estimatedCompletion: "4-6 Weeks",
      modules: [
        { id: "m1", title: "Beginner: Basics & Setup", description: "Introduction to core concepts, syntax, and setting up the development environment." },
        { id: "m2", title: "Beginner: Fundamental Logic", description: "Learning basic control structures, data types, and simple algorithms." },
        { id: "m3", title: "Intermediate: Core Structures", description: "Exploring data structures, OOP principles, and modular design." },
        { id: "m4", title: "Intermediate: Project Build", description: "Building a functional mini-application to apply core skills." },
        { id: "m5", title: "Advanced: System Design", description: "Optimization, advanced patterns, and professional best practices." },
        { id: "m6", title: "Advanced: Real-world Applications", description: "Deploying and scaling complex solutions for production." }
      ],
      subSkills: ["Fundamentals", "Logic", "OOP", "Architecture", "Testing"]
    };

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("AI_TIMEOUT")), 10000)
    );

    try {
      const aiPromise = getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Generate a personalized learning roadmap for "${goal}" in ${language}.
        The user's current level is "${currentLevel || 'Beginner'}".
        Adjust the starting point and depth based on this level.
        Return ONLY JSON.
        Format: {
          "difficulty": "Basic" | "Intermediate" | "Elite",
          "estimatedCompletion": "string",
          "modules": [{"id": "string", "title": "string", "description": "string"}],
          "subSkills": ["string"]
        }` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              difficulty: { type: SchemaType.STRING, enum: ["Basic", "Intermediate", "Elite"] },
              estimatedCompletion: { type: SchemaType.STRING },
              modules: {
                type: SchemaType.ARRAY,
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    id: { type: SchemaType.STRING },
                    title: { type: SchemaType.STRING },
                    description: { type: SchemaType.STRING }
                  },
                  required: ["id", "title", "description"]
                }
              },
              subSkills: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } }
            },
            required: ["difficulty", "estimatedCompletion", "modules", "subSkills"]
          }
        }
      });

      const result: any = await Promise.race([aiPromise, timeoutPromise]);
      const data = JSON.parse(result.response.text());
      console.log(`[ Roadmap API ] Success: Generated roadmap with ${data.modules.length} modules.`);
      res.json(data);
    } catch (err: any) {
      if (err.message === "AI_TIMEOUT") {
        console.error(`[ Roadmap API ] Timeout reached for "${goal}". Using fallback.`);
      } else {
        console.error(`[ Roadmap API ] Error for "${goal}":`, err.message);
      }
      res.json(fallbackRoadmap);
    }
  });

  app.post("/api/ai/lesson", async (req, res) => {
    const { topic, goal, difficulty } = req.body;
    const fallback = {
      title: topic,
      explanation: "A focused study session on this core concept. Explore the fundamental principles and implementation patterns to build a strong foundation.",
      example: "// Self-guided exploration recommended for this specific module.",
      whyThisMatters: "This topic is essential for mastering the broader learning vector."
    };

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("AI_TIMEOUT")), 7000)
    );

    try {
      const aiPromise = getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Act as a Master Teacher for "${goal}". Explain "${topic}" at "${difficulty || 'Intermediate'}" difficulty.` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              title: { type: SchemaType.STRING },
              explanation: { type: SchemaType.STRING },
              example: { type: SchemaType.STRING },
              whyThisMatters: { type: SchemaType.STRING }
            },
            required: ["title", "explanation", "example", "whyThisMatters"]
          }
        }
      });
      const result: any = await Promise.race([aiPromise, timeoutPromise]);
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      console.error(`[ Lesson API ] Error for "${topic}":`, err.message);
      res.json(fallback);
    }
  });

  app.post("/api/ai/questions", async (req, res) => {
    const { topic, goal, difficulty } = req.body;
    const fallback = {
      quizzes: [
        { question: `What is the core principle of ${topic}?`, options: ["Option A", "Option B", "Option C", "Option D"], correct: "Option A" },
        { question: `How is ${topic} typically implemented?`, options: ["Pattern X", "Pattern Y", "Pattern Z", "None of these"], correct: "Pattern X" }
      ]
    };

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("AI_TIMEOUT")), 7000)
    );

    try {
      const aiPromise = getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Generate 3 assessment questions for "${topic}" in context of "${goal}" at "${difficulty || 'Intermediate'}" level.` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              quizzes: {
                type: SchemaType.ARRAY,
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    question: { type: SchemaType.STRING },
                    options: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
                    correct: { type: SchemaType.STRING }
                  },
                  required: ["question", "options", "correct"]
                }
              }
            },
            required: ["quizzes"]
          }
        }
      });
      const result: any = await Promise.race([aiPromise, timeoutPromise]);
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      console.error(`[ Questions API ] Error for "${topic}":`, err.message);
      res.json(fallback);
    }
  });

  app.post("/api/ai/simulate", async (req, res) => {
    const { goal, role } = req.body;
    const fallback = {
      title: "Real-world Scenario: Project Core",
      description: `Implement a critical segment of the "${goal}" architecture following industry standard patterns.`,
      tasks: [
        "Initialize foundation and environment components",
        "Implement core logic and validation layers",
        "Perform regression tests and final optimization"
      ],
      xpReward: 300
    };

    try {
      const result = await getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Generate a real-world simulation task for the goal "${goal}" assuming the role "${role || 'Professional'}".` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              title: { type: SchemaType.STRING },
              description: { type: SchemaType.STRING },
              tasks: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
              xpReward: { type: SchemaType.NUMBER }
            },
            required: ["title", "description", "tasks", "xpReward"]
          }
        }
      });
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      console.error(`[ Simulate API ] Error for "${goal}":`, err.message);
      res.json(fallback);
    }
  });

  app.post("/api/ai/analyze-gap", async (req, res) => {
    try {
      const { skills, targetRole } = req.body;
      const result = await getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Compare user skills: ${JSON.stringify(skills)} against "${targetRole}".` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              missingSkills: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
              roadmap: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
              priority: { type: SchemaType.STRING, enum: ["High", "Medium", "Low"] }
            },
            required: ["missingSkills", "roadmap", "priority"]
          }
        }
      });
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/ai/chat", async (req, res) => {
    const { messages, goal, context } = req.body;
    try {
      const result = await getModel().generateContent({
        contents: messages.map((m: any) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        })),
        systemInstruction: `You are a world-class Mentor for ${goal}. Context: ${context}. provide insightful, concise, and helpful advice.`,
      });

      res.json({ text: result.response.text() });
    } catch (err: any) {
      console.error(`[ Chat API ] Error for "${goal}":`, err.message);
      res.json({ text: "The neural link is temporarily unstable. I'm still here to help, but my deeper processing is limited. What else was on your mind?" });
    }
  });

  app.post("/api/ai/evaluate", async (req, res) => {
    const { question, userAnswer, correctAnswer } = req.body;
    const fallback = {
      correct: userAnswer.toLowerCase().includes(correctAnswer.toLowerCase().split(' ')[0]),
      score: 75,
      feedback: "The local validator has performed a heuristic check. For deep evaluation, ensure the AI core is fully operational."
    };
    try {
      const result = await getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Strictly evaluate this answer.\nQuestion: ${question}\nUser: ${userAnswer}\nCorrect: ${correctAnswer}` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              correct: { type: SchemaType.BOOLEAN },
              score: { type: SchemaType.NUMBER },
              feedback: { type: SchemaType.STRING }
            },
            required: ["correct", "score", "feedback"]
          }
        }
      });
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      console.error(`[ Evaluate API ] Error:`, err.message);
      res.json(fallback);
    }
  });

  app.post("/api/ai/improve", async (req, res) => {
    try {
      const { goal, topic, score } = req.body;
      const result = await getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Decide next step for student on "${topic}" (Goal: "${goal}") with score ${score}/100. Choose "Move to next topic" or "Revise topic".` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              action: { type: SchemaType.STRING, enum: ["Move to next topic", "Revise topic"] },
              reasoning: { type: SchemaType.STRING }
            },
            required: ["action", "reasoning"]
          }
        }
      });
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/ai/final-task", async (req, res) => {
    try {
      const { goal } = req.body;
      const result = await getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Generate a final capstone project task for the goal "${goal}". Include title, description, and 3-5 requirements.` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              title: { type: SchemaType.STRING },
              description: { type: SchemaType.STRING },
              requirements: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } }
            },
            required: ["title", "description", "requirements"]
          }
        }
      });
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/ai/interview", async (req, res) => {
    try {
      const { goal, difficulty, language = "English" } = req.body;
      const result = await getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Generate 5 interview questions (mixture of HR and Technical) for someone who just mastered "${goal}" at "${difficulty || 'Intermediate'}" level. Respond in ${language}.` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              questions: {
                type: SchemaType.ARRAY,
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    id: { type: SchemaType.STRING },
                    question: { type: SchemaType.STRING },
                    type: { type: SchemaType.STRING, enum: ["HR", "Technical"] }
                  },
                  required: ["id", "question", "type"]
                }
              }
            },
            required: ["questions"]
          }
        }
      });
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/ai/certify", async (req, res) => {
    try {
      const { goal, name, score, date } = req.body;
      const result = await getModel().generateContent({
        contents: [{ role: 'user', parts: [{ text: `Generate a formal certification text for "${name}" who completed "${goal}" with a score of ${score}/100 on ${date}. Include a short "Mastery Citation" describing their achievements.` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              certificateId: { type: SchemaType.STRING },
              citation: { type: SchemaType.STRING },
              summary: { type: SchemaType.STRING }
            },
            required: ["certificateId", "citation", "summary"]
          }
        }
      });
      res.json(JSON.parse(result.response.text()));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
