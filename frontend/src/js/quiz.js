let allVerbs = [];
let quizVerbs = [];
let currentQuestionIndex = 0;
let score = 0;
let currentQuestion = null;
let currentMode = 'formas'; // Default mode
let isChecking = false; // Flag to prevent double registration
let sentencePool = []; // For "completar" mode
let lives = 3;
let timeLeft = 60;
let timeInterval = null;
let quizAttemptAnswers = [];
let quizStartTime = Date.now();
let questionStartTime = Date.now();
let currentQuizLevel = 'todos';
let __quizVerbsPromise = null;

function getAuthUser() {
    const cfg = window.VERBMASTER_API;
    if (cfg && typeof cfg.getSessionUser === 'function') return cfg.getSessionUser();
    const userStr = localStorage.getItem('verbmaster_user');
    if (!userStr) return null;
    try { return JSON.parse(decodeURIComponent(atob(userStr))); }
    catch { try { return JSON.parse(userStr); } catch { return null; } }
}

function quizEsc(str) {
    if (window.VERBMASTER_API && typeof window.VERBMASTER_API.escapeHtml === 'function') {
        return window.VERBMASTER_API.escapeHtml(str);
    }
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

let __edgeFlashTimer = null;
function triggerScreenEdgeFlash(kind) {
    let overlay = document.getElementById('quizScreenEdgeFlash');
    if (!overlay && document.body) {
        overlay = document.createElement('div');
        overlay.id = 'quizScreenEdgeFlash';
        overlay.className = 'quiz-screen-edge-flash';
        overlay.setAttribute('aria-hidden', 'true');
        document.body.appendChild(overlay);
    }
    if (!overlay) return;

    overlay.classList.remove('is-correct', 'is-incorrect');
    void overlay.offsetWidth;
    overlay.classList.add(kind === 'correct' ? 'is-correct' : 'is-incorrect');

    if (__edgeFlashTimer) clearTimeout(__edgeFlashTimer);
    __edgeFlashTimer = setTimeout(() => {
        overlay.classList.remove('is-correct', 'is-incorrect');
    }, 1150);
}

function clearScreenEdgeFlash() {
    if (__edgeFlashTimer) clearTimeout(__edgeFlashTimer);
    const overlay = document.getElementById('quizScreenEdgeFlash');
    if (overlay) overlay.classList.remove('is-correct', 'is-incorrect');
}

// SpeechSynthesis for quizzes
let quizEnglishVoice = null;
let quizSpanishVoice = null;

function loadQuizVoices() {
    if (typeof speechSynthesis === 'undefined') return;
    const voices = speechSynthesis.getVoices();
    if (voices.length === 0) return;

    const preferredEng = [
        v => v.lang === 'en-US' && v.name.includes('Google'),
        v => v.lang === 'en-US' && v.name.includes('Microsoft'),
        v => v.lang === 'en-US' && v.name.includes('Edge'),
        v => v.lang.startsWith('en-US'),
        v => v.lang.startsWith('en-GB'),
        v => v.lang.startsWith('en')
    ];
    for (const predicate of preferredEng) {
        const found = voices.find(predicate);
        if (found) { quizEnglishVoice = found; break; }
    }

    const preferredSpa = [
        v => v.lang === 'es-MX' && v.name.includes('Google'),
        v => v.lang === 'es-ES' && v.name.includes('Google'),
        v => v.lang.startsWith('es-MX'),
        v => v.lang.startsWith('es-ES'),
        v => v.lang.startsWith('es')
    ];
    for (const predicate of preferredSpa) {
        const found = voices.find(predicate);
        if (found) { quizSpanishVoice = found; break; }
    }
}

function playQuizAudio(text, lang = 'en') {
    if (!text || typeof speechSynthesis === 'undefined') return;
    speechSynthesis.cancel();
    if (!quizEnglishVoice || !quizSpanishVoice) loadQuizVoices();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;

    if (lang === 'es') {
        utterance.lang = 'es-MX';
        if (quizSpanishVoice) utterance.voice = quizSpanishVoice;
    } else {
        utterance.lang = 'en-US';
        if (quizEnglishVoice) utterance.voice = quizEnglishVoice;
    }

    speechSynthesis.speak(utterance);
}

// Ensure voices load
if (typeof speechSynthesis !== 'undefined') {
    if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = loadQuizVoices;
    }
    loadQuizVoices();
    // Periodically re-check
    const qVoiceInterval = setInterval(() => {
        if (speechSynthesis.getVoices().length > 0) {
            loadQuizVoices();
            clearInterval(qVoiceInterval);
        }
    }, 500);
}

// selectedTense is managed globally in quizz.html
if (typeof window.selectedTense === 'undefined') {
    window.selectedTense = 'pasado';
}

const soundCorrect = new Audio('https://actions.google.com/sounds/v1/cartoon/clank_clunk.ogg'); // Placeholder sound
const soundIncorrect = new Audio('https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg'); // Placeholder sound

function getWeakVerbData() {
    const user = getAuthUser();
    const uid = user ? (user.Id || user.id) : 'guest';
    let localFails = {};
    let cloudWeakNames = [];
    try {
        localFails = JSON.parse(localStorage.getItem(`failedVerbs_${uid}`) || '{}') || {};
    } catch { localFails = {}; }
    try {
        const cachedWeak = JSON.parse(localStorage.getItem(`verbmaster_weak_verbs_${uid}`) || '[]');
        if (Array.isArray(cachedWeak)) cloudWeakNames = cachedWeak;
    } catch { cloudWeakNames = []; }

    const cloudMap = new Map();
    cloudWeakNames.forEach((item) => {
        if (typeof item === 'string') {
            cloudMap.set(item.toLowerCase(), Math.max(1, cloudMap.get(item.toLowerCase()) || 1));
        } else if (item && item.verbName) {
            cloudMap.set(String(item.verbName).toLowerCase(), Number(item.errors || 1));
        }
    });

    const verbs = (allVerbs || []).filter((v) => {
        const failCount = Number(localFails[v.id] || 0);
        const nameKey = String(v.nameVerb || v.verb || '').toLowerCase();
        return failCount > 0 || (nameKey && cloudMap.has(nameKey));
    }).sort((a, b) => {
        const aScore = Number(localFails[a.id] || 0) + (cloudMap.get(String(a.nameVerb || a.verb || '').toLowerCase()) || 0);
        const bScore = Number(localFails[b.id] || 0) + (cloudMap.get(String(b.nameVerb || b.verb || '').toLowerCase()) || 0);
        return bScore - aScore;
    });

    const uniqueNames = new Set([
        ...Object.keys(localFails).filter((k) => Number(localFails[k]) > 0).map((id) => `id:${id}`),
        ...cloudMap.keys()
    ]);
    const totalCount = verbs.length > 0 ? verbs.length : uniqueNames.size;
    return { verbs, totalCount };
}

function updateWeakVerbsBadge() {
    const badge = document.getElementById('weakVerbsCountBadge');
    if (!badge) return;
    const { totalCount } = getWeakVerbData();
    badge.textContent = totalCount > 0 ? `${totalCount} pendiente${totalCount === 1 ? '' : 's'}` : 'Sin errores aún';
}

async function syncWeakVerbsFromCloud() {
    const cfg = window.VERBMASTER_API;
    const user = getAuthUser();
    if (!cfg || !cfg.shouldTryNotifBackend || !cfg.isRealSessionUser || !cfg.isRealSessionUser(user)) {
        updateWeakVerbsBadge();
        return;
    }
    const uid = user.Id || user.id;
    try {
        const res = await fetch(`${cfg.NOSQL_BASE}/quiz-attempts/user/${uid}`, {
            credentials: 'include',
            headers: cfg.buildAuthHeaders({}, user)
        });
        if (!res.ok) return;
        const data = await res.json();
        const weakVerbs = Array.isArray(data.weakVerbs) ? data.weakVerbs : [];
        localStorage.setItem(`verbmaster_weak_verbs_${uid}`, JSON.stringify(weakVerbs));
    } catch { }
    updateWeakVerbsBadge();
}

function selectQuizMode(mode) {
    currentMode = mode;

    // Check if there is an interrupted session for this specific mode
    if (checkAndRestoreQuizState(mode)) {
        return; // Quiz restored successfully
    }

    // Find active level pill from the filter group (e.g. data-level="avanzado")
    let activeLevel = 'todos-niveles';
    const activeLevelBtn = document.querySelector('#levelDropdown .filter-opt.active');
    if (activeLevelBtn) {
        activeLevel = activeLevelBtn.getAttribute('data-level');
        if (activeLevel === 'todos-niveles') activeLevel = 'todos'; // map to logic
    }

    startQuiz(activeLevel);
}

// ------ QUIZ STATE PERSISTENCE LOGIC ------
function saveQuizState() {
    // Only save if a quiz is actually active
    if (!document.getElementById('quizInterface') || document.getElementById('quizInterface').classList.contains('hidden')) return;

    // Do not save state if we are already at the Results screen
    if (document.getElementById('questionContainer') &&
        document.getElementById('questionContainer').innerHTML.includes('quiz-final-score')) {
        clearQuizState();
        return;
    }

    const state = {
        mode: currentMode,
        allVerbs: allVerbs,
        quizVerbs: quizVerbs,
        sentencePool: sentencePool,
        currentQuestionIndex: currentQuestionIndex,
        score: score,
        lives: lives,
        timeLeft: timeLeft,
        quizAttemptAnswers: quizAttemptAnswers,
        quizStartTime: quizStartTime,
        currentQuizLevel: currentQuizLevel
    };
    localStorage.setItem(`verbmaster_quiz_state_${currentMode}`, JSON.stringify(state));
}

function clearQuizState() {
    localStorage.removeItem(`verbmaster_quiz_state_${currentMode}`);
}

window.addEventListener('beforeunload', saveQuizState);

// Allows HTML Buttons to securely jump to another page and keep the active state
window.saveAndNavigate = function (url) {
    saveQuizState();
    window.location.href = url;
};

