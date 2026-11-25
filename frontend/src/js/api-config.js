(function () {
    const isLocalHost =
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname === 'localhost' ||
        window.location.protocol === 'file:';

    const PROD_SQL_BASE = 'https://verbmaster-api-production.up.railway.app/api';
    const PROD_NOTIF_BASE = 'https://verbmaster-notifications-production.up.railway.app/api/notifications';

    const customSqlBase = (localStorage.getItem('verbmaster_api_url') || '').trim().replace(/\/+$/, '');
    const customNotifBase = (localStorage.getItem('verbmaster_notif_url') || '').trim().replace(/\/+$/, '');

    const SQL_BASE = customSqlBase || (isLocalHost ? 'http://127.0.0.1:5000/api' : PROD_SQL_BASE);
    const NOSQL_NOTIF_BASE = customNotifBase || (isLocalHost ? 'http://127.0.0.1:4000/api/notifications' : PROD_NOTIF_BASE);
    const NOSQL_BASE = NOSQL_NOTIF_BASE.replace(/\/notifications\/?$/, '');
    const shouldTryBackend = true;
    const shouldTryNotifBackend = true;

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

    const DEMO_USERS = [
        { Id: 1, Name: 'Administrador', Email: 'admin@verbmaster.com', Password: 'admin123', Role: 'Admin', SchoolRole: 'Teacher', VerbsLearned: 6, Streak: 3, ExamsTaken: 4, DarkMode: false },
        { Id: 2, Name: 'Usuario Prueba', Email: 'user@verbmaster.com', Password: 'user123', Role: 'User', SchoolRole: 'Student', VerbsLearned: 2, Streak: 1, ExamsTaken: 2, DarkMode: false },
        { Id: 3, Name: 'Jesus', Email: 'jesus@gmail.com', Password: '123', Role: 'Admin', SchoolRole: 'Teacher', VerbsLearned: 8, Streak: 2, ExamsTaken: 7, DarkMode: false },
        { Id: 4, Name: 'Jesus VerbMaster', Email: 'jesus@verbmaster.com', Password: '123', Role: 'Admin', SchoolRole: 'Teacher', VerbsLearned: 8, Streak: 2, ExamsTaken: 7, DarkMode: false }
    ];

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
                    if (key === 'verbmaster_demo_users' && localStorage.getItem('verbmaster_demo_users_v3') !== '1') {
                        const seedMap = {
                            'admin@verbmaster.com': 'admin123',
                            'user@verbmaster.com': 'user123',
                            'jesus@gmail.com': '123',
                            'jesus@verbmaster.com': '123'
                        };
                        parsed.forEach(u => {
                            const email = (u.Email || u.email || '').toLowerCase();
                            if (seedMap[email]) u.Password = seedMap[email];
                        });
                        (defaults || []).forEach(d => {
                            const exists = parsed.some(u => (u.Email || u.email || '').toLowerCase() === d.Email.toLowerCase());
                            if (!exists) parsed.push(JSON.parse(JSON.stringify(d)));
                        });
                        localStorage.setItem(key, JSON.stringify(parsed));
                        localStorage.setItem('verbmaster_demo_users_v3', '1');
                    }
                    return parsed;
                }
            }
        } catch { }
        const seeded = JSON.parse(JSON.stringify(defaults || []));
        try {
            localStorage.setItem(key, JSON.stringify(seeded));
            if (key === 'verbmaster_demo_users') localStorage.setItem('verbmaster_demo_users_v3', '1');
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
        if (!copy.Token && !copy.token) {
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

    async function trackLearningEvent(tipo, modulo = 'catalogo', detalles = {}) {
        const user = getSessionUser();
        if (!user) return;
        const uid = user.Id || user.id;
        const token = user.Token || user.token || '';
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

        if (shouldTryNotifBackend && token && token !== 'demo-jwt-token') {
            try {
                await fetch(`${NOSQL_BASE}/learning-events`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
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
            throw new Error('No se pudo consultar la API de Dictionary.');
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
        const token = user ? (user.Token || user.token || '') : '';
        if (!token || token === 'demo-jwt-token') {
            throw new Error('Inicia sesión con tu cuenta real para consultar a Gemini IA.');
        }
        const res = await fetch(`${NOSQL_BASE}/ai/explain-quiz-error`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.message || 'No se pudo obtener la explicación de IA.');
        }
        return data;
    }

    window.VERBMASTER_API = {
        isLocalHost,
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
        getStoredList,
        saveStoredList,
        appendDemoAudit,
        sanitizeUserSession,
        trackLearningEvent,
        requestAiExplain,
        fetchDictionaryEntry
    };
})();
