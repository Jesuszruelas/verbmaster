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
const VERBS_TIMEOUT_MS = 10000;

function fetchWithTimeout(url, options = {}, timeoutMs = VERBS_TIMEOUT_MS) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    const nextOpts = ctrl ? { ...options, signal: ctrl.signal } : options;
    return fetch(url, nextOpts).finally(() => {
        if (timer) clearTimeout(timer);
    });
}

function clearVerbsStatusBanner() {
    document.getElementById('verbsStatusBanner')?.remove();
}

function showVerbsStaleBanner(isTimeout) {
    const grid = document.getElementById('verbsGrid');
    if (!grid || !grid.parentNode) return;
    clearVerbsStatusBanner();
    const banner = document.createElement('div');
    banner.id = 'verbsStatusBanner';
    banner.className = 'vm-verbs-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = `
        <div class="vm-verbs-banner-copy">
            <i class="fa-solid fa-cloud-arrow-down" aria-hidden="true"></i>
            <span>${isTimeout ? 'El servidor tardó en responder. Mostrando catálogo guardado.' : 'No se pudo actualizar desde el servidor. Mostrando catálogo guardado.'}</span>
        </div>
        <button type="button" class="vm-retry-btn vm-retry-btn-sm" id="retryVerbsBannerBtn">
            <i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Reintentar
        </button>`;
    grid.parentNode.insertBefore(banner, grid);
    document.getElementById('retryVerbsBannerBtn')?.addEventListener('click', () => {
        clearVerbsStatusBanner();
        loadVerbs();
    });
}

function renderVerbsErrorState(isTimeout) {
    const grid = document.getElementById('verbsGrid');
    const countEl = document.getElementById('resultsCount');
    const paginationContainer = document.getElementById('pagination');
    clearVerbsStatusBanner();
    if (paginationContainer) paginationContainer.innerHTML = '';
    if (countEl) countEl.textContent = 'No se pudo cargar el catálogo';
    if (!grid) return;
    grid.setAttribute('aria-busy', 'false');
    grid.removeAttribute('aria-label');

    const title = isTimeout ? 'El servidor está tardando en responder' : 'No pudimos conectar con el servidor';
    const desc = isTimeout
        ? 'Es posible que la API esté iniciando. Puedes reintentar en unos segundos o explorar el catálogo de respaldo.'
        : 'Verifica tu conexión a internet e intenta nuevamente, o explora el catálogo de respaldo sin conexión.';

    grid.innerHTML = `
        <div class="vm-error-state" role="alert">
            <div class="vm-error-icon"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i></div>
            <h3 class="vm-error-title">${title}</h3>
            <p class="vm-error-desc">${desc}</p>
            <div class="vm-error-actions">
                <button type="button" id="retryVerbsBtn" class="vm-retry-btn">
                    <i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Reintentar
                </button>
                <button type="button" id="loadFallbackVerbsBtn" class="vm-fallback-btn">
                    Usar catálogo de respaldo
                </button>
            </div>
        </div>`;

    document.getElementById('retryVerbsBtn')?.addEventListener('click', () => loadVerbs());
    document.getElementById('loadFallbackVerbsBtn')?.addEventListener('click', async () => {
        const cfg = window.VERBMASTER_API;
        const demo = cfg ? cfg.getStoredList('verbmaster_demo_verbs', cfg.DEMO_VERBS) : [];
        verbs = mapVerbRows(demo);
        await loadUserLearnedVerbs();
        renderVerbs();
    });
}

function renderVerbsSkeleton() {
    const grid = document.getElementById('verbsGrid');
    const countEl = document.getElementById('resultsCount');
    clearVerbsStatusBanner();
    if (countEl) {
        countEl.innerHTML = `<span class="vm-skeleton vm-skeleton-count" aria-hidden="true"></span>`;
    }
    if (!grid) return;
    grid.setAttribute('aria-busy', 'true');
    grid.setAttribute('aria-label', 'Cargando verbos');
    grid.innerHTML = Array.from({ length: 6 }, () => `
        <div class="verb-card vm-skeleton-card" aria-hidden="true">
            <div class="vm-s-216">
                <div class="vm-s-217 vm-skeleton"></div>
                <div class="vm-s-218">
                    <div class="vm-s-219 vm-skeleton"></div>
                    <div class="vm-s-220 vm-skeleton"></div>
                </div>
            </div>
            <div class="vm-s-221">
                <div class="vm-s-222 vm-skeleton"></div>
                <div class="vm-s-222 vm-skeleton"></div>
                <div class="vm-s-222 vm-skeleton"></div>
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
            const verbsPromise = fetchWithTimeout(API_URL, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            }, VERBS_TIMEOUT_MS).then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
            });

            const [data] = await Promise.all([verbsPromise, loadUserLearnedVerbs()]);
            const mapped = mapVerbRows(data);
            const changed = !renderedFromCache || JSON.stringify(mapped) !== JSON.stringify(verbs);
            verbs = mapped;
            clearVerbsStatusBanner();
            try { localStorage.setItem(VERBS_CACHE_KEY, JSON.stringify(mapped)); } catch { }
            if (changed || uid) renderVerbs();
            return;
        } catch (error) {
            const isTimeout = Boolean(error && error.name === 'AbortError');
            console.warn("Verbs API unavailable:", error);
            if (renderedFromCache) {
                showVerbsStaleBanner(isTimeout);
                return;
            }
            renderVerbsErrorState(isTimeout);
            return;
        }
    }

    if (!renderedFromCache) {
        const demo = cfg ? cfg.getStoredList('verbmaster_demo_verbs', cfg.DEMO_VERBS) : [];
        verbs = mapVerbRows(demo);
        await loadUserLearnedVerbs();
        renderVerbs();
    }
}