function checkAndRestoreQuizState(mode) {
    try {
        const saved = localStorage.getItem(`verbmaster_quiz_state_${mode}`);
        if (!saved) return false;

        const state = JSON.parse(saved);
        // Validations to ensure data isn't corrupted or empty
        if (!state.quizVerbs || state.quizVerbs.length === 0) return false;

        // Restore globals
        currentMode = state.mode;
        allVerbs = state.allVerbs || allVerbs;
        quizVerbs = state.quizVerbs;
        sentencePool = state.sentencePool || [];
        currentQuestionIndex = state.currentQuestionIndex || 0;
        score = state.score || 0;
        lives = state.lives || 3;
        timeLeft = state.timeLeft || 60;
        quizAttemptAnswers = Array.isArray(state.quizAttemptAnswers) ? state.quizAttemptAnswers : [];
        quizStartTime = state.quizStartTime || Date.now();
        currentQuizLevel = state.currentQuizLevel || 'todos';

        // Setup UI
        document.getElementById('quizMenu').classList.add('hidden');
        document.getElementById('quizInterface').classList.remove('hidden');
        const tenseSelector = document.getElementById('tenseSelector');
        if (tenseSelector) tenseSelector.classList.add('hidden');

        // Setup Mode specific UI
        const heartsEl = document.getElementById('survivalHearts');
        const timerEl = document.getElementById('timeAttackTimer');
        const configBar = document.getElementById('timeAttackConfigBar');

        if (heartsEl) heartsEl.style.display = 'none';
        if (timerEl) timerEl.style.display = 'none';
        if (configBar) configBar.style.display = 'none';

        if (currentMode === 'supervivencia') {
            if (heartsEl) heartsEl.style.display = 'flex';
            updateHeartsUI();
        } else if (currentMode === 'timeattack') {
            if (timerEl) timerEl.style.display = 'flex';
            const configBar = document.getElementById('timeAttackConfigBar');
            if (configBar) configBar.style.display = 'flex';

            document.getElementById('timerValue').textContent = `${timeLeft}s`;
            if (timeInterval) clearInterval(timeInterval);
            timeInterval = setInterval(() => {
                timeLeft--;
                const valEl = document.getElementById('timerValue');
                if (valEl) valEl.textContent = `${timeLeft}s`;
                if (timeLeft <= 0) {
                    clearInterval(timeInterval);
                    if (!isChecking) showResults();
                }
            }, 1000);
        }

        showQuestion();
        return true;
    } catch (e) {
        console.warn("Failed to restore quiz state", e);
        return false;
    }
}
// ------------------------------------------

window.syncQuizTense = function (tense) {
    selectedTense = tense;
    console.log("Quiz tense synced to:", tense);
};

function showMainMenu() {
    // Confirmation guard: only ask if quiz is active AND not at the results screen
    const quizInterface = document.getElementById('quizInterface');
    const isVisible = quizInterface && !quizInterface.classList.contains('hidden');
    const resultsContainer = document.getElementById('quizResultsCard');
    const isAtResults = resultsContainer && resultsContainer.style.display === 'block';

    if (isVisible && !isAtResults) {
        const confirmExit = confirm(currentLang === 'es' ?
            "⚠️ ¿Estás seguro de que deseas volver al menú principal?\nTu progreso actual se guardará automáticamente." :
            "⚠️ Are you sure you want to return to the main menu?\nYour current progress will be saved automatically.");
        if (!confirmExit) return;
        if (window.VERBMASTER_API && window.VERBMASTER_API.trackLearningEvent) {
            window.VERBMASTER_API.trackLearningEvent('quiz_abandon', 'quiz', {
                mode: currentMode,
                answeredCount: quizAttemptAnswers.length,
                score
            });
        }
    }

    clearQuizState(); // Clear state to ensure reset on re-entry
    if (typeof timeInterval !== 'undefined' && timeInterval) clearInterval(timeInterval); // Stop active timer

    document.getElementById('quizMenu').classList.remove('hidden');
    document.getElementById('quizInterface').classList.add('hidden');

    // Clean up interface content so next quiz doesn't show old results
    const container = document.getElementById('quizInterface');
    if (resultsContainer) resultsContainer.style.display = 'none';

    // Ensure all original children are visible again for the next session
    Array.from(container.children).forEach(child => {
        if (child.id !== 'quizResultsCard') {
            child.style.display = '';
        }
    });

    // Clean dynamic inner sections
    const questionContainer = document.getElementById('questionContainer');
    if (questionContainer) {
        questionContainer.innerHTML = '';
        questionContainer.className = "quiz-question-card animate-in";
    }

    // Show Tense Selector when returning to menu
    const tenseSelector = document.getElementById('tenseSelector');
    if (tenseSelector) tenseSelector.classList.remove('hidden');
}

const FALLBACK_VERBS = [
    { id: 1, nameVerb: 'be', verb: 'be', present: 'am/is/are', past: 'was/were', participle: 'been', translation: 'ser, estar', irregular: true, level: 'Común' },
    { id: 2, nameVerb: 'have', verb: 'have', present: 'have/has', past: 'had', participle: 'had', translation: 'tener', irregular: true, level: 'Común' },
    { id: 3, nameVerb: 'do', verb: 'do', present: 'do/does', past: 'did', participle: 'done', translation: 'hacer', irregular: true, level: 'Común' },
    { id: 4, nameVerb: 'go', verb: 'go', present: 'go', past: 'went', participle: 'gone', translation: 'ir', irregular: true, level: 'Común' },
    { id: 5, nameVerb: 'say', verb: 'say', present: 'say', past: 'said', participle: 'said', translation: 'decir', irregular: true, level: 'Común' },
    { id: 6, nameVerb: 'get', verb: 'get', present: 'get', past: 'got', participle: 'gotten', translation: 'obtener', irregular: true, level: 'Común' },
    { id: 7, nameVerb: 'make', verb: 'make', present: 'make', past: 'made', participle: 'made', translation: 'hacer, fabricar', irregular: true, level: 'Común' },
    { id: 8, nameVerb: 'know', verb: 'know', present: 'know', past: 'knew', participle: 'known', translation: 'saber, conocer', irregular: true, level: 'Común' },
    { id: 9, nameVerb: 'think', verb: 'think', present: 'think', past: 'thought', participle: 'thought', translation: 'pensar', irregular: true, level: 'Común' },
    { id: 10, nameVerb: 'take', verb: 'take', present: 'take', past: 'took', participle: 'taken', translation: 'tomar', irregular: true, level: 'Común' },
    { id: 11, nameVerb: 'see', verb: 'see', present: 'see', past: 'saw', participle: 'seen', translation: 'ver', irregular: true, level: 'Común' },
    { id: 12, nameVerb: 'come', verb: 'come', present: 'come', past: 'came', participle: 'come', translation: 'venir', irregular: true, level: 'Común' },
    { id: 13, nameVerb: 'give', verb: 'give', present: 'give', past: 'gave', participle: 'given', translation: 'dar', irregular: true, level: 'Común' },
    { id: 14, nameVerb: 'find', verb: 'find', present: 'find', past: 'found', participle: 'found', translation: 'encontrar', irregular: true, level: 'Común' },
    { id: 15, nameVerb: 'speak', verb: 'speak', present: 'speak', past: 'spoke', participle: 'spoken', translation: 'hablar', irregular: true, level: 'Intermedio' },
    { id: 16, nameVerb: 'write', verb: 'write', present: 'write', past: 'wrote', participle: 'written', translation: 'escribir', irregular: true, level: 'Común' },
    { id: 17, nameVerb: 'read', verb: 'read', present: 'read', past: 'read', participle: 'read', translation: 'leer', irregular: true, level: 'Común' },
    { id: 18, nameVerb: 'run', verb: 'run', present: 'run', past: 'ran', participle: 'run', translation: 'correr', irregular: true, level: 'Común' },
    { id: 19, nameVerb: 'eat', verb: 'eat', present: 'eat', past: 'ate', participle: 'eaten', translation: 'comer', irregular: true, level: 'Común' },
    { id: 20, nameVerb: 'drink', verb: 'drink', present: 'drink', past: 'drank', participle: 'drunk', translation: 'beber', irregular: true, level: 'Común' },
];

async function loadQuizVerbs() {
    if (__quizVerbsPromise) return __quizVerbsPromise;
    __quizVerbsPromise = (async () => {
    const cfg = window.VERBMASTER_API;
    const user = getAuthUser();

    // Hydrate from cached verbs first for 0ms startup
    try {
        const cached = JSON.parse(localStorage.getItem('verbmaster_verbs_cache_v1') || 'null');
        if (Array.isArray(cached) && cached.length > 0) {
            allVerbs = cached.map(v => ({ ...v, nameVerb: v.nameVerb || v.verb }));
        }
    } catch { }

    try {
        if (cfg && !cfg.shouldTryBackend) throw new Error('Static demo mode');
        const headers = cfg && cfg.buildAuthHeaders ? cfg.buildAuthHeaders({}, user) : {};
        const response = await fetch(`${(cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api'}/Verbs`, {
            credentials: 'include',
            headers
        });
        if (!response.ok) throw new Error('API error');
        const data = await response.json();

        if (!data || data.length === 0) throw new Error('No verbs returned');

        allVerbs = data.map(v => ({
            id: v.idVerb || v.IdVerb,
            nameVerb: v.nameVerb || v.NameVerb,
            verb: v.nameVerb || v.NameVerb,
            present: v.present || v.Present,
            past: v.past || v.Past,
            participle: v.participle || v.Participle,
            future: v.future || v.Future || `will ${v.present || v.Present}`,
            translation: v.translation || v.Translation,
            irregular: v.irregular || v.Irregular,
            level: v.level || v.Level,
            color: v.color || v.Color
        }));

        try { localStorage.setItem('verbmaster_verbs_cache_v1', JSON.stringify(allVerbs)); } catch { }
        console.log("Verbos cargados desde API:", allVerbs.length);
    } catch (error) {
        if (allVerbs.length > 0) return;
        console.warn("API no disponible, usando verbos locales:", error.message);
        allVerbs = FALLBACK_VERBS;
        console.log("Verbos cargados (fallback):", allVerbs.length);
    }
    })();
    return __quizVerbsPromise;
}

async function loadAllSentences() {
    const cfg = window.VERBMASTER_API;
    try {
        const cachedSents = JSON.parse(localStorage.getItem('verbmaster_sentences_cache_v1') || 'null');
        if (Array.isArray(cachedSents) && cachedSents.length > 0) {
            sentencePool = cachedSents;
        }
    } catch { }

    try {
        if (!cfg || cfg.shouldTryBackend) {
            const response = await fetch(`${(cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api'}/Sentences/random/50`);
            if (response.ok) {
                sentencePool = await response.json();
                try { localStorage.setItem('verbmaster_sentences_cache_v1', JSON.stringify(sentencePool)); } catch { }
                console.log("Oraciones cargadas:", sentencePool.length);
                return;
            }
        }
    } catch (e) {
        if (sentencePool.length > 0) return;
        console.warn("No se pudieron cargar oraciones contextuales desde API.");
    }
    if (sentencePool.length === 0 && cfg) {
        sentencePool = cfg.getStoredList('verbmaster_demo_sentences', cfg.DEMO_SENTENCES);
    }
}

