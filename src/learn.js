import { auth, db, ai, AGENT_CONTEXTS, getCurrentUser } from './core.js';
import { doc, getDoc, updateDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Type } from "@google/genai";

const roadmapTitle = document.getElementById('roadmap-title');
const moduleList = document.getElementById('module-list');
const explanationContent = document.getElementById('explanation-content');
const practiceContainer = document.getElementById('practice-container');
const practiceContent = document.getElementById('practice-content');
const overallProgress = document.getElementById('overall-progress');

const urlParams = new URLSearchParams(window.location.search);
const roadmapId = urlParams.get('id');

let currentRoadmap = null;
let currentModule = null;

async function initLearning() {
    const user = await getCurrentUser();
    if (!user || !roadmapId) {
        window.location.href = '/dashboard';
        return;
    }

    const roadmapRef = doc(db, `users/${user.uid}/roadmaps/${roadmapId}`);
    const roadmapSnap = await getDoc(roadmapRef);

    if (!roadmapSnap.exists()) {
        window.location.href = '/dashboard';
        return;
    }

    currentRoadmap = { id: roadmapSnap.id, ...roadmapSnap.data() };
    renderRoadmapInfo();
    await loadModule(currentRoadmap.currentModuleIndex);
}

function renderRoadmapInfo() {
    roadmapTitle.textContent = currentRoadmap.goal;
    const modules = currentRoadmap.structure.modules;
    
    moduleList.innerHTML = modules.map((m, i) => `
        <div class="p-4 glass rounded-xl flex items-center gap-4 cursor-pointer border-l-4 transition-all ${i === currentRoadmap.currentModuleIndex ? 'border-primary bg-white/5' : 'border-transparent opacity-60'}" onclick="window.location.href='?id=${currentRoadmap.id}&module=${i}'">
            <span class="mono text-[10px] text-white/20">${String(i + 1).padStart(2, '0')}</span>
            <p class="text-xs font-bold leading-tight">${m.title}</p>
        </div>
    `).join('');

    const progress = (currentRoadmap.currentModuleIndex / modules.length) * 100;
    overallProgress.style.width = `${progress}%`;
    document.getElementById('module-progress').textContent = `Module ${currentRoadmap.currentModuleIndex + 1} of ${modules.length}`;
}

async function loadModule(index) {
    const modules = currentRoadmap.structure.modules;
    currentModule = modules[index];

    // TEACHER AGENT
    explanationContent.innerHTML = `<div class="animate-pulse">Teacher Agent generating explanation...</div>`;
    try {
        const teacherResponse = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Teach module: "${currentModule.title}". Description: ${currentModule.description}. Goal: ${currentRoadmap.goal}.`,
            config: {
                systemInstruction: AGENT_CONTEXTS.TEACHER
            }
        });
        
        explanationContent.innerHTML = `
            <div class="space-y-6">
                <h2 class="text-3xl font-black italic">${currentModule.title}</h2>
                <div class="text-[#8E9299] leading-relaxed">${teacherResponse.text}</div>
                <button id="ready-btn" class="btn-primary">Acknowledge & Initiate Practice</button>
            </div>
        `;

        document.getElementById('ready-btn').onclick = () => initiatePractice();

    } catch (err) {
        explanationContent.innerHTML = `<p class="text-red-400">Teacher Agent Synchronization Error.</p>`;
    }
}

async function initiatePractice() {
    practiceContainer.classList.remove('hidden');
    practiceContent.innerHTML = `<div class="animate-pulse">Practice Agent forging evaluation tasks...</div>`;
    explanationContent.classList.add('opacity-40');

    try {
        const practiceResponse = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Current module: ${currentModule.title}. Provide a quiz and a real-world task.`,
            config: {
                systemInstruction: AGENT_CONTEXTS.PRACTICE,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        quiz: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    question: { type: Type.STRING },
                                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    answerIndex: { type: Type.NUMBER }
                                }
                            }
                        },
                        practicalTask: { type: Type.STRING }
                    }
                }
            }
        });

        const practiceData = JSON.parse(practiceResponse.text);
        renderPractice(practiceData);

    } catch (err) {
        practiceContent.innerHTML = `<p class="text-red-400">Practice Agent Synchronization Error.</p>`;
    }
}