let typeFilter = 'todos';
let levelFilter = 'todos-niveles';
let tenseFilter = 'todos';
let searchTerm = '';
let currentPage = 1;
const itemsPerPage = 10;

function updateFilterResetVisibility() {
    const hasSearch = searchTerm.trim().length > 0;
    const hasActiveFilter = hasSearch || tenseFilter !== 'todos' || typeFilter !== 'todos' || levelFilter !== 'todos-niveles';
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');
    if (clearSearchBtn) clearSearchBtn.hidden = !hasSearch;
    if (clearFiltersBtn) clearFiltersBtn.hidden = !hasActiveFilter;
}

function resetAllFilters() {
    searchTerm = '';
    tenseFilter = 'todos';
    typeFilter = 'todos';
    levelFilter = 'todos-niveles';
    currentPage = 1;

    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.value = '';

    const resetDropdown = (dropdownId, labelId, defaultVal, attrName) => {
        const opts = document.querySelectorAll(`#${dropdownId} .filter-opt`);
        opts.forEach((opt) => {
            const isDefault = opt.getAttribute(`data-${attrName}`) === defaultVal;
            opt.classList.toggle('active', isDefault);
            opt.setAttribute('aria-selected', String(isDefault));
            if (isDefault) {
                const lbl = document.getElementById(labelId);
                if (lbl) {
                    lbl.textContent = opt.textContent;
                    const key = opt.getAttribute('data-i18n');
                    if (key) lbl.setAttribute('data-i18n', key);
                }
            }
        });
    };

    resetDropdown('tenseDropdown', 'tenseLabel', 'todos', 'tense');
    resetDropdown('typeDropdown', 'typeLabel', 'todos', 'type');
    resetDropdown('levelDropdown', 'levelLabel', 'todos-niveles', 'level');

    const levelBtn = document.getElementById('levelMainBtn');
    if (levelBtn) {
        levelBtn.classList.remove('level-todos-niveles', 'level-comun', 'level-intermedio', 'level-avanzado');
        levelBtn.classList.add('level-todos-niveles');
    }

    updateFilterResetVisibility();
    renderVerbs();
}