function startQuiz(level) {
    if (currentMode === 'completar' && sentencePool.length === 0) {
        // Try one last time to load sentences or show alert
        loadAllSentences().then(() => {
            if (sentencePool.length === 0) {
                alert("No hay oraciones disponibles para este modo.");
                return;
            }
            proceedStart(level);
        });
        return;
    }
    proceedStart(level);
}

function proceedStart(level) {
    let filtered = allVerbs;
    // Map HTML filter values back to JS string keys 
    // level: comun, intermedio, avanzado, todos
    if (level !== 'todos' && level !== 'todos-niveles') {
        const mappedLevels = {
            'comun': 'Común',
            'intermedio': 'Intermedio',
            'avanzado': 'Avanzado'
        };
        const searchLevel = mappedLevels[level] || level;
        filtered = allVerbs.filter(v => v.level === searchLevel);
    }

    // In Survival Gamified mode, we want mixed verbs up to the requested COUNT limit
    // Do not rigidly filter verbs by category to avoid running out of mapped verbs.
    if (currentMode === 'supervivencia') {
        filtered = allVerbs;
    }

    if (currentMode === 'repasar') {
        const { verbs: weakMatches } = getWeakVerbData();
        if (weakMatches.length === 0) {
            alert('¡Aún no tienes errores registrados! Completa primero otro quiz para detectar tus verbos débiles.');
            return;
        }
        filtered = weakMatches;
    }

    if (allVerbs.length === 0) {
        alert("No se han cargado verbos. Asegúrate de que la API esté corriendo.");
        return;
    }

    if (currentMode === 'arrastrar' && filtered.length < 4) {
        alert("Necesitas al menos 4 verbos para el modo Arrastrar.");
        return;
    }

    // Base quiz length progressively scales by level
    let quizLength = 10; // Default for 'todos'
    if (level === 'comun') quizLength = 5;
    if (level === 'intermedio') quizLength = 8;
    if (level === 'avanzado') quizLength = 12;
    if (currentMode === 'repasar') quizLength = Math.min(12, filtered.length);

    // Overrides for gamified endurance modes
    if (currentMode === 'timeattack') quizLength = 10;
    if (currentMode === 'supervivencia') {
        if (level === 'comun') quizLength = 10;
        else if (level === 'intermedio') quizLength = 20;
        else if (level === 'avanzado') quizLength = 25;
        else quizLength = 20; // Default for 'todos'
    }

    // Apply Spaced Repetition Logic (local + cloud-synced failed verbs)
    let availableVerbs = [...filtered];

    try {
        const user = getAuthUser();
        const uid = user ? (user.Id || user.id) : 'guest';
        const failedKey = `failedVerbs_${uid}`;
        const fails = JSON.parse(localStorage.getItem(failedKey)) || {};
        const weakCached = JSON.parse(localStorage.getItem(`verbmaster_weak_verbs_${uid}`) || '[]');
        const cloudWeights = {};
        if (Array.isArray(weakCached)) {
            weakCached.forEach((w) => {
                const name = String((w && w.verbName) || w || '').toLowerCase().trim();
                const count = Number((w && (w.failCount || w.errors || w.count)) || 1);
                if (name) cloudWeights[name] = Math.max(cloudWeights[name] || 0, count);
            });
        }

        const getVerbWeight = (v) => {
            const localW = Number(fails[v.id] || 0);
            const cloudW = Number(cloudWeights[String(v.nameVerb || v.verb || '').toLowerCase()] || 0);
            return Math.max(localW, cloudW);
        };

        // Sort verbs: failed verbs appear more frequently first, then randomized
        availableVerbs.sort((a, b) => {
            const aFail = getVerbWeight(a);
            const bFail = getVerbWeight(b);
            if (aFail !== bFail) return bFail - aFail;
            return 0.5 - Math.random();
        });
    } catch (e) {
        availableVerbs.sort(() => 0.5 - Math.random());
    }

    if (currentMode === 'completar') {
        quizVerbs = sentencePool.sort(() => 0.5 - Math.random()).slice(0, quizLength);
    } else {
        quizVerbs = availableVerbs.slice(0, Math.min(quizLength, availableVerbs.length));
        quizVerbs.sort(() => 0.5 - Math.random()); // Reshuffle slightly so it's not identical order
    }

    currentQuestionIndex = 0;
    score = 0;
    quizAttemptAnswers = [];
    quizStartTime = Date.now();
    questionStartTime = Date.now();
    currentQuizLevel = level || 'todos';

    if (window.VERBMASTER_API && window.VERBMASTER_API.trackLearningEvent) {
        window.VERBMASTER_API.trackLearningEvent('quiz_start', 'quiz', {
            mode: currentMode,
            level: currentQuizLevel,
            totalQuestions: quizVerbs.length
        });
    }

    document.getElementById('quizMenu').classList.add('hidden');
    document.getElementById('quizInterface').classList.remove('hidden');

    // UI Setup for Modes
    const heartsEl = document.getElementById('survivalHearts');
    const timerEl = document.getElementById('timeAttackTimer');
    const configBar = document.getElementById('timeAttackConfigBar');
    const survivalConfigBar = document.getElementById('survivalConfigBar');

    if (heartsEl) heartsEl.style.display = 'none';
    if (timerEl) timerEl.style.display = 'none';
    if (configBar) configBar.style.display = 'none';
    if (survivalConfigBar) survivalConfigBar.style.display = 'none';

    if (currentMode === 'supervivencia') {
        lives = 3;
        if (heartsEl) heartsEl.style.display = 'flex';
        if (survivalConfigBar) survivalConfigBar.style.display = 'flex';
        updateHeartsUI();
    } else if (currentMode === 'timeattack') {
        // Find default or fallback to 60s since pills from menu are gone
        timeLeft = 60;
        if (timerEl) timerEl.style.display = 'flex';
        const configBar = document.getElementById('timeAttackConfigBar');
        if (configBar) configBar.style.display = 'flex';

        // Ensure 60 is active on default launch
        document.querySelectorAll('#timeAttackConfigBar .mk-btn').forEach(b => b.classList.remove('active'));
        const defaultBtn = document.querySelector('#timeAttackConfigBar .mk-btn[data-time="60"]');
        if (defaultBtn) defaultBtn.classList.add('active');

        document.getElementById('timerValue').textContent = `${timeLeft}s`;
        if (timeInterval) clearInterval(timeInterval);
        timeInterval = setInterval(() => {
            timeLeft--;
            const valEl = document.getElementById('timerValue');
            if (valEl) valEl.textContent = `${timeLeft}s`;
            if (timeLeft <= 0) {
                clearInterval(timeInterval);
                if (!isChecking) showResults(); // Only interrupt if not actively answering
            }
        }, 1000);
    }

    // Hide Tense Selector when quiz starts
    const tenseSelector = document.getElementById('tenseSelector');
    if (tenseSelector) tenseSelector.classList.add('hidden');

    showQuestion();
}

window.changeTimeAttackDuration = function (seconds, btnElement) {
    if (currentMode !== 'timeattack') return;

    // Update active UI
    document.querySelectorAll('#timeAttackConfigBar .mk-btn').forEach(b => b.classList.remove('active'));
    if (btnElement) btnElement.classList.add('active');

    // Reset Time
    timeLeft = seconds;
    const timerEl = document.getElementById('timeAttackTimer');
    if (timerEl) timerEl.style.display = 'flex';
    document.getElementById('timerValue').textContent = `${timeLeft}s`;

    // Restart Interval
    if (timeInterval) clearInterval(timeInterval);
    timeInterval = setInterval(() => {
        timeLeft--;
        const valEl = document.getElementById('timerValue');
        if (valEl) valEl.textContent = `${timeLeft}s`;
        if (timeLeft <= 0) {
            clearInterval(timeInterval);
            if (!isChecking) showResults();
        }
    }, 1000);

    // Restart the Quiz from question 1
    currentQuestionIndex = 0;
    score = 0;
    quizAttemptAnswers = [];
    quizStartTime = Date.now();
    questionStartTime = Date.now();
    currentQuizLevel = level || 'todos';

    if (window.VERBMASTER_API && window.VERBMASTER_API.trackLearningEvent) {
        window.VERBMASTER_API.trackLearningEvent('quiz_start', 'quiz', {
            mode: currentMode,
            level: currentQuizLevel,
            totalQuestions: quizVerbs.length
        });
    }
    showQuestion();
};

window.changeSurvivalDifficulty = function (level, btnElement) {
    if (currentMode !== 'supervivencia') return;

    // Update active UI
    document.querySelectorAll('#survivalConfigBar .mk-btn').forEach(b => b.classList.remove('active'));
    if (btnElement) btnElement.classList.add('active');

    // Completely restart this specific mode with new level filters
    proceedStart(level);
};

function showQuestion() {
    if (currentQuestionIndex >= quizVerbs.length) {
        showResults();
        return;
    }

    const inputSection = document.querySelector('.quiz-input-section');
    if (currentMode === 'arrastrar') {
        inputSection.style.display = 'none';
        showArrastrarQuestion();
        return;
    } else if (currentMode === 'flashcards') {
        inputSection.style.display = 'none';
        showFlashcardQuestion();
        return;
    } else {
        inputSection.style.display = 'flex';
    }

    if (currentMode === 'completar') {
        showCompletarQuestion();
        return;
    }

    const verb = quizVerbs[currentQuestionIndex];
    // ... resta of existing logic for 'formas' ...
    let forms = ['present', 'past', 'participle', 'future'];
    if (selectedTense === 'pasado') {
        forms = ['present', 'past', 'participle'];
    } else if (selectedTense === 'futuro') {
        forms = ['present', 'future'];
    }

    const targetFormIndex = Math.floor(Math.random() * forms.length);
    const targetForm = forms[targetFormIndex];
    let promptFormIndex = Math.floor(Math.random() * forms.length);
    let promptForm = forms[promptFormIndex];

    while (promptForm === targetForm) {
        promptFormIndex = Math.floor(Math.random() * forms.length);
        promptForm = forms[promptFormIndex];
    }

    currentQuestion = {
        verb: verb,
        targetForm: targetForm,
        promptForm: promptForm,
        prompt: `${verb.nameVerb} (${verb[promptForm]} -> ${targetForm})`,
        correctAnswer: verb[targetForm]
    };
    questionStartTime = Date.now();

    const labels = {
        present: t('form-present') || 'Presente',
        past: t('form-past') || 'Pasado Simple',
        participle: t('form-participle') || 'Participio Pasado',
        future: t('form-future') || 'Futuro'
    };

    // Check if this verb is prioritized by Spaced Repetition
    let isSrsPriority = false;
    try {
        const user = getAuthUser();
        const uid = user ? (user.Id || user.id) : 'guest';
        const fails = JSON.parse(localStorage.getItem(`failedVerbs_${uid}`)) || {};
        isSrsPriority = Number(fails[verb.id] || 0) > 0;
    } catch { }

    // Display Question - Compact Layout
    const questionHtml = `
        <div class="question-content">
            <div class="q-label-row">
                <span class="q-label">${t('quiz-verb-title') || 'Verbo'}</span>
                ${isSrsPriority ? `<span class="q-srs-badge" title="Este verbo aparece con más frecuencia porque lo fallaste antes"><i class="fa-solid fa-repeat" aria-hidden="true"></i> Repaso espaciado</span>` : ''}
            </div>
            <div class="q-verb">${quizEsc(verb.nameVerb)} <span class="q-trans">(${quizEsc(verb.translation)})</span></div>
            <div class="q-prompt">
                ${t('quiz-if-present') || 'Si el'} <strong>${quizEsc(labels[promptForm])}</strong> ${t('quiz-is') || 'es'} "${quizEsc(verb[promptForm])}",
                ${currentLang === 'es' ? '¿' : ''}${t('quiz-what-is') || 'cuál es el'} <strong>${quizEsc(labels[targetForm])}</strong>?
            </div>
        </div>
    `;

    document.getElementById('questionContainer').innerHTML = questionHtml;
    resetQuestionState();

    // Announce the verb in English if it's the target
    if (currentMode === 'timeattack' || currentMode === 'supervivencia' || currentMode === 'formas') {
        // playQuizAudio(verb.nameVerb); // Optional: play on show
    }
}

