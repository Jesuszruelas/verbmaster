let verbs = [];
let learnedVerbIds = new Set();
const API_URL = ((window.VERBMASTER_API && window.VERBMASTER_API.SQL_BASE) || "http://127.0.0.1:5000/api") + "/Verbs";

function getMaiAuthUser() {
    const userStr = localStorage.getItem('verbmaster_user');
    if (!userStr) return null;
    try { return JSON.parse(decodeURIComponent(atob(userStr))); }
    catch (e) { try { return JSON.parse(userStr); } catch (err) { return null; } }
}

function mapVerbRows(data) {
    return data.map(v => ({
        id: v.idVerb || v.IdVerb,
        verb: v.nameVerb || v.NameVerb,
        present: v.present || v.Present,
        past: v.past || v.Past,
        participle: v.participle || v.Participle,
        future: v.future || v.Future || `will ${v.present || v.Present}`,
        translation: v.translation || v.Translation,
        irregular: v.irregular ?? v.Irregular,
        level: v.level || v.Level,
        color: (v.level === 'comun' || v.Level === 'comun') ? '#4299e1' :
            (v.level === 'intermedio' || v.Level === 'intermedio') ? '#48bb78' :
                (v.level === 'avanzado' || v.Level === 'avanzado') ? '#ed8936' : '#4299e1'
    }));
}

async function loadUserLearnedVerbs() {
    const user = getMaiAuthUser();
    if (!user) return;
    const uid = user.Id || user.id;
    const token = user.Token || user.token || '';
    if (!uid) return;

    const cfg = window.VERBMASTER_API;
    if (cfg && cfg.shouldTryBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        try {
            const res = await fetch(`${cfg.SQL_BASE}/UserVerbs/user/${uid}`, {
                credentials: 'include',
                headers: cfg.buildAuthHeaders({}, user)
            });
            if (res.ok) {
                const list = await res.json();
                learnedVerbIds = new Set(
                    list.filter(x => (x.Status ?? x.status) === 'Aprendido').map(x => x.VerbId ?? x.verbId)
                );
                localStorage.setItem(`verbmaster_learned_${uid}`, JSON.stringify([...learnedVerbIds]));
                return;
            }
        } catch { }
    }

    try {
        const raw = JSON.parse(localStorage.getItem(`verbmaster_learned_${uid}`) || '[]');
        if (Array.isArray(raw)) learnedVerbIds = new Set(raw);
    } catch { }
}

const VERBS_CACHE_KEY = 'verbmaster_verbs_cache_v1';

function renderVerbsSkeleton() {
    const grid = document.getElementById('verbsGrid');
    const countEl = document.getElementById('resultsCount');
    if (countEl) countEl.textContent = 'Cargando verbos...';
    if (!grid) return;
    grid.innerHTML = Array.from({ length: 6 }, () => `
        <div class="verb-card vm-skeleton-card" aria-hidden="true">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:14px;">
                <div class="vm-skeleton" style="width:44px; height:44px; border-radius:12px;"></div>
                <div style="flex:1;">
                    <div class="vm-skeleton" style="width:42%; height:16px; margin-bottom:6px;"></div>
                    <div class="vm-skeleton" style="width:65%; height:12px;"></div>
                </div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px;">
                <div class="vm-skeleton" style="height:44px; border-radius:10px;"></div>
                <div class="vm-skeleton" style="height:44px; border-radius:10px;"></div>
                <div class="vm-skeleton" style="height:44px; border-radius:10px;"></div>
            </div>
        </div>
    `).join('');
}

async function loadVerbs() {
    const user = getMaiAuthUser();
    const token = user ? (user.Token || user.token || '') : '';
    const cfg = window.VERBMASTER_API;
    const uid = user ? (user.Id || user.id) : null;

    // 1. Instant Stale-While-Revalidate paint from cache (0ms startup)
    let renderedFromCache = false;
    try {
        if (uid) {
            const cachedLearned = JSON.parse(localStorage.getItem(`verbmaster_learned_${uid}`) || '[]');
            if (Array.isArray(cachedLearned)) learnedVerbIds = new Set(cachedLearned);
        }
        const cachedVerbs = JSON.parse(localStorage.getItem(VERBS_CACHE_KEY) || 'null');
        if (Array.isArray(cachedVerbs) && cachedVerbs.length > 0) {
            verbs = cachedVerbs;
            renderedFromCache = true;
            renderVerbs();
        }
    } catch { }

    if (!renderedFromCache) {
        renderVerbsSkeleton();
    }

    // 2. Parallel network refresh (Verbs + LearnedVerbs simultaneously)
    if (!cfg || cfg.shouldTryBackend) {
        try {
            const verbsPromise = fetch(API_URL, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            }).then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
            });

            const [data] = await Promise.all([verbsPromise, loadUserLearnedVerbs()]);
            const mapped = mapVerbRows(data);
            const changed = !renderedFromCache || JSON.stringify(mapped) !== JSON.stringify(verbs);
            verbs = mapped;
            try { localStorage.setItem(VERBS_CACHE_KEY, JSON.stringify(mapped)); } catch { }
            if (changed || uid) renderVerbs();
            return;
        } catch (error) {
            console.warn("Using fallback verbs catalog:", error);
            if (renderedFromCache) return;
        }
    }

    if (!renderedFromCache) {
        const demo = cfg ? cfg.getStoredList('verbmaster_demo_verbs', cfg.DEMO_VERBS) : [];
        verbs = mapVerbRows(demo);
        await loadUserLearnedVerbs();
        renderVerbs();
    }
}

let typeFilter = 'regulares';
let levelFilter = 'todos-niveles';
let tenseFilter = 'pasado';
let searchTerm = '';
let currentPage = 1;
const itemsPerPage = 10;

