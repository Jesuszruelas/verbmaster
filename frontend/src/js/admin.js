const API_BASE = (window.VERBMASTER_API && window.VERBMASTER_API.SQL_BASE) || 'http://127.0.0.1:5000/api';

function getLocalActorLabel() {
    const u = getAdminUser();
    if (!u) return 'Administrador';
    return `${u.Name || u.name || 'Admin'} (${u.Email || u.email || 'admin@verbmaster.com'})`;
}

function isOfflineOrNetworkError(err) {
    return err instanceof TypeError || /failed to fetch|networkerror/i.test((err && err.message) || '');
}

function canCallAdminApi() {
    return !window.VERBMASTER_API || window.VERBMASTER_API.shouldTryBackend;
}

let adminVerbs = [];
let adminSentences = [];
let adminUsers = [];
let adminAuditLogs = [];

function getAdminUser() {
    const userStr = localStorage.getItem('verbmaster_user');
    if (!userStr) return null;
    try { return JSON.parse(decodeURIComponent(atob(userStr))); }
    catch (e) { try { return JSON.parse(userStr); } catch (err) { return null; } }
}

function escapeHtml(text) {
    if (text == null) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getAuthHeaders() {
    const user = getAdminUser();
    const cfg = window.VERBMASTER_API;
    if (cfg && typeof cfg.buildAuthHeaders === 'function') {
        return cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user);
    }
    const token = user ? (user.Token || user.token || '') : '';
    const headers = { 'Content-Type': 'application/json' };
    if (token && token !== 'demo-jwt-token') headers['Authorization'] = `Bearer ${token}`;
    return headers;
}

function initAdminDomBindings() {
    if (document.body.dataset.adminBindingsReady) return;
    document.body.dataset.adminBindingsReady = '1';

    document.querySelectorAll('.sidebar-menu .menu-item[data-tab]').forEach((item) => {
        item.addEventListener('click', () => window.switchAdminTab(item.getAttribute('data-tab')));
    });
    document.getElementById('adminProfileNavItem')?.addEventListener('click', () => {
        window.location.href = 'profile.html';
    });
    document.getElementById('adminLogoutBtn')?.addEventListener('click', () => window.adminLogout());

    document.getElementById('verbSearchInput')?.addEventListener('input', () => window.renderAdminVerbs());
    document.getElementById('verbTypeFilter')?.addEventListener('change', () => window.renderAdminVerbs());
    document.getElementById('verbLevelFilter')?.addEventListener('change', () => window.renderAdminVerbs());
    document.getElementById('btnNewVerb')?.addEventListener('click', () => window.openVerbModal());

    document.getElementById('sentenceSearchInput')?.addEventListener('input', () => window.renderAdminSentences());
    document.getElementById('sentenceVerbFilter')?.addEventListener('change', () => window.renderAdminSentences());
    document.getElementById('btnNewSentence')?.addEventListener('click', () => window.openSentenceModal());

    document.getElementById('userSearchInput')?.addEventListener('input', () => window.renderAdminUsers());
    document.getElementById('userRoleFilter')?.addEventListener('change', () => window.renderAdminUsers());
    document.getElementById('btnNewUser')?.addEventListener('click', () => window.openUserModal());

    document.getElementById('auditSearchInput')?.addEventListener('input', () => window.renderAuditLogs());
    document.getElementById('auditTableFilter')?.addEventListener('change', () => window.renderAuditLogs());
    document.getElementById('auditActionFilter')?.addEventListener('change', () => window.renderAuditLogs());
    document.getElementById('btnRefreshAudit')?.addEventListener('click', () => window.loadAuditLogs());
    document.getElementById('btnRefreshNosql')?.addEventListener('click', () => window.loadAdminNoSqlAnalytics());

    document.getElementById('ticketSearchInput')?.addEventListener('input', () => window.renderAdminTickets());
    document.getElementById('ticketStatusFilter')?.addEventListener('change', () => window.renderAdminTickets());
    document.getElementById('ticketCategoryFilter')?.addEventListener('change', () => window.renderAdminTickets());
    document.getElementById('btnRefreshTickets')?.addEventListener('click', () => window.loadAdminTickets());

    document.getElementById('verbCrudModal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) window.closeVerbModal();
    });
    document.querySelectorAll('[data-close-verb-modal]').forEach((btn) => {
        btn.addEventListener('click', () => window.closeVerbModal());
    });
    document.getElementById('verbCrudForm')?.addEventListener('submit', (e) => window.submitVerbForm(e));

    document.getElementById('sentenceCrudModal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) window.closeSentenceModal();
    });
    document.querySelectorAll('[data-close-sentence-modal]').forEach((btn) => {
        btn.addEventListener('click', () => window.closeSentenceModal());
    });
    document.getElementById('btnAiSuggestSentence')?.addEventListener('click', () => window.suggestSentenceWithAi());
    document.getElementById('sentenceCrudForm')?.addEventListener('submit', (e) => window.submitSentenceForm(e));

    document.getElementById('userCrudModal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) window.closeUserModal();
    });
    document.querySelectorAll('[data-close-user-modal]').forEach((btn) => {
        btn.addEventListener('click', () => window.closeUserModal());
    });
    document.getElementById('userCrudForm')?.addEventListener('submit', (e) => window.submitUserForm(e));

    document.getElementById('ticketReplyModal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) window.closeTicketModal();
    });
    document.querySelectorAll('[data-close-ticket-modal]').forEach((btn) => {
        btn.addEventListener('click', () => window.closeTicketModal());
    });
    document.getElementById('ticketReplyForm')?.addEventListener('submit', (e) => window.submitTicketReply(e));

    document.querySelector('.admin-main')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-admin-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-admin-action');
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name') || '';
        if (action === 'edit-verb') window.openVerbModal(Number(id));
        else if (action === 'delete-verb') window.deleteVerb(Number(id), name);
        else if (action === 'edit-sentence') window.openSentenceModal(Number(id));
        else if (action === 'delete-sentence') window.deleteSentence(Number(id));
        else if (action === 'edit-user') window.openUserModal(Number(id));
        else if (action === 'delete-user') window.deleteUser(Number(id), name);
        else if (action === 'open-ticket') window.openTicketModal(id);
        else if (action === 'delete-ticket') window.deleteAdminTicket(id);
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    initAdminDarkMode();
    initAdminDomBindings();
    const user = getAdminUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    const role = user.Role || user.role || 'User';
    if (role !== 'Admin') {
        alert('Acceso denegado: esta sección es exclusiva para administradores.');
        window.location.href = 'profile.html';
        return;
    }

    const name = user.Name || user.name || 'Administrador';
    const profileLinkEl = document.getElementById('adminProfileLink');
    if (profileLinkEl) {
        profileLinkEl.title = name;
        profileLinkEl.setAttribute('aria-label', name);
    }
    const avatarContainer = document.getElementById('adminAvatarContainer');
    if (avatarContainer) {
        const safeAvatarFn = window.VERBMASTER_API && window.VERBMASTER_API.sanitizeAvatarUrl;
        const avatarImg = safeAvatarFn ? safeAvatarFn(user.ProfilePicture || user.profilePicture) : '';
        avatarContainer.innerHTML = '';
        if (avatarImg) {
            const imgEl = document.createElement('img');
            imgEl.src = avatarImg;
            imgEl.alt = 'Avatar';
            imgEl.style.cssText = 'width: calc(100% - 6px); height: calc(100% - 6px); border-radius: 50%; object-fit: cover; display: block;';
            avatarContainer.appendChild(imgEl);
        } else {
            const iconEl = document.createElement('i');
            iconEl.className = 'fa-solid fa-user-circle';
            iconEl.style.cssText = 'color: white; font-size: 18px;';
            avatarContainer.appendChild(iconEl);
        }
    }
    const sidebarNameEl = document.getElementById('adminSidebarName');
    if (sidebarNameEl) sidebarNameEl.textContent = name;

    initAdminDarkMode();

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam && ['verbs', 'sentences', 'users', 'audit', 'nosql', 'tickets'].includes(tabParam)) {
        switchAdminTab(tabParam);
    }

    await Promise.all([
        loadAdminVerbs(),
        loadAdminSentences(),
        loadAdminUsers(),
        loadAuditLogs(),
        loadAdminNoSqlAnalytics(),
        loadAdminTickets()
    ]);
});