function renderPractice(data) {
    practiceContent.innerHTML = `
        <div class="space-y-12">
            <div class="space-y-8">
                <p class="text-[10px] font-black uppercase text-primary">Theoretical Verification</p>
                ${data.quiz.map((q, i) => `
                    <div class="space-y-4">
                        <p class="font-bold text-sm">Q${i+1}: ${q.question}</p>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            ${q.options.map((opt, optIdx) => `
                                <button class="p-4 glass rounded-xl text-left text-xs hover:border-primary transition-all quiz-opt" data-q="${i}" data-opt="${optIdx}">
                                    ${opt}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>

            <div class="space-y-4">
                <p class="text-[10px] font-black uppercase text-primary">Practical Capability Task</p>
                <div class="p-6 bg-primary/5 border border-primary/10 rounded-2xl">
                    <p class="text-sm italic">${data.practicalTask}</p>
                </div>
            </div>

            <button id="submit-btn" class="btn-primary w-full">Finalize Module Evaluation</button>
        </div>
    `;

    // Handle selection
    const buttons = document.querySelectorAll('.quiz-opt');
    const selections = {};
    buttons.forEach(btn => {
        btn.onclick = () => {
            const q = btn.dataset.q;
            document.querySelectorAll(`.quiz-opt[data-q="${q}"]`).forEach(b => b.classList.remove('border-primary', 'bg-primary/10'));
            btn.classList.add('border-primary', 'bg-primary/10');
            selections[q] = parseInt(btn.dataset.opt);
        };
    });

    document.getElementById('submit-btn').onclick = () => submitEvaluation(selections, data.quiz);
}

async function submitEvaluation(selections, quizData) {
    const user = await getCurrentUser();
    const resultPanel = document.getElementById('feedback-panel');
    const resultFeedback = document.getElementById('evaluations-feedback');
    const resultScore = document.getElementById('stat-score');

    practiceContent.innerHTML = `<div class="animate-pulse">Evaluator Agent verifying mastery...</div>`;

    try {
        const evalPrompt = `User answers: ${JSON.stringify(selections)}. Correct answers: ${JSON.stringify(quizData.map(q => q.answerIndex))}. Module: ${currentModule.title}.`;
        const evalResponse = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: evalPrompt,
            config: {
                systemInstruction: AGENT_CONTEXTS.EVALUATOR,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        score: { type: Type.NUMBER },
                        feedback: { type: Type.STRING }
                    }
                }
            }
        });

        const evalData = JSON.parse(evalResponse.text);

        // Save to Firebase
        await addDoc(collection(db, `users/${user.uid}/roadmaps/${roadmapId}/evaluations`), {
            moduleId: String(currentRoadmap.currentModuleIndex),
            score: evalData.score,
            feedback: evalData.feedback,
            timestamp: serverTimestamp()
        });

        // Update Roadmap state
        const nextIdx = currentRoadmap.currentModuleIndex + 1;
        const complete = nextIdx >= currentRoadmap.structure.modules.length;
        
        await updateDoc(doc(db, `users/${user.uid}/roadmaps/${roadmapId}`), {
            currentModuleIndex: nextIdx,
            status: complete ? 'completed' : 'active'
        });

        resultPanel.classList.remove('hidden');
        resultFeedback.textContent = evalData.feedback;
        resultScore.textContent = `${evalData.score}%`;

        practiceContent.innerHTML = `
            <div class="card bg-green-500/5 border-green-500/20 space-y-6 text-center">
                <div class="w-16 h-16 rounded-full bg-green-500/20 text-green-400 mx-auto flex items-center justify-center text-3xl">
                    <i class="fas fa-check"></i>
                </div>
                <h3 class="text-2xl font-black italic">Module Verified</h3>
                <p class="text-sm text-[#8E9299]">The Evaluator has synchronized your progress. Ready for the next protocol?</p>
                <button onclick="window.location.reload()" class="btn-primary">Initiate Next Module</button>
            </div>
        `;

        if (complete) {
            document.getElementById('demonstration-card').classList.remove('hidden');
        }

    } catch (err) {
        practiceContent.innerHTML = `<p class="text-red-400">Evaluator Agent Synchronization Error.</p>`;
    }
}

window.addEventListener('DOMContentLoaded', initLearning);