function renderVerbs() {
    const grid = document.getElementById('verbsGrid');
    const filteredVerbs = verbs.filter(verb => {
        const s = searchTerm.toLowerCase();
        const matchesSearch = verb.verb.toLowerCase().includes(s) ||
            verb.translation.toLowerCase().includes(s) ||
            verb.past.toLowerCase().includes(s) ||
            verb.participle.toLowerCase().includes(s) ||
            verb.present.toLowerCase().includes(s) ||
            verb.future.toLowerCase().includes(s);

        // Type Filter logic
        let matchesType = true;
        if (typeFilter === 'irregulares') matchesType = verb.irregular;
        else if (typeFilter === 'regulares') matchesType = !verb.irregular;

        // Level Filter logic
        let matchesLevel = true;
        if (levelFilter !== 'todos-niveles') matchesLevel = verb.level === levelFilter;

        return matchesSearch && matchesType && matchesLevel;
    });

    document.getElementById('resultsCount').textContent = `${filteredVerbs.length} verbos encontrados`;

    // Pagination Logic
    const totalPages = Math.ceil(filteredVerbs.length / itemsPerPage);

    // Ensure currentPage is valid
    if (currentPage > totalPages) currentPage = 1;
    if (currentPage < 1) currentPage = 1;

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedVerbs = filteredVerbs.slice(startIndex, endIndex);

    // Render Grid
    grid.innerHTML = paginatedVerbs.map((verb, index) => `
                <div class="verb-card animate-in delay-${(index % 5) + 1}" data-verb-id="${Number(verb.id) || 0}">
                    <div class="verb-header">
                        <div class="verb-icon" style="background: ${escapeHtml(verb.color)}">
                            ${escapeHtml((verb.verb || '?')[0].toUpperCase())}
                        </div>
                        <div class="verb-info">
                            <div class="verb-title">${escapeHtml(verb.verb)}</div>
                            <div class="verb-translation">${escapeHtml(verb.translation)}</div>
                        </div>
                        <div class="verb-tags">
                            ${learnedVerbIds.has(verb.id) ? `<span class="badge-learned"><i class="fa-solid fa-circle-check"></i> Aprendido</span>` : ''}
                            <span class="tag ${verb.irregular ? 'tag-irregular' : 'tag-regular'}">
                                ${verb.irregular ? t('filter-irregular') : t('filter-regular')}
                            </span>
                            <span class="tag ${verb.level === 'comun' ? 'tag-common' : verb.level === 'intermedio' ? 'tag-intermediate' : 'tag-advanced'}">
                                ${verb.level === 'comun' ? t('filter-common') : verb.level === 'intermedio' ? t('filter-intermediate') : t('filter-advanced')}
                            </span>
                        </div>
                    </div>
                    <div class="verb-forms">
                        <div class="form-item ${tenseFilter === 'todos' || tenseFilter === 'pasado' ? '' : 'hidden-tense'}" style="${tenseFilter === 'futuro' ? 'display:none' : ''}">
                            <div class="form-label">${t('form-present')}</div>
                            <div class="form-value">
                                ${escapeHtml(verb.present)}
                                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.present)}" title="Play audio"><i class="fa-solid fa-volume-high"></i></button>
                            </div>
                        </div>
                        <div class="form-item ${tenseFilter === 'todos' || tenseFilter === 'pasado' ? '' : 'hidden-tense'}" style="${tenseFilter === 'futuro' ? 'display:none' : ''}">
                            <div class="form-label">${t('form-past')}</div>
                            <div class="form-value">
                                ${escapeHtml(verb.past)}
                                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.past)}" title="Play audio"><i class="fa-solid fa-volume-high"></i></button>
                            </div>
                        </div>
                        <div class="form-item ${tenseFilter === 'todos' || tenseFilter === 'pasado' ? '' : 'hidden-tense'}" style="${tenseFilter === 'futuro' ? 'display:none' : ''}">
                            <div class="form-label">${t('form-participle')}</div>
                            <div class="form-value past-participle">
                                ${escapeHtml(verb.participle)}
                                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.participle)}" title="Play audio"><i class="fa-solid fa-volume-high"></i></button>
                            </div>
                        </div>
                        <div class="form-item ${tenseFilter === 'todos' || tenseFilter === 'futuro' ? '' : 'hidden-tense'}" style="${tenseFilter === 'pasado' ? 'display:none' : ''}">
                            <div class="form-label">${t('form-future')}</div>
                            <div class="form-value">
                                ${escapeHtml(verb.future)}
                                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.future)}" title="Play audio"><i class="fa-solid fa-volume-high"></i></button>
                            </div>
                        </div>
                    </div>
                    <div class="verb-card-footer-hint">
                        <span><i class="fa-solid fa-quote-left"></i> Ver detalle y oraciones</span>
                        <i class="fa-solid fa-chevron-right"></i>
                    </div>
                </div>
            `).join('');

    if (!grid.dataset.verbGridDelegated) {
        grid.dataset.verbGridDelegated = '1';
        grid.addEventListener('click', (e) => {
            const audioBtn = e.target.closest('.audio-btn[data-audio-text]');
            if (audioBtn) {
                e.stopPropagation();
                playAudio(audioBtn.getAttribute('data-audio-text') || '');
                return;
            }
            const card = e.target.closest('.verb-card[data-verb-id]');
            if (card) {
                openVerbDetail(Number(card.getAttribute('data-verb-id')) || 0);
            }
        });
    }

    renderPagination(totalPages);
}

// Scroll-based Header Logic (rAF-throttled, passive)
let __scrollTicking = false;
window.addEventListener('scroll', () => {
    if (__scrollTicking) return;
    __scrollTicking = true;
    window.requestAnimationFrame(() => {
        const header = document.querySelector('.header');
        if (header) {
            header.classList.toggle('scrolled', window.scrollY > 100);
        }
        __scrollTicking = false;
    });
}, { passive: true });

function renderPagination(totalPages) {
    const paginationContainer = document.getElementById('pagination');

    if (totalPages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }

    let buttons = '';

    // Previous Button
    buttons += `<button type="button" class="pagination-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''}>${t('page-prev')}</button>`;

    // Page Numbers
    for (let i = 1; i <= totalPages; i++) {
        // Show limited range of pages to avoid overcrowding
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            buttons += `<button type="button" class="pagination-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            buttons += `<span style="padding: 10px;">...</span>`;
        }
    }

    // Next Button
    buttons += `<button type="button" class="pagination-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''}>${t('page-next')}</button>`;

    paginationContainer.innerHTML = buttons;
    if (!paginationContainer.dataset.pageDelegated) {
        paginationContainer.dataset.pageDelegated = '1';
        paginationContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.pagination-btn[data-page]');
            if (!btn || btn.disabled) return;
            changePage(Number(btn.getAttribute('data-page')));
        });
    }
}