function showCompletarQuestion() {
    const item = quizVerbs[currentQuestionIndex];
    const sentence = item.sentence || item.Sentence;
    const correctWord = item.correctWord || item.CorrectWord;
    const translation = item.translation || item.Translation;

    if (!sentence || !sentence.includes('[GAP]')) {
        console.error("Sentence is missing [GAP]:", item);
        currentQuestionIndex++;
        showQuestion();
        return;
    }

    const sentenceParts = sentence.split('[GAP]');

    currentQuestion = {
        verbId: item.verbId || item.VerbId || null,
        verbName: item.verbName || item.VerbName || correctWord,
        prompt: sentence.replace('[GAP]', '____'),
        targetForm: 'completar',
        correctAnswer: correctWord,
        translation: translation
    };
    questionStartTime = Date.now();

    const questionHtml = `
        <div class="question-content">
            <span class="q-label">${t('quiz-mode-completar') || 'Completar el texto'}</span>
            <div class="vm-s-308 q-verb">
                ${quizEsc(sentenceParts[0])}<span class="vm-s-309">____</span>${quizEsc(sentenceParts[1])}
            </div>
            <div class="vm-s-310 q-trans">"${quizEsc(translation)}"</div>
        </div>
    `;

    document.getElementById('questionContainer').innerHTML = questionHtml;
    resetQuestionState();
}

function showArrastrarQuestion() {
    // Determine the pool: up to 4 words from current index
    const pool = quizVerbs.slice(currentQuestionIndex, currentQuestionIndex + 4);

    // If there's 0 left, end the quiz
    if (pool.length === 0) {
        showResults();
        return;
    }

    // Fix: Limpiar el feedback anterior del lote de arrastrar pasado
    isChecking = false;
    document.getElementById('feedback').innerHTML = '';
    document.getElementById('feedback').className = 'quiz-feedback';

    currentQuestion = {
        matches: pool.map(v => ({ id: v.id, english: v.nameVerb, spanish: v.translation.split(',')[0].trim() }))
    };
    questionStartTime = Date.now();

    const shuffledEnglish = [...currentQuestion.matches].sort(() => 0.5 - Math.random());
    const shuffledSpanish = [...currentQuestion.matches].sort(() => 0.5 - Math.random());

    const questionHtml = `
        <div class="question-content">
            <span class="q-label">${t('quiz-mode-arrastrar') || 'Arrastrar para aprender'}</span>
            <p class="vm-s-311">Relaciona cada verbo con su traducción correcta</p>
            
            <div class="drag-container" id="dragSource">
                ${shuffledEnglish.map(v => `
                    <div class="draggable-item" draggable="true" data-id="${quizEsc(v.id)}">${quizEsc(v.english)}</div>
                `).join('')}
            </div>

            <div class="drop-zone" id="dropTarget">
                ${shuffledSpanish.map(v => `
                    <div class="drop-item-pair">
                        <span class="drop-item-label">${quizEsc(v.spanish)}</span>
                        <div class="drag-target-slot" data-id="${quizEsc(v.id)}" data-filled="false">Suelte aquí</div>
                    </div>
                `).join('')}
            </div>
            
            <button id="checkArrastrarBtn" class="vm-s-312 btn-check-premium">Comprobar</button>
        </div>
    `;

    document.getElementById('questionContainer').innerHTML = questionHtml;
    document.getElementById('questionContainer').className = "quiz-question-card animate-in";
    initDragAndDrop();
    updateScoreUI();
}

function resetQuestionState() {
    if (currentMode === 'flashcards') {
        document.getElementById('questionContainer').className = "quiz-question-card flashcard-mode animate-in";
    } else {
        document.getElementById('questionContainer').className = "quiz-question-card animate-in";
    }
    const answerInput = document.getElementById('answerInput');
    if (answerInput) {
        answerInput.value = '';
        answerInput.disabled = false;
        // Don't auto focus in flashcards or drag modes because they might not use input
        if (currentMode !== 'flashcards' && currentMode !== 'arrastrar') {
            answerInput.focus();
        }
    }
    const checkBtn = document.getElementById('checkBtn');
    if (checkBtn) checkBtn.disabled = false;

    document.getElementById('feedback').textContent = '';

    isChecking = false;
    updateScoreUI();
}

// --- Flashcards Logic ---
function showFlashcardQuestion() {
    const verb = quizVerbs[currentQuestionIndex];
    document.getElementById('feedback').innerHTML = '';
    document.getElementById('feedback').className = 'quiz-feedback';

    currentQuestion = verb;

    const questionHtml = `
        <div class="vm-s-313 question-content">
            <span class="q-label">Flashcards</span>
            <p class="flashcard-instruction">Haz clic en la tarjeta para voltearla</p>
            
            <div class="flashcard-container" id="flashcard">
                <!-- Front Side (English) -->
                <div class="flashcard-face flashcard-front">
                    <h2 class="flashcard-word">${quizEsc(verb.nameVerb)}</h2>
                    <p class="flashcard-hint">(Presiona para ver la traducción)</p>
                </div>
                <!-- Back Side (Spanish & Tenses) -->
                <div class="flashcard-face flashcard-back">
                    <h2 class="flashcard-translation">${quizEsc(verb.translation)}</h2>
                    <div class="flashcard-tenses">
                        <span class="tense-pill"><b>Presente:</b> ${quizEsc(verb.present)}</span>
                        <span class="tense-pill"><b>Pasado:</b> ${quizEsc(verb.past)}</span>
                        <span class="tense-pill"><b>Participio:</b> ${quizEsc(verb.participle)}</span>
                    </div>
                </div>
            </div>

            <div class="flashcard-actions">
                <button type="button" id="flashcardPrevBtn" class="btn-check-premium btn-flashcard-no">
                    <i class="fa-solid fa-arrow-left"></i> Anterior
                </button>
                <button type="button" id="flashcardNextBtn" class="btn-check-premium btn-flashcard-yes">
                    Siguiente <i class="fa-solid fa-arrow-right"></i>
                </button>
            </div>
        </div>
    `;

    document.getElementById('questionContainer').innerHTML = questionHtml;
    document.getElementById('flashcard')?.addEventListener('click', () => window.flipCard());
    document.getElementById('flashcardPrevBtn')?.addEventListener('click', () => window.markFlashcardResult(false));
    document.getElementById('flashcardNextBtn')?.addEventListener('click', () => window.markFlashcardResult(true));
    // Play pronunciation when card loads
    if (verb && verb.nameVerb) {
        playQuizAudio(verb.nameVerb, 'en');
    }
    resetQuestionState();
}

window.flipCard = function () {
    const card = document.getElementById('flashcard');
    if (card) {
        const currentTransform = card.style.transform;
        if (currentTransform === 'rotateY(180deg)') {
            card.style.transform = 'rotateY(0deg)';
            if (currentQuestion && currentQuestion.nameVerb) {
                playQuizAudio(currentQuestion.nameVerb, 'en');
            }
        } else {
            card.style.transform = 'rotateY(180deg)';
            if (currentQuestion && currentQuestion.translation) {
                // Ensure we only read the main translation word if multiple exist
                const spanishWord = currentQuestion.translation.split(',')[0].trim();
                playQuizAudio(spanishWord, 'es');
            }
        }
    }
};

window.markFlashcardResult = function (forward) {
    if (isChecking) return;
    isChecking = true;

    if (typeof soundEnabled !== 'undefined' && soundEnabled) {
        playSound(forward ? 'correct' : 'incorrect'); // keep the UI sounds to feel responsive
    }

    const container = document.getElementById('questionContainer');
    container.classList.add(forward ? 'correct-bounce' : 'incorrect-shake');

    setTimeout(() => {
        container.classList.remove('correct-bounce', 'incorrect-shake');

        if (forward) {
            // Count score only if moving forward successfully
            score = Math.max(score, currentQuestionIndex + 1);
            currentQuestionIndex++;
        } else {
            currentQuestionIndex--;
            if (currentQuestionIndex < 0) currentQuestionIndex = 0;
        }

        // Flashcards doesn't use lives/time. It's purely study.
        showQuestion();
    }, 400);
};