function renderVerbs() {
    const grid = document.getElementById('verbsGrid');
    if (!grid) return;
    grid.setAttribute('aria-busy', 'false');
    grid.removeAttribute('aria-label');
    updateFilterResetVisibility();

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

    document.getElementById('resultsCount').textContent = `${filteredVerbs.length} ${t('results-found')}`;

    // Pagination Logic
    const totalPages = Math.ceil(filteredVerbs.length / itemsPerPage);

    // Ensure currentPage is valid
    if (currentPage > totalPages) currentPage = 1;
    if (currentPage < 1) currentPage = 1;

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedVerbs = filteredVerbs.slice(startIndex, endIndex);

    if (filteredVerbs.length === 0) {
        grid.innerHTML = `
            <div class="vm-empty-filter-state">
                <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                <h3>No encontramos verbos con esos filtros</h3>
                <p>Prueba otra palabra o limpia los filtros activos para ver todo el catálogo.</p>
                <button type="button" id="emptyResetFiltersBtn" class="vm-retry-btn">
                    <i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Limpiar filtros
                </button>
            </div>`;
        document.getElementById('emptyResetFiltersBtn')?.addEventListener('click', resetAllFilters);
        renderPagination(0);
        return;
    }

    const showPresent = tenseFilter === 'todos' || tenseFilter === 'presente';
    const showPast = tenseFilter === 'todos' || tenseFilter === 'pasado';
    const showParticiple = tenseFilter === 'todos' || tenseFilter === 'participio';
    const showFuture = tenseFilter === 'todos' || tenseFilter === 'futuro';
    const isSingleTense = tenseFilter !== 'todos';
    const playLabel = t('audio-play');

    // Render Grid
    grid.innerHTML = paginatedVerbs.map((verb, index) => `
                <div class="verb-card animate-in delay-${(index % 5) + 1}" data-verb-id="${Number(verb.id) || 0}" tabindex="0" role="button" aria-label="${escapeHtml(verb.verb)} — ${escapeHtml(verb.translation)}">
                    <div class="verb-header">
                        <div class="verb-icon" data-verb-color="${escapeHtml(verb.color)}">
                            ${escapeHtml((verb.verb || '?')[0].toUpperCase())}
                        </div>
                        <div class="verb-info">
                            <div class="verb-title">${escapeHtml(verb.verb)}</div>
                            <div class="verb-translation">${escapeHtml(verb.translation)}</div>
                        </div>
                        <div class="verb-tags">
                            ${learnedVerbIds.has(verb.id) ? `<span class="badge-learned"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Aprendido</span>` : ''}
                            <span class="tag ${verb.irregular ? 'tag-irregular' : 'tag-regular'}">
                                ${verb.irregular ? t('filter-irregular') : t('filter-regular')}
                            </span>
                            <span class="tag ${verb.level === 'comun' ? 'tag-common' : verb.level === 'intermedio' ? 'tag-intermediate' : 'tag-advanced'}">
                                ${verb.level === 'comun' ? t('filter-common') : verb.level === 'intermedio' ? t('filter-intermediate') : t('filter-advanced')}
                            </span>
                        </div>
                    </div>
                    <div class="verb-forms ${isSingleTense ? 'single-tense' : ''}">
                        <div class="form-item ${showPresent ? '' : 'hidden-tense vm-d-none'}">
                            <div class="form-label">${t('form-present')}</div>
                            <div class="form-value">
                                ${escapeHtml(verb.present)}
                                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.present)}" title="${escapeHtml(playLabel)}" aria-label="${escapeHtml(playLabel)}: ${escapeHtml(verb.present)}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>
                            </div>
                        </div>
                        <div class="form-item ${showPast ? '' : 'hidden-tense vm-d-none'}">
                            <div class="form-label">${t('form-past')}</div>
                            <div class="form-value">
                                ${escapeHtml(verb.past)}
                                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.past)}" title="${escapeHtml(playLabel)}" aria-label="${escapeHtml(playLabel)}: ${escapeHtml(verb.past)}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>
                            </div>
                        </div>
                        <div class="form-item ${showParticiple ? '' : 'hidden-tense vm-d-none'}">
                            <div class="form-label">${t('form-participle')}</div>
                            <div class="form-value past-participle">
                                ${escapeHtml(verb.participle)}
                                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.participle)}" title="${escapeHtml(playLabel)}" aria-label="${escapeHtml(playLabel)}: ${escapeHtml(verb.participle)}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>
                            </div>
                        </div>
                        <div class="form-item ${showFuture ? '' : 'hidden-tense vm-d-none'}">
                            <div class="form-label">${t('form-future')}</div>
                            <div class="form-value">
                                ${escapeHtml(verb.future)}
                                <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.future)}" title="${escapeHtml(playLabel)}" aria-label="${escapeHtml(playLabel)}: ${escapeHtml(verb.future)}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>
                            </div>
                        </div>
                    </div>
                    <div class="verb-card-footer-hint">
                        <span><i class="fa-solid fa-quote-left" aria-hidden="true"></i> Ver detalle y oraciones</span>
                        <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
                    </div>
                </div>
            `).join('');

    grid.querySelectorAll('.verb-icon[data-verb-color]').forEach((el) => {
        const bg = el.getAttribute('data-verb-color');
        if (bg) el.style.background = bg;
    });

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
        grid.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const card = e.target.closest('.verb-card[data-verb-id]');
            if (!card || e.target !== card) return;
            e.preventDefault();
            openVerbDetail(Number(card.getAttribute('data-verb-id')) || 0);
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
            buttons += `<span class="vm-s-223">...</span>`;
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

function playAudio(word, rate = 1.0) {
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
    utterance.rate = Number(rate) > 0 ? Number(rate) : 1.0;

    speechSynthesis.speak(utterance);
}

function syncFilterDropdownAria() {
    document.querySelectorAll('.filter-group').forEach((group) => {
        const btn = group.querySelector('.filter-main-btn');
        const dd = group.querySelector('.filter-dropdown');
        if (btn && dd) {
            btn.setAttribute('aria-expanded', String(dd.classList.contains('show')));
        }
    });
}

function closeAllFilterMenus() {
    document.querySelectorAll('.filter-dropdown').forEach(d => d.classList.remove('show'));
    syncFilterDropdownAria();
}

function toggleFilterMenu(category) {
    const typeDropdown = document.getElementById('typeDropdown');
    const levelDropdown = document.getElementById('levelDropdown');
    const tenseDropdown = document.getElementById('tenseDropdown');

    if (category === 'type') {
        typeDropdown?.classList.toggle('show');
        levelDropdown?.classList.remove('show');
        tenseDropdown?.classList.remove('show');
    } else if (category === 'tense') {
        tenseDropdown?.classList.toggle('show');
        typeDropdown?.classList.remove('show');
        levelDropdown?.classList.remove('show');
    } else {
        levelDropdown?.classList.toggle('show');
        typeDropdown?.classList.remove('show');
        tenseDropdown?.classList.remove('show');
    }
    syncFilterDropdownAria();
}

// Close dropdowns when clicking outside
window.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-group')) {
        closeAllFilterMenus();
    }
});