function changePage(newPage) {
    currentPage = newPage;
    renderVerbs();
    // Scroll to top of grid
    document.getElementById('searchInput').scrollIntoView({ behavior: 'smooth' });
}

// Robust English Voice Selection for Brave/Chrome
let englishVoice = null;

function loadVoices() {
    const voices = speechSynthesis.getVoices();
    if (voices.length === 0) return;

    // Preference list for high-quality English voices
    const preferredVoices = [
        v => v.lang === 'en-US' && v.name.includes('Google'),
        v => v.lang === 'en-US' && v.name.includes('Microsoft'),
        v => v.lang === 'en-US' && v.name.includes('Edge'),
        v => v.lang.startsWith('en-US'),
        v => v.lang.startsWith('en-GB'),
        v => v.lang.startsWith('en')
    ];

    for (const predicate of preferredVoices) {
        const found = voices.find(predicate);
        if (found) {
            englishVoice = found;
            break;
        }
    }
}

// Ensure voices are loaded (browsers load them async)
if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = loadVoices;
}
// Initial load attempt
loadVoices();
// Periodically check if voices are loaded (hack for some Brave/Chrome versions)
const voiceCheckInterval = setInterval(() => {
    if (speechSynthesis.getVoices().length > 0) {
        loadVoices();
        clearInterval(voiceCheckInterval);
    }
}, 500);

function playAudio(word) {
    if (!word) return;

    // Stop any current speech
    speechSynthesis.cancel();

    // Re-check voices if none found yet
    if (!englishVoice) loadVoices();

    const utterance = new SpeechSynthesisUtterance(word);

    if (englishVoice) {
        utterance.voice = englishVoice;
    }

    // Force English language properties
    utterance.lang = 'en-US';
    utterance.pitch = 1.0;
    utterance.rate = 1.0; // Standard speed sounds better than 0.9

    speechSynthesis.speak(utterance);
}

function toggleFilterMenu(category) {
    const typeDropdown = document.getElementById('typeDropdown');
    const levelDropdown = document.getElementById('levelDropdown');

    if (category === 'type') {
        typeDropdown.classList.toggle('show');
        levelDropdown.classList.remove('show');
        document.getElementById('tenseDropdown').classList.remove('show');
    } else if (category === 'tense') {
        document.getElementById('tenseDropdown').classList.toggle('show');
        typeDropdown.classList.remove('show');
        levelDropdown.classList.remove('show');
    } else {
        levelDropdown.classList.toggle('show');
        typeDropdown.classList.remove('show');
        document.getElementById('tenseDropdown').classList.remove('show');
    }
}

// Close dropdowns when clicking outside
window.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-group')) {
        document.querySelectorAll('.filter-dropdown').forEach(d => d.classList.remove('show'));
    }
});

document.querySelectorAll('#typeDropdown .filter-opt').forEach(opt => {
    opt.addEventListener('click', (e) => {
        const type = e.target.dataset.type;
        typeFilter = type;

        // Update UI
        document.querySelectorAll('#typeDropdown .filter-opt').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        document.getElementById('typeLabel').textContent = e.target.textContent;
        document.getElementById('typeLabel').setAttribute('data-i18n', e.target.getAttribute('data-i18n'));

        document.getElementById('typeDropdown').classList.remove('show');
        currentPage = 1;
        renderVerbs();
    });
});

document.querySelectorAll('#tenseDropdown .filter-opt').forEach(opt => {
    opt.addEventListener('click', (e) => {
        const tense = e.target.dataset.tense;
        tenseFilter = tense;

        // Update UI
        document.querySelectorAll('#tenseDropdown .filter-opt').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        document.getElementById('tenseLabel').textContent = e.target.textContent;
        document.getElementById('tenseLabel').setAttribute('data-i18n', e.target.getAttribute('data-i18n'));

        document.getElementById('tenseDropdown').classList.remove('show');
        currentPage = 1;
        renderVerbs();
    });
});

document.querySelectorAll('#levelDropdown .filter-opt').forEach(opt => {
    opt.addEventListener('click', (e) => {
        const level = e.target.dataset.level;
        levelFilter = level;

        // Update UI
        document.querySelectorAll('#levelDropdown .filter-opt').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        document.getElementById('levelLabel').textContent = e.target.textContent;
        document.getElementById('levelLabel').setAttribute('data-i18n', e.target.getAttribute('data-i18n'));

        // Update Button Color Class
        const levelBtn = document.getElementById('levelMainBtn');
        levelBtn.classList.remove('level-todos-niveles', 'level-comun', 'level-intermedio', 'level-avanzado');
        levelBtn.classList.add(`level-${level}`);

        document.getElementById('levelDropdown').classList.remove('show');
        currentPage = 1;
        renderVerbs();
    });
});

document.getElementById('searchInput').addEventListener('input', (e) => {
    searchTerm = e.target.value;
    currentPage = 1; // Reset to first page
    renderVerbs();
});

loadVerbs();

// Listen for language changes to re-render dynamic content
window.addEventListener('languageChanged', () => {
    renderVerbs();
});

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

// Dictionary Logic
let dictCurrentAudio = null;

document.addEventListener('DOMContentLoaded', () => {
    const dictForm = document.getElementById('dictForm');
    if (dictForm) {
        dictForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const word = document.getElementById('dictInput').value.trim();
            if (word) {
                await searchDictionaryAPI(word);
            }
        });
    }
});