function initAdminDarkMode() {
    const toggleBtn = document.getElementById('darkModeToggle');
    const applyTheme = (isDark) => {
        document.body.classList.toggle('dark-mode', isDark);
        if (toggleBtn) {
            const icon = toggleBtn.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-sun', isDark);
                icon.classList.toggle('fa-moon', !isDark);
            }
        }
    };
    applyTheme(localStorage.getItem('darkMode') === 'true');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const next = !document.body.classList.contains('dark-mode');
            localStorage.setItem('darkMode', next);
            applyTheme(next);
        });
    }
}

window.switchAdminTab = function (tabId) {
    document.querySelectorAll('.sidebar-menu .menu-item[data-tab]').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.tab-content').forEach(sec => {
        sec.classList.toggle('active', sec.id === `tab-${tabId}`);
    });
    if (tabId === 'nosql' && typeof loadAdminNoSqlAnalytics === 'function') loadAdminNoSqlAnalytics();
    if (tabId === 'tickets' && typeof loadAdminTickets === 'function') loadAdminTickets();
};

window.adminLogout = function () {
    if (window.auth && typeof window.auth.logout === 'function') {
        window.auth.logout();
        return;
    }
    localStorage.removeItem('verbmaster_user');
    window.location.href = 'login.html';
};

// =========================================================
// TAB 1: VERBS CRUD (Catalogo 1)
// =========================================================
async function loadAdminVerbs() {
    const cfg = window.VERBMASTER_API;
    if (canCallAdminApi()) {
        try {
            const res = await fetch(`${API_BASE}/Verbs`, { headers: getAuthHeaders() });
            if (!res.ok) throw new Error('Error al cargar verbos');
            adminVerbs = await res.json();
            updateVerbKpis();
            populateSentenceVerbSelects();
            renderAdminVerbs();
            return;
        } catch (err) {
            console.warn('Fallback demo verbs in admin:', err);
        }
    }
    adminVerbs = cfg ? cfg.getStoredList('verbmaster_demo_verbs', cfg.DEMO_VERBS) : [];
    updateVerbKpis();
    populateSentenceVerbSelects();
    renderAdminVerbs();
}

function updateVerbKpis() {
    const total = adminVerbs.length;
    const irregular = adminVerbs.filter(v => v.Irregular ?? v.irregular).length;
    document.getElementById('kpiTotalVerbs').textContent = total;
    document.getElementById('kpiRegularVerbs').textContent = total - irregular;
    document.getElementById('kpiIrregularVerbs').textContent = irregular;
}