function checkAnswer() {
    if (isChecking) return;

    const inputInput = document.getElementById('answerInput');
    const input = inputInput.value.trim().toLowerCase();
    const feedback = document.getElementById('feedback');
    const container = document.getElementById('questionContainer');
    const checkBtn = document.getElementById('checkBtn');

    // Validate empty input
    if (input === '') {
        feedback.innerHTML = `<span class="feedback-incorrect">${t('quiz-empty-answer') || 'Por favor ingresa una respuesta.'}</span>`;
        feedback.className = "quiz-feedback feedback-incorrect";
        container.classList.add('incorrect-shake');
        setTimeout(() => container.classList.remove('incorrect-shake'), 500);
        return;
    }

    // Validate no numbers (only letters, spaces, and basic punctuation for sentences)
    if (/\d/.test(input)) {
        feedback.innerHTML = `<span class="feedback-incorrect">${currentLang === 'es' ? 'Solo se permiten letras, no números.' : 'Only letters are allowed, no numbers.'}</span>`;
        feedback.className = "quiz-feedback feedback-incorrect";
        container.classList.add('incorrect-shake');
        setTimeout(() => container.classList.remove('incorrect-shake'), 500);
        return;
    }

    isChecking = true;
    inputInput.disabled = true;
    checkBtn.disabled = true;

    const correct = currentQuestion.correctAnswer.toLowerCase();
    const correctAnswer = currentQuestion.correctAnswer;
    const isCorrectAnswer = input === correct;

    quizAttemptAnswers.push({
        verbId: currentQuestion.verb ? currentQuestion.verb.id : (currentQuestion.verbId || null),
        verbName: currentQuestion.verb ? currentQuestion.verb.nameVerb : (currentQuestion.verbName || ''),
        translation: currentQuestion.verb ? currentQuestion.verb.translation : (currentQuestion.translation || ''),
        prompt: currentQuestion.prompt || '',
        targetForm: currentQuestion.targetForm || currentMode,
        userAnswer: inputInput.value.trim(),
        correctAnswer: correctAnswer,
        isCorrect: isCorrectAnswer,
        timeSpentMs: Math.max(0, Date.now() - (questionStartTime || Date.now()))
    });

    if (isCorrectAnswer) {
        score++;
        feedback.innerHTML = '';
        feedback.className = "quiz-feedback";
        triggerScreenEdgeFlash('correct');
        container.classList.add('correct-bounce');
        if (typeof soundEnabled !== 'undefined' && soundEnabled) playSound('correct');
        playQuizAudio(correctAnswer); // Speak the correct answer

        if (currentQuestion.verb && currentQuestion.verb.id) {
            try {
                const user = getAuthUser();
                const uid = user ? (user.Id || user.id) : 'guest';
                const failedKey = `failedVerbs_${uid}`;
                const fails = JSON.parse(localStorage.getItem(failedKey)) || {};
                if (fails[currentQuestion.verb.id]) {
                    const step = currentMode === 'repasar' ? 1 : 0.5;
                    const next = Math.round((Number(fails[currentQuestion.verb.id]) - step) * 10) / 10;
                    if (next <= 0) delete fails[currentQuestion.verb.id];
                    else fails[currentQuestion.verb.id] = next;
                    localStorage.setItem(failedKey, JSON.stringify(fails));
                }
                if (currentMode === 'repasar') {
                    const weakKey = `verbmaster_weak_verbs_${uid}`;
                    const weakCached = JSON.parse(localStorage.getItem(weakKey) || '[]');
                    if (Array.isArray(weakCached) && weakCached.length > 0) {
                        const nameLower = String(currentQuestion.verb.nameVerb || currentQuestion.verb.verb || '').toLowerCase();
                        localStorage.setItem(weakKey, JSON.stringify(
                            weakCached.filter((w) => String((w && w.verbName) || w || '').toLowerCase() !== nameLower)
                        ));
                    }
                }
                updateWeakVerbsBadge();
            } catch { }
        }
    } else {
        const displayCorrect = currentQuestion.correctAnswer;
        feedback.innerHTML = `<span class="feedback-incorrect">${currentLang === 'es' ? 'Respuesta correcta:' : 'Correct answer:'} <strong>${quizEsc(displayCorrect)}</strong></span>`;
        feedback.className = "quiz-feedback feedback-incorrect";
        triggerScreenEdgeFlash('incorrect');
        container.classList.add('incorrect-shake');
        if (typeof soundEnabled !== 'undefined' && soundEnabled) playSound('incorrect');
        playQuizAudio(displayCorrect); // Speak the correct answer anyway

        // --- SRS Tracking: Mark this verb as failed locally ---
        if (currentQuestion.verb && currentQuestion.verb.id) {
            try {
                const user = getAuthUser();
                const failedKey = `failedVerbs_${user ? (user.Id || user.id) : 'guest'}`;
                const fails = JSON.parse(localStorage.getItem(failedKey)) || {};
                fails[currentQuestion.verb.id] = (fails[currentQuestion.verb.id] || 0) + 1;
                localStorage.setItem(failedKey, JSON.stringify(fails));
            } catch (e) {
                console.warn('Could not save SRS failure data', e);
            }
        }

        if (currentMode === 'supervivencia') {
            lives--;
            updateHeartsUI();
        }
    }

    updateScoreUI();

    setTimeout(() => {
        container.classList.remove('correct-bounce', 'incorrect-shake');
        currentQuestionIndex++;

        // Handle Game Over for Supervivencia
        if (currentMode === 'supervivencia' && lives <= 0) {
            showResults();
        } else if (currentMode === 'timeattack' && timeLeft <= 0) {
            showResults();
        } else {
            showQuestion();
            // Fuerza el re-enfoque después de que el DOM carga la nueva pregunta
            setTimeout(() => {
                const nextInput = document.getElementById('answerInput');
                if (nextInput) {
                    nextInput.disabled = false;
                    nextInput.focus();
                }
            }, 50);
        }
    }, 2000);
}

function updateHeartsUI() {
    const heartsContainer = document.getElementById('survivalHearts');
    if (!heartsContainer) return;
    const hearts = heartsContainer.querySelectorAll('i');
    hearts.forEach((heart, index) => {
        if (index < lives) {
            heart.className = 'fa-solid fa-heart'; // Full heart
            heart.style.color = '#e53e3e';
        } else {
            heart.className = 'fa-regular fa-heart'; // Empty heart
            heart.style.color = '#cbd5e0';
        }
    });
}