async function searchDictionaryAPI(word) {
    const loading = document.getElementById('dictLoading');
    const resultBox = document.getElementById('dictResultContainer');
    const errorBox = document.getElementById('dictError');
    const btnPlay = document.getElementById('dictPlayBtn');

    // Reset
    resultBox.style.display = 'none';
    errorBox.style.display = 'none';
    loading.style.display = 'block';
    if (dictCurrentAudio) { dictCurrentAudio.pause(); }

    try {
        const data = await window.VERBMASTER_API.fetchDictionaryEntry(word);

        loading.style.display = 'none';

        document.getElementById('dictWord').textContent = data.word;
        document.getElementById('dictPhonetic').textContent = data.phonetic || 'N/A';

        const metaBadge = document.getElementById('dictMetaBadge');
        if (metaBadge) {
            const countTxt = data.searchCount ? ` · ${data.searchCount} búsqueda(s)` : '';
            const sourceTxt = data.source === 'mongodb-cache'
                ? 'Caché MongoDB Atlas'
                : (data.source === 'external-api-cached' ? 'Guardado en MongoDB Atlas' : 'Diccionario');
            metaBadge.innerHTML = `<span class="notif-engine-pill"><i class="fa-solid fa-bolt"></i> ${escapeHtml(sourceTxt + countTxt)}</span>`;
        }

        const meaningsBox = document.getElementById('dictMeaningsBox');
        if (meaningsBox) {
            const meanings = Array.isArray(data.meanings) ? data.meanings : [];
            if (meanings.length > 0) {
                meaningsBox.innerHTML = meanings.map(m => `
                    <div style="margin-bottom:10px; padding-top:8px; border-top:1px solid rgba(128,128,128,0.16);">
                        <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:#007AFF; margin-bottom:4px;">${escapeHtml(m.partOfSpeech || 'definición')}</div>
                        ${(m.definitions || []).map(d => `
                            <div style="font-size:13px; margin-bottom:4px; line-height:1.4;">• ${escapeHtml(d.definition)}</div>
                            ${d.example ? `<div style="font-size:12px; color:#718096; font-style:italic; margin-left:10px; margin-bottom:4px;">"${escapeHtml(d.example)}"</div>` : ''}
                        `).join('')}
                        ${(m.synonyms && m.synonyms.length) ? `<div style="font-size:11.5px; color:#64748b; margin-top:4px;"><b>Sinónimos:</b> ${escapeHtml(m.synonyms.join(', '))}</div>` : ''}
                    </div>
                `).join('');
            } else {
                meaningsBox.innerHTML = '';
            }
        }

        if (window.VERBMASTER_API && window.VERBMASTER_API.trackLearningEvent) {
            window.VERBMASTER_API.trackLearningEvent('dictionary_lookup', 'diccionario', {
                word: data.word,
                source: data.source || 'api'
            });
        }

        if (data.audioUrl) {
            btnPlay.style.display = 'flex';
            btnPlay.onclick = () => {
                if (dictCurrentAudio) {
                    dictCurrentAudio.pause();
                    dictCurrentAudio.currentTime = 0;
                }
                dictCurrentAudio = new Audio(data.audioUrl);
                dictCurrentAudio.play();
            };
        } else {
            btnPlay.style.display = 'none';
        }

        resultBox.style.display = 'block';
    } catch (error) {
        loading.style.display = 'none';
        errorBox.textContent = error.message || 'Connection error. Please check if the backend is running.';
        errorBox.style.display = 'block';
    }
}

// =========================================================
// Verb Detail & Contextual Sentences Modal
// =========================================================
let verbDetailAudio = null;