window.renderAdminVerbs = function () {
    const tbody = document.getElementById('adminVerbsTableBody');
    const search = (document.getElementById('verbSearchInput').value || '').trim().toLowerCase();
    const typeFilter = document.getElementById('verbTypeFilter').value;
    const levelFilter = document.getElementById('verbLevelFilter').value;

    const filtered = adminVerbs.filter(v => {
        const name = (v.NameVerb ?? v.nameVerb ?? '').toLowerCase();
        const past = (v.Past ?? v.past ?? '').toLowerCase();
        const trans = (v.Translation ?? v.translation ?? '').toLowerCase();
        const irregular = Boolean(v.Irregular ?? v.irregular);
        const level = (v.Level ?? v.level ?? '').toLowerCase();

        const matchSearch = !search || name.includes(search) || past.includes(search) || trans.includes(search);
        const matchType = typeFilter === 'all' || (typeFilter === 'irregular' ? irregular : !irregular);
        const matchLevel = levelFilter === 'all' || level === levelFilter;

        return matchSearch && matchType && matchLevel;
    });

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:30px;color:#718096;">No se encontraron verbos con ese filtro.</td></tr>`;
        return;
    }

    const displayList = filtered.slice(0, 60);
    tbody.innerHTML = displayList.map(v => {
        const id = v.IdVerb ?? v.idVerb;
        const name = v.NameVerb ?? v.nameVerb;
        const present = v.Present ?? v.present;
        const past = v.Past ?? v.past;
        const participle = v.Participle ?? v.participle;
        const trans = v.Translation ?? v.translation;
        const irregular = Boolean(v.Irregular ?? v.irregular);
        const level = (v.Level ?? v.level ?? 'comun').toLowerCase();
        const levelLabel = level === 'comun' ? 'Común' : level === 'intermedio' ? 'Intermedio' : 'Avanzado';

        return `
            <tr>
                <td><strong>#${id}</strong></td>
                <td style="font-weight:700;">${escapeHtml(name)}</td>
                <td>${escapeHtml(present)}</td>
                <td>${escapeHtml(past)}</td>
                <td>${escapeHtml(participle)}</td>
                <td>${escapeHtml(trans)}</td>
                <td><span class="badge-pill ${irregular ? 'badge-irregular' : 'badge-regular'}">${irregular ? 'Irregular' : 'Regular'}</span></td>
                <td><span class="badge-pill badge-user">${escapeHtml(levelLabel)}</span></td>
                <td style="text-align:center; white-space:nowrap;">
                    <button type="button" class="btn-icon-action btn-icon-edit" title="Editar" data-admin-action="edit-verb" data-id="${id}"><i class="fa-solid fa-pen"></i></button>
                    <button type="button" class="btn-icon-action btn-icon-delete" title="Eliminar" data-admin-action="delete-verb" data-id="${id}" data-name="${escapeHtml(name)}"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
};

window.openVerbModal = function (id = null) {
    const modal = document.getElementById('verbCrudModal');
    const title = document.getElementById('verbModalTitle');
    document.getElementById('verbEditId').value = id || '';

    if (id) {
        const v = adminVerbs.find(x => (x.IdVerb ?? x.idVerb) === id);
        if (!v) return;
        title.textContent = `Editar Verbo: ${v.NameVerb ?? v.nameVerb}`;
        document.getElementById('vName').value = v.NameVerb ?? v.nameVerb ?? '';
        document.getElementById('vTranslation').value = v.Translation ?? v.translation ?? '';
        document.getElementById('vPresent').value = v.Present ?? v.present ?? '';
        document.getElementById('vPast').value = v.Past ?? v.past ?? '';
        document.getElementById('vParticiple').value = v.Participle ?? v.participle ?? '';
        document.getElementById('vFuture').value = v.Future ?? v.future ?? '';
        document.getElementById('vIrregular').value = (v.Irregular ?? v.irregular) ? 'true' : 'false';
        document.getElementById('vLevel').value = (v.Level ?? v.level ?? 'comun').toLowerCase();
    } else {
        title.textContent = 'Nuevo Verbo';
        document.getElementById('verbCrudForm').reset();
    }

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);
};

window.closeVerbModal = function () {
    const modal = document.getElementById('verbCrudModal');
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 250);
};

window.submitVerbForm = async function (e) {
    e.preventDefault();
    const id = document.getElementById('verbEditId').value;
    const present = document.getElementById('vPresent').value.trim();
    const futureVal = document.getElementById('vFuture').value.trim();

    const payload = {
        NameVerb: document.getElementById('vName').value.trim(),
        Translation: document.getElementById('vTranslation').value.trim(),
        Present: present,
        Past: document.getElementById('vPast').value.trim(),
        Participle: document.getElementById('vParticiple').value.trim(),
        Future: futureVal || `will ${present}`,
        Irregular: document.getElementById('vIrregular').value === 'true',
        Level: document.getElementById('vLevel').value
    };

    const cfg = window.VERBMASTER_API;
    const saveDemoVerb = () => {
        const list = cfg.getStoredList('verbmaster_demo_verbs', cfg.DEMO_VERBS);
        const color = payload.Level === 'avanzado' ? '#ed8936' : payload.Level === 'intermedio' ? '#48bb78' : '#4299e1';
        if (id) {
            const idx = list.findIndex(v => String(v.IdVerb ?? v.idVerb) === String(id));
            if (idx >= 0) list[idx] = { ...list[idx], ...payload, Color: color };
            cfg.appendDemoAudit('Modified', 'verb', `Verbo actualizado "${payload.NameVerb}" (${payload.Translation})`, getLocalActorLabel());
        } else {
            const nextId = list.reduce((m, v) => Math.max(m, Number(v.IdVerb ?? v.idVerb ?? 0)), 0) + 1;
            list.push({ IdVerb: nextId, ...payload, Color: color });
            cfg.appendDemoAudit('Added', 'verb', `Verbo creado "${payload.NameVerb}" (${payload.Translation})`, getLocalActorLabel());
        }
        cfg.saveStoredList('verbmaster_demo_verbs', list);
    };

    try {
        if (canCallAdminApi()) {
            const url = id ? `${API_BASE}/Verbs/${id}` : `${API_BASE}/Verbs`;
            const method = id ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.message || 'No se pudo guardar el verbo');
            }
        } else {
            saveDemoVerb();
        }
        closeVerbModal();
        await Promise.all([loadAdminVerbs(), loadAuditLogs()]);
    } catch (err) {
        if (isOfflineOrNetworkError(err) && cfg) {
            saveDemoVerb();
            closeVerbModal();
            await Promise.all([loadAdminVerbs(), loadAuditLogs()]);
            return;
        }
        alert(err.message);
    }
};

window.deleteVerb = async function (id, name) {
    if (!confirm(`¿Seguro que deseas eliminar el verbo "${name}"?`)) return;
    const cfg = window.VERBMASTER_API;
    const deleteDemoVerb = () => {
        const sentences = cfg.getStoredList('verbmaster_demo_sentences', cfg.DEMO_SENTENCES);
        if (sentences.some(s => String(s.VerbId ?? s.verbId) === String(id))) {
            throw new Error('No se puede eliminar un verbo que tiene oraciones asociadas.');
        }
        const list = cfg.getStoredList('verbmaster_demo_verbs', cfg.DEMO_VERBS).filter(v => String(v.IdVerb ?? v.idVerb) !== String(id));
        cfg.saveStoredList('verbmaster_demo_verbs', list);
        cfg.appendDemoAudit('Deleted', 'verb', `Verbo eliminado "${name}"`, getLocalActorLabel());
    };
    try {
        if (canCallAdminApi()) {
            const res = await fetch(`${API_BASE}/Verbs/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.message || 'No se pudo eliminar el verbo');
            }
        } else {
            deleteDemoVerb();
        }
        await Promise.all([loadAdminVerbs(), loadAdminSentences(), loadAuditLogs()]);
    } catch (err) {
        if (isOfflineOrNetworkError(err) && cfg) {
            try {
                deleteDemoVerb();
                await Promise.all([loadAdminVerbs(), loadAdminSentences(), loadAuditLogs()]);
            } catch (demoErr) { alert(demoErr.message); }
            return;
        }
        alert(err.message);
    }
};

// =========================================================
// TAB 2: SENTENCES CRUD (Catalogo 2 - VerbSentences)
// =========================================================
function populateSentenceVerbSelects() {
    const filterSel = document.getElementById('sentenceVerbFilter');
    const modalSel = document.getElementById('sVerbId');
    if (!adminVerbs.length) return;

    const sorted = [...adminVerbs].sort((a, b) =>
        (a.NameVerb ?? a.nameVerb ?? '').localeCompare(b.NameVerb ?? b.nameVerb ?? '')
    );

    if (filterSel) {
        const prev = filterSel.value;
        filterSel.innerHTML = `<option value="all">Todos los verbos</option>` +
            sorted.map(v => {
                const id = v.IdVerb ?? v.idVerb;
                const name = v.NameVerb ?? v.nameVerb;
                return `<option value="${id}">${escapeHtml(name)} (#${id})</option>`;
            }).join('');
        if (prev) filterSel.value = prev;
    }

    if (modalSel) {
        modalSel.innerHTML = sorted.map(v => {
            const id = v.IdVerb ?? v.idVerb;
            const name = v.NameVerb ?? v.nameVerb;
            const trans = v.Translation ?? v.translation ?? '';
            return `<option value="${id}">${escapeHtml(name)} — ${escapeHtml(trans)}</option>`;
        }).join('');
    }
}

async function loadAdminSentences() {
    const cfg = window.VERBMASTER_API;
    if (canCallAdminApi()) {
        try {
            const res = await fetch(`${API_BASE}/Sentences`, { headers: getAuthHeaders() });
            if (!res.ok) throw new Error('Error al cargar oraciones');
            adminSentences = await res.json();
            updateSentenceKpis();
            renderAdminSentences();
            return;
        } catch (err) {
            console.warn('Fallback demo sentences in admin:', err);
        }
    }
    adminSentences = cfg ? cfg.getStoredList('verbmaster_demo_sentences', cfg.DEMO_SENTENCES) : [];
    updateSentenceKpis();
    renderAdminSentences();
}

function updateSentenceKpis() {
    const total = adminSentences.length;
    const coveredVerbs = new Set(adminSentences.map(s => s.VerbId ?? s.verbId)).size;
    const withGap = adminSentences.filter(s => (s.Sentence ?? s.sentence ?? '').includes('[GAP]')).length;

    const tEl = document.getElementById('kpiTotalSentences');
    const cEl = document.getElementById('kpiCoveredVerbs');
    const gEl = document.getElementById('kpiSentenceGaps');
    if (tEl) tEl.textContent = total;
    if (cEl) cEl.textContent = coveredVerbs;
    if (gEl) gEl.textContent = withGap;
}