// Keyboard accessibility for custom filter dropdowns
document.querySelectorAll('.filter-group').forEach((group) => {
    const trigger = group.querySelector('.filter-main-btn');
    const dropdown = group.querySelector('.filter-dropdown');
    if (!trigger || !dropdown) return;

    const getOptions = () => Array.from(dropdown.querySelectorAll('.filter-opt'));

    trigger.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!dropdown.classList.contains('show')) {
                const cat = group.id === 'tenseFilterGroup' ? 'tense' : group.id === 'typeFilterGroup' ? 'type' : 'level';
                toggleFilterMenu(cat);
            }
            const opts = getOptions();
            const activeIdx = opts.findIndex(o => o.classList.contains('active'));
            const target = e.key === 'ArrowUp'
                ? (opts[activeIdx >= 0 ? activeIdx : opts.length - 1])
                : (opts[activeIdx >= 0 ? activeIdx : 0]);
            target?.focus();
        } else if (e.key === 'Escape' && dropdown.classList.contains('show')) {
            e.preventDefault();
            closeAllFilterMenus();
            trigger.focus();
        }
    });

    dropdown.addEventListener('keydown', (e) => {
        const opts = getOptions();
        if (!opts.length) return;
        const idx = opts.indexOf(document.activeElement);

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            opts[(idx + 1) % opts.length].focus();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            opts[(idx - 1 + opts.length) % opts.length].focus();
        } else if (e.key === 'Home') {
            e.preventDefault();
            opts[0].focus();
        } else if (e.key === 'End') {
            e.preventDefault();
            opts[opts.length - 1].focus();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closeAllFilterMenus();
            trigger.focus();
        } else if (e.key === 'Tab') {
            closeAllFilterMenus();
        }
    });
});