function escapeHtml(text) {
    if (text == null) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

async function openVerbDetail(verbId) {
    const verb = verbs.find(v => v.id === verbId);
    if (!verb) return;

    const modal = document.getElementById('verbDetailModal');
    const body = document.getElementById('verbDetailBody');
    if (!modal || !body) return;

    const levelLabel = verb.level === 'comun' ? t('filter-common')
        : verb.level === 'intermedio' ? t('filter-intermediate')
            : t('filter-advanced');

    body.innerHTML = `
        <div class="verb-detail-hero">
            <div class="verb-detail-avatar" style="background: ${verb.color};">
                ${escapeHtml(verb.verb[0].toUpperCase())}
            </div>
            <div style="flex: 1;">
                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                    <h2 style="margin:0; font-size:26px; text-transform:capitalize;">${escapeHtml(verb.verb)}</h2>
                    <span class="tag ${verb.irregular ? 'tag-irregular' : 'tag-regular'}">
                        ${verb.irregular ? t('filter-irregular') : t('filter-regular')}
                    </span>
                    <span class="tag ${verb.level === 'comun' ? 'tag-common' : verb.level === 'intermedio' ? 'tag-intermediate' : 'tag-advanced'}">
                        ${escapeHtml(levelLabel)}
                    </span>
                </div>
                <div style="font-size:16px; color:#64748b; margin-top:4px; font-weight:500;">${escapeHtml(verb.translation)}</div>
                <div id="verbDetailPhoneticArea"></div>
            </div>
        </div>

        <div class="verb-detail-forms-grid">
            <div class="verb-detail-form-box">
                <div>
                    <div class="verb-detail-form-label">${t('form-present')}</div>
                    <div class="verb-detail-form-val">${escapeHtml(verb.present)}</div>
                </div>
                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.present)}" title="Escuchar"><i class="fa-solid fa-volume-high"></i></button>
            </div>
            <div class="verb-detail-form-box">
                <div>
                    <div class="verb-detail-form-label">${t('form-past')}</div>
                    <div class="verb-detail-form-val">${escapeHtml(verb.past)}</div>
                </div>
                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.past)}" title="Escuchar"><i class="fa-solid fa-volume-high"></i></button>
            </div>
            <div class="verb-detail-form-box">
                <div>
                    <div class="verb-detail-form-label">${t('form-participle')}</div>
                    <div class="verb-detail-form-val">${escapeHtml(verb.participle)}</div>
                </div>
                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.participle)}" title="Escuchar"><i class="fa-solid fa-volume-high"></i></button>
            </div>
            <div class="verb-detail-form-box">
                <div>
                    <div class="verb-detail-form-label">${t('form-future')}</div>
                    <div class="verb-detail-form-val">${escapeHtml(verb.future)}</div>
                </div>
                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.future)}" title="Escuchar"><i class="fa-solid fa-volume-high"></i></button>
            </div>
        </div>

        <div class="sentences-section-title">
            <i class="fa-solid fa-comments" style="color:#007AFF;"></i>
            <span>Ejemplos de oraciones en contexto</span>
        </div>
        <div id="verbDetailSentences">
            <div style="text-align:center; padding:18px; color:#718096;">
                <i class="fa-solid fa-spinner fa-spin"></i> Cargando oraciones...
            </div>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-top:14px; padding-top:12px; border-top:1px solid rgba(128,128,128,0.16);">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <button type="button" data-modal-action="toggle-note" class="btn-secondary-ios" style="padding:6px 12px; font-size:12.5px;">
                    <i class="fa-solid fa-note-sticky" style="color:#AF52DE;"></i> Mi Nota / Mazo
                </button>
                <button type="button" data-modal-action="ai-coach" data-verb-id="${verb.id}" class="ai-action-pill">
                    Tips IA
                </button>
                <button type="button" data-modal-action="toggle-report" class="btn-secondary-ios" style="padding:6px 12px; font-size:12.5px;">
                    <i class="fa-solid fa-flag" style="color:#f59e0b;"></i> Reportar error
                </button>
            </div>
            <a href="pages/profile.html?tab=notebook" style="font-size:12px; color:#007AFF; text-decoration:none; font-weight:600;">Ver mi cuaderno →</a>
        </div>

        <div id="verbAiCoachBox" style="display:none; margin-top:10px; background:rgba(88,86,214,0.08); border:1px solid rgba(88,86,214,0.22); border-radius:12px; padding:12px; font-size:13px;"></div>

        <div id="verbQuickNoteBox" style="display:none; margin-top:10px; background:rgba(175,82,222,0.06); border:1px solid rgba(175,82,222,0.18); border-radius:12px; padding:12px;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
                <input type="text" id="quickNoteDeck" class="form-input" placeholder="Mazo (ej: Irregulares)" value="General" style="padding:8px 10px; font-size:13px;">
                <input type="text" id="quickNoteExample" class="form-input" placeholder="Tu ejemplo propio (opcional)" style="padding:8px 10px; font-size:13px;">
            </div>
            <textarea id="quickNoteContent" class="form-input" rows="2" placeholder="Escribe un truco o nota para recordar '${escapeHtml(verb.verb)}'..." style="padding:8px 10px; font-size:13px; width:100%; box-sizing:border-box; resize:vertical;"></textarea>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; gap:8px; flex-wrap:wrap;">
                <span id="quickNoteStatus" style="font-size:12px; color:#718096;"></span>
                <button type="button" data-modal-action="save-note" data-verb-id="${verb.id}" data-verb-name="${escapeHtml(verb.verb)}" class="btn-primary-ios" style="padding:6px 14px; font-size:12.5px;">
                    <i class="fa-solid fa-bookmark"></i> Guardar nota
                </button>
            </div>
        </div>

        <div id="verbReportBox" style="display:none; margin-top:10px; background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.22); border-radius:12px; padding:12px;">
            <input type="text" id="verbReportMsg" class="form-input" placeholder="Describe el error en este verbo o traducción..." style="padding:8px 10px; font-size:13px; width:100%; box-sizing:border-box; margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; gap:8px; align-items:center;">
                <span id="verbReportStatus" style="font-size:12px;"></span>
                <button type="button" data-modal-action="send-report" data-verb-id="${verb.id}" data-verb-name="${escapeHtml(verb.verb)}" class="btn-primary-ios" style="padding:6px 12px; font-size:12px; background:#f59e0b;">Enviar reporte</button>
            </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:18px;">
            <button id="verbLearnedBtn" type="button" data-modal-action="toggle-learned" data-verb-id="${verb.id}" class="btn-learned-toggle ${learnedVerbIds.has(verb.id) ? 'is-learned' : ''}">
                <i class="fa-solid ${learnedVerbIds.has(verb.id) ? 'fa-circle-check' : 'fa-bookmark'}"></i>
                <span>${learnedVerbIds.has(verb.id) ? 'Verbo aprendido' : 'Marcar como aprendido'}</span>
            </button>
            <div style="display:flex; gap:10px;">
                <button type="button" data-modal-action="close-modal" class="btn-secondary-ios">Cerrar</button>
                <button type="button" data-modal-action="go-quiz" class="btn-primary-ios">
                    <i class="fa-solid fa-bolt"></i> Practicar en Quiz
                </button>
            </div>
        </div>
    `;

    if (!body.dataset.detailModalDelegated) {
        body.dataset.detailModalDelegated = '1';
        body.addEventListener('click', (e) => {
            const audioBtn = e.target.closest('.audio-btn[data-audio-text]');
            if (audioBtn) {
                playAudio(audioBtn.getAttribute('data-audio-text') || '');
                return;
            }
            const btn = e.target.closest('[data-modal-action]');
            if (!btn) return;
            const action = btn.getAttribute('data-modal-action');
            const vid = Number(btn.getAttribute('data-verb-id') || 0);
            const vname = btn.getAttribute('data-verb-name') || '';
            if (action === 'toggle-note') window.toggleVerbQuickNoteBox();
            else if (action === 'ai-coach') window.loadVerbAiCoach(vid);
            else if (action === 'toggle-report') window.toggleVerbReportBox();
            else if (action === 'save-note') window.saveVerbQuickNote(vid, vname);
            else if (action === 'send-report') window.submitVerbReport(vid, vname);
            else if (action === 'toggle-learned') toggleVerbLearned(vid);
            else if (action === 'close-modal') closeVerbDetailModal();
            else if (action === 'go-quiz' && typeof window.handleQuizClick === 'function') window.handleQuizClick();
        });
    }

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);

    // Track verb view in MongoDB learning_events
    const cfg = window.VERBMASTER_API;
    if (cfg && cfg.trackLearningEvent) {
        cfg.trackLearningEvent('verb_view', 'catalogo', { verbId: verb.id, verbName: verb.verb, level: verb.level });
    }

    // Fetch sentences & dictionary IPA in parallel
    const sqlBase = (cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api';
    const lookupWord = (verb.verb || '').split('/')[0].trim();
    const [sentencesRes, dictRes] = await Promise.allSettled([
        (!cfg || cfg.shouldTryBackend) ? fetch(`${sqlBase}/Sentences/verb/${verbId}`) : Promise.resolve(null),
        cfg ? cfg.fetchDictionaryEntry(lookupWord) : Promise.reject(new Error('Dictionary unavailable'))
    ]);

    // Render Phonetics
    const phoneticArea = document.getElementById('verbDetailPhoneticArea');
    if (phoneticArea && dictRes.status === 'fulfilled' && dictRes.value) {
        try {
            const dictData = dictRes.value;
            const phoneticText = dictData.phonetic || '';
            const audioUrl = dictData.audioUrl || '';
            if (phoneticText || audioUrl) {
                phoneticArea.innerHTML = `
                    <div class="phonetic-pill">
                        <span>IPA: ${escapeHtml(phoneticText || '/' + lookupWord + '/')}</span>
                        ${audioUrl ? `<button type="button" id="verbDetailNativePlay" style="background:none;border:none;color:#007AFF;cursor:pointer;padding:0;font-size:14px;" title="Pronunciación nativa"><i class="fa-solid fa-circle-play"></i></button>` : ''}
                    </div>
                `;
                const playNative = document.getElementById('verbDetailNativePlay');
                if (playNative && audioUrl) {
                    playNative.onclick = () => {
                        if (verbDetailAudio) { verbDetailAudio.pause(); verbDetailAudio.currentTime = 0; }
                        verbDetailAudio = new Audio(audioUrl);
                        verbDetailAudio.play();
                    };
                }
            }
        } catch { }
    }

    // Render Sentences
    const sentencesEl = document.getElementById('verbDetailSentences');
    if (!sentencesEl) return;

    let sentences = [];
    if (sentencesRes.status === 'fulfilled' && sentencesRes.value && sentencesRes.value.ok) {
        try {
            sentences = await sentencesRes.value.json();
        } catch { }
    } else if (cfg) {
        sentences = cfg.getStoredList('verbmaster_demo_sentences', cfg.DEMO_SENTENCES).filter(s => (s.VerbId ?? s.verbId) === verbId);
    }

    if (Array.isArray(sentences) && sentences.length > 0) {
        sentencesEl.innerHTML = sentences.map(s => {
            const rawSentence = s.sentence || s.Sentence || '';
            const word = s.correctWord || s.CorrectWord || verb.present;
            const trans = s.translation || s.Translation || '';
            const fullSentence = rawSentence.replace('[GAP]', word);
            const highlightedHtml = escapeHtml(rawSentence).replace('[GAP]', `<span class="sentence-highlight">${escapeHtml(word)}</span>`);

            return `
                <div class="sentence-card">
                    <div>
                        <div class="sentence-en">${highlightedHtml}</div>
                        <div class="sentence-es">${escapeHtml(trans)}</div>
                    </div>
                    <button type="button" class="audio-btn" data-audio-text="${escapeHtml(fullSentence)}" title="Escuchar oración">
                        <i class="fa-solid fa-volume-high"></i>
                    </button>
                </div>
            `;
        }).join('');
    } else {
        sentencesEl.innerHTML = `
            <div class="verb-sentences-empty">
                No hay oraciones registradas aún en la base de datos para este verbo.
            </div>
        `;
    }
}

function closeVerbDetailModal() {
    const modal = document.getElementById('verbDetailModal');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 300);
}