window.renderAdminSentences = function () {
    const tbody = document.getElementById('adminSentencesTableBody');
    if (!tbody) return;

    const search = (document.getElementById('sentenceSearchInput')?.value || '').trim().toLowerCase();
    const verbFilter = document.getElementById('sentenceVerbFilter')?.value || 'all';

    const filtered = adminSentences.filter(s => {
        const verbId = String(s.VerbId ?? s.verbId ?? '');
        const verbName = (s.VerbName ?? s.verbName ?? '').toLowerCase();
        const sentence = (s.Sentence ?? s.sentence ?? '').toLowerCase();
        const word = (s.CorrectWord ?? s.correctWord ?? '').toLowerCase();
        const trans = (s.Translation ?? s.translation ?? '').toLowerCase();

        const matchVerb = verbFilter === 'all' || verbId === verbFilter;
        const matchSearch = !search || verbName.includes(search) || sentence.includes(search) || word.includes(search) || trans.includes(search);
        return matchVerb && matchSearch;
    });

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:30px;color:#718096;">No se encontraron oraciones con ese filtro.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.slice(0, 60).map(s => {
        const id = s.Id ?? s.id;
        const verbId = s.VerbId ?? s.verbId;
        const verbName = s.VerbName ?? s.verbName ?? `Verbo #${verbId}`;
        const rawSentence = s.Sentence ?? s.sentence ?? '';
        const word = s.CorrectWord ?? s.correctWord ?? '';
        const trans = s.Translation ?? s.translation ?? '';

        const highlighted = escapeHtml(rawSentence).replace('[GAP]', `<span class="sentence-highlight">${escapeHtml(word)}</span>`);

        return `
            <tr>
                <td><strong>#${id}</strong></td>
                <td><span class="badge-pill badge-regular">${escapeHtml(verbName)}</span></td>
                <td>${highlighted}</td>
                <td><code>${escapeHtml(word)}</code></td>
                <td>${escapeHtml(trans)}</td>
                <td style="text-align:center; white-space:nowrap;">
                    <button type="button" class="btn-icon-action btn-icon-edit" title="Editar" data-admin-action="edit-sentence" data-id="${id}"><i class="fa-solid fa-pen"></i></button>
                    <button type="button" class="btn-icon-action btn-icon-delete" title="Eliminar" data-admin-action="delete-sentence" data-id="${id}"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
};

window.openSentenceModal = function (id = null) {
    populateSentenceVerbSelects();
    const modal = document.getElementById('sentenceCrudModal');
    const title = document.getElementById('sentenceModalTitle');
    document.getElementById('sentenceEditId').value = id || '';

    if (id) {
        const s = adminSentences.find(x => (x.Id ?? x.id) === id);
        if (!s) return;
        title.textContent = `Editar Oración #${id}`;
        document.getElementById('sVerbId').value = s.VerbId ?? s.verbId;
        document.getElementById('sSentence').value = s.Sentence ?? s.sentence ?? '';
        document.getElementById('sCorrectWord').value = s.CorrectWord ?? s.correctWord ?? '';
        document.getElementById('sTranslation').value = s.Translation ?? s.translation ?? '';
    } else {
        title.textContent = 'Nueva Oración';
        document.getElementById('sentenceCrudForm').reset();
    }

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);
};

window.closeSentenceModal = function () {
    const modal = document.getElementById('sentenceCrudModal');
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 250);
};

window.submitSentenceForm = async function (e) {
    e.preventDefault();
    const id = document.getElementById('sentenceEditId').value;
    const payload = {
        VerbId: parseInt(document.getElementById('sVerbId').value, 10),
        Sentence: document.getElementById('sSentence').value.trim(),
        CorrectWord: document.getElementById('sCorrectWord').value.trim(),
        Translation: document.getElementById('sTranslation').value.trim()
    };

    const cfg = window.VERBMASTER_API;
    const saveDemoSentence = () => {
        const list = cfg.getStoredList('verbmaster_demo_sentences', cfg.DEMO_SENTENCES);
        const verbObj = adminVerbs.find(v => String(v.IdVerb ?? v.idVerb) === String(payload.VerbId));
        const verbName = (verbObj && (verbObj.NameVerb ?? verbObj.nameVerb)) || `Verbo #${payload.VerbId}`;
        const verbLevel = (verbObj && (verbObj.Level ?? verbObj.level)) || 'comun';

        if (id) {
            const idx = list.findIndex(s => String(s.Id ?? s.id) === String(id));
            if (idx >= 0) list[idx] = { ...list[idx], ...payload, VerbName: verbName, VerbLevel: verbLevel };
            cfg.appendDemoAudit('Modified', 'VerbSentences', `Oración #${id} actualizada (${verbName})`, getLocalActorLabel());
        } else {
            const nextId = list.reduce((m, s) => Math.max(m, Number(s.Id ?? s.id ?? 0)), 0) + 1;
            list.push({ Id: nextId, ...payload, VerbName: verbName, VerbLevel: verbLevel });
            cfg.appendDemoAudit('Added', 'VerbSentences', `Oración agregada para el verbo "${verbName}"`, getLocalActorLabel());
        }
        cfg.saveStoredList('verbmaster_demo_sentences', list);
    };

    try {
        if (canCallAdminApi()) {
            const url = id ? `${API_BASE}/Sentences/${id}` : `${API_BASE}/Sentences`;
            const method = id ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.message || 'No se pudo guardar la oración');
            }
        } else {
            saveDemoSentence();
        }
        closeSentenceModal();
        await Promise.all([loadAdminSentences(), loadAuditLogs()]);
    } catch (err) {
        if (isOfflineOrNetworkError(err) && cfg) {
            saveDemoSentence();
            closeSentenceModal();
            await Promise.all([loadAdminSentences(), loadAuditLogs()]);
            return;
        }
        alert(err.message);
    }
};