document.querySelectorAll('#typeDropdown .filter-opt').forEach(opt => {
    opt.addEventListener('click', (e) => {
        const btn = e.currentTarget;
        const type = btn.dataset.type;
        typeFilter = type;

        // Update UI
        document.querySelectorAll('#typeDropdown .filter-opt').forEach(b => {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById('typeLabel').textContent = btn.textContent;
        document.getElementById('typeLabel').setAttribute('data-i18n', btn.getAttribute('data-i18n'));

        closeAllFilterMenus();
        currentPage = 1;
        renderVerbs();
    });
});

document.querySelectorAll('#tenseDropdown .filter-opt').forEach(opt => {
    opt.addEventListener('click', (e) => {
        const btn = e.currentTarget;
        const tense = btn.dataset.tense;
        tenseFilter = tense;

        // Update UI
        document.querySelectorAll('#tenseDropdown .filter-opt').forEach(b => {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById('tenseLabel').textContent = btn.textContent;
        document.getElementById('tenseLabel').setAttribute('data-i18n', btn.getAttribute('data-i18n'));

        closeAllFilterMenus();
        currentPage = 1;
        renderVerbs();
    });
});

document.querySelectorAll('#levelDropdown .filter-opt').forEach(opt => {
    opt.addEventListener('click', (e) => {
        const btn = e.currentTarget;
        const level = btn.dataset.level;
        levelFilter = level;

        // Update UI
        document.querySelectorAll('#levelDropdown .filter-opt').forEach(b => {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById('levelLabel').textContent = btn.textContent;
        document.getElementById('levelLabel').setAttribute('data-i18n', btn.getAttribute('data-i18n'));

        // Update Button Color Class
        const levelBtn = document.getElementById('levelMainBtn');
        levelBtn.classList.remove('level-todos-niveles', 'level-comun', 'level-intermedio', 'level-avanzado');
        levelBtn.classList.add(`level-${level}`);

        closeAllFilterMenus();
        currentPage = 1;
        renderVerbs();
    });
});

document.getElementById('searchInput').addEventListener('input', (e) => {
    searchTerm = e.target.value;
    currentPage = 1; // Reset to first page
    renderVerbs();
});

document.getElementById('clearSearchBtn')?.addEventListener('click', () => {
    const input = document.getElementById('searchInput');
    searchTerm = '';
    if (input) {
        input.value = '';
        input.focus();
    }
    currentPage = 1;
    renderVerbs();
});

document.getElementById('clearFiltersBtn')?.addEventListener('click', resetAllFilters);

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
            if (!word) {
                const errorBox = document.getElementById('dictError');
                const resultBox = document.getElementById('dictResultContainer');
                if (resultBox) resultBox.style.display = 'none';
                if (errorBox) {
                    errorBox.textContent = 'Escribe una palabra en inglés para buscar su definición.';
                    errorBox.style.display = 'block';
                }
                return;
            }
            await searchDictionaryAPI(word);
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
            const sourceTxt = data.source === 'mongodb-cache' || data.source === 'external-api-cached'
                ? 'Resultado guardado'
                : 'Diccionario';
            metaBadge.innerHTML = `<span class="notif-engine-pill"><i class="fa-solid fa-bolt" aria-hidden="true"></i> ${escapeHtml(sourceTxt + countTxt)}</span>`;
        }

        const meaningsBox = document.getElementById('dictMeaningsBox');
        if (meaningsBox) {
            const meanings = Array.isArray(data.meanings) ? data.meanings : [];
            if (meanings.length > 0) {
                meaningsBox.innerHTML = meanings.map(m => `
                    <div class="vm-s-224">
                        <div class="vm-s-225">${escapeHtml(m.partOfSpeech || 'definición')}</div>
                        ${(m.definitions || []).map(d => `
                            <div class="vm-s-226">• ${escapeHtml(d.definition)}</div>
                            ${d.example ? `<div class="vm-s-227">"${escapeHtml(d.example)}"</div>` : ''}
                        `).join('')}
                        ${(m.synonyms && m.synonyms.length) ? `<div class="vm-s-228"><b>Sinónimos:</b> ${escapeHtml(m.synonyms.join(', '))}</div>` : ''}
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
        errorBox.textContent = error.message || 'No se pudo consultar el diccionario en este momento. Verifica tu conexión e intenta de nuevo.';
        errorBox.style.display = 'block';
    }
}

// =========================================================
// Verb Detail & Contextual Sentences Modal
// =========================================================
let verbDetailAudio = null;
let lastFocusedBeforeDetailModal = null;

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
            <div class="verb-detail-avatar" data-verb-color="${escapeHtml(verb.color)}">
                ${escapeHtml(verb.verb[0].toUpperCase())}
            </div>
            <div class="vm-s-229">
                <div class="vm-s-230">
                    <h2 class="vm-s-231">${escapeHtml(verb.verb)}</h2>
                    <span class="tag ${verb.irregular ? 'tag-irregular' : 'tag-regular'}">
                        ${verb.irregular ? t('filter-irregular') : t('filter-regular')}
                    </span>
                    <span class="tag ${verb.level === 'comun' ? 'tag-common' : verb.level === 'intermedio' ? 'tag-intermediate' : 'tag-advanced'}">
                        ${escapeHtml(levelLabel)}
                    </span>
                </div>
                <div class="vm-s-232">${escapeHtml(verb.translation)}</div>
                <div id="verbDetailPhoneticArea"></div>
            </div>
        </div>

        <div class="verb-detail-forms-grid">
            <div class="verb-detail-form-box">
                <div>
                    <div class="verb-detail-form-label">${t('form-present')}</div>
                    <div class="verb-detail-form-val">${escapeHtml(verb.present)}</div>
                </div>
                <div class="verb-detail-audio-actions">
                    <button type="button" class="audio-btn audio-btn-slow" data-audio-text="${escapeHtml(verb.present)}" data-audio-rate="0.7" title="Escuchar lento (0.7x)" aria-label="Escuchar lento: ${escapeHtml(verb.present)}">0.7x</button>
                    <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.present)}" title="Escuchar pronunciación" aria-label="Escuchar: ${escapeHtml(verb.present)}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>
                </div>
            </div>
            <div class="verb-detail-form-box">
                <div>
                    <div class="verb-detail-form-label">${t('form-past')}</div>
                    <div class="verb-detail-form-val">${escapeHtml(verb.past)}</div>
                </div>
                <div class="verb-detail-audio-actions">
                    <button type="button" class="audio-btn audio-btn-slow" data-audio-text="${escapeHtml(verb.past)}" data-audio-rate="0.7" title="Escuchar lento (0.7x)" aria-label="Escuchar lento: ${escapeHtml(verb.past)}">0.7x</button>
                    <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.past)}" title="Escuchar pronunciación" aria-label="Escuchar: ${escapeHtml(verb.past)}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>
                </div>
            </div>
            <div class="verb-detail-form-box">
                <div>
                    <div class="verb-detail-form-label">${t('form-participle')}</div>
                    <div class="verb-detail-form-val">${escapeHtml(verb.participle)}</div>
                </div>
                <div class="verb-detail-audio-actions">
                    <button type="button" class="audio-btn audio-btn-slow" data-audio-text="${escapeHtml(verb.participle)}" data-audio-rate="0.7" title="Escuchar lento (0.7x)" aria-label="Escuchar lento: ${escapeHtml(verb.participle)}">0.7x</button>
                    <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.participle)}" title="Escuchar pronunciación" aria-label="Escuchar: ${escapeHtml(verb.participle)}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>
                </div>
            </div>
            <div class="verb-detail-form-box">
                <div>
                    <div class="verb-detail-form-label">${t('form-future')}</div>
                    <div class="verb-detail-form-val">${escapeHtml(verb.future)}</div>
                </div>
                <div class="verb-detail-audio-actions">
                    <button type="button" class="audio-btn audio-btn-slow" data-audio-text="${escapeHtml(verb.future)}" data-audio-rate="0.7" title="Escuchar lento (0.7x)" aria-label="Escuchar lento: ${escapeHtml(verb.future)}">0.7x</button>
                    <button type="button" class="audio-btn" data-audio-text="${escapeHtml(verb.future)}" title="Escuchar pronunciación" aria-label="Escuchar: ${escapeHtml(verb.future)}"><i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>
                </div>
            </div>
        </div>

        <div class="sentences-section-title">
            <i class="vm-s-004 fa-solid fa-comments"></i>
            <span>Ejemplos de oraciones en contexto</span>
        </div>
        <div id="verbDetailSentences">
            <div class="vm-s-233">
                <i class="fa-solid fa-spinner fa-spin"></i> Cargando oraciones...
            </div>
        </div>

        <div class="vm-s-234">
            <div class="vm-s-235">
                <button type="button" data-modal-action="toggle-note" class="vm-s-236 btn-secondary-ios">
                    <i class="vm-s-051 fa-solid fa-note-sticky"></i> Mi Nota / Mazo
                </button>
                <button type="button" data-modal-action="ai-coach" data-verb-id="${verb.id}" class="ai-action-pill">
                    Tips IA
                </button>
                <button type="button" data-modal-action="toggle-report" class="vm-s-236 btn-secondary-ios">
                    <i class="vm-s-180 fa-solid fa-flag"></i> Reportar error
                </button>
            </div>
            <a href="pages/profile.html?tab=notebook" class="vm-s-237">Ver mi cuaderno →</a>
        </div>

        <div id="verbAiCoachBox" class="vm-s-238"></div>

        <div id="verbQuickNoteBox" class="vm-s-239">
            <div class="vm-s-240">
                <input type="text" id="quickNoteDeck" class="vm-s-241 form-input" placeholder="Mazo (ej: Irregulares)" value="General">
                <input type="text" id="quickNoteExample" class="vm-s-241 form-input" placeholder="Tu ejemplo propio (opcional)">
            </div>
            <textarea id="quickNoteContent" class="vm-s-242 form-input" rows="2" placeholder="Escribe un truco o nota para recordar '${escapeHtml(verb.verb)}'..."></textarea>
            <div class="vm-s-243">
                <span id="quickNoteStatus" class="vm-s-198"></span>
                <button type="button" data-modal-action="save-note" data-verb-id="${verb.id}" data-verb-name="${escapeHtml(verb.verb)}" class="vm-s-244 btn-primary-ios">
                    <i class="fa-solid fa-bookmark"></i> Guardar nota
                </button>
            </div>
        </div>

        <div id="verbReportBox" class="vm-s-245">
            <input type="text" id="verbReportMsg" class="vm-s-246 form-input" placeholder="Describe el error en este verbo o traducción...">
            <div class="vm-s-247">
                <span id="verbReportStatus" class="vm-s-248"></span>
                <button type="button" data-modal-action="send-report" data-verb-id="${verb.id}" data-verb-name="${escapeHtml(verb.verb)}" class="vm-s-249 btn-primary-ios">Enviar reporte</button>
            </div>
        </div>

        <div class="vm-s-250">
            <button id="verbLearnedBtn" type="button" data-modal-action="toggle-learned" data-verb-id="${verb.id}" class="btn-learned-toggle ${learnedVerbIds.has(verb.id) ? 'is-learned' : ''}">
                <i class="fa-solid ${learnedVerbIds.has(verb.id) ? 'fa-circle-check' : 'fa-bookmark'}"></i>
                <span>${learnedVerbIds.has(verb.id) ? 'Verbo aprendido' : 'Marcar como aprendido'}</span>
            </button>
            <div class="vm-s-251">
                <button type="button" data-modal-action="close-modal" class="btn-secondary-ios">Cerrar</button>
                <button type="button" data-modal-action="go-quiz" class="btn-primary-ios">
                    <i class="fa-solid fa-bolt"></i> Practicar en Quiz
                </button>
            </div>
        </div>
    `;

    body.querySelectorAll('.verb-detail-avatar[data-verb-color]').forEach((el) => {
        const bg = el.getAttribute('data-verb-color');
        if (bg) el.style.background = bg;
    });

    if (!body.dataset.detailModalDelegated) {
        body.dataset.detailModalDelegated = '1';
        body.addEventListener('click', (e) => {
            const audioBtn = e.target.closest('.audio-btn[data-audio-text]');
            if (audioBtn) {
                const rate = Number(audioBtn.getAttribute('data-audio-rate') || '1') || 1.0;
                playAudio(audioBtn.getAttribute('data-audio-text') || '', rate);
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

    lastFocusedBeforeDetailModal = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
        modal.classList.add('show');
        document.getElementById('closeVerbDetailModalBtn')?.focus();
    }, 10);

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
                        ${audioUrl ? `<button type="button" id="verbDetailNativePlay" class="vm-s-252" title="Pronunciación nativa"><i class="fa-solid fa-circle-play"></i></button>` : ''}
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
    modal.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
        modal.style.display = 'none';
        if (lastFocusedBeforeDetailModal && typeof lastFocusedBeforeDetailModal.focus === 'function') {
            lastFocusedBeforeDetailModal.focus();
        }
        lastFocusedBeforeDetailModal = null;
    }, 300);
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
        box.innerHTML = `<span class="vm-s-253">Inicia sesión con tu cuenta para consultar a Gemini IA.</span>`;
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
            <div class="vm-s-254">
                <strong class="vm-s-255">Coach IA (${escapeHtml(badge)})</strong>
            </div>
            ${data.summary ? `<div class="vm-s-256">${escapeHtml(data.summary)}</div>` : ''}
            ${colls.length ? `<div class="vm-s-256"><b>Expresiones útiles:</b><ul class="vm-s-257">${colls.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>` : ''}
            ${data.commonMistake ? `<div class="vm-s-258"><b>Error común:</b> ${escapeHtml(data.commonMistake)}</div>` : ''}
            ${data.memoryTrick ? `<div class="vm-s-255"><b>Truco:</b> ${escapeHtml(data.memoryTrick)}</div>` : ''}
        `;
    } catch (err) {
        box.innerHTML = `<span class="vm-s-253">${escapeHtml(err.message || 'Error al consultar IA.')}</span>`;
    }
};

// =========================================================
// Header Notifications Popover (Index)
// =========================================================
window.__verbMasterMaiNotifs = true;
let headerNotifItems = [];
let headerNotifState = 'guest'; // 'guest' | 'loading' | 'error' | 'ready'
let headerNotifErrorMsg = '';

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
    const markBtn = document.getElementById('markAllHeaderNotifsBtn');
    const footerEl = document.querySelector('#headerNotifDropdown .hnd-footer');
    if (!listEl) return;

    if (!listEl.dataset.notifDelegated) {
        listEl.dataset.notifDelegated = '1';
        listEl.addEventListener('click', (e) => {
            const retryBtn = e.target.closest('.hnd-retry-btn');
            if (retryBtn) {
                e.stopPropagation();
                if (typeof window.retryHeaderNotifications === 'function') {
                    window.retryHeaderNotifications();
                }
                return;
            }
            const item = e.target.closest('[data-notif-id]');
            if (item && typeof window.markHeaderNotificationRead === 'function') {
                window.markHeaderNotificationRead(item.getAttribute('data-notif-id'));
            }
        });
    }

    if (headerNotifState === 'guest') {
        if (markBtn) {
            markBtn.hidden = true;
            markBtn.style.display = 'none';
            markBtn.textContent = '';
        }
        if (footerEl) {
            footerEl.hidden = true;
            footerEl.style.display = 'none';
            footerEl.innerHTML = '';
        }
        listEl.innerHTML = `
            <div class="vm-s-212 hnd-guest-empty">
                <i class="vm-s-213 fa-regular fa-bell" aria-hidden="true"></i>
                <p>Inicia sesión para ver tus notificaciones.</p>
                <a href="pages/login.html" class="hnd-login-link">Iniciar sesión</a>
            </div>
        `;
        return;
    }

    if (markBtn) {
        markBtn.hidden = false;
        markBtn.style.display = '';
        markBtn.textContent = 'Marcar leídas';
    }
    if (footerEl) {
        footerEl.hidden = false;
        footerEl.style.display = '';
        footerEl.innerHTML = '<a href="pages/profile.html?tab=notifications">Ver todas en Mi Perfil →</a>';
    }

    if (headerNotifState === 'loading') {
        listEl.innerHTML = Array.from({ length: 3 }, () => `
            <div class="hnd-item hnd-skeleton-item" aria-hidden="true">
                <div class="hnd-icon vm-skeleton"></div>
                <div class="hnd-body">
                    <div class="vm-skeleton hnd-sk-title"></div>
                    <div class="vm-skeleton hnd-sk-msg"></div>
                </div>
            </div>
        `).join('');
        return;
    }

    if (headerNotifState === 'error' && !headerNotifItems.length) {
        listEl.innerHTML = `
            <div class="vm-s-212 hnd-error-state">
                <i class="vm-s-213 fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                <p>${escapeHtml(headerNotifErrorMsg || 'No se pudieron cargar las notificaciones.')}</p>
                <button type="button" class="hnd-retry-btn">
                    <i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Reintentar
                </button>
            </div>
        `;
        return;
    }

    if (!headerNotifItems.length) {
        listEl.innerHTML = `
            <div class="vm-s-212">
                <i class="vm-s-213 fa-regular fa-bell-slash" aria-hidden="true"></i>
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
                <div class="hnd-icon ${meta.cls}"><i class="fa-solid ${meta.icon}" aria-hidden="true"></i></div>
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
}

window.setHeaderGuestNotifications = function () {
    headerNotifState = 'guest';
    headerNotifItems = [];
    updateHeaderNotifBadge();
    renderHeaderNotifications();
};

window.setHeaderNotificationsLoading = function () {
    headerNotifState = 'loading';
    headerNotifErrorMsg = '';
    renderHeaderNotifications();
};

window.setHeaderNotificationsError = function (msg) {
    headerNotifState = 'error';
    headerNotifErrorMsg = msg || 'No se pudieron cargar las notificaciones.';
    renderHeaderNotifications();
};

window.setHeaderNotifications = function (items) {
    headerNotifState = 'ready';
    headerNotifErrorMsg = '';
    headerNotifItems = Array.isArray(items) ? items.map(normalizeHeaderNotif) : [];
    updateHeaderNotifBadge();
    renderHeaderNotifications();
};

if (Array.isArray(window.__pendingHeaderNotifs)) {
    window.setHeaderNotifications(window.__pendingHeaderNotifs);
    delete window.__pendingHeaderNotifs;
} else if (window.__pendingHeaderNotifsState === 'loading') {
    window.setHeaderNotificationsLoading();
    delete window.__pendingHeaderNotifsState;
} else if (window.__pendingHeaderNotifsState === 'guest') {
    window.setHeaderGuestNotifications();
    delete window.__pendingHeaderNotifsState;
} else if (window.__pendingHeaderNotifsState && window.__pendingHeaderNotifsState.status === 'error') {
    window.setHeaderNotificationsError(window.__pendingHeaderNotifsState.message);
    delete window.__pendingHeaderNotifsState;
}

window.toggleHeaderNotifDropdown = function (e) {
    if (e) e.stopPropagation();
    const dd = document.getElementById('headerNotifDropdown');
    const btn = document.getElementById('notifBtn');
    if (!dd) return;
    const isOpen = dd.style.display === 'block';
    dd.style.display = isOpen ? 'none' : 'block';
    if (btn) btn.setAttribute('aria-expanded', String(!isOpen));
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
        document.getElementById('notifBtn')?.setAttribute('aria-expanded', 'false');
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;

    const dictModal = document.getElementById('dictionaryModal');
    if (dictModal && dictModal.classList.contains('show') && typeof window.closeDictionaryModal === 'function') {
        window.closeDictionaryModal();
        return;
    }

    const detailModal = document.getElementById('verbDetailModal');
    if (detailModal && detailModal.classList.contains('show')) {
        closeVerbDetailModal();
        return;
    }

    const dd = document.getElementById('headerNotifDropdown');
    if (dd && dd.style.display === 'block') {
        dd.style.display = 'none';
        const notifBtn = document.getElementById('notifBtn');
        notifBtn?.setAttribute('aria-expanded', 'false');
        notifBtn?.focus();
    }

    closeAllFilterMenus();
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
