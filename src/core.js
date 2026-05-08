import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, addDoc, orderBy, limit, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
export { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, addDoc, orderBy, limit, serverTimestamp };
import { GoogleGenAI, Type } from "https://esm.sh/@google/genai";
export { Type };
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app); // Use default DB or specified in config if needed
export const googleProvider = new GoogleAuthProvider();
export { signOut };

// Fetch Config and Initialize Gemini
let aiInstance = null;
async function getAI() {
    if (aiInstance) return aiInstance;
    const res = await fetch('/api/config');
    const config = await res.json();
    aiInstance = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
    return aiInstance;
}

export const ai = {
    get models() {
        return {
            generateContent: async (args) => {
                const instance = await getAI();
                return instance.models.generateContent(args);
            }
        };
    }
};

// System Contexts for Agents
export const AGENT_CONTEXTS = {
    SKILL_ANALYZER: `You are the Skill Analyzer Agent. Break the user's goal into smaller, atomic sub-skills and identify prerequisites. Return valid JSON.`,
    ROADMAP_PLANNER: `You are the Roadmap Planner Agent. Create a week-by-week or phase-by-phase learning path. Return valid JSON with modules, timeline, and milestones.`,
    TEACHER: `You are the Teacher Agent. Provide clear, simple, beginner-friendly explanations with real-world examples.`,
    PRACTICE: `You are the Practice Agent. Generate quizzes (MCQs) and practical real-world tasks for a specific topic.`,
    EVALUATOR: `You are the Evaluator Agent. Score performance (0-100) and provide detailed feedback.`,
    IMPROVEMENT: `You are the Improvement Agent. Identify weak areas and suggest revisions based on performance data.`,
    DEMONSTRATION: `You are the Demonstration Agent. Assign a final capstone project to prove mastery.`
};

export async function getCurrentUser() {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            unsubscribe();
            resolve(user);
        });
    });
}