async function toggleVerbLearned(verbId) {
    const user = getMaiAuthUser();
    if (!user) {
        window.location.href = 'pages/login.html';
        return;
    }

    const isAlreadyLearned = learnedVerbIds.has(verbId);
    const nextStatus = isAlreadyLearned ? 'EnProgreso' : 'Aprendido';
    const uid = user.Id || user.id;
    const token = user.Token || user.token || '';
    const cfg = window.VERBMASTER_API;
    const sqlBase = (cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api';

    const applyLearnedUi = (totalLearnedCount = null) => {
        if (nextStatus === 'Aprendido') {
            learnedVerbIds.add(verbId);
            if (cfg && cfg.trackLearningEvent) {
                const v = verbs.find(x => x.id === verbId);
                cfg.trackLearningEvent('verb_learned', 'catalogo', { verbId, verbName: v ? v.verb : '' });
            }
        }
        else learnedVerbIds.delete(verbId);

        localStorage.setItem(`verbmaster_learned_${uid}`, JSON.stringify([...learnedVerbIds]));
        user.VerbsLearned = typeof totalLearnedCount === 'number' ? totalLearnedCount : learnedVerbIds.size;
        localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify(user))));

        const btn = document.getElementById('verbLearnedBtn');
        if (btn) {
            const learnedNow = learnedVerbIds.has(verbId);
            btn.classList.toggle('is-learned', learnedNow);
            btn.innerHTML = `<i class="fa-solid ${learnedNow ? 'fa-circle-check' : 'fa-bookmark'}"></i><span>${learnedNow ? 'Verbo aprendido' : 'Marcar como aprendido'}</span>`;
        }
        renderVerbs();
    };

    try {
        if (cfg && cfg.shouldTryBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
            const res = await fetch(`${sqlBase}/UserVerbs`, {
                method: 'POST',
                credentials: 'include',
                headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                body: JSON.stringify({
                    UserId: uid,
                    VerbId: verbId,
                    Status: nextStatus
                })
            });
            if (!res.ok) throw new Error('Error al guardar progreso');
            const result = await res.json();
            applyLearnedUi(typeof result.TotalLearned === 'number' ? result.TotalLearned : null);
            return;
        }
    } catch (err) {
        console.warn('No se pudo actualizar UserVerb en backend, guardando en almacenamiento local:', err);
    }

    applyLearnedUi();
}

window.saveVerbQuickNote = async function (verbId, verbName) {
    const user = getMaiAuthUser();
    if (!user) {
        window.location.href = 'pages/login.html';
        return;
    }

    const contentEl = document.getElementById('quickNoteContent');
    const deckEl = document.getElementById('quickNoteDeck');
    const exEl = document.getElementById('quickNoteExample');
    const statusEl = document.getElementById('quickNoteStatus');

    const contenido = (contentEl ? contentEl.value : '').trim();
    const mazo = (deckEl ? deckEl.value : '').trim() || 'General';
    const ejemploPropio = (exEl ? exEl.value : '').trim();

    if (!contenido) {
        if (statusEl) {
            statusEl.style.color = '#e53e3e';
            statusEl.textContent = 'Escribe una nota primero.';
        }
        return;
    }

    const uid = user.Id || user.id;
    const token = user.Token || user.token || '';
    const cfg = window.VERBMASTER_API;
    const payload = {
        verbId,
        verbName,
        titulo: `Verbo: ${verbName}`,
        contenido,
        ejemploPropio,
        mazo,
        etiquetas: [verbName],
        color: '#AF52DE'
    };

    try {
        if (cfg) {
            const notesKey = `verbmaster_demo_notes_${uid}`;
            const notes = cfg.getStoredList(notesKey, []);
            notes.unshift({
                _id: `local-note-${Date.now()}`,
                usuarioId: uid,
                ...payload,
                favorito: false,
                fechaCreacion: new Date().toISOString(),
                fechaActualizacion: new Date().toISOString()
            });
            cfg.saveStoredList(notesKey, notes);
        }

        if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
            await fetch(`${cfg.NOSQL_BASE}/study-notes`, {
                method: 'POST',
                credentials: 'include',
                headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                body: JSON.stringify(payload)
            });
        }

        if (cfg && cfg.trackLearningEvent) {
            cfg.trackLearningEvent('note_created', 'catalogo', { verbId, verbName, mazo });
        }

        if (contentEl) contentEl.value = '';
        if (exEl) exEl.value = '';
        if (statusEl) {
            statusEl.style.color = '#16a34a';
            statusEl.textContent = `✓ Guardada en tu mazo "${mazo}".`;
        }
    } catch {
        if (statusEl) {
            statusEl.style.color = '#d97706';
            statusEl.textContent = '✓ Guardada localmente.';
        }
    }
};