window.deleteSentence = async function (id) {
    if (!confirm(`¿Seguro que deseas eliminar la oración #${id}?`)) return;
    const cfg = window.VERBMASTER_API;
    const deleteDemoSentence = () => {
        const list = cfg.getStoredList('verbmaster_demo_sentences', cfg.DEMO_SENTENCES).filter(s => String(s.Id ?? s.id) !== String(id));
        cfg.saveStoredList('verbmaster_demo_sentences', list);
        cfg.appendDemoAudit('Deleted', 'VerbSentences', `Oración #${id} eliminada`, getLocalActorLabel());
    };
    try {
        if (canCallAdminApi()) {
            const res = await fetch(`${API_BASE}/Sentences/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.message || 'No se pudo eliminar la oración');
            }
        } else {
            deleteDemoSentence();
        }
        await Promise.all([loadAdminSentences(), loadAuditLogs()]);
    } catch (err) {
        if (isOfflineOrNetworkError(err) && cfg) {
            deleteDemoSentence();
            await Promise.all([loadAdminSentences(), loadAuditLogs()]);
            return;
        }
        alert(err.message);
    }
};

// =========================================================
// TAB 3: USERS CRUD
// =========================================================
async function loadAdminUsers() {
    const cfg = window.VERBMASTER_API;
    if (canCallAdminApi()) {
        try {
            const res = await fetch(`${API_BASE}/Admin/users`, { headers: getAuthHeaders() });
            if (!res.ok) throw new Error('Error al cargar usuarios');
            adminUsers = await res.json();
            updateUserKpis();
            renderAdminUsers();
            return;
        } catch (err) {
            console.warn('Fallback demo users in admin:', err);
        }
    }
    adminUsers = cfg ? cfg.getStoredList('verbmaster_demo_users', cfg.DEMO_USERS) : [];
    updateUserKpis();
    renderAdminUsers();
}

function updateUserKpis() {
    document.getElementById('kpiTotalUsers').textContent = adminUsers.length;
    document.getElementById('kpiAdminUsers').textContent = adminUsers.filter(u => (u.Role ?? u.role) === 'Admin').length;
    document.getElementById('kpiTeacherUsers').textContent = adminUsers.filter(u => (u.SchoolRole ?? u.schoolRole) === 'Teacher').length;
}

window.renderAdminUsers = function () {
    const tbody = document.getElementById('adminUsersTableBody');
    const search = (document.getElementById('userSearchInput').value || '').trim().toLowerCase();
    const roleFilter = document.getElementById('userRoleFilter').value;

    const filtered = adminUsers.filter(u => {
        const name = (u.Name ?? u.name ?? '').toLowerCase();
        const email = (u.Email ?? u.email ?? '').toLowerCase();
        const role = u.Role ?? u.role ?? 'User';

        const matchSearch = !search || name.includes(search) || email.includes(search);
        const matchRole = roleFilter === 'all' || role === roleFilter;
        return matchSearch && matchRole;
    });

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:30px;color:#718096;">No se encontraron usuarios.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(u => {
        const id = u.Id ?? u.id;
        const name = u.Name ?? u.name;
        const email = u.Email ?? u.email;
        const role = u.Role ?? u.role ?? 'User';
        const schoolRole = u.SchoolRole ?? u.schoolRole ?? 'Student';
        const streak = u.Streak ?? u.streak ?? 0;
        const exams = u.ExamsTaken ?? u.examsTaken ?? 0;

        return `
            <tr>
                <td><strong>#${id}</strong></td>
                <td style="font-weight:700;">${escapeHtml(name)}</td>
                <td>${escapeHtml(email)}</td>
                <td><span class="badge-pill ${role === 'Admin' ? 'badge-admin' : 'badge-user'}">${escapeHtml(role)}</span></td>
                <td><span class="badge-pill ${schoolRole === 'Teacher' ? 'badge-teacher' : 'badge-user'}">${schoolRole === 'Teacher' ? 'Profesor' : 'Estudiante'}</span></td>
                <td>🔥 ${streak} ${streak === 1 ? 'día' : 'días'}</td>
                <td>${exams}</td>
                <td style="text-align:center; white-space:nowrap;">
                    <button type="button" class="btn-icon-action btn-icon-edit" title="Editar" data-admin-action="edit-user" data-id="${id}"><i class="fa-solid fa-pen"></i></button>
                    <button type="button" class="btn-icon-action btn-icon-delete" title="Eliminar" data-admin-action="delete-user" data-id="${id}" data-name="${escapeHtml(name)}"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
};

window.openUserModal = function (id = null) {
    const modal = document.getElementById('userCrudModal');
    const title = document.getElementById('userModalTitle');
    const pwdInput = document.getElementById('uPassword');
    const pwdLabel = document.getElementById('uPasswordLabel');
    document.getElementById('userEditId').value = id || '';

    if (id) {
        const u = adminUsers.find(x => (x.Id ?? x.id) === id);
        if (!u) return;
        title.textContent = `Editar Usuario #${id}`;
        document.getElementById('uName').value = u.Name ?? u.name ?? '';
        document.getElementById('uEmail').value = u.Email ?? u.email ?? '';
        document.getElementById('uRole').value = u.Role ?? u.role ?? 'User';
        document.getElementById('uSchoolRole').value = u.SchoolRole ?? u.schoolRole ?? 'Student';
        pwdInput.value = '';
        pwdInput.required = false;
        pwdLabel.textContent = 'Nueva Contraseña (opcional)';
    } else {
        title.textContent = 'Nuevo Usuario';
        document.getElementById('userCrudForm').reset();
        pwdInput.required = true;
        pwdLabel.textContent = 'Contraseña';
    }

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);
};

window.closeUserModal = function () {
    const modal = document.getElementById('userCrudModal');
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 250);
};

window.submitUserForm = async function (e) {
    e.preventDefault();
    const id = document.getElementById('userEditId').value;
    const payload = {
        Name: document.getElementById('uName').value.trim(),
        Email: document.getElementById('uEmail').value.trim(),
        Role: document.getElementById('uRole').value,
        SchoolRole: document.getElementById('uSchoolRole').value,
        Password: document.getElementById('uPassword').value
    };

    const cfg = window.VERBMASTER_API;
    const saveDemoUser = () => {
        const list = cfg.getStoredList('verbmaster_demo_users', cfg.DEMO_USERS);
        const dup = list.some(u => (u.Email || u.email || '').toLowerCase() === payload.Email.toLowerCase() && String(u.Id ?? u.id) !== String(id || ''));
        if (dup) throw new Error('Ya existe un usuario con ese correo electrónico.');
        if (id) {
            const idx = list.findIndex(u => String(u.Id ?? u.id) === String(id));
            if (idx >= 0) {
                list[idx] = {
                    ...list[idx],
                    Name: payload.Name,
                    Email: payload.Email,
                    Role: payload.Role,
                    SchoolRole: payload.SchoolRole,
                    ...(payload.Password ? { Password: payload.Password } : {})
                };
            }
            cfg.appendDemoAudit('UPDATE', 'Users', `Usuario #${id} actualizado: ${payload.Name} (${payload.SchoolRole})`, getLocalActorLabel());
        } else {
            const nextId = list.reduce((m, u) => Math.max(m, Number(u.Id ?? u.id ?? 0)), 0) + 1;
            list.push({
                Id: nextId,
                Name: payload.Name,
                Email: payload.Email,
                Password: payload.Password || '123',
                Role: payload.Role,
                SchoolRole: payload.SchoolRole,
                VerbsLearned: 0,
                Streak: 0,
                ExamsTaken: 0
            });
            cfg.appendDemoAudit('INSERT', 'Users', `Nuevo usuario creado: ${payload.Name} (${payload.Email})`, getLocalActorLabel());
        }
        cfg.saveStoredList('verbmaster_demo_users', list);
    };

    try {
        if (canCallAdminApi()) {
            const url = id ? `${API_BASE}/Admin/users/${id}` : `${API_BASE}/Admin/users`;
            const method = id ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.message || 'No se pudo guardar el usuario');
            }
        } else {
            saveDemoUser();
        }
        closeUserModal();
        await Promise.all([loadAdminUsers(), loadAuditLogs()]);
    } catch (err) {
        if (isOfflineOrNetworkError(err) && cfg) {
            try {
                saveDemoUser();
                closeUserModal();
                await Promise.all([loadAdminUsers(), loadAuditLogs()]);
            } catch (demoErr) { alert(demoErr.message); }
            return;
        }
        alert(err.message);
    }
};