// --- Drag and Drop Logic (Desktop HTML5 + Mobile Touch Drag + Tap-to-Match) ---
function initDragAndDrop() {
    const draggables = document.querySelectorAll('.draggable-item');
    const slots = document.querySelectorAll('.drag-target-slot');
    const source = document.getElementById('dragSource');
    if (!source) return;

    let draggedItem = null;
    let selectedItem = null;
    let suppressNextClickUntil = 0;

    function clearSelection() {
        document.querySelectorAll('.draggable-item.is-selected').forEach(el => el.classList.remove('is-selected'));
        selectedItem = null;
    }

    function clearOverStates() {
        source.classList.remove('over');
        slots.forEach(s => s.classList.remove('over'));
    }

    function returnItemToSource(item) {
        if (!item || item.parentNode === source) return;
        const oldSlot = item.parentNode;
        if (oldSlot && oldSlot.classList.contains('drag-target-slot')) {
            oldSlot.innerHTML = 'Suelte aquí';
            oldSlot.dataset.filled = 'false';
            delete oldSlot.dataset.filledId;
            oldSlot.classList.remove('filled');
        }
        source.appendChild(item);
        clearSelection();
        checkAllSlotsFilled();
    }

    function moveItemToSlot(item, slot) {
        if (!item || !slot) return;
        const sourceContainer = item.parentNode;
        if (sourceContainer === slot) {
            clearSelection();
            return;
        }

        // Case 1: Slot is already filled - SWAP
        if (slot.dataset.filled === 'true' && slot.children[0]) {
            const existingItem = slot.children[0];
            if (sourceContainer === source) {
                source.appendChild(existingItem);
            } else if (sourceContainer && sourceContainer.classList.contains('drag-target-slot')) {
                sourceContainer.innerHTML = '';
                sourceContainer.appendChild(existingItem);
                sourceContainer.dataset.filledId = existingItem.dataset.id;
                sourceContainer.classList.add('filled');
                sourceContainer.dataset.filled = 'true';
            }
        } else {
            // Case 2: Slot is empty - MOVE
            if (sourceContainer && sourceContainer !== source && sourceContainer.classList.contains('drag-target-slot')) {
                sourceContainer.innerHTML = 'Suelte aquí';
                sourceContainer.dataset.filled = 'false';
                delete sourceContainer.dataset.filledId;
                sourceContainer.classList.remove('filled');
            }
        }

        slot.innerHTML = '';
        slot.appendChild(item);
        slot.dataset.filled = 'true';
        slot.dataset.filledId = item.dataset.id;
        slot.classList.add('filled');
        clearSelection();
        checkAllSlotsFilled();
    }

    function handleDragStart(e) {
        if (isChecking) return;
        draggedItem = e.target;
        clearSelection();
        e.target.classList.add('dragging');
        setTimeout(() => { e.target.style.opacity = '0.5'; }, 0);
    }

    function handleDragEnd(e) {
        e.target.classList.remove('dragging');
        e.target.style.opacity = '1';
        clearOverStates();
    }

    // Touch Drag State (for iOS Safari & Android touch screens) - GPU transform + cached hitboxes via rAF
    let touchState = null;

    function hitTestDropTarget(x, y, dropRects) {
        for (let i = 0; i < dropRects.length; i++) {
            const entry = dropRects[i];
            const r = entry.rect;
            if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
                return entry;
            }
        }
        return null;
    }

    function setHoverDropEl(nextEl) {
        if (!touchState || touchState.hoverEl === nextEl) return;
        if (touchState.hoverEl) touchState.hoverEl.classList.remove('over');
        if (nextEl) nextEl.classList.add('over');
        touchState.hoverEl = nextEl;
    }

    function flushTouchDragFrame() {
        if (!touchState || !touchState.dragging) return;
        touchState.rafId = 0;
        const x = touchState.latestX;
        const y = touchState.latestY;
        if (touchState.ghost) {
            const tx = x - touchState.offsetX;
            const ty = y - touchState.offsetY;
            touchState.ghost.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(1.06)`;
        }
        const hit = hitTestDropTarget(x, y, touchState.dropRects);
        setHoverDropEl(hit ? hit.el : null);
    }

    function onTouchStartItem(e) {
        if (isChecking) return;
        if (!e.touches || e.touches.length !== 1) return;
        const item = e.currentTarget;
        const touch = e.touches[0];
        const rect = item.getBoundingClientRect();
        touchState = {
            item,
            startX: touch.clientX,
            startY: touch.clientY,
            latestX: touch.clientX,
            latestY: touch.clientY,
            offsetX: touch.clientX - rect.left,
            offsetY: touch.clientY - rect.top,
            width: rect.width,
            dragging: false,
            ghost: null,
            rafId: 0,
            hoverEl: null,
            dropRects: []
        };
    }

    function onTouchMoveItem(e) {
        if (!touchState || !e.touches || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const dx = touch.clientX - touchState.startX;
        const dy = touch.clientY - touchState.startY;

        if (!touchState.dragging && (dx * dx + dy * dy) > 36) {
            touchState.dragging = true;
            clearSelection();

            const dropRects = [];
            slots.forEach((slotEl) => {
                const r = slotEl.getBoundingClientRect();
                dropRects.push({
                    type: 'slot',
                    el: slotEl,
                    rect: { left: r.left - 6, right: r.right + 6, top: r.top - 6, bottom: r.bottom + 6 }
                });
            });
            const srcRect = source.getBoundingClientRect();
            dropRects.push({
                type: 'source',
                el: source,
                rect: { left: srcRect.left, right: srcRect.right, top: srcRect.top, bottom: srcRect.bottom }
            });
            touchState.dropRects = dropRects;

            const ghost = touchState.item.cloneNode(true);
            ghost.classList.add('drag-touch-ghost');
            ghost.style.width = `${touchState.width}px`;
            const initTx = touch.clientX - touchState.offsetX;
            const initTy = touch.clientY - touchState.offsetY;
            ghost.style.transform = `translate3d(${initTx}px, ${initTy}px, 0) scale(1.06)`;
            document.body.appendChild(ghost);
            touchState.ghost = ghost;
            touchState.item.classList.add('dragging');
            touchState.item.style.opacity = '0.35';
        }

        if (touchState.dragging) {
            e.preventDefault();
            touchState.latestX = touch.clientX;
            touchState.latestY = touch.clientY;
            if (!touchState.rafId) {
                touchState.rafId = window.requestAnimationFrame(flushTouchDragFrame);
            }
        }
    }

    function onTouchEndItem(e) {
        if (!touchState) return;
        const st = touchState;
        touchState = null;

        if (st.rafId) window.cancelAnimationFrame(st.rafId);
        if (st.ghost && st.ghost.parentNode) st.ghost.parentNode.removeChild(st.ghost);
        st.item.classList.remove('dragging');
        st.item.style.opacity = '1';
        clearOverStates();

        if (!st.dragging) return;

        suppressNextClickUntil = Date.now() + 250;
        const touch = (e.changedTouches && e.changedTouches[0]) || null;
        const dropX = touch ? touch.clientX : st.latestX;
        const dropY = touch ? touch.clientY : st.latestY;
        const hit = hitTestDropTarget(dropX, dropY, st.dropRects);

        if (hit && hit.type === 'slot') {
            moveItemToSlot(st.item, hit.el);
        } else if (hit && hit.type === 'source') {
            returnItemToSource(st.item);
        }
    }

    draggables.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('touchstart', onTouchStartItem, { passive: true });
        item.addEventListener('touchmove', onTouchMoveItem, { passive: false });
        item.addEventListener('touchend', onTouchEndItem, { passive: true });
        item.addEventListener('touchcancel', onTouchEndItem, { passive: true });

        // Tap-to-select fallback (also works smoothly on mobile and accessibility)
        item.addEventListener('click', (e) => {
            if (isChecking || Date.now() < suppressNextClickUntil) return;
            e.stopPropagation();

            // If a verb is already selected and user taps another verb inside a slot, swap/move directly!
            const parentSlot = item.parentNode?.classList?.contains('drag-target-slot') ? item.parentNode : null;
            if (selectedItem && selectedItem !== item && parentSlot) {
                moveItemToSlot(selectedItem, parentSlot);
                return;
            }
            if (selectedItem === item) {
                if (parentSlot) {
                    returnItemToSource(item);
                } else {
                    clearSelection();
                }
                return;
            }
            clearSelection();
            selectedItem = item;
            item.classList.add('is-selected');
        });
    });

    // Make source a drop/tap zone to return items
    source.addEventListener('dragover', (e) => {
        e.preventDefault();
        source.classList.add('over');
    });
    source.addEventListener('dragleave', () => source.classList.remove('over'));
    source.addEventListener('drop', (e) => {
        e.preventDefault();
        source.classList.remove('over');
        returnItemToSource(draggedItem);
    });
    source.addEventListener('click', () => {
        if (isChecking || Date.now() < suppressNextClickUntil) return;
        if (selectedItem && selectedItem.parentNode !== source) {
            returnItemToSource(selectedItem);
        }
    });

    slots.forEach(slot => {
        slot.addEventListener('dragover', (e) => {
            e.preventDefault();
            slot.classList.add('over');
        });
        slot.addEventListener('dragleave', () => slot.classList.remove('over'));
        slot.addEventListener('drop', (e) => {
            e.preventDefault();
            slot.classList.remove('over');
            moveItemToSlot(draggedItem, slot);
        });
        slot.addEventListener('click', () => {
            if (isChecking || Date.now() < suppressNextClickUntil) return;
            if (selectedItem) {
                moveItemToSlot(selectedItem, slot);
            } else if (slot.dataset.filled === 'true' && slot.children[0]) {
                returnItemToSource(slot.children[0]);
            }
        });
    });
}

function checkAllSlotsFilled() {
    const slots = document.querySelectorAll('.drag-target-slot');
    const allFilled = Array.from(slots).every(s => s.dataset.filled === 'true');
    const checkBtn = document.getElementById('checkArrastrarBtn');
    if (checkBtn) {
        checkBtn.style.display = allFilled ? 'block' : 'none';
        checkBtn.onclick = checkArrastrarResult;
    }
}

function checkArrastrarResult() {
    if (isChecking) return;
    isChecking = true;

    // Disable all draggability after checking
    document.querySelectorAll('.draggable-item').forEach(item => {
        item.draggable = false;
        item.classList.remove('is-selected');
        item.style.cursor = 'default';
        item.style.pointerEvents = 'none';
    });
    document.querySelectorAll('.drag-target-slot').forEach(slot => {
        slot.style.pointerEvents = 'none';
    });

    const slots = document.querySelectorAll('.drag-target-slot');
    const feedback = document.getElementById('feedback');
    const container = document.getElementById('questionContainer');

    // Calculate how many verbs were matched in this round
    let matchesMade = 0;
    const elapsedMs = Math.max(0, Date.now() - (questionStartTime || Date.now()));
    slots.forEach(slot => {
        const correctId = slot.dataset.id;
        const filledId = slot.dataset.filledId;
        const matchObj = (currentQuestion && currentQuestion.matches)
            ? currentQuestion.matches.find(m => String(m.id) === String(correctId))
            : null;
        const chosenObj = (currentQuestion && currentQuestion.matches)
            ? currentQuestion.matches.find(m => String(m.id) === String(filledId))
            : null;
        const isRight = correctId === filledId;
        if (isRight) {
            matchesMade++;
            score++; // Increase global score by 1 for every correct verb match
        }
        quizAttemptAnswers.push({
            verbId: Number(correctId) || null,
            verbName: matchObj ? matchObj.english : '',
            translation: matchObj ? matchObj.spanish : '',
            prompt: matchObj ? `Relacionar: ${matchObj.spanish}` : 'Arrastrar',
            targetForm: 'arrastrar',
            userAnswer: chosenObj ? chosenObj.english : '',
            correctAnswer: matchObj ? matchObj.english : '',
            isCorrect: isRight,
            timeSpentMs: Math.round(elapsedMs / Math.max(1, slots.length))
        });
    });

    const allCorrect = matchesMade === slots.length;

    if (allCorrect) {
        feedback.innerHTML = '';
        feedback.className = 'quiz-feedback';
        triggerScreenEdgeFlash('correct');
        container.classList.add('correct-bounce');
        if (typeof soundEnabled !== 'undefined' && soundEnabled) playSound('correct');
    } else {
        feedback.innerHTML = `<span class="feedback-incorrect">${currentLang === 'es' ? `${matchesMade} de ${slots.length} correctos` : `${matchesMade} of ${slots.length} correct`}</span>`;
        feedback.className = 'quiz-feedback feedback-incorrect';
        triggerScreenEdgeFlash('incorrect');
        container.classList.add('incorrect-shake');
        if (typeof soundEnabled !== 'undefined' && soundEnabled) playSound('incorrect');
    }

    updateScoreUI();

    setTimeout(() => {
        container.classList.remove('correct-bounce', 'incorrect-shake');
        currentQuestionIndex += slots.length; // Advance index by however many items were displayed (usually 4 or remainder)
        showQuestion();
    }, 2500);
}

function updateScoreUI() {
    document.getElementById('scoreDisplay').textContent = `Puntaje: ${score} / ${quizVerbs.length}`;

    // Update Progress Bar
    const progress = (currentQuestionIndex / quizVerbs.length) * 100;
    const progressBar = document.getElementById('quizProgress');
    const questionCount = document.getElementById('questionCount');

    if (progressBar) progressBar.style.width = `${progress}%`;
    if (questionCount) questionCount.textContent = `${currentQuestionIndex + 1} / ${quizVerbs.length}`;
}

function showResults() {
    clearQuizState(); // Prevent restoring a finished quiz
    if (timeInterval) clearInterval(timeInterval); // Stop timer if running

    const container = document.getElementById('quizInterface');
    let percentage = quizVerbs.length > 0 ? (score / quizVerbs.length) * 100 : 0;

    // For boundless modes, calculate differently
    if (currentMode === 'timeattack' || currentMode === 'supervivencia') {
        percentage = (score / (currentQuestionIndex > 0 ? currentQuestionIndex : 1)) * 100;
    }

    let rank = currentLang === 'es' ? 'Intermedio' : 'Intermediate';
    let icon = '🏆';

    if (percentage >= 90) { rank = currentLang === 'es' ? 'Maestro' : 'Master'; icon = '👑'; }
    else if (percentage >= 70) { rank = currentLang === 'es' ? 'Experto' : 'Expert'; icon = '⭐'; }
    else if (percentage < 50) { rank = currentLang === 'es' ? 'Aprendiz' : 'Apprentice'; icon = '📚'; }

    let resultsContainer = document.getElementById('quizResultsCard');
    if (!resultsContainer) {
        resultsContainer = document.createElement('div');
        resultsContainer.id = 'quizResultsCard';
        container.appendChild(resultsContainer);
    }

    // Hide all normal quiz UI elements
    Array.from(container.children).forEach(child => {
        if (child.id !== 'quizResultsCard') child.style.display = 'none';
    });

    const reviewHtml = quizAttemptAnswers.length > 0 ? `
        <div class="vm-s-314">
            <div class="vm-s-315">
                <strong class="vm-s-305"><i class="vm-s-004 fa-solid fa-list-check"></i> Detalle guardado en MongoDB (${quizAttemptAnswers.length})</strong>
                <a href="profile.html?tab=review" class="vm-s-316">Ver historial completo →</a>
            </div>
            <div class="vm-s-317">
                ${quizAttemptAnswers.map((a, idx) => `
                    <div class="vm-ans-row vm-ans-row-sm ${a.isCorrect ? 'vm-ans-row-ok' : 'vm-ans-row-err'}">
                        <div class="vm-s-318">
                            <div class="vm-s-319">
                                <div class="vm-s-320">${quizEsc(a.verbName || a.prompt || 'Pregunta')}</div>
                                <div class="vm-s-321">Tu resp: <b>${quizEsc(a.userAnswer || '-')}</b> ${!a.isCorrect ? `· Correcta: <b class="vm-s-284">${quizEsc(a.correctAnswer)}</b>` : ''}</div>
                            </div>
                            <div class="vm-s-322">
                                ${!a.isCorrect ? `<button type="button" data-explain-idx="${idx}" class="vm-s-286 ai-action-pill">Explicar</button>` : ''}
                                <i class="fa-solid ${a.isCorrect ? 'fa-circle-check vm-ans-icon-ok' : 'fa-circle-xmark vm-ans-icon-err'}"></i>
                            </div>
                        </div>
                        <div id="quiz-ai-exp-${idx}" class="vm-s-323"></div>
                    </div>
                `).join('')}
            </div>
        </div>
    ` : '';

    resultsContainer.style.display = 'block';
    resultsContainer.innerHTML = `
        <div class="results-card animate-in">
            <div class="results-icon">${icon}</div>
            <h2 class="vm-s-324">${t('quiz-finished')}</h2>
            <p class="vm-s-325">${t('quiz-final-score')}:</p>
            <div class="results-score-badge">
                <span class="score-large">${score}</span>
                <span class="score-total">/ ${quizVerbs.length}</span>
            </div>
            <div class="results-rank">${rank}</div>
            ${reviewHtml}
            <button type="button" id="quizRetryBtn" class="vm-s-326 btn-check-premium">
                ${t('quiz-try-again') || 'Intentar de nuevo'}
            </button>
            <div class="vm-s-327">
                <button type="button" id="quizResultsBackBtn" class="vm-s-328 btn-header">
                    <i class="fa-solid fa-arrow-left"></i> ${t('quiz-back-menu') || 'Volver al Menú'}
                </button>
            </div>
        </div>
    `;

    resultsContainer.querySelector('#quizRetryBtn')?.addEventListener('click', () => window.retryQuiz());
    resultsContainer.querySelector('#quizResultsBackBtn')?.addEventListener('click', () => showMainMenu());
    resultsContainer.querySelectorAll('[data-explain-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const qIdx = Number(btn.getAttribute('data-explain-idx'));
            if (typeof window.explainQuizResultError === 'function') {
                window.explainQuizResultError(qIdx, btn);
            }
        });
    });

    saveQuizResult();
}

window.retryQuiz = function () {
    if (!currentMode) {
        showMainMenu();
        return;
    }

    // Reset core temp variables but keep mode and filtering parameters intact
    score = 0;
    currentQuestionIndex = 0;
    isChecking = false;
    quizAttemptAnswers = [];
    quizStartTime = Date.now();

    const container = document.getElementById('quizInterface');
    const resultsContainer = document.getElementById('quizResultsCard');
    if (resultsContainer) resultsContainer.style.display = 'none';

    // Restore display of core UI elements inside quizInterface
    // proceedStart will handle block/flex/none as needed for specific modes
    Array.from(container.children).forEach(child => {
        if (child.id !== 'quizResultsCard') {
            child.style.display = ''; // Clear inline display so CSS handles it
        }
    });

    // Reset feedback and input
    const feedback = document.getElementById('quizFeedback');
    if (feedback) {
        feedback.innerHTML = '';
        feedback.classList.add('hidden');
    }
    const input = document.getElementById('quizInput');
    if (input) input.value = '';

    // Inherit the time attack value if it was active
    if (currentMode === 'timeattack' && timeLeft > 0) {
        const previousDuration = timeLeft > 0 ? timeLeft : 60;
        proceedStart('todos');
        const pretendBtn = document.querySelector('#timeAttackConfigBar .mk-btn[data-time="' + previousDuration + '"]');
        if (pretendBtn) changeTimeAttackDuration(previousDuration, pretendBtn);
    } else {
        proceedStart('todos');
    }
}

async function saveQuizResult() {
    const userStr = localStorage.getItem('verbmaster_user');
    if (!userStr) return;

    let user;
    try {
        user = JSON.parse(decodeURIComponent(atob(userStr)));
    } catch (e) {
        try { user = JSON.parse(userStr); } catch (err) { return; }
    }

    if (!user) return;

    // Boundless modes support
    let totalQuestions = quizVerbs.length;
    if (currentMode === 'timeattack' || currentMode === 'supervivencia') {
        totalQuestions = currentQuestionIndex > 0 ? currentQuestionIndex : 1;
    }

    // Percentage-based pass/fail (60% to pass)
    const percentage = totalQuestions > 0 ? score / totalQuestions : 0;
    const passed = percentage >= 0.6;
    const scoreStr = `${score}/${totalQuestions}`;

    // Mode label
    const modeLabels = {
        formas: 'Formas Verbales',
        completar: 'Completar el texto',
        arrastrar: 'Arrastrar para aprender',
        flashcards: 'Flashcards',
        supervivencia: 'Supervivencia',
        timeattack: 'Time Attack',
        repasar: 'Repasar mis errores'
    };
    const modeLabel = modeLabels[currentMode] || 'Verbos';

    const record = {
        date: new Date().toISOString(),
        type: modeLabel,
        score: scoreStr,
        status: passed ? 'Aprobado' : 'Reprobado'
    };

    // Save to local history (user-specifc key)
    const historyKey = `quizHistory_${user.Id || user.id}`;
    const history = JSON.parse(localStorage.getItem(historyKey)) || [];
    history.unshift(record);
    const updatedHistory = history.slice(0, 50);
    localStorage.setItem(historyKey, JSON.stringify(updatedHistory));

    // --- Compute streak from history (consecutive unique days, ending today OR yesterday) ---
    // If the user missed a day, the streak resets to 0 (or 1 for today's newly completed quiz).
    const dayTimestamps = updatedHistory
        .map(h => new Date(h.date || h.Date))
        .filter(d => !isNaN(d.getTime()))
        .map(d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime());

    const uniqueDays = [...new Set(dayTimestamps)].sort((a, b) => b - a); // newest first

    let streak = 0;
    const today = new Date();
    const todayTs = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const yesterdayTs = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1).getTime();

    if (uniqueDays.length > 0) {
        const mostRecentTs = uniqueDays[0];

        if (mostRecentTs === todayTs || mostRecentTs === yesterdayTs) {
            const startDate = new Date(mostRecentTs);

            for (let i = 0; i < uniqueDays.length; i++) {
                const expectedTs = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() - i).getTime();
                if (uniqueDays[i] === expectedTs) {
                    streak++;
                } else {
                    break; // Gap found — streak resets
                }
            }
        }
    }

    console.log(`Streak calculated from history: ${streak} day(s). Days with quizzes: [${uniqueDays.slice(0, 5).join(', ')}]`);

    // --- Update user in localStorage immediately ---
    user.Streak = streak;
    user.streak = streak;
    user.ExamsTaken = (user.ExamsTaken || user.examsTaken || 0) + 1;
    user.VerbsLearned = (user.VerbsLearned || user.verbsLearned || 0) + score;
    const obfuscatedLocal = btoa(encodeURIComponent(JSON.stringify(user)));
    localStorage.setItem('verbmaster_user', obfuscatedLocal);

    // --- Sync Detailed Quiz Attempt with MongoDB Atlas (NoSQL) ---
    const durationSec = Math.max(1, Math.round((Date.now() - (quizStartTime || Date.now())) / 1000));
    const attemptPayload = {
        usuarioId: user.Id || user.id,
        userName: user.Name || user.name || 'Estudiante',
        modo: currentMode,
        modoLabel: modeLabel,
        nivel: currentQuizLevel || 'todos',
        tiempoGramatical: typeof selectedTense !== 'undefined' ? selectedTense : 'pasado',
        puntaje: score,
        totalPreguntas: totalQuestions,
        porcentaje: Math.round(percentage * 100),
        aprobado: passed,
        duracionSegundos: durationSec,
        respuestas: quizAttemptAnswers,
        metadata: {
            livesRemaining: currentMode === 'supervivencia' ? lives : null,
            timeRemaining: currentMode === 'timeattack' ? timeLeft : null
        },
        fechaCreacion: new Date().toISOString()
    };

    try {
        const uid = user.Id || user.id;
        const localAttemptsKey = `verbmaster_demo_attempts_${uid}`;
        const localAttempts = JSON.parse(localStorage.getItem(localAttemptsKey) || '[]');
        localAttempts.unshift({ _id: `local-att-${Date.now()}`, ...attemptPayload });
        localStorage.setItem(localAttemptsKey, JSON.stringify(localAttempts.slice(0, 50)));
    } catch { }

    const cfg = window.VERBMASTER_API;
    if (cfg && cfg.trackLearningEvent) {
        cfg.trackLearningEvent('quiz_complete', 'quiz', {
            mode: currentMode,
            modeLabel,
            score: scoreStr,
            porcentaje: Math.round(percentage * 100),
            durationSec
        });
    }

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        fetch(`${cfg.NOSQL_BASE}/quiz-attempts`, {
            method: 'POST',
            credentials: 'include',
            headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
            body: JSON.stringify(attemptPayload)
        }).catch(err => console.warn('MongoDB QuizAttempt sync skipped:', err));
    }

    if (cfg && !cfg.shouldTryBackend) return;
    try {
        const sqlBase = (cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api';
        const authHeaders = cfg && cfg.buildAuthHeaders
            ? cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user)
            : { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.Token || user.token || ''}` };
        // 1. Save Result in History
        await fetch(`${sqlBase}/History`, {
            method: 'POST',
            credentials: 'include',
            headers: authHeaders,
            body: JSON.stringify({
                UserId: user.Id || user.id,
                Type: modeLabel,
                Score: scoreStr,
                Status: passed ? 'Aprobado' : 'Reprobado',
                Date: new Date().toISOString()
            })
        });

        // 2. Update Stats — backend derives authoritative streak from ExamHistory
        const statsResponse = await fetch(`${sqlBase}/Auth/update-stats`, {
            method: 'PUT',
            credentials: 'include',
            headers: authHeaders,
            body: JSON.stringify({
                Id: user.Id || user.id,
                VerbsLearned: user.VerbsLearned,
                ExamsTakenIncrement: 1,
                Streak: streak
            })
        });

        if (statsResponse.ok) {
            const rawUpdated = await statsResponse.json();
            const merged = {
                ...rawUpdated,
                ...(token && token !== 'demo-jwt-token' ? { Token: token } : {})
            };
            const sanitized = cfg && cfg.sanitizeUserSession ? cfg.sanitizeUserSession(merged) : merged;
            const obfuscatedUpdated = btoa(encodeURIComponent(JSON.stringify(sanitized)));
            localStorage.setItem('verbmaster_user', obfuscatedUpdated);
            console.log('Stats and History synced with backend. Streak:', sanitized.Streak ?? streak);
        }
    } catch (e) {
        console.error('Backend sync failed — local data preserved:', e);
    }
}