window.toggleVerbQuickNoteBox = function () {
    const box = document.getElementById('verbQuickNoteBox');
    const rBox = document.getElementById('verbReportBox');
    const aBox = document.getElementById('verbAiCoachBox');
    if (rBox) rBox.style.display = 'none';
    if (aBox) aBox.style.display = 'none';
    if (!box) return;
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
};

window.toggleVerbReportBox = function () {
    const box = document.getElementById('verbReportBox');
    const nBox = document.getElementById('verbQuickNoteBox');
    const aBox = document.getElementById('verbAiCoachBox');
    if (nBox) nBox.style.display = 'none';
    if (aBox) aBox.style.display = 'none';
    if (!box) return;
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
};

window.loadVerbAiCoach = async function (verbId) {
    const box = document.getElementById('verbAiCoachBox');
    const nBox = document.getElementById('verbQuickNoteBox');
    const rBox = document.getElementById('verbReportBox');
    if (nBox) nBox.style.display = 'none';
    if (rBox) rBox.style.display = 'none';
    if (!box) return;

    if (box.style.display !== 'none' && box.dataset.loaded === String(verbId)) {
        box.style.display = 'none';
        return;
    }

    const verb = verbs.find(v => v.id === verbId);
    const user = getMaiAuthUser();
    const cfg = window.VERBMASTER_API;

    box.style.display = 'block';
    if (!cfg || !cfg.isRealSessionUser || !cfg.isRealSessionUser(user)) {
        box.innerHTML = `<span style="color:#d97706;">Inicia sesión con tu cuenta para consultar a Gemini IA.</span>`;
        return;
    }

    box.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Consultando coach Gemini IA...`;
    try {
        const res = await fetch(`${cfg.NOSQL_BASE}/ai/verb-coach`, {
            method: 'POST',
            credentials: 'include',
            headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
            body: JSON.stringify({
                verbName: verb.verb,
                present: verb.present,
                past: verb.past,
                participle: verb.participle,
                future: verb.future,
                translation: verb.translation
            })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'No se pudo consultar a Gemini IA.');

        box.dataset.loaded = String(verbId);
        const colls = Array.isArray(data.collocations) ? data.collocations : [];
        const badge = data.source === 'mongodb-cache' ? 'Caché MongoDB' : 'Gemini IA';
        box.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <strong style="color:#5856D6;">Coach IA (${escapeHtml(badge)})</strong>
            </div>
            ${data.summary ? `<div style="margin-bottom:6px;">${escapeHtml(data.summary)}</div>` : ''}
            ${colls.length ? `<div style="margin-bottom:6px;"><b>Expresiones útiles:</b><ul style="margin:4px 0 0 18px; padding:0;">${colls.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>` : ''}
            ${data.commonMistake ? `<div style="margin-bottom:4px;"><b>Error común:</b> ${escapeHtml(data.commonMistake)}</div>` : ''}
            ${data.memoryTrick ? `<div style="color:#5856D6;"><b>Truco:</b> ${escapeHtml(data.memoryTrick)}</div>` : ''}
        `;
    } catch (err) {
        box.innerHTML = `<span style="color:#d97706;">${escapeHtml(err.message || 'Error al consultar IA.')}</span>`;
    }
};

// =========================================================
// Header Notifications Popover (Index)
// =========================================================
window.__verbMasterMaiNotifs = true;
let headerNotifItems = [];

function normalizeHeaderNotif(n) {
    return {
        id: n._id ?? n.Id ?? n.id,
        tipo: String(n.tipo ?? n.Type ?? n.type ?? 'sistema').toLowerCase(),
        titulo: n.titulo ?? n.Title ?? n.title ?? 'Aviso de VerbMaster',
        mensaje: n.mensaje ?? n.Message ?? n.message ?? '',
        leida: Boolean(n.leida ?? n.IsRead ?? n.isRead ?? false),
        fechaCreacion: n.fechaCreacion ?? n.CreatedAt ?? n.createdAt
    };
}

function updateHeaderNotifBadge() {
    const unread = headerNotifItems.filter(n => !n.leida).length;
    const badge = document.getElementById('headerNotifBadge');
    if (badge) {
        badge.textContent = unread > 9 ? '9+' : unread;
        badge.style.display = unread > 0 ? 'flex' : 'none';
    }
}