window.deleteUser = async function (id, name) {
    if (!confirm(`¿Seguro que deseas eliminar al usuario "${name}"? También se eliminarán sus notificaciones.`)) return;
    const cfg = window.VERBMASTER_API;
    const deleteDemoUser = () => {
        const list = cfg.getStoredList('verbmaster_demo_users', cfg.DEMO_USERS).filter(u => String(u.Id ?? u.id) !== String(id));
        cfg.saveStoredList('verbmaster_demo_users', list);
        cfg.appendDemoAudit('DELETE', 'Users', `Usuario eliminado "${name}" (#${id})`, getLocalActorLabel());
    };
    try {
        if (canCallAdminApi()) {
            const res = await fetch(`${API_BASE}/Admin/users/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.message || 'No se pudo eliminar el usuario');
            }
        } else {
            deleteDemoUser();
        }
        await Promise.all([loadAdminUsers(), loadAuditLogs()]);
    } catch (err) {
        if (isOfflineOrNetworkError(err) && cfg) {
            deleteDemoUser();
            await Promise.all([loadAdminUsers(), loadAuditLogs()]);
            return;
        }
        alert(err.message);
    }
};

// =========================================================
// TAB 4: AUDIT LOGS
// =========================================================
window.loadAuditLogs = async function () {
    const cfg = window.VERBMASTER_API;
    if (canCallAdminApi()) {
        try {
            const res = await fetch(`${API_BASE}/Admin/audit-logs`, { headers: getAuthHeaders() });
            if (!res.ok) throw new Error('Error al cargar auditoría');
            adminAuditLogs = await res.json();
            updateAuditKpis();
            renderAuditLogs();
            return;
        } catch (err) {
            console.warn('Fallback demo audit logs:', err);
        }
    }
    adminAuditLogs = cfg ? cfg.getStoredList('verbmaster_demo_audit', cfg.DEMO_AUDIT_LOGS) : [];
    updateAuditKpis();
    renderAuditLogs();
};

function updateAuditKpis() {
    document.getElementById('kpiAuditTotal').textContent = adminAuditLogs.length;
    document.getElementById('kpiAuditInserts').textContent = adminAuditLogs.filter(a => {
        const act = (a.Action ?? a.action ?? '').toUpperCase();
        return act === 'INSERT' || act === 'ADDED';
    }).length;
    document.getElementById('kpiAuditUpdates').textContent = adminAuditLogs.filter(a => {
        const act = (a.Action ?? a.action ?? '').toUpperCase();
        return act === 'UPDATE' || act === 'MODIFIED';
    }).length;
}

function formatAuditDetails(details) {
    if (!details) return '-';
    try {
        const obj = JSON.parse(details);
        if (obj.NewValues && obj.NewValues.NameVerb) {
            return `Verbo "${obj.NewValues.NameVerb}" (${obj.NewValues.Translation || ''})`;
        }
        if (obj.OldValues && obj.OldValues.NameVerb) {
            return `Verbo eliminado "${obj.OldValues.NameVerb}"`;
        }
        if (obj.NewValues && obj.NewValues.Sentence) {
            return `Oración: "${obj.NewValues.Sentence}"`;
        }
        if (obj.OldValues && obj.OldValues.Sentence) {
            return `Oración eliminada: "${obj.OldValues.Sentence}"`;
        }
    } catch { }
    return details;
}

window.renderAuditLogs = function () {
    const tbody = document.getElementById('adminAuditTableBody');
    const search = (document.getElementById('auditSearchInput').value || '').trim().toLowerCase();
    const tableFilter = document.getElementById('auditTableFilter').value;
    const actionFilter = document.getElementById('auditActionFilter').value;

    const filtered = adminAuditLogs.filter(a => {
        const tbl = a.TableName ?? a.tableName ?? '';
        const act = (a.Action ?? a.action ?? '').toUpperCase();
        const details = (a.Details ?? a.details ?? '').toLowerCase();
        const user = (a.UserName ?? a.userName ?? '').toLowerCase();

        const matchTable = tableFilter === 'all' || tbl.toLowerCase() === tableFilter.toLowerCase();
        let matchAction = true;
        if (actionFilter === 'INSERT') matchAction = (act === 'INSERT' || act === 'ADDED');
        else if (actionFilter === 'UPDATE') matchAction = (act === 'UPDATE' || act === 'MODIFIED');
        else if (actionFilter === 'DELETE') matchAction = (act === 'DELETE' || act === 'DELETED');

        const matchSearch = !search || details.includes(search) || user.includes(search) || tbl.toLowerCase().includes(search);
        return matchTable && matchAction && matchSearch;
    });

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:30px;color:#718096;">No hay registros de auditoría que coincidan.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(a => {
        const id = a.Id ?? a.id;
        const ts = a.Timestamp ?? a.timestamp;
        const dateStr = ts ? new Date(ts).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'medium' }) : '-';
        const userName = a.UserName ?? a.userName ?? 'Sistema';
        const act = (a.Action ?? a.action ?? '').toUpperCase();
        const tbl = a.TableName ?? a.tableName ?? '';
        const details = formatAuditDetails(a.Details ?? a.details);

        let actClass = 'badge-update';
        if (act === 'INSERT' || act === 'ADDED') actClass = 'badge-insert';
        else if (act === 'DELETE' || act === 'DELETED') actClass = 'badge-delete';

        return `
            <tr>
                <td><strong>#${id}</strong></td>
                <td style="white-space:nowrap; font-size:12.5px;">${escapeHtml(dateStr)}</td>
                <td>${escapeHtml(userName)}</td>
                <td><span class="badge-pill ${actClass}">${escapeHtml(act)}</span></td>
                <td><code>${escapeHtml(tbl)}</code></td>
                <td style="max-width:360px;">${escapeHtml(details)}</td>
            </tr>
        `;
    }).join('');
};

// =========================================================
// TAB 5: ANALITICA NOSQL (MongoDB Atlas)
// =========================================================
window.loadAdminNoSqlAnalytics = async function () {
    const cfg = window.VERBMASTER_API;
    const user = getAdminUser();
    const token = user ? (user.Token || user.token || '') : '';
    const nosqlBase = (cfg && cfg.NOSQL_BASE) || 'http://127.0.0.1:4000/api';

    let statsData = null;
    let dictData = null;
    let attemptsData = null;
    let eventsData = null;

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        const headers = cfg.buildAuthHeaders({}, user);
        const [r1, r2, r3, r4] = await Promise.allSettled([
            fetch(`${nosqlBase}/nosql/stats`, { credentials: 'include', headers }).then(r => r.ok ? r.json() : null),
            fetch(`${nosqlBase}/dictionary/stats/top`, { credentials: 'include', headers }).then(r => r.ok ? r.json() : null),
            fetch(`${nosqlBase}/quiz-attempts/admin/recent`, { credentials: 'include', headers }).then(r => r.ok ? r.json() : null),
            fetch(`${nosqlBase}/learning-events/admin/analytics`, { credentials: 'include', headers }).then(r => r.ok ? r.json() : null)
        ]);
        if (r1.status === 'fulfilled') statsData = r1.value;
        if (r2.status === 'fulfilled') dictData = r2.value;
        if (r3.status === 'fulfilled') attemptsData = r3.value;
        if (r4.status === 'fulfilled') eventsData = r4.value;
    }

    // Fallback local demo data if offline
    if (!statsData && cfg) {
        const localTickets = cfg.getStoredList('verbmaster_demo_tickets', []);
        statsData = {
            collections: [
                { name: 'notifications', count: cfg.DEMO_NOTIFICATIONS.length, ttl: '90 días' },
                { name: 'quiz_attempts', count: 0, ttl: 'Permanente' },
                { name: 'study_notes', count: 0, ttl: 'Permanente' },
                { name: 'dictionary_cache', count: 0, ttl: '30 días' },
                { name: 'learning_events', count: 0, ttl: '180 días' },
                { name: 'support_tickets', count: localTickets.length, ttl: 'Permanente' }
            ],
            totalDocuments: cfg.DEMO_NOTIFICATIONS.length + localTickets.length
        };
    }

    const totalDocsEl = document.getElementById('kpiMongoTotalDocs');
    const dictCountEl = document.getElementById('kpiDictCachedCount');
    const eventsTotalEl = document.getElementById('kpiLearningEventsTotal');
    if (totalDocsEl) totalDocsEl.textContent = statsData ? (statsData.totalDocuments || 0) : 0;
    if (dictCountEl) dictCountEl.textContent = dictData ? (dictData.totalCached || 0) : 0;
    if (eventsTotalEl) eventsTotalEl.textContent = eventsData ? (eventsData.totalEvents || 0) : 0;

    const colList = document.getElementById('mongoCollectionsList');
    if (colList) {
        const cols = (statsData && Array.isArray(statsData.collections)) ? statsData.collections : [];
        colList.innerHTML = cols.length ? cols.map(c => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border-radius:10px; background:rgba(128,128,128,0.06);">
                <div><code>${escapeHtml(c.name)}</code> <span style="font-size:11.5px; color:#718096;">· ${escapeHtml(c.ttl)}</span></div>
                <span class="badge-pill badge-insert">${c.count} docs</span>
            </div>
        `).join('') : '<div style="color:#718096;">Sin datos de colecciones.</div>';
    }

    const dictList = document.getElementById('topDictWordsList');
    if (dictList) {
        const topWords = (dictData && Array.isArray(dictData.topWords)) ? dictData.topWords : [];
        dictList.innerHTML = topWords.length ? topWords.slice(0, 8).map((w, i) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 10px; border-radius:10px; background:rgba(128,128,128,0.06);">
                <div><strong>#${i + 1} ${escapeHtml(w.word)}</strong> <span style="font-size:12px; color:#718096;">${escapeHtml(w.phonetic || '')}</span></div>
                <span class="badge-pill badge-user">${w.searchCount} búsqueda(s)</span>
            </div>
        `).join('') : '<div style="color:#718096;">Aún no hay búsquedas cacheadas en MongoDB.</div>';
    }

    const failedList = document.getElementById('topFailedVerbsList');
    if (failedList) {
        const topFailed = (attemptsData && Array.isArray(attemptsData.topFailedVerbs)) ? attemptsData.topFailedVerbs : [];
        failedList.innerHTML = topFailed.length ? topFailed.slice(0, 8).map(v => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 10px; border-radius:10px; background:rgba(255,59,48,0.06);">
                <strong>${escapeHtml(v.verbName)}</strong>
                <span class="badge-pill badge-irregular">${v.errors} fallo(s)</span>
            </div>
        `).join('') : '<div style="color:#718096;">Aún no hay fallos registrados en quizzes.</div>';
    }

    const evList = document.getElementById('eventsBreakdownList');
    if (evList) {
        const byType = (eventsData && Array.isArray(eventsData.byType)) ? eventsData.byType : [];
        const peak = (eventsData && Array.isArray(eventsData.peakHours)) ? eventsData.peakHours : [];
        let html = byType.length ? byType.map(e => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 10px; border-radius:10px; background:rgba(128,128,128,0.06);">
                <code>${escapeHtml(e.tipo)}</code>
                <span class="badge-pill badge-update">${e.count}</span>
            </div>
        `).join('') : '<div style="color:#718096;">Sin eventos de telemetría todavía.</div>';

        if (peak.length) {
            html += `<div style="margin-top:6px; font-size:12px; color:#718096;"><b>Horas pico (UTC):</b> ${peak.map(p => `${String(p.hourUtc).padStart(2, '0')}:00 (${p.count})`).join(' · ')}</div>`;
        }
        evList.innerHTML = html;
    }
};

// =========================================================
// TAB 6: BUZON Y REPORTES (MongoDB support_tickets)
// =========================================================
let adminTickets = [];

window.loadAdminTickets = async function () {
    const cfg = window.VERBMASTER_API;
    const user = getAdminUser();
    const token = user ? (user.Token || user.token || '') : '';
    const nosqlBase = (cfg && cfg.NOSQL_BASE) || 'http://127.0.0.1:4000/api';

    let loadedFromServer = false;
    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        try {
            const res = await fetch(`${nosqlBase}/support-tickets`, {
                credentials: 'include',
                headers: cfg.buildAuthHeaders({}, user)
            });
            if (res.ok) {
                adminTickets = await res.json();
                loadedFromServer = true;
            }
        } catch { }
    }

    if (!loadedFromServer && cfg) {
        adminTickets = cfg.getStoredList('verbmaster_demo_tickets', []);
    }

    updateTicketsKpis();
    renderAdminTickets();
};

function updateTicketsKpis() {
    const total = adminTickets.length;
    const resolved = adminTickets.filter(t => t.estado === 'resuelto').length;
    const open = total - resolved;

    const totalEl = document.getElementById('kpiTicketsTotal');
    const openEl = document.getElementById('kpiTicketsOpen');
    const resEl = document.getElementById('kpiTicketsResolved');
    const badgeEl = document.getElementById('adminOpenTicketsBadge');

    if (totalEl) totalEl.textContent = total;
    if (openEl) openEl.textContent = open;
    if (resEl) resEl.textContent = resolved;
    if (badgeEl) {
        badgeEl.textContent = open;
        badgeEl.style.display = open > 0 ? 'inline-block' : 'none';
    }
}

window.renderAdminTickets = function () {
    const tbody = document.getElementById('adminTicketsTableBody');
    if (!tbody) return;

    const search = (document.getElementById('ticketSearchInput')?.value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('ticketStatusFilter')?.value || 'all';
    const catFilter = document.getElementById('ticketCategoryFilter')?.value || 'all';

    const filtered = adminTickets.filter(t => {
        const matchStatus = statusFilter === 'all' || t.estado === statusFilter;
        const matchCat = catFilter === 'all' || t.categoria === catFilter;
        const hay = `${t.nombre || ''} ${t.email || ''} ${t.asunto || ''} ${t.mensaje || ''}`.toLowerCase();
        return matchStatus && matchCat && (!search || hay.includes(search));
    });

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:30px;color:#718096;">No hay tickets o reportes registrados.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(t => {
        const id = String(t._id || t.id);
        const dateStr = t.fechaCreacion ? new Date(t.fechaCreacion).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '-';
        const badgeCls = t.estado === 'resuelto' ? 'badge-insert' : t.estado === 'en_revision' ? 'badge-update' : 'badge-user';
        const repliesCount = Array.isArray(t.respuestas) ? t.respuestas.length : 0;
        return `
            <tr>
                <td style="white-space:nowrap; font-size:12.5px;">${escapeHtml(dateStr)}</td>
                <td>
                    <div style="font-weight:600;">${escapeHtml(t.nombre)}</div>
                    <div style="font-size:11.5px; color:#718096;">${escapeHtml(t.email)}</div>
                </td>
                <td><code>${escapeHtml(t.categoria || 'contacto')}</code></td>
                <td style="max-width:300px;">
                    <div style="font-weight:600;">${escapeHtml(t.asunto)}</div>
                    <div style="font-size:12px; color:#718096; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.mensaje)}</div>
                    ${repliesCount ? `<span style="font-size:11px; color:#16a34a;"><i class="fa-solid fa-reply"></i> ${repliesCount} respuesta(s)</span>` : ''}
                </td>
                <td><span class="badge-pill ${badgeCls}">${escapeHtml(t.estado || 'abierto')}</span></td>
                <td style="text-align:center; white-space:nowrap;">
                    <button type="button" class="btn-icon-action btn-icon-edit" title="Ver y Responder" data-admin-action="open-ticket" data-id="${escapeHtml(id)}"><i class="fa-solid fa-reply"></i></button>
                    <button type="button" class="btn-icon-action btn-icon-delete" title="Eliminar" data-admin-action="delete-ticket" data-id="${escapeHtml(id)}"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    }).join('');
};

window.openTicketModal = function (id) {
    const modal = document.getElementById('ticketReplyModal');
    const detailsEl = document.getElementById('ticketModalDetails');
    const tkt = adminTickets.find(x => String(x._id || x.id) === String(id));
    if (!modal || !tkt) return;

    document.getElementById('ticketReplyId').value = id;
    document.getElementById('ticketReplyStatus').value = tkt.estado || 'abierto';
    document.getElementById('ticketReplyMessage').value = '';

    const ctx = tkt.contexto && typeof tkt.contexto === 'object' ? tkt.contexto : {};
    const ctxParts = [];
    if (ctx.quizMode) ctxParts.push(`Quiz: ${ctx.quizMode}`);
    if (ctx.verbName) ctxParts.push(`Verbo: ${ctx.verbName}`);
    if (ctx.expectedAnswer) ctxParts.push(`Esperada: ${ctx.expectedAnswer}`);
    if (ctx.prompt) ctxParts.push(`Pregunta: ${ctx.prompt}`);

    const replies = Array.isArray(tkt.respuestas) ? tkt.respuestas : [];
    detailsEl.innerHTML = `
        <div style="background:rgba(0,122,255,0.06); padding:12px; border-radius:12px; margin-bottom:10px;">
            <div style="font-weight:700; font-size:15px;">${escapeHtml(tkt.asunto)}</div>
            <div style="font-size:12px; color:#718096; margin:4px 0 8px;">De: ${escapeHtml(tkt.nombre)} (${escapeHtml(tkt.email)}) · Categoría: <code>${escapeHtml(tkt.categoria)}</code></div>
            <div style="white-space:pre-wrap;">${escapeHtml(tkt.mensaje)}</div>
            ${ctxParts.length ? `<div style="margin-top:8px; font-size:12px; color:#0369a1;"><b>Contexto:</b> ${escapeHtml(ctxParts.join(' · '))}</div>` : ''}
        </div>
        ${replies.length ? `
            <div style="display:flex; flex-direction:column; gap:6px; max-height:140px; overflow-y:auto;">
                ${replies.map(r => `<div style="padding:8px 10px; border-radius:8px; background:rgba(52,199,89,0.1); font-size:12.5px;"><b>${escapeHtml(r.autorNombre)}:</b> ${escapeHtml(r.mensaje)}</div>`).join('')}
            </div>
        ` : ''}
    `;

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);
};

