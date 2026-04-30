import { auth, db, ai, AGENT_CONTEXTS, getCurrentUser } from './core.js';
import { collection, addDoc, getDocs, doc, setDoc, query, where, serverTimestamp } from 'firebase/firestore';
import { Type } from "@google/genai";

const goalForm = document.getElementById('goal-form');
const goalInput = document.getElementById('goal-input');
const levelInput = document.getElementById('level-input');
const roadmapsGrid = document.getElementById('roadmaps-grid');
const planningModal = document.getElementById('planning-modal');
const planningProgress = document.getElementById('planning-progress');

async function initDashboard() {
    const user = await getCurrentUser();
    if (!user) {
        window.location.href = '/';
        return;
    }

    document.getElementById('user-name').textContent = user.displayName || user.email;
    if (user.photoURL) {
        document.getElementById('user-avatar').innerHTML = `<img src="${user.photoURL}" class="w-full h-full object-cover">`;
    }

    await loadRoadmaps(user.uid);
}

async function loadRoadmaps(userId) {
    const q = query(collection(db, `users/${userId}/roadmaps`));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) return;

    roadmapsGrid.innerHTML = '';
    querySnapshot.forEach((docSnap) => {
        const roadmap = docSnap.data();
        const id = docSnap.id;
        
        const card = document.createElement('div');
        card.className = 'card hover:border-primary/50 cursor-pointer group flex flex-col justify-between';
        card.innerHTML = `
            <div class="space-y-4">
                <div class="flex justify-between items-start">
                    <span class="status-tag ${roadmap.status === 'active' ? 'bg-green-500/10 text-green-400' : 'bg-white/5 text-white/40'}">${roadmap.status}</span>
                    <i class="fas fa-chevron-right text-[10px] text-white/20 group-hover:text-primary transition-all"></i>
                </div>
                <h3 class="text-xl font-black italic h-14 overflow-hidden">${roadmap.goal}</h3>
                <div class="space-y-2">
                    <div class="flex justify-between text-[9px] font-black uppercase text-white/30">
                        <span>Progression</span>
                        <span>0%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill w-[15%]"></div>
                    </div>
                </div>
            </div>
            <div class="mt-6 flex items-center gap-2 text-[9px] font-black uppercase text-[#8E9299]">
                <i class="fas fa-calendar-alt text-primary"></i>
                Synchronized ${new Date(roadmap.createdAt.seconds * 1000).toLocaleDateString()}
            </div>
        `;
        card.onclick = () => window.location.href = `/learn?id=${id}`;
        roadmapsGrid.appendChild(card);
    });
}

async function initiateMastery(e) {
    e.preventDefault();
    const goal = goalInput.value.trim();
    if (!goal) return;

    const user = await getCurrentUser();
    document.getElementById('target-skill').textContent = goal;
    planningModal.classList.remove('hidden');
    planningModal.classList.add('flex');

    try {
        // Step 1: Skill Analyzer
        updatePlanningStep('step-analyzer', 33);
        const analyzerResponse = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `User goal: ${goal}. Level: ${levelInput.value}.`,
            config: {
                systemInstruction: AGENT_CONTEXTS.SKILL_ANALYZER,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        sub_skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                        prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } }
                    }
                }
            }
        });
        const skillsData = JSON.parse(analyzerResponse.text);

        // Step 2: Roadmap Planner
        updatePlanningStep('step-planner', 66);
        const plannerResponse = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Skills: ${JSON.stringify(skillsData)}. Level: ${levelInput.value}.`,
            config: {
                systemInstruction: AGENT_CONTEXTS.ROADMAP_PLANNER,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        modules: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    title: { type: Type.STRING },
                                    description: { type: Type.STRING },
                                    milestone: { type: Type.STRING }
                                }
                            }
                        }
                    }
                }
            }
        });
        const roadmapData = JSON.parse(plannerResponse.text);

        // Step 3: Final Sync
        updatePlanningStep('step-final', 100);
        const roadmapRef = await addDoc(collection(db, `users/${user.uid}/roadmaps`), {
            goal: goal,
            status: 'active',
            level: levelInput.value,
            createdAt: serverTimestamp(),
            currentModuleIndex: 0,
            currentTaskIndex: 0,
            structure: roadmapData
        });

        setTimeout(() => {
            window.location.href = `/learn?id=${roadmapRef.id}`;
        }, 1000);

    } catch (err) {
        console.error("Coordination failed", err);
        alert("Agent Coordination Failure. Ensure Gemini API Key is valid.");
        planningModal.classList.add('hidden');
    }
}

function updatePlanningStep(id, progress) {
    const el = document.getElementById(id);
    el.classList.remove('opacity-30');
    el.classList.add('opacity-100', 'text-primary');
    planningProgress.style.width = `${progress}%`;
}

goalForm.addEventListener('submit', initiateMastery);
window.addEventListener('DOMContentLoaded', initDashboard);