function getFeedbackMessage(score, total) {
    const percentage = score / total;
    if (currentLang === 'es') {
        if (percentage === 1) return "¡Excelente! Eres un maestro de los verbos.";
        if (percentage >= 0.7) return "¡Muy bien! Sigue practicando.";
        return "Necesitas estudiar más. ¡Tú podrás!";
    } else {
        if (percentage === 1) return "Excellent! You are a verb master.";
        if (percentage >= 0.7) return "Very well! Keep practicing.";
        return "You need to study more. You can do it!";
    }
}

// Event Listeners
document.getElementById('checkBtn').addEventListener('click', checkAnswer);
document.getElementById('answerInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') checkAnswer();
});

// Prevent typing numbers in the input field entirely
const answerInputField = document.getElementById('answerInput');
if (answerInputField) {
    answerInputField.addEventListener('input', function (e) {
        // Remove any digits that were pasted or typed
        if (/\d/.test(this.value)) {
            this.value = this.value.replace(/\d/g, '');

            // Optional: Show a quick temporary tooltip/feedback
            const feedback = document.getElementById('feedback');
            if (feedback && !isChecking) {
                feedback.innerHTML = `<span class="vm-s-329">${currentLang === 'es' ? 'No se permiten números' : 'Numbers are not allowed'}</span>`;
                setTimeout(() => {
                    if (!isChecking && feedback.innerHTML.includes(currentLang === 'es' ? 'No se permiten números' : 'Numbers are not allowed')) {
                        feedback.innerHTML = '';
                    }
                }, 2000);
            }
        }
    });
}