window.closeTicketModal = function () {
    const modal = document.getElementById('ticketReplyModal');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 250);
};

window.submitTicketReply = async function (e) {
    e.preventDefault();
    const id = document.getElementById('ticketReplyId').value;
    const estado = document.getElementById('ticketReplyStatus').value;
    const mensaje = document.getElementById('ticketReplyMessage').value.trim();

    const cfg = window.VERBMASTER_API;
    const user = getAdminUser();
    const token = user ? (user.Token || user.token || '') : '';
    const nosqlBase = (cfg && cfg.NOSQL_BASE) || 'http://127.0.0.1:4000/api';

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user) && !String(id).startsWith('local-')) {
        try {
            const res = await fetch(`${nosqlBase}/support-tickets/${encodeURIComponent(id)}/reply`, {
                method: 'PUT',
                credentials: 'include',
                headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                body: JSON.stringify({ estado, mensaje })
            });
            if (res.ok) {
                const updated = await res.json();
                const idx = adminTickets.findIndex(x => String(x._id || x.id) === String(id));
                if (idx >= 0) adminTickets[idx] = updated;
                updateTicketsKpis();
                renderAdminTickets();
                closeTicketModal();
                return;
            }
        } catch { }
    }

    const idx = adminTickets.findIndex(x => String(x._id || x.id) === String(id));
    if (idx >= 0) {
        adminTickets[idx].estado = estado;
        if (mensaje) {
            adminTickets[idx].respuestas = adminTickets[idx].respuestas || [];
            adminTickets[idx].respuestas.push({
                autorNombre: (user && (user.Name || user.name)) || 'Administrador',
                autorRol: 'Admin',
                mensaje,
                fecha: new Date().toISOString()
            });
        }
        if (cfg) cfg.saveStoredList('verbmaster_demo_tickets', adminTickets);
    }
    updateTicketsKpis();
    renderAdminTickets();
    closeTicketModal();
};