function renderHeaderNotifications() {
    const listEl = document.getElementById('headerNotifList');
    if (!listEl) return;

    if (!headerNotifItems.length) {
        listEl.innerHTML = `
            <div style="padding:26px 16px; text-align:center; color:#718096; font-size:13px;">
                <i class="fa-regular fa-bell-slash" style="font-size:22px; opacity:0.5; margin-bottom:6px; display:block;"></i>
                No tienes notificaciones todavía.
            </div>
        `;
        return;
    }

    const iconMap = {
        racha: { cls: 'notif-icon-streak', icon: 'fa-fire-flame-curved' },
        streak: { cls: 'notif-icon-streak', icon: 'fa-fire-flame-curved' },
        examen: { cls: 'notif-icon-exam', icon: 'fa-trophy' },
        exam: { cls: 'notif-icon-exam', icon: 'fa-trophy' },
        recordatorio: { cls: 'notif-icon-verb', icon: 'fa-book-open' },
        verb: { cls: 'notif-icon-verb', icon: 'fa-book-open' },
        sistema: { cls: 'notif-icon-system', icon: 'fa-bell' },
        system: { cls: 'notif-icon-system', icon: 'fa-bell' }
    };

    listEl.innerHTML = headerNotifItems.slice(0, 6).map(n => {
        const meta = iconMap[n.tipo] || iconMap.sistema;
        const dateLabel = n.fechaCreacion
            ? new Date(n.fechaCreacion).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })
            : '';
        return `
            <div class="hnd-item ${n.leida ? '' : 'unread'}" data-notif-id="${escapeHtml(String(n.id))}">
                <div class="hnd-icon ${meta.cls}"><i class="fa-solid ${meta.icon}"></i></div>
                <div class="hnd-body">
                    <div class="hnd-title">
                        ${!n.leida ? '<span class="notif-unread-dot"></span>' : ''}
                        <span>${escapeHtml(n.titulo)}</span>
                    </div>
                    <div class="hnd-msg">${escapeHtml(n.mensaje)}</div>
                    ${dateLabel ? `<div class="hnd-time">${escapeHtml(dateLabel)}</div>` : ''}
                </div>
            </div>
        `;
    }).join('');
    if (!listEl.dataset.notifDelegated) {
        listEl.dataset.notifDelegated = '1';
        listEl.addEventListener('click', (e) => {
            const item = e.target.closest('[data-notif-id]');
            if (item && typeof window.markHeaderNotificationRead === 'function') {
                window.markHeaderNotificationRead(item.getAttribute('data-notif-id'));
            }
        });
    }
}

window.setHeaderNotifications = function (items) {
    headerNotifItems = Array.isArray(items) ? items.map(normalizeHeaderNotif) : [];
    updateHeaderNotifBadge();
    renderHeaderNotifications();
};

if (Array.isArray(window.__pendingHeaderNotifs)) {
    window.setHeaderNotifications(window.__pendingHeaderNotifs);
    delete window.__pendingHeaderNotifs;
}

window.toggleHeaderNotifDropdown = function (e) {
    if (e) e.stopPropagation();
    const dd = document.getElementById('headerNotifDropdown');
    if (!dd) return;
    const isOpen = dd.style.display === 'block';
    dd.style.display = isOpen ? 'none' : 'block';
    if (!isOpen) renderHeaderNotifications();
};

window.markHeaderNotificationRead = async function (id) {
    const target = headerNotifItems.find(n => String(n.id) === String(id));
    if (!target || target.leida) return;
    target.leida = true;
    updateHeaderNotifBadge();
    renderHeaderNotifications();

    const user = getMaiAuthUser();
    const cfg = window.VERBMASTER_API;
    if (!user || !cfg) return;
    const uid = user.Id || user.id;
    const token = user.Token || user.token || '';

    try {
        const stored = cfg.getStoredList(`verbmaster_demo_notifs_${uid}`, cfg.DEMO_NOTIFICATIONS);
        stored.forEach(item => {
            if (String(item._id ?? item.Id ?? item.id) === String(id)) item.leida = true;
        });
        cfg.saveStoredList(`verbmaster_demo_notifs_${uid}`, stored);
    } catch { }

    if (cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user) && !String(id).startsWith('demo-')) {
        fetch(`${cfg.NOSQL_NOTIF_BASE}/${encodeURIComponent(id)}/read`, {
            method: 'PUT',
            credentials: 'include',
            headers: cfg.buildAuthHeaders({}, user)
        }).catch(() => {});
    }
};

window.markAllHeaderNotificationsRead = async function () {
    headerNotifItems.forEach(n => { n.leida = true; });
    updateHeaderNotifBadge();
    renderHeaderNotifications();

    const user = getMaiAuthUser();
    const cfg = window.VERBMASTER_API;
    if (!user || !cfg) return;
    const uid = user.Id || user.id;

    try {
        const stored = cfg.getStoredList(`verbmaster_demo_notifs_${uid}`, cfg.DEMO_NOTIFICATIONS);
        stored.forEach(item => { item.leida = true; });
        cfg.saveStoredList(`verbmaster_demo_notifs_${uid}`, stored);
    } catch { }

    if (cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        fetch(`${cfg.NOSQL_NOTIF_BASE}/user/${uid}/read-all`, {
            method: 'PUT',
            credentials: 'include',
            headers: cfg.buildAuthHeaders({}, user)
        }).catch(() => {});
    }
};

document.addEventListener('click', (e) => {
    const wrap = document.getElementById('headerNotifWrap');
    const dd = document.getElementById('headerNotifDropdown');
    if (dd && wrap && !wrap.contains(e.target)) {
        dd.style.display = 'none';
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const dd = document.getElementById('headerNotifDropdown');
        if (dd) dd.style.display = 'none';
    }
});

window.submitVerbReport = async function (verbId, verbName) {
    const msgEl = document.getElementById('verbReportMsg');
    const statusEl = document.getElementById('verbReportStatus');
    const msg = (msgEl ? msgEl.value : '').trim();
    if (!msg) return;

    const user = getMaiAuthUser() || {};
    const cfg = window.VERBMASTER_API;
    const token = user.Token || user.token || '';
    const payload = {
        usuarioId: user.Id || user.id || null,
        nombre: user.Name || user.name || 'Visitante',
        email: user.Email || user.email || 'sin-correo@verbmaster.com',
        categoria: 'error_verbo',
        asunto: `Reporte sobre verbo "${verbName}"`,
        mensaje: msg,
        contexto: { verbId, verbName, pageUrl: window.location.pathname }
    };

    try {
        if (cfg) {
            const list = cfg.getStoredList('verbmaster_demo_tickets', []);
            list.unshift({
                _id: `local-tkt-${Date.now()}`,
                ...payload,
                estado: 'abierto',
                respuestas: [],
                fechaCreacion: new Date().toISOString()
            });
            cfg.saveStoredList('verbmaster_demo_tickets', list.slice(0, 80));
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
            cfg.trackLearningEvent('ticket_sent', 'catalogo', { categoria: 'error_verbo', verbName });
        }

        if (msgEl) msgEl.value = '';
        if (statusEl) {
            statusEl.style.color = '#16a34a';
            statusEl.textContent = '✓ Reporte enviado.';
        }
    } catch {
        if (statusEl) {
            statusEl.style.color = '#d97706';
            statusEl.textContent = '✓ Guardado localmente.';
        }
    }
};