// Load verbs on start
loadQuizVerbs();
loadAllSentences();

// Global Dark Mode Check
// Global Dark Mode Logic
document.addEventListener('DOMContentLoaded', () => {
    initDarkMode();
});

function initDarkMode() {
    const toggleBtn = document.getElementById('darkModeToggle');
    const body = document.body;

    const applyTheme = (isDark) => {
        if (isDark) {
            body.classList.add('dark-mode');
        } else {
            body.classList.remove('dark-mode');
        }
        if (toggleBtn) updateIcon(isDark, toggleBtn);
    };

    // Initial check
    applyTheme(localStorage.getItem('darkMode') === 'true');

    // Toggle Button Logic
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const isDark = !body.classList.contains('dark-mode');
            localStorage.setItem('darkMode', isDark);
            applyTheme(isDark);
        });
    }

    // Synchronize across tabs
    window.addEventListener('storage', (e) => {
        if (e.key === 'darkMode') {
            applyTheme(e.newValue === 'true');
        }
    });
}

function updateIcon(isDark, btn) {
    if (!btn) return;
    const icon = btn.querySelector('i');
    if (icon) {
        if (isDark) {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
    }
}
// Scroll-based Header Logic for Quiz
window.addEventListener('scroll', () => {
    const header = document.querySelector('.header');
    if (header) {
        if (window.scrollY > 100) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    }
});

// --- Navigation Guard ---
// Protects the user from leaving the page accidentally while a quiz is active via the top Nav Header
document.addEventListener('DOMContentLoaded', () => {
    document.body.addEventListener('click', (e) => {
        // Find if they clicked an anchor tag OR a button inside the nav header
        const targetLink = e.target.closest('a');
        const targetBtn = e.target.closest('button');

        let shouldIntercept = false;

        if (targetLink && targetLink.href && !targetLink.href.includes('#')) {
            shouldIntercept = true;
        }

        // Intercept nav header buttons that leave the page (exclude dark mode, notifications, Mishi)
        if (
            targetBtn &&
            targetBtn.closest('.nav-header-slim') &&
            targetBtn.id !== 'darkModeToggle' &&
            targetBtn.id !== 'notifBtn' &&
            !targetBtn.closest('#headerNotifWrap') &&
            !targetBtn.closest('#catAiWrap')
        ) {
            shouldIntercept = true;
        }

        if (shouldIntercept) {
            const quizInterface = document.getElementById('quizInterface');
            if (quizInterface && !quizInterface.classList.contains('hidden')) {
                // Ignore if it's already at results screen
                const qContainer = document.getElementById('questionContainer');
                if (qContainer && qContainer.innerHTML.includes('quiz-final-score')) return;

                const confirmExit = confirm(currentLang === 'es' ?
                    "⚠️ ¿Estás seguro de que deseas salir del examen en curso?\nTu progreso actual se pausará y guardará automáticamente." :
                    "⚠️ Are you sure you want to exit the current exam?\nYour current progress will be paused and saved automatically.");
                if (!confirmExit) {
                    e.preventDefault(); // Stop navigation
                    e.stopPropagation(); // Stop onclick functions like logout()
                } else {
                    saveQuizState(); // Explicitly save before leaving
                }
            }
        }
    }, true); // Use capture phase to intercept before inline onclicks
});

// =========================================================
// Reportar Error en Pregunta (SupportTickets en MongoDB)
// =========================================================
window.openQuizReportModal = function () {
    const modal = document.getElementById('quizReportModal');
    const preview = document.getElementById('quizReportContextPreview');
    const statusEl = document.getElementById('quizReportStatus');
    const msgEl = document.getElementById('quizReportMessage');
    if (!modal) return;

    if (statusEl) statusEl.style.display = 'none';
    if (msgEl) msgEl.value = '';

    const verbName = currentQuestion && currentQuestion.verb
        ? currentQuestion.verb.nameVerb
        : (currentQuestion && currentQuestion.verbName) || 'N/A';
    const promptTxt = (currentQuestion && currentQuestion.prompt) || `Modo: ${currentMode}`;
    const expectedTxt = (currentQuestion && currentQuestion.correctAnswer) || '';

    if (preview) {
        preview.innerHTML = `<b>Modo:</b> ${currentMode} · <b>Verbo:</b> ${verbName}<br><b>Pregunta:</b> ${promptTxt}${expectedTxt ? `<br><b>Respuesta esperada:</b> ${expectedTxt}` : ''}`;
    }

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);
};

window.closeQuizReportModal = function () {
    const modal = document.getElementById('quizReportModal');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 250);
};

window.submitQuizReport = async function (e) {
    e.preventDefault();
    const msgEl = document.getElementById('quizReportMessage');
    const statusEl = document.getElementById('quizReportStatus');
    const btn = document.getElementById('quizReportSubmitBtn');
    const msg = (msgEl ? msgEl.value : '').trim();
    if (!msg) return;

    const user = getAuthUser() || {};
    const cfg = window.VERBMASTER_API;
    const token = user.Token || user.token || '';
    const verbId = currentQuestion && currentQuestion.verb ? currentQuestion.verb.id : (currentQuestion && currentQuestion.verbId) || null;
    const verbName = currentQuestion && currentQuestion.verb ? currentQuestion.verb.nameVerb : (currentQuestion && currentQuestion.verbName) || '';

    const payload = {
        usuarioId: user.Id || user.id || null,
        nombre: user.Name || user.name || 'Estudiante',
        email: user.Email || user.email || 'sin-correo@verbmaster.com',
        categoria: 'error_quiz',
        asunto: `Reporte en Quiz (${currentMode})${verbName ? ' - ' + verbName : ''}`,
        mensaje: msg,
        contexto: {
            quizMode: currentMode,
            verbId,
            verbName,
            prompt: (currentQuestion && currentQuestion.prompt) || '',
            expectedAnswer: (currentQuestion && currentQuestion.correctAnswer) || '',
            pageUrl: window.location.pathname
        }
    };

    if (btn) btn.disabled = true;

    try {
        // Local backup
        if (cfg) {
            const localTickets = cfg.getStoredList('verbmaster_demo_tickets', []);
            localTickets.unshift({
                _id: `local-tkt-${Date.now()}`,
                ...payload,
                estado: 'abierto',
                respuestas: [],
                fechaCreacion: new Date().toISOString()
            });
            cfg.saveStoredList('verbmaster_demo_tickets', localTickets.slice(0, 80));
        }

        if (cfg && cfg.shouldTryNotifBackend) {
            const headers = cfg.buildAuthHeaders
                ? cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user)
                : { 'Content-Type': 'application/json' };
            await fetch(`${cfg.NOSQL_BASE}/support-tickets`, {
                method: 'POST',
                credentials: 'include',
                headers,
                body: JSON.stringify(payload)
            });
        }

        if (cfg && cfg.trackLearningEvent) {
            cfg.trackLearningEvent('ticket_sent', 'quiz', { categoria: 'error_quiz', verbName });
        }

        if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.style.color = '#16a34a';
            statusEl.textContent = '✓ Reporte guardado en MongoDB Atlas. ¡Gracias por ayudarnos a mejorar!';
        }
        setTimeout(() => closeQuizReportModal(), 1300);
    } catch (err) {
        if (statusEl) {
            statusEl.style.display = 'block';
            statusEl.style.color = '#d97706';
            statusEl.textContent = '✓ Reporte guardado localmente.';
        }
        setTimeout(() => closeQuizReportModal(), 1300);
    } finally {
        if (btn) btn.disabled = false;
    }
};

window.explainQuizResultError = async function (idx, btnEl) {
    const ans = quizAttemptAnswers[idx];
    const box = document.getElementById(`quiz-ai-exp-${idx}`);
    const cfg = window.VERBMASTER_API;
    if (!ans || !box || !cfg || !cfg.requestAiExplain) return;

    box.style.display = 'block';
    box.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Consultando a Gemini IA...`;
    if (btnEl) btnEl.disabled = true;

    try {
        const data = await cfg.requestAiExplain({
            mode: currentMode,
            verbName: ans.verbName,
            translation: ans.translation,
            prompt: ans.prompt,
            userAnswer: ans.userAnswer,
            correctAnswer: ans.correctAnswer
        });
        const badge = data.source === 'mongodb-cache' ? 'Caché MongoDB' : 'Gemini IA';
        box.innerHTML = `
            <div><strong>${quizEsc(badge)}:</strong> ${quizEsc(data.explanation || '')}</div>
            ${data.rule ? `<div class="vm-s-288"><b>Regla:</b> ${quizEsc(data.rule)}</div>` : ''}
            ${data.mnemonic ? `<div class="vm-s-289"><b>Truco:</b> ${quizEsc(data.mnemonic)}</div>` : ''}
        `;
    } catch (err) {
        box.innerHTML = `<span class="vm-s-253">${quizEsc(err.message || 'No se pudo consultar la IA.')}</span>`;
    } finally {
        if (btnEl) btnEl.disabled = false;
    }
};