window.deleteAdminTicket = async function (id) {
    if (!confirm('¿Eliminar este ticket?')) return;
    const cfg = window.VERBMASTER_API;
    const user = getAdminUser();
    const token = user ? (user.Token || user.token || '') : '';
    const nosqlBase = (cfg && cfg.NOSQL_BASE) || 'http://127.0.0.1:4000/api';

    adminTickets = adminTickets.filter(x => String(x._id || x.id) !== String(id));
    if (cfg) cfg.saveStoredList('verbmaster_demo_tickets', adminTickets);
    updateTicketsKpis();
    renderAdminTickets();

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user) && !String(id).startsWith('local-')) {
        fetch(`${nosqlBase}/support-tickets/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: cfg.buildAuthHeaders({}, user)
        }).catch(() => {});
    }
};

window.suggestSentenceWithAi = async function () {
    const verbId = Number(document.getElementById('sVerbId')?.value || 0);
    const hint = document.getElementById('aiSentenceHint');
    const btn = document.getElementById('btnAiSuggestSentence');
    const verb = adminVerbs.find(v => (v.IdVerb ?? v.idVerb) === verbId);
    const cfg = window.VERBMASTER_API;
    const user = getAdminUser();

    if (!verb || !hint) return;
    hint.style.display = 'block';
    if (!cfg || !cfg.isRealSessionUser || !cfg.isRealSessionUser(user)) {
        hint.style.color = '#d97706';
        hint.textContent = 'Inicia sesión con tu cuenta Admin real para usar Gemini IA.';
        return;
    }

    if (btn) btn.disabled = true;
    hint.style.color = '#5856D6';
    hint.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generando oración con Gemini IA...';

    try {
        const res = await fetch(`${cfg.NOSQL_BASE}/ai/generate-sentences`, {
            method: 'POST',
            credentials: 'include',
            headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
            body: JSON.stringify({
                verbName: verb.NameVerb ?? verb.nameVerb,
                translation: verb.Translation ?? verb.translation,
                present: verb.Present ?? verb.present,
                past: verb.Past ?? verb.past,
                participle: verb.Participle ?? verb.participle,
                level: verb.Level ?? verb.level ?? 'comun',
                count: 1
            })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'No se pudo generar la oración.');

        const first = Array.isArray(data.sentences) ? data.sentences[0] : null;
        if (!first) throw new Error('La IA no devolvió una oración con [GAP].');

        document.getElementById('sSentence').value = first.sentence;
        document.getElementById('sCorrectWord').value = first.correctWord;
        document.getElementById('sTranslation').value = first.translation || '';
        hint.style.color = '#16a34a';
        hint.textContent = '✓ Oración generada por Gemini IA. Revisa y guarda en PostgreSQL.';
    } catch (err) {
        hint.style.color = '#d97706';
        hint.textContent = err.message || 'Error al generar con Gemini IA.';
    } finally {
        if (btn) btn.disabled = false;
    }
};
