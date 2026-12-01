(function () {
    const isLocalHost =
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname === 'localhost' ||
        window.location.protocol === 'file:';

    const PROD_SQL_BASE = 'https://verbmaster-api-production.up.railway.app/api';
    const PROD_NOTIF_BASE = 'https://verbmaster-notifications-production.up.railway.app/api/notifications';
    const PROD_NOTIF_ORIGIN = 'https://verbmaster-notifications-production.up.railway.app';

    const rawSqlOverride = isLocalHost
        ? (localStorage.getItem('verbmaster_api_url') || '').trim().replace(/\/+$/, '')
        : '';
    const rawNotifOverride = isLocalHost
        ? (localStorage.getItem('verbmaster_notif_url') || '').trim().replace(/\/+$/, '')
        : '';

    const isSafeLocalOverride = (u) => /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/i.test(u);
    const customSqlBase = isSafeLocalOverride(rawSqlOverride) ? rawSqlOverride : '';
    const customNotifBase = isSafeLocalOverride(rawNotifOverride) ? rawNotifOverride : '';

    // Vercel (and optional custom Vercel domains) use same-origin /api/* rewrites so HttpOnly cookies work cleanly.
    const CUSTOM_PROXY_HOSTS = Array.isArray(window.VERBMASTER_PROXY_HOSTS)
        ? window.VERBMASTER_PROXY_HOSTS.map((h) => String(h || '').toLowerCase())
        : [];
    const hasProxyMeta = typeof document !== 'undefined' &&
        Boolean(document.querySelector('meta[name="vm-proxy-api"][content="true"]'));
    const isVercelProxyHost =
        /\.vercel\.app$/i.test(window.location.hostname) ||
        CUSTOM_PROXY_HOSTS.includes(window.location.hostname.toLowerCase()) ||
        hasProxyMeta;

    const usesSameOriginProxy =
        (!customSqlBase && !customNotifBase && !isLocalHost && isVercelProxyHost) ||
        (!customSqlBase && !customNotifBase && isLocalHost && window.location.port === '5000');

    const COOKIE_AUTH_ENABLED = usesSameOriginProxy;
    const SQL_BASE = customSqlBase || (usesSameOriginProxy ? '/api' : (isLocalHost ? 'http://127.0.0.1:5000/api' : PROD_SQL_BASE));
    const NOSQL_NOTIF_BASE = customNotifBase || (usesSameOriginProxy ? '/api/notifications' : (isLocalHost ? 'http://127.0.0.1:4000/api/notifications' : PROD_NOTIF_BASE));
    const NOSQL_BASE = NOSQL_NOTIF_BASE.replace(/\/notifications\/?$/, '');
    const shouldTryBackend = true;
    const shouldTryNotifBackend = true;

    // Attach credentials: 'include' for API calls and drop blank Bearer headers when using HttpOnly cookies.
    if (typeof window.fetch === 'function' && !window.fetch.__vmWrapped) {
        const nativeFetch = window.fetch.bind(window);
        const wrappedFetch = function (input, init) {
            const url = typeof input === 'string' ? input : (input && input.url) || '';
            const isApiRequest =
                url.startsWith('/api/') ||
                url === '/api' ||
                (SQL_BASE && url.startsWith(SQL_BASE)) ||
                (NOSQL_BASE && url.startsWith(NOSQL_BASE)) ||
                url.startsWith(PROD_SQL_BASE) ||
                url.startsWith(PROD_NOTIF_ORIGIN);

            if (!isApiRequest) {
                return nativeFetch(input, init);
            }

            const nextInit = { ...(init || {}) };
            if (!nextInit.credentials && COOKIE_AUTH_ENABLED) {
                nextInit.credentials = 'include';
            }
            if (nextInit.headers) {
                if (typeof Headers !== 'undefined' && nextInit.headers instanceof Headers) {
                    const h = new Headers(nextInit.headers);
                    const authVal = (h.get('Authorization') || '').trim();
                    if (/^Bearer\s*$/i.test(authVal) || /^Bearer\s+demo-jwt-token$/i.test(authVal)) {
                        h.delete('Authorization');
                    }
                    nextInit.headers = h;
                } else if (typeof nextInit.headers === 'object') {
                    const copyHeaders = { ...nextInit.headers };
                    for (const k of Object.keys(copyHeaders)) {
                        if (k.toLowerCase() === 'authorization') {
                            const v = String(copyHeaders[k] || '').trim();
                            if (/^Bearer\s*$/i.test(v) || /^Bearer\s+demo-jwt-token$/i.test(v)) {
                                delete copyHeaders[k];
                            }
                        }
                    }
                    nextInit.headers = copyHeaders;
                }
            }
            return nativeFetch(input, nextInit);
        };
        wrappedFetch.__vmWrapped = true;
        window.fetch = wrappedFetch;
    }

    function escapeHtml(str) {
        if (str == null) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function sanitizeAvatarUrl(url) {
        if (!url || typeof url !== 'string') return '';
        const trimmed = url.trim();
        if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
            return trimmed;
        }
        try {
            const parsed = new URL(trimmed, window.location.origin);
            if (parsed.protocol === 'https:' || (isLocalHost && parsed.protocol === 'http:')) {
                return parsed.href;
            }
        } catch { }
        return '';
    }

    const DEMO_VERBS = [
        { IdVerb: 1, NameVerb: 'be', Present: 'be', Past: 'was/were', Participle: 'been', Future: 'will be', Translation: 'ser, estar', Irregular: true, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 2, NameVerb: 'have', Present: 'have', Past: 'had', Participle: 'had', Future: 'will have', Translation: 'tener, haber', Irregular: true, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 3, NameVerb: 'do', Present: 'do', Past: 'did', Participle: 'done', Future: 'will do', Translation: 'hacer', Irregular: true, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 4, NameVerb: 'go', Present: 'go', Past: 'went', Participle: 'gone', Future: 'will go', Translation: 'ir', Irregular: true, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 5, NameVerb: 'say', Present: 'say', Past: 'said', Participle: 'said', Future: 'will say', Translation: 'decir', Irregular: true, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 6, NameVerb: 'make', Present: 'make', Past: 'made', Participle: 'made', Future: 'will make', Translation: 'hacer, fabricar', Irregular: true, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 7, NameVerb: 'want', Present: 'want', Past: 'wanted', Participle: 'wanted', Future: 'will want', Translation: 'querer', Irregular: false, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 8, NameVerb: 'work', Present: 'work', Past: 'worked', Participle: 'worked', Future: 'will work', Translation: 'trabajar', Irregular: false, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 9, NameVerb: 'study', Present: 'study', Past: 'studied', Participle: 'studied', Future: 'will study', Translation: 'estudiar', Irregular: false, Level: 'comun', Color: '#4299e1' },
        { IdVerb: 10, NameVerb: 'speak', Present: 'speak', Past: 'spoke', Participle: 'spoken', Future: 'will speak', Translation: 'hablar', Irregular: true, Level: 'intermedio', Color: '#48bb78' },
        { IdVerb: 11, NameVerb: 'write', Present: 'write', Past: 'wrote', Participle: 'written', Future: 'will write', Translation: 'escribir', Irregular: true, Level: 'intermedio', Color: '#48bb78' },
        { IdVerb: 12, NameVerb: 'overcome', Present: 'overcome', Past: 'overcame', Participle: 'overcome', Future: 'will overcome', Translation: 'superar', Irregular: true, Level: 'avanzado', Color: '#ed8936' }
    ];

    const DEMO_SENTENCES = [
        { Id: 1, VerbId: 4, VerbName: 'go', VerbLevel: 'comun', Sentence: 'We [GAP] to the park now.', CorrectWord: 'go', Translation: 'Vamos al parque ahora.' },
        { Id: 2, VerbId: 4, VerbName: 'go', VerbLevel: 'comun', Sentence: 'She [GAP] to Paris last summer.', CorrectWord: 'went', Translation: 'Ella fue a París el verano pasado.' },
        { Id: 3, VerbId: 4, VerbName: 'go', VerbLevel: 'comun', Sentence: 'I [GAP] home soon.', CorrectWord: 'will go', Translation: 'Iré a casa pronto.' },
        { Id: 4, VerbId: 8, VerbName: 'work', VerbLevel: 'comun', Sentence: 'He [GAP] on the cloud database project.', CorrectWord: 'worked', Translation: 'Él trabajó en el proyecto de base de datos en la nube.' },
        { Id: 5, VerbId: 10, VerbName: 'speak', VerbLevel: 'intermedio', Sentence: 'We [GAP] with the teacher yesterday.', CorrectWord: 'spoke', Translation: 'Hablamos con el profesor ayer.' },
        { Id: 6, VerbId: 11, VerbName: 'write', VerbLevel: 'intermedio', Sentence: 'She has [GAP] a complete essay.', CorrectWord: 'written', Translation: 'Ella ha escrito un ensayo completo.' }
    ];

    const DEMO_USERS = [];

    const DEMO_AUDIT_LOGS = [
        { Id: 103, Timestamp: new Date().toISOString(), UserName: 'Jesus (jesus@gmail.com)', Action: 'Added', TableName: 'VerbSentences', Details: 'Oración agregada para el verbo "go"' },
        { Id: 102, Timestamp: new Date(Date.now() - 3600000).toISOString(), UserName: 'Jesus (jesus@gmail.com)', Action: 'Modified', TableName: 'verb', Details: 'Verbo actualizado "speak" (hablar)' },
        { Id: 101, Timestamp: new Date(Date.now() - 7200000).toISOString(), UserName: 'Administrador (admin@verbmaster.com)', Action: 'INSERT', TableName: 'Users', Details: 'Nuevo usuario registrado: Usuario Prueba (user@verbmaster.com)' }
    ];

    const DEMO_NOTIFICATIONS = [
        {
            _id: 'demo-notif-1',
            usuarioId: 3,
            tipo: 'examen',
            titulo: 'Examen completado: Formas Verbales',
            mensaje: 'Obtuviste 9/10 (Aprobado). ¡Sigue practicando!',
            datos: { score: '9/10', status: 'Aprobado', examType: 'Formas Verbales' },
            leida: false,
            fechaCreacion: new Date(Date.now() - 25 * 60000).toISOString()
        },
        {
            _id: 'demo-notif-2',
            usuarioId: 3,
            tipo: 'racha',
            titulo: '¡Racha de aprendizaje activa!',
            mensaje: 'Mantienes 2 días consecutivos practicando en VerbMaster.',
            datos: { streakDays: 2 },
            leida: false,
            fechaCreacion: new Date(Date.now() - 2 * 3600000).toISOString()
        },
        {
            _id: 'demo-notif-3',
            usuarioId: 3,
            tipo: 'recordatorio',
            titulo: 'Recordatorio de práctica: Verbos Irregulares',
            mensaje: 'Repasa los verbos irregulares del nivel intermedio en modo Supervivencia.',
            datos: { level: 'intermedio' },
            leida: true,
            fechaCreacion: new Date(Date.now() - 86400000).toISOString()
        },
        {
            _id: 'demo-notif-4',
            usuarioId: 3,
            tipo: 'sistema',
            titulo: 'Bienvenido a VerbMaster',
            mensaje: 'Tu cuenta y tu progreso académico están sincronizados.',
            datos: {},
            leida: true,
            fechaCreacion: new Date(Date.now() - 2 * 86400000).toISOString()
        }
    ];

    function getStoredList(key, defaults) {
        try {
            const raw = localStorage.getItem(key);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return parsed;
                }
            }
        } catch { }
        const seeded = JSON.parse(JSON.stringify(defaults || []));
        try {
            localStorage.setItem(key, JSON.stringify(seeded));
        } catch { }
        return seeded;
    }

    function saveStoredList(key, items) {
        try { localStorage.setItem(key, JSON.stringify(items)); } catch { }
    }

    function appendDemoAudit(action, tableName, details, userLabel = 'Modo Demo (Local)') {
        const logs = getStoredList('verbmaster_demo_audit', DEMO_AUDIT_LOGS);
        const nextId = logs.reduce((m, x) => Math.max(m, Number(x.Id || x.id || 0)), 100) + 1;
        logs.unshift({
            Id: nextId,
            Timestamp: new Date().toISOString(),
            UserName: userLabel,
            Action: action,
            TableName: tableName,
            Details: details
        });
        saveStoredList('verbmaster_demo_audit', logs.slice(0, 60));
    }

    function sanitizeUserSession(user) {
        const copy = { ...user };
        delete copy.Password;
        delete copy.password;
        const tok = copy.Token || copy.token || '';
        if (COOKIE_AUTH_ENABLED) {
            if (tok && tok !== 'demo-jwt-token') {
                copy.AuthCookie = true;
                delete copy.Token;
                delete copy.token;
            } else if (!copy.AuthCookie && !tok) {
                copy.Token = 'demo-jwt-token';
            }
        } else if (!tok) {
            copy.Token = 'demo-jwt-token';
        }
        return copy;
    }

    function getSessionUser() {
        const userStr = localStorage.getItem('verbmaster_user');
        if (!userStr) return null;
        try { return JSON.parse(decodeURIComponent(atob(userStr))); }
        catch { try { return JSON.parse(userStr); } catch { return null; } }
    }

    function isRealSessionUser(user) {
        const u = user || getSessionUser();
        if (!u || (!u.Id && !u.id)) return false;
        const tok = u.Token || u.token || '';
        if (tok === 'demo-jwt-token') return false;
        if (tok) return true;
        return Boolean(COOKIE_AUTH_ENABLED && u.AuthCookie);
    }

    function buildAuthHeaders(extra = {}, user = null) {
        const headers = { ...extra };
        const u = user || getSessionUser();
        const tok = u ? (u.Token || u.token || '') : '';
        if (tok && tok !== 'demo-jwt-token') {
            headers['Authorization'] = `Bearer ${tok}`;
        }
        return headers;
    }

    async function trackLearningEvent(tipo, modulo = 'catalogo', detalles = {}) {
        const user = getSessionUser();
        if (!user) return;
        const uid = user.Id || user.id;
        const evt = {
            _id: `local-evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            usuarioId: uid,
            userName: user.Name || user.name || 'Estudiante',
            tipo,
            modulo,
            detalles,
            fechaCreacion: new Date().toISOString()
        };

        try {
            const key = `verbmaster_demo_events_${uid}`;
            const list = getStoredList(key, []);
            list.unshift(evt);
            saveStoredList(key, list.slice(0, 150));
        } catch { }

        if (shouldTryNotifBackend && isRealSessionUser(user)) {
            try {
                await fetch(`${NOSQL_BASE}/learning-events`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                    body: JSON.stringify({ tipo, modulo, detalles, userName: evt.userName })
                });
            } catch { }
        }
    }

    async function fetchDictionaryEntry(word) {
        const cleanWord = String(word || '').trim();
        if (!cleanWord) throw new Error('Ingresa una palabra válida.');

        if (shouldTryNotifBackend) {
            try {
                const res = await fetch(`${NOSQL_BASE}/dictionary/${encodeURIComponent(cleanWord)}`);
                if (res.ok) return await res.json();
                if (res.status === 404) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.message || `No se encontraron resultados para '${cleanWord}'.`);
                }
            } catch (err) {
                if (err && err.message && err.message.includes('No se encontraron resultados')) {
                    throw err;
                }
            }
        }

        if (shouldTryBackend) {
            try {
                const res = await fetch(`${SQL_BASE}/Dictionary/${encodeURIComponent(cleanWord)}`);
                if (res.ok) return await res.json();
                if (res.status === 404) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.message || `No se encontraron resultados para '${cleanWord}'.`);
                }
            } catch (err) {
                if (err && err.message && err.message.includes('No se encontraron resultados')) {
                    throw err;
                }
            }
        }

        const extRes = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`);
        if (!extRes.ok) {
            if (extRes.status === 404) {
                throw new Error(`No se encontraron resultados para la palabra '${cleanWord}'.`);
            }
            throw new Error('No se pudo consultar el diccionario en este momento.');
        }

        const json = await extRes.json();
        const firstEntry = Array.isArray(json) ? json[0] : null;
        if (!firstEntry) throw new Error(`No se encontraron resultados para '${cleanWord}'.`);

        let phonetic = firstEntry.phonetic || null;
        let audioUrl = null;
        if (Array.isArray(firstEntry.phonetics)) {
            for (const p of firstEntry.phonetics) {
                if (!phonetic && p && p.text) phonetic = p.text;
                if (p && p.audio && !audioUrl) audioUrl = p.audio;
            }
        }

        const meanings = Array.isArray(firstEntry.meanings)
            ? firstEntry.meanings.slice(0, 4).map(m => ({
                partOfSpeech: m.partOfSpeech || '',
                definitions: Array.isArray(m.definitions)
                    ? m.definitions.slice(0, 3).map(d => ({ definition: d.definition || '', example: d.example || '' }))
                    : [],
                synonyms: Array.isArray(m.synonyms) ? m.synonyms.slice(0, 5) : []
            }))
            : [];

        return { word: cleanWord, phonetic, audioUrl, meanings, source: 'external-api' };
    }

    async function requestAiExplain(payload) {
        const user = getSessionUser();
        if (!isRealSessionUser(user)) {
            throw new Error('Inicia sesión con tu cuenta real para consultar a Gemini IA.');
        }
        const res = await fetch(`${NOSQL_BASE}/ai/explain-quiz-error`, {
            method: 'POST',
            credentials: 'include',
            headers: buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
            body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.message || 'No se pudo obtener la explicación de IA.');
        }
        return data;
    }

    function computeLoginStreakTransition(currentStreak, lastLoginStreakUtc, referenceNow = new Date()) {
        const numericStreak = Math.max(0, Number(currentStreak || 0) || 0);
        const todayStr = referenceNow.toISOString().slice(0, 10);
        const yesterdayDate = new Date(Date.UTC(
            referenceNow.getUTCFullYear(),
            referenceNow.getUTCMonth(),
            referenceNow.getUTCDate() - 1
        ));
        const yesterdayStr = yesterdayDate.toISOString().slice(0, 10);

        const parsedLast = lastLoginStreakUtc ? new Date(lastLoginStreakUtc) : null;
        if (!parsedLast || Number.isNaN(parsedLast.getTime())) {
            return { streak: 1, didAdvanceDay: true, didReset: false };
        }

        const lastStr = parsedLast.toISOString().slice(0, 10);
        if (lastStr >= todayStr) {
            const stable = Math.max(1, numericStreak);
            return { streak: stable, didAdvanceDay: stable !== numericStreak, didReset: false };
        }
        if (lastStr === yesterdayStr) {
            return { streak: numericStreak + 1, didAdvanceDay: true, didReset: false };
        }
        return { streak: 1, didAdvanceDay: true, didReset: numericStreak > 0 };
    }

    function applyDemoLoginStreak(user) {
        if (!user || typeof user !== 'object') return user;
        const transition = computeLoginStreakTransition(
            user.Streak ?? user.streak ?? 0,
            user.LastLoginStreakUtc || user.lastLoginStreakUtc
        );
        const nowIso = new Date().toISOString();
        user.Streak = transition.streak;
        user.streak = transition.streak;
        user.LastLoginStreakUtc = nowIso;
        user.lastLoginStreakUtc = nowIso;
        user.LastActivity = nowIso;
        return user;
    }

    let __pendingStreakSync = null;
    async function syncSessionStreak(options = {}) {
        const user = getSessionUser();
        if (!user || (!user.Id && !user.id)) return null;

        const todayStr = new Date().toISOString().slice(0, 10);
        const lastDayStr = String(user.LastLoginStreakUtc || user.lastLoginStreakUtc || '').slice(0, 10);

        if (!isRealSessionUser(user)) {
            if (!options.force && lastDayStr === todayStr) return user;
            applyDemoLoginStreak(user);
            try {
                const clean = sanitizeUserSession(user);
                localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify(clean))));
                const demoUsers = getStoredList('verbmaster_demo_users', DEMO_USERS);
                const idx = demoUsers.findIndex(u => (u.Id || u.id) === (user.Id || user.id));
                if (idx !== -1) {
                    demoUsers[idx] = { ...demoUsers[idx], Streak: clean.Streak, LastLoginStreakUtc: clean.LastLoginStreakUtc, LastActivity: clean.LastActivity };
                    saveStoredList('verbmaster_demo_users', demoUsers);
                }
                return clean;
            } catch {
                return user;
            }
        }

        if (!shouldTryBackend) return user;
        if (!options.force && lastDayStr === todayStr) return user;
        if (__pendingStreakSync && !options.force) return __pendingStreakSync;

        __pendingStreakSync = (async () => {
            try {
                const res = await fetch(`${SQL_BASE}/Auth/me`, {
                    method: 'GET',
                    credentials: 'include',
                    headers: buildAuthHeaders({}, user)
                });
                if (!res.ok) return user;
                const fresh = await res.json().catch(() => null);
                if (!fresh || typeof fresh !== 'object' || Array.isArray(fresh) || (!fresh.Id && !fresh.id)) {
                    return user;
                }
                const resolvedStreak = Number(fresh.Streak ?? fresh.streak ?? user.Streak ?? user.streak ?? 0);
                const resolvedVerbs = Number(fresh.VerbsLearned ?? fresh.verbsLearned ?? user.VerbsLearned ?? user.verbsLearned ?? 0);
                const resolvedExams = Number(fresh.ExamsTaken ?? fresh.examsTaken ?? user.ExamsTaken ?? user.examsTaken ?? 0);
                const resolvedLastStreak = fresh.LastLoginStreakUtc ?? fresh.lastLoginStreakUtc ?? user.LastLoginStreakUtc ?? user.lastLoginStreakUtc ?? null;
                const resolvedLastActivity = fresh.LastActivity ?? fresh.lastActivity ?? user.LastActivity ?? user.lastActivity ?? null;
                const merged = sanitizeUserSession({
                    ...user,
                    ...fresh,
                    Id: fresh.Id ?? fresh.id ?? user.Id ?? user.id,
                    id: fresh.id ?? fresh.Id ?? user.id ?? user.Id,
                    Name: fresh.Name ?? fresh.name ?? user.Name ?? user.name,
                    name: fresh.name ?? fresh.Name ?? user.name ?? user.Name,
                    Email: fresh.Email ?? fresh.email ?? user.Email ?? user.email,
                    email: fresh.email ?? fresh.Email ?? user.email ?? user.Email,
                    Role: fresh.Role ?? fresh.role ?? user.Role ?? user.role,
                    role: fresh.role ?? fresh.Role ?? user.role ?? user.Role,
                    Streak: resolvedStreak,
                    streak: resolvedStreak,
                    VerbsLearned: resolvedVerbs,
                    verbsLearned: resolvedVerbs,
                    ExamsTaken: resolvedExams,
                    examsTaken: resolvedExams,
                    LastLoginStreakUtc: resolvedLastStreak,
                    lastLoginStreakUtc: resolvedLastStreak,
                    LastActivity: resolvedLastActivity,
                    lastActivity: resolvedLastActivity
                });
                localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify(merged))));
                return merged;
            } catch {
                return user;
            } finally {
                __pendingStreakSync = null;
            }
        })();

        return __pendingStreakSync;
    }

    window.VERBMASTER_API = {
        isLocalHost,
        COOKIE_AUTH_ENABLED,
        shouldTryBackend,
        shouldTryNotifBackend,
        SQL_BASE,
        NOSQL_NOTIF_BASE,
        NOSQL_BASE,
        DEMO_VERBS,
        DEMO_SENTENCES,
        DEMO_USERS,
        DEMO_AUDIT_LOGS,
        DEMO_NOTIFICATIONS,
        escapeHtml,
        sanitizeAvatarUrl,
        getStoredList,
        saveStoredList,
        appendDemoAudit,
        sanitizeUserSession,
        getSessionUser,
        isRealSessionUser,
        buildAuthHeaders,
        computeLoginStreakTransition,
        applyDemoLoginStreak,
        syncSessionStreak,
        trackLearningEvent,
        requestAiExplain,
        fetchDictionaryEntry
    };

    if (typeof document !== 'undefined') {
        document.addEventListener('DOMContentLoaded', () => {
            const path = (window.location && window.location.pathname) || '';
            if (!/\/(login|register)\.html$/i.test(path) && getSessionUser()) {
                syncSessionStreak().catch(() => { });
            }
        });
    }

    // PWA Service Worker + Native Micro-Transitions + Offline Indicator
    (function setupPwaAndTransitions() {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;
        const isPagesDir = /\/pages\//.test(window.location.pathname);
        const swUrl = isPagesDir ? '../sw.js' : './sw.js';
        const swScope = isPagesDir ? '../' : './';

        if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register(swUrl, { scope: swScope }).catch(() => { });
            });
        }

        function showOfflineToast(isOffline) {
            let toast = document.getElementById('vmOfflineToast');
            if (!isOffline) {
                if (toast) toast.remove();
                return;
            }
            if (!toast && document.body) {
                toast = document.createElement('div');
                toast.id = 'vmOfflineToast';
                toast.className = 'vm-offline-toast';
                toast.setAttribute('role', 'status');
                toast.innerHTML = '<i class="fa-solid fa-wifi-slash"></i> Modo sin conexión · Usando caché local';
                document.body.appendChild(toast);
            }
        }

        window.addEventListener('offline', () => showOfflineToast(true));
        window.addEventListener('online', () => showOfflineToast(false));
        if (navigator.onLine === false) {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => showOfflineToast(true));
            } else {
                showOfflineToast(true);
            }
        }

        // Friendly PWA Install Prompt (beforeinstallprompt on Chromium + tip on iOS Safari)
        (function setupInstallPrompt() {
            const DISMISS_KEY = 'verbmaster_install_dismissed_at';
            const DISMISS_MS = 7 * 24 * 60 * 60 * 1000;
            const isStandalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches
                || window.navigator.standalone === true;
            if (isStandalone) return;

            try {
                const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
                if (dismissedAt && (Date.now() - dismissedAt) < DISMISS_MS) return;
            } catch { }

            let deferredInstallEvent = null;

            const dismissBanner = () => {
                document.getElementById('vmInstallBanner')?.remove();
                try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { }
            };

            const renderBanner = (mode) => {
                if (!document.body || document.getElementById('vmInstallBanner')) return;
                const banner = document.createElement('div');
                banner.id = 'vmInstallBanner';
                banner.className = 'vm-install-banner';
                banner.setAttribute('role', 'dialog');
                banner.setAttribute('aria-label', 'Instalar aplicación VerbMaster');

                const subText = mode === 'ios'
                    ? 'Toca Compartir y luego "Añadir a inicio"'
                    : 'Acceso directo y modo sin conexión';

                banner.innerHTML = `
                    <div class="vm-install-icon"><i class="fa-solid fa-mobile-screen-button"></i></div>
                    <div class="vm-install-copy">
                        <div class="vm-install-title">Instalar VerbMaster</div>
                        <div class="vm-install-sub">${subText}</div>
                    </div>
                    <div class="vm-install-actions">
                        ${mode === 'prompt' ? '<button type="button" class="vm-install-btn" id="vmInstallActionBtn">Instalar</button>' : '<button type="button" class="vm-install-btn" id="vmInstallOkBtn">Entendido</button>'}
                        <button type="button" class="vm-install-close" id="vmInstallCloseBtn" aria-label="Cerrar">&times;</button>
                    </div>`;

                document.body.appendChild(banner);
                banner.querySelector('#vmInstallCloseBtn')?.addEventListener('click', dismissBanner);
                banner.querySelector('#vmInstallOkBtn')?.addEventListener('click', dismissBanner);
                banner.querySelector('#vmInstallActionBtn')?.addEventListener('click', async () => {
                    if (!deferredInstallEvent) { dismissBanner(); return; }
                    try {
                        deferredInstallEvent.prompt();
                        const choice = await deferredInstallEvent.userChoice;
                        if (choice && choice.outcome === 'accepted') {
                            banner.remove();
                        } else {
                            dismissBanner();
                        }
                    } catch {
                        dismissBanner();
                    }
                    deferredInstallEvent = null;
                });
            };

            window.addEventListener('beforeinstallprompt', (e) => {
                e.preventDefault();
                deferredInstallEvent = e;
                renderBanner('prompt');
            });

            window.addEventListener('appinstalled', () => {
                document.getElementById('vmInstallBanner')?.remove();
                deferredInstallEvent = null;
            });

            const ua = window.navigator.userAgent || '';
            const isIos = /iPad|iPhone|iPod/.test(ua) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
            const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
            if (isIos && isSafari) {
                const showIosTip = () => setTimeout(() => renderBanner('ios'), 2500);
                if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showIosTip);
                else showIosTip();
            }
        })();
    })();

    // Performance: preconnect API/media origins & prefetch internal HTML pages on hover/touch
    (function setupFastNavigation() {
        if (typeof document === 'undefined' || !document.head) return;

        [SQL_BASE, NOSQL_BASE, 'https://archive.org'].forEach((baseUrl) => {
            try {
                const resolved = baseUrl.startsWith('/') ? window.location.origin : baseUrl;
                const origin = new URL(resolved).origin;
                if (origin === window.location.origin) return;
                if (!document.querySelector(`link[rel="preconnect"][href="${origin}"]`)) {
                    const pc = document.createElement('link');
                    pc.rel = 'preconnect';
                    pc.href = origin;
                    pc.crossOrigin = 'anonymous';
                    document.head.appendChild(pc);
                }
            } catch { }
        });

        const prefetched = new Set();
        const prefetchHref = (anchor) => {
            if (!anchor || !anchor.href) return;
            try {
                const url = new URL(anchor.href, window.location.href);
                if (url.origin !== window.location.origin) return;
                if (url.pathname === window.location.pathname && !url.search) return;
                if (prefetched.has(url.href)) return;
                prefetched.add(url.href);
                const link = document.createElement('link');
                link.rel = 'prefetch';
                link.as = 'document';
                link.href = url.href;
                document.head.appendChild(link);
            } catch { }
        };

        document.addEventListener('pointerenter', (e) => {
            const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
            if (a) prefetchHref(a);
        }, { capture: true, passive: true });

        document.addEventListener('touchstart', (e) => {
            const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
            if (a) prefetchHref(a);
        }, { capture: true, passive: true });
    })();

    // Shared Header Notifications Controller for pages without mai.js (quizz.html, clips.html, etc.)
    (function setupSharedHeaderNotifications() {
        if (typeof document === 'undefined') return;

        function escapeText(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function initHeaderNotifications() {
            const wrap = document.getElementById('headerNotifWrap');
            if (!wrap) return;
            // Skip if mai.js already owns header notifications on index.html
            if (typeof window.toggleHeaderNotifDropdown === 'function' && window.__verbMasterMaiNotifs) return;

            const user = getSessionUser();
            const listEl = document.getElementById('headerNotifList');
            const markBtn = document.getElementById('markAllHeaderNotifsBtn');
            const footerEl = document.querySelector('#headerNotifDropdown .hnd-footer');
            const loginPath = /\/pages\//.test(window.location.pathname) ? 'login.html' : 'pages/login.html';

            if (!user) {
                wrap.style.display = 'none';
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
                if (listEl) {
                    listEl.innerHTML = `
                        <div class="vm-s-212 hnd-guest-empty">
                            <i class="vm-s-213 fa-regular fa-bell" aria-hidden="true"></i>
                            <p>Inicia sesión para ver tus notificaciones.</p>
                            <a href="${loginPath}" class="hnd-login-link">Iniciar sesión</a>
                        </div>`;
                }
                return;
            }

            wrap.style.display = 'inline-flex';
            const profileNotifHref = /\/pages\//.test(window.location.pathname) ? 'profile.html?tab=notifications' : 'pages/profile.html?tab=notifications';
            if (markBtn) {
                markBtn.hidden = false;
                markBtn.style.display = '';
                markBtn.textContent = 'Marcar leídas';
            }
            if (footerEl) {
                footerEl.hidden = false;
                footerEl.style.display = '';
                footerEl.innerHTML = `<a href="${profileNotifHref}">Ver todas en Mi Perfil →</a>`;
            }
            const uid = user.Id || user.id;
            let items = [];
            let notifState = 'idle'; // 'idle' | 'loading' | 'error' | 'ready'
            let notifErrorMsg = '';

            const normalize = (n) => ({
                id: n._id ?? n.Id ?? n.id,
                tipo: String(n.tipo ?? n.Type ?? n.type ?? 'sistema').toLowerCase(),
                titulo: n.titulo ?? n.Title ?? n.title ?? 'Aviso de VerbMaster',
                mensaje: n.mensaje ?? n.Message ?? n.message ?? '',
                leida: Boolean(n.leida ?? n.IsRead ?? n.isRead ?? false),
                fechaCreacion: n.fechaCreacion ?? n.CreatedAt ?? n.createdAt
            });

            const updateBadge = () => {
                const unread = items.filter((n) => !n.leida).length;
                const badge = document.getElementById('headerNotifBadge');
                if (badge) {
                    badge.textContent = unread > 9 ? '9+' : unread;
                    badge.style.display = unread > 0 ? 'flex' : 'none';
                }
            };

            const renderSkeletonRows = () => Array.from({ length: 3 }, () => `
                <div class="hnd-item hnd-skeleton-item" aria-hidden="true">
                    <div class="hnd-icon vm-skeleton"></div>
                    <div class="hnd-body">
                        <div class="vm-skeleton hnd-sk-title"></div>
                        <div class="vm-skeleton hnd-sk-msg"></div>
                    </div>
                </div>`).join('');

            const renderList = () => {
                if (!listEl) return;
                if (!listEl.dataset.notifBound) {
                    listEl.dataset.notifBound = '1';
                    listEl.addEventListener('click', (e) => {
                        const retryBtn = e.target.closest('.hnd-retry-btn');
                        if (retryBtn) {
                            e.stopPropagation();
                            fetchNotifs();
                            return;
                        }
                        const item = e.target.closest('[data-notif-id]');
                        if (item && typeof window.markHeaderNotificationRead === 'function') {
                            window.markHeaderNotificationRead(item.getAttribute('data-notif-id'));
                        }
                    });
                }
                if (notifState === 'loading') {
                    listEl.innerHTML = renderSkeletonRows();
                    return;
                }
                if (notifState === 'error' && !items.length) {
                    listEl.innerHTML = `
                        <div class="vm-s-212 hnd-error-state">
                            <i class="vm-s-213 fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                            <p>${escapeText(notifErrorMsg || 'No se pudieron cargar las notificaciones.')}</p>
                            <button type="button" class="hnd-retry-btn">
                                <i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Reintentar
                            </button>
                        </div>`;
                    return;
                }
                if (!items.length) {
                    listEl.innerHTML = `
                        <div class="vm-s-212">
                            <i class="vm-s-213 fa-regular fa-bell-slash" aria-hidden="true"></i>
                            No tienes notificaciones todavía.
                        </div>`;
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
                listEl.innerHTML = items.slice(0, 6).map((n) => {
                    const meta = iconMap[n.tipo] || iconMap.sistema;
                    const dateLabel = n.fechaCreacion
                        ? new Date(n.fechaCreacion).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })
                        : '';
                    return `
                        <div class="hnd-item ${n.leida ? '' : 'unread'}" data-notif-id="${escapeText(String(n.id))}">
                            <div class="hnd-icon ${meta.cls}"><i class="fa-solid ${meta.icon}"></i></div>
                            <div class="hnd-body">
                                <div class="hnd-title">
                                    ${!n.leida ? '<span class="notif-unread-dot"></span>' : ''}
                                    <span>${escapeText(n.titulo)}</span>
                                </div>
                                <div class="hnd-msg">${escapeText(n.mensaje)}</div>
                                ${dateLabel ? `<div class="hnd-time">${escapeText(dateLabel)}</div>` : ''}
                            </div>
                        </div>`;
                }).join('');
            };

            if (typeof window.setHeaderNotifications !== 'function') {
                window.setHeaderNotifications = (nextItems) => {
                    notifState = 'ready';
                    notifErrorMsg = '';
                    items = Array.isArray(nextItems) ? nextItems.map(normalize) : [];
                    updateBadge();
                    renderList();
                };
            }

            if (typeof window.toggleHeaderNotifDropdown !== 'function') {
                window.toggleHeaderNotifDropdown = (e) => {
                    if (e) e.stopPropagation();
                    const dd = document.getElementById('headerNotifDropdown');
                    const btn = document.getElementById('notifBtn');
                    if (!dd) return;
                    const isOpen = dd.style.display === 'block';
                    dd.style.display = isOpen ? 'none' : 'block';
                    if (btn) btn.setAttribute('aria-expanded', String(!isOpen));
                    if (!isOpen) renderList();
                };
            }

            if (typeof window.markHeaderNotificationRead !== 'function') {
                window.markHeaderNotificationRead = async (id) => {
                    const target = items.find((n) => String(n.id) === String(id));
                    if (!target || target.leida) return;
                    target.leida = true;
                    updateBadge();
                    renderList();
                    try {
                        const stored = getStoredList(`verbmaster_demo_notifs_${uid}`, DEMO_NOTIFICATIONS);
                        stored.forEach((item) => {
                            if (String(item._id ?? item.Id ?? item.id) === String(id)) item.leida = true;
                        });
                        saveStoredList(`verbmaster_demo_notifs_${uid}`, stored);
                    } catch { }
                    if (shouldTryNotifBackend && isRealSessionUser(user) && !String(id).startsWith('demo-')) {
                        fetch(`${NOSQL_NOTIF_BASE}/${encodeURIComponent(id)}/read`, {
                            method: 'PUT',
                            credentials: 'include',
                            headers: buildAuthHeaders({}, user)
                        }).catch(() => { });
                    }
                };
            }

            if (typeof window.markAllHeaderNotificationsRead !== 'function') {
                window.markAllHeaderNotificationsRead = async () => {
                    items.forEach((n) => { n.leida = true; });
                    updateBadge();
                    renderList();
                    try {
                        const stored = getStoredList(`verbmaster_demo_notifs_${uid}`, DEMO_NOTIFICATIONS);
                        stored.forEach((item) => { item.leida = true; });
                        saveStoredList(`verbmaster_demo_notifs_${uid}`, stored);
                    } catch { }
                    if (shouldTryNotifBackend && isRealSessionUser(user)) {
                        fetch(`${NOSQL_NOTIF_BASE}/user/${uid}/read-all`, {
                            method: 'PUT',
                            credentials: 'include',
                            headers: buildAuthHeaders({}, user)
                        }).catch(() => { });
                    }
                };
            }

            document.addEventListener('click', (e) => {
                const dd = document.getElementById('headerNotifDropdown');
                if (dd && !wrap.contains(e.target)) dd.style.display = 'none';
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    const dd = document.getElementById('headerNotifDropdown');
                    if (dd) dd.style.display = 'none';
                }
            });

            async function fetchNotifs() {
                if (uid && shouldTryNotifBackend && isRealSessionUser(user)) {
                    notifState = 'loading';
                    renderList();
                    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
                    const timer = ctrl ? setTimeout(() => ctrl.abort(), 9000) : null;
                    try {
                        const r = await fetch(`${NOSQL_NOTIF_BASE}/user/${uid}`, {
                            credentials: 'include',
                            headers: buildAuthHeaders({}, user),
                            signal: ctrl ? ctrl.signal : undefined
                        });
                        if (r.ok) {
                            const remote = await r.json();
                            if (Array.isArray(remote)) {
                                window.setHeaderNotifications(remote);
                                return;
                            }
                        }
                        if (shouldTryBackend) {
                            const r2 = await fetch(`${SQL_BASE}/Notifications/user/${uid}`, {
                                credentials: 'include',
                                headers: buildAuthHeaders({}, user),
                                signal: ctrl ? ctrl.signal : undefined
                            });
                            if (r2.ok) {
                                const remote2 = await r2.json();
                                if (Array.isArray(remote2)) {
                                    window.setHeaderNotifications(remote2);
                                    return;
                                }
                            }
                        }
                        throw new Error('No se pudieron cargar las notificaciones.');
                    } catch (err) {
                        notifState = 'error';
                        notifErrorMsg = err && err.name === 'AbortError'
                            ? 'El servidor de notificaciones tardó en responder.'
                            : 'No se pudieron cargar las notificaciones.';
                        renderList();
                    } finally {
                        if (timer) clearTimeout(timer);
                    }
                } else {
                    const cached = getStoredList(`verbmaster_demo_notifs_${uid}`, DEMO_NOTIFICATIONS);
                    window.setHeaderNotifications(cached);
                }
            }

            fetchNotifs();
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initHeaderNotifications);
        } else {
            initHeaderNotifications();
        }
    })();

    // Collapsible Mobile Drawer for Profile & Admin Sidebars (respecting role-visible menu items)
    (function setupMobileProfileSidebarDrawer() {
        if (typeof document === 'undefined') return;

        function initDrawer() {
            const sidebar = document.querySelector('.profile-sidebar');
            const summary = sidebar?.querySelector('.user-summary');
            const menu = sidebar?.querySelector('.sidebar-menu');
            if (!sidebar || !summary || !menu) return;
            if (document.getElementById('mobileProfileMenuToggle')) return;

            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.id = 'mobileProfileMenuToggle';
            toggleBtn.className = 'mobile-sidebar-toggle';
            toggleBtn.setAttribute('aria-expanded', 'false');
            toggleBtn.innerHTML = `
                <span class="mobile-sidebar-toggle-left">
                    <i class="fa-solid fa-bars"></i>
                    <span id="mobileSidebarCurrentLabel">Opciones del menú</span>
                </span>
                <span class="mobile-sidebar-toggle-right">
                    <span>Opciones</span>
                    <i class="fa-solid fa-chevron-down mobile-sidebar-chevron"></i>
                </span>`;

            summary.insertAdjacentElement('afterend', toggleBtn);

            function syncToggleFromActive() {
                const activeItem = menu.querySelector('.menu-item.active') || menu.querySelector('.menu-item');
                if (!activeItem) return;
                const iconEl = activeItem.querySelector('i');
                const labelEl = activeItem.querySelector('span:not(.notif-count-badge)');
                const toggleIcon = toggleBtn.querySelector('.mobile-sidebar-toggle-left > i');
                const toggleLabel = document.getElementById('mobileSidebarCurrentLabel');
                if (toggleIcon && iconEl) toggleIcon.className = iconEl.className;
                if (toggleLabel && labelEl) toggleLabel.textContent = labelEl.textContent.trim();
            }

            toggleBtn.addEventListener('click', () => {
                const isOpen = sidebar.classList.toggle('is-mobile-open');
                toggleBtn.setAttribute('aria-expanded', String(isOpen));
            });

            menu.addEventListener('click', (e) => {
                const item = e.target.closest('.menu-item');
                if (!item) return;
                setTimeout(() => {
                    syncToggleFromActive();
                    if (window.innerWidth <= 768) {
                        sidebar.classList.remove('is-mobile-open');
                        toggleBtn.setAttribute('aria-expanded', 'false');
                    }
                }, 0);
            });

            const observer = new MutationObserver(() => syncToggleFromActive());
            observer.observe(menu, { attributes: true, childList: true, subtree: true, attributeFilter: ['class', 'style'] });
            setTimeout(syncToggleFromActive, 80);
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initDrawer);
        } else {
            initDrawer();
        }
    })();

    // Native-style Mobile Swipe-Down-to-Close for Bottom Sheets, Modals & Popovers
    (function setupMobileSwipeToDismiss() {
        if (typeof document === 'undefined') return;

        function isInteractiveFormEl(el) {
            return Boolean(el && el.closest && el.closest('input, textarea, select, option'));
        }

        function hasScrolledInnerContainer(startTarget, sheetEl) {
            let cur = startTarget;
            while (cur && cur !== sheetEl) {
                if (cur.scrollHeight > cur.clientHeight + 2 && cur.scrollTop > 1) {
                    return true;
                }
                cur = cur.parentElement;
            }
            return sheetEl.scrollTop > 1;
        }

        function resolveSheetTarget(target) {
            if (!target || !target.closest) return null;

            const dictSheet = target.closest('.dict-modal-content');
            if (dictSheet) {
                const overlay = dictSheet.closest('.dict-modal-overlay');
                return {
                    sheet: dictSheet,
                    overlay,
                    handleEl: target.closest('.dict-modal-header'),
                    close: () => {
                        const btn = dictSheet.querySelector('.dict-close-btn');
                        if (btn) btn.click();
                        else if (overlay) overlay.style.display = 'none';
                    }
                };
            }

            const teacherBox = target.closest('#teacherModalBox');
            if (teacherBox) {
                const overlay = document.getElementById('teacherModalOverlay');
                return {
                    sheet: teacherBox,
                    overlay,
                    handleEl: null,
                    close: () => {
                        if (typeof window.closeTeacherModal === 'function') window.closeTeacherModal();
                        else if (overlay) overlay.style.display = 'none';
                    }
                };
            }

            const alertCard = target.closest('.cat-auth-alert-card');
            if (alertCard) {
                const overlay = document.getElementById('catAuthAlertOverlay');
                return {
                    sheet: alertCard,
                    overlay,
                    handleEl: alertCard.querySelector('.cat-auth-alert-badge'),
                    close: () => {
                        const cancelBtn = document.getElementById('catAuthCancelBtn');
                        if (cancelBtn) cancelBtn.click();
                        else if (overlay) overlay.style.display = 'none';
                    }
                };
            }

            const catPopover = target.closest('#catAiPopover');
            if (catPopover) {
                return {
                    sheet: catPopover,
                    overlay: null,
                    handleEl: target.closest('.cat-popover-header'),
                    close: () => {
                        const closeBtn = document.getElementById('catCloseBtn');
                        if (closeBtn) closeBtn.click();
                        else catPopover.style.display = 'none';
                    }
                };
            }

            return null;
        }

        let activeDrag = null;

        document.addEventListener('touchstart', (e) => {
            if (window.innerWidth > 768) return;
            if (!e.touches || e.touches.length !== 1) return;

            const resolved = resolveSheetTarget(e.target);
            if (!resolved || !resolved.sheet) return;

            const touch = e.touches[0];
            const rect = resolved.sheet.getBoundingClientRect();
            const offsetTop = touch.clientY - rect.top;
            const inTopHandleZone = Boolean(resolved.handleEl) || offsetTop <= 64;

            if (!inTopHandleZone && isInteractiveFormEl(e.target)) return;
            if (!inTopHandleZone && hasScrolledInnerContainer(e.target, resolved.sheet)) return;

            activeDrag = {
                ...resolved,
                startX: touch.clientX,
                startY: touch.clientY,
                startTime: Date.now(),
                dy: 0,
                dragging: false,
                aborted: false
            };
        }, { passive: true });

        document.addEventListener('touchmove', (e) => {
            if (!activeDrag || activeDrag.aborted || !e.touches || e.touches.length !== 1) return;
            const touch = e.touches[0];
            const dx = touch.clientX - activeDrag.startX;
            const dy = touch.clientY - activeDrag.startY;

            if (!activeDrag.dragging) {
                if (dy < 8) {
                    if (dy < -10 || Math.abs(dx) > 16) activeDrag.aborted = true;
                    return;
                }
                if (Math.abs(dx) > dy * 0.9) {
                    activeDrag.aborted = true;
                    return;
                }
                activeDrag.dragging = true;
                activeDrag.sheet.style.transition = 'none';
                if (activeDrag.overlay) activeDrag.overlay.style.transition = 'none';
            }

            if (activeDrag.dragging) {
                e.preventDefault();
                activeDrag.dy = Math.max(0, dy);
                activeDrag.sheet.style.transform = `translateY(${activeDrag.dy}px)`;
                if (activeDrag.overlay) {
                    activeDrag.overlay.style.opacity = String(Math.max(0.15, 1 - activeDrag.dy / 340));
                }
            }
        }, { passive: false });

        function finishDrag() {
            if (!activeDrag) return;
            const drag = activeDrag;
            activeDrag = null;
            if (!drag.dragging) return;

            const elapsed = Math.max(16, Date.now() - drag.startTime);
            const velocity = drag.dy / elapsed;
            const shouldClose = drag.dy >= 85 || (drag.dy >= 34 && velocity >= 0.42);

            if (shouldClose) {
                drag.sheet.style.transition = 'transform 0.18s cubic-bezier(0.32, 0.72, 0, 1)';
                drag.sheet.style.transform = 'translateY(105%)';
                if (drag.overlay) {
                    drag.overlay.style.transition = 'opacity 0.18s ease';
                    drag.overlay.style.opacity = '0';
                }
                setTimeout(() => {
                    try { drag.close(); } catch { }
                }, 165);
                setTimeout(() => {
                    drag.sheet.style.transform = '';
                    drag.sheet.style.transition = '';
                    if (drag.overlay) {
                        drag.overlay.style.opacity = '';
                        drag.overlay.style.transition = '';
                    }
                }, 520);
            } else {
                drag.sheet.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
                drag.sheet.style.transform = 'translateY(0)';
                if (drag.overlay) {
                    drag.overlay.style.transition = 'opacity 0.2s ease';
                    drag.overlay.style.opacity = '1';
                }
                setTimeout(() => {
                    drag.sheet.style.transform = '';
                    drag.sheet.style.transition = '';
                    if (drag.overlay) {
                        drag.overlay.style.opacity = '';
                        drag.overlay.style.transition = '';
                    }
                }, 230);
            }
        }

        document.addEventListener('touchend', finishDrag, { passive: true });
        document.addEventListener('touchcancel', finishDrag, { passive: true });
    })();
})();
