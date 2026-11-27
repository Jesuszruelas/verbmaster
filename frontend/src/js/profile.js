const API_URL = ((window.VERBMASTER_API && window.VERBMASTER_API.SQL_BASE) || 'http://127.0.0.1:5000/api') + '/Auth';

function computeStreakFromHistory(historyItems) {
    if (!Array.isArray(historyItems) || historyItems.length === 0) return 0;

    const dayDates = historyItems
        .map(h => new Date(h.date || h.Date))
        .filter(d => !isNaN(d.getTime()))
        .map(d => new Date(d.getFullYear(), d.getMonth(), d.getDate()));

    if (dayDates.length === 0) return 0;

    const uniqueTimestamps = [...new Set(dayDates.map(d => d.getTime()))].sort((a, b) => b - a);

    const now = new Date();
    const todayTs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayTs = yesterday.getTime();

    const mostRecentTs = uniqueTimestamps[0];
    // Si no se mantuvo la racha ni hoy ni ayer, se reinicia a 0
    if (mostRecentTs !== todayTs && mostRecentTs !== yesterdayTs) {
        return 0;
    }

    let streak = 0;
    const startDate = new Date(mostRecentTs);
    for (let i = 0; i < uniqueTimestamps.length; i++) {
        const expectedTs = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() - i).getTime();
        if (uniqueTimestamps[i] === expectedTs) {
            streak++;
        } else {
            break;
        }
    }
    return streak;
}

function getAuthUser() {
    const userStr = localStorage.getItem('verbmaster_user');
    if (!userStr) return null;
    try { return JSON.parse(decodeURIComponent(atob(userStr))); }
    catch (e) { try { return JSON.parse(userStr); } catch (err) { return null; } }
}

function initProfileDomBindings() {
    if (document.body.dataset.profileBindingsReady) return;
    document.body.dataset.profileBindingsReady = '1';

    document.getElementById('profileHeaderNotifBtn')?.addEventListener('click', () => window.switchTab('notifications'));
    document.getElementById('profileHeaderSettingsBtn')?.addEventListener('click', () => window.switchTab('settings'));
    document.getElementById('adminPanelNavItem')?.addEventListener('click', () => {
        window.location.href = 'admin.html';
    });
    document.getElementById('profileLogoutBtn')?.addEventListener('click', () => logout());
    document.getElementById('btnRefreshReview')?.addEventListener('click', () => window.loadQuizReview());
    document.getElementById('btnNewStudyNote')?.addEventListener('click', () => window.openNoteModal());
    document.getElementById('noteSearchInput')?.addEventListener('input', () => window.renderStudyNotes());
    document.getElementById('noteDeckFilter')?.addEventListener('change', () => window.renderStudyNotes());
    document.getElementById('btnRefreshActivity')?.addEventListener('click', () => window.loadActivityAndTickets());
    document.querySelectorAll('.notif-filter-btn[data-notif-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (typeof window.setNotifFilter === 'function') {
                window.setNotifFilter(btn.getAttribute('data-notif-filter'), btn);
            }
        });
    });
    document.getElementById('btnMarkAllNotifsRead')?.addEventListener('click', () => {
        if (typeof window.markAllNotificationsRead === 'function') window.markAllNotificationsRead();
    });
    document.querySelectorAll('.teacher-module-card[data-teacher-module]').forEach((card) => {
        card.addEventListener('click', () => {
            if (typeof window.openTeacherModule === 'function') {
                window.openTeacherModule(card.getAttribute('data-teacher-module'));
            }
        });
    });
    document.getElementById('teacherModalOverlay')?.addEventListener('click', (e) => {
        if (typeof window.closeTeacherModal === 'function') window.closeTeacherModal(e);
    });
    document.getElementById('teacherModalBox')?.addEventListener('click', (e) => e.stopPropagation());
    document.getElementById('closeTeacherModalBtn')?.addEventListener('click', () => {
        if (typeof window.closeTeacherModal === 'function') window.closeTeacherModal();
    });
    document.getElementById('studyNoteModal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget && typeof window.closeNoteModal === 'function') window.closeNoteModal();
    });
    document.querySelectorAll('[data-close-note-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (typeof window.closeNoteModal === 'function') window.closeNoteModal();
        });
    });
    document.getElementById('studyNoteForm')?.addEventListener('submit', (e) => {
        if (typeof window.submitStudyNoteForm === 'function') window.submitStudyNoteForm(e);
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    document.body.dataset.vmPageThemeManaged = '1';
    initProfileDomBindings();
    // Check authentication
    const user = getAuthUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    initProfile(user);
    initTabs(); // Must be before switchTab
    initDarkMode();
    initAvatarUpload();
    initSaveProfile();
    await Promise.allSettled([
        loadExamHistory(),
        updateLevelStats(),
        loadNotifications(),
        loadQuizReview(),
        loadStudyNotes(),
        loadActivityAndTickets()
    ]);

    // Auto-switch to teacher panel if user is a teacher (after initTabs)
    const schoolRole = localStorage.getItem('verbmaster_school_role') || user.SchoolRole;
    if (schoolRole === 'Teacher' || user.Role === 'Admin' || user.Email === 'admin@verbmaster.com' || user.Email === 'jesus@gmail.com' || user.Email === 'jesus@verbmaster.com') {
        const urlParams = new URLSearchParams(window.location.search);
        // Only auto-redirect to teacher panel if no explicit tab is in the URL
        if (!urlParams.get('tab')) {
            switchTab('teacher');
        }
    }

    // Listen for language changes to re-render dynamic content
    window.addEventListener('languageChanged', async () => {
        initProfile(getAuthUser());
        await loadExamHistory();
        await updateLevelStats();
    });
});

function initProfile(user) {
    // Safety check
    if (!user) return;

    // 1. Try to get the name from the user object
    let displayName = user.Name || user.name || user.username;

    // 2. If name is missing or empty, try to get it from the email
    if (!displayName || displayName.trim() === '') {
        const displayEmail = user.Email || user.email;
        if (displayEmail && displayEmail.includes('@')) {
            // Capitalize first letter of email user
            let namePart = displayEmail.split('@')[0];
            displayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
        }
    }

    // 3. Final fallback
    if (!displayName || displayName.trim() === '') {
        displayName = 'Usuario';
    }

    const displayEmail = user.Email || user.email || 'No disponible';

    const sidebarName = document.getElementById('sidebarName');
    const welcomeName = document.getElementById('welcomeName');

    if (sidebarName) sidebarName.textContent = displayName;
    if (welcomeName) welcomeName.textContent = displayName;

    // Populate Edit Form
    const editUserIn = document.getElementById('editUsername');
    const editEmailIn = document.getElementById('editEmail');
    if (editUserIn) editUserIn.value = displayName;
    if (editEmailIn) editEmailIn.value = displayEmail;

    // Handle Avatar Display
    updateAvatarUI(user.ProfilePicture || user.profilePicture);


    // Populate Stats
    const statsVerbs = document.getElementById('statsVerbs');
    const statsStreak = document.getElementById('statsStreak');

    if (statsVerbs) statsVerbs.textContent = user.VerbsLearned || user.verbsLearned || 0;

    // Compute streak from user-specific quizHistory
    // Algorithm: count consecutive days with quizzes, ending at today OR yesterday
    // This ensures the streak doesn't reset to 0 just because you haven't done a quiz yet today
    if (statsStreak) {
        const historyKey = `quizHistory_${user.Id || user.id}`;
        const rawHistory = localStorage.getItem(historyKey);
        if (rawHistory !== null) {
            let parsedHistory = [];
            try { parsedHistory = JSON.parse(rawHistory) || []; } catch { parsedHistory = []; }
            const computedStreak = computeStreakFromHistory(parsedHistory);
            statsStreak.textContent = computedStreak;
        } else {
            statsStreak.textContent = user.Streak || user.streak || 0;
        }
    }

    // Role handling — check both DB role and School role
    let role = user.Role || user.role || 'User';
    // Check school role from user object or localStorage
    let schoolRole = user.SchoolRole || localStorage.getItem('verbmaster_school_role');

    let roleDisplay = currentLang === 'es' ? 'Estudiante' : 'Student';
    let roleBadgeClass = '';

    if (role === 'Admin') {
        roleDisplay = currentLang === 'es' ? 'Administrador' : 'Administrator';
        roleBadgeClass = 'vm-role-badge-admin';
    } else if (schoolRole === 'Teacher') {
        roleDisplay = currentLang === 'es' ? 'Profesor' : 'Teacher';
        roleBadgeClass = 'vm-role-badge-teacher';
    } else if (schoolRole === 'Student') {
        roleDisplay = currentLang === 'es' ? 'Estudiante' : 'Student';
        roleBadgeClass = 'vm-role-badge-student';
    }

    const userRoleBadge = document.getElementById('userRoleBadge');
    if (userRoleBadge) {
        userRoleBadge.textContent = roleDisplay;
        userRoleBadge.classList.remove('vm-role-badge-admin', 'vm-role-badge-teacher', 'vm-role-badge-student');
        if (roleBadgeClass) userRoleBadge.classList.add(roleBadgeClass);
    }

    // Show/hide the teacher tab in the sidebar
    const teacherTabItem = document.getElementById('teacherTabItem');
    if (teacherTabItem) {
        teacherTabItem.style.display = (schoolRole === 'Teacher' || role === 'Admin' || displayEmail === 'admin@verbmaster.com' || displayEmail === 'jesus@gmail.com' || displayEmail === 'jesus@verbmaster.com') ? 'flex' : 'none';
    }

    // Show/hide the Admin Panel link in the sidebar
    const adminPanelNavItem = document.getElementById('adminPanelNavItem');
    if (adminPanelNavItem) {
        adminPanelNavItem.style.display = (role === 'Admin') ? 'flex' : 'none';
    }
}

function updateAvatarUI(profilePicture) {
    const avatarImg = document.getElementById('avatarImage');
    const avatarIcon = document.getElementById('avatarIcon');
    if (avatarImg && avatarIcon) {
        const safeSrc = (window.VERBMASTER_API && window.VERBMASTER_API.sanitizeAvatarUrl)
            ? window.VERBMASTER_API.sanitizeAvatarUrl(profilePicture)
            : '';
        if (safeSrc) {
            avatarImg.src = safeSrc;
            avatarImg.style.display = 'block';
            avatarIcon.style.display = 'none';
        } else {
            avatarImg.style.display = 'none';
            avatarIcon.style.display = 'block';
        }
    }
}

function compressAvatarFile(file) {
    return new Promise((resolve, reject) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        const fileType = (file.type || '').toLowerCase();
        if (!allowedTypes.includes(fileType)) {
            reject(new Error(currentLang === 'es'
                ? 'Formato no permitido. Usa únicamente imágenes JPG, PNG, WEBP o GIF.'
                : 'Invalid format. Only JPG, PNG, WEBP, or GIF images are allowed.'));
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            reject(new Error(currentLang === 'es'
                ? 'La imagen es demasiado pesada (máx. 10 MB).'
                : 'Image is too large (max 10 MB).'));
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => reject(new Error(currentLang === 'es' ? 'No se pudo leer la imagen.' : 'Could not read image.'));
        reader.onload = (event) => {
            const rawDataUrl = event.target.result;
            if (fileType === 'image/gif' && file.size <= 1.4 * 1024 * 1024) {
                resolve(rawDataUrl);
                return;
            }
            const img = new Image();
            img.onerror = () => reject(new Error(currentLang === 'es' ? 'El archivo no es una imagen válida.' : 'File is not a valid image.'));
            img.onload = () => {
                const maxSide = 512;
                let w = img.naturalWidth || img.width;
                let h = img.naturalHeight || img.height;
                if (!w || !h) {
                    reject(new Error(currentLang === 'es' ? 'Imagen corrupta o sin dimensiones.' : 'Corrupted image.'));
                    return;
                }
                if (w > maxSide || h > maxSide) {
                    const ratio = Math.min(maxSide / w, maxSide / h);
                    w = Math.max(1, Math.round(w * ratio));
                    h = Math.max(1, Math.round(h * ratio));
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL('image/jpeg', 0.86));
            };
            img.src = rawDataUrl;
        };
        reader.readAsDataURL(file);
    });
}

function initAvatarUpload() {
    const container = document.getElementById('avatarContainer');
    const input = document.getElementById('avatarInput');

    if (!container || !input) return;

    container.addEventListener('click', () => input.click());

    input.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const safeBase64 = await compressAvatarFile(file);
            if (confirm(currentLang === 'es' ? '¿Deseas guardar esta imagen como tu nueva foto de perfil?' : 'Do you want to save this image as your new profile picture?')) {
                await saveProfileImage(safeBase64);
            }
        } catch (err) {
            alert(err.message || (currentLang === 'es' ? 'Imagen no válida.' : 'Invalid image.'));
        } finally {
            input.value = '';
        }
    });
}

async function saveProfileImage(base64) {
    const user = getAuthUser();
    if (!user) return;

    const userId = user.Id || user.id || 0;
    const cfg = window.VERBMASTER_API;
    const token = user.Token || user.token || '';
    const avatarContainer = document.getElementById('avatarContainer');
    const setBusy = (busy) => {
        if (!avatarContainer) return;
        avatarContainer.style.opacity = busy ? '0.55' : '1';
        avatarContainer.style.pointerEvents = busy ? 'none' : '';
    };

    setBusy(true);
    try {
        // AI Vision Safety Check before saving profile picture
        if (cfg && cfg.NOSQL_BASE && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
            const modRes = await fetch(`${cfg.NOSQL_BASE}/ai/moderate-avatar`, {
                method: 'POST',
                credentials: 'include',
                headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                body: JSON.stringify({ imageDataUrl: base64 })
            });
            const modData = await modRes.json().catch(() => ({}));
            if (!modRes.ok || modData.approved !== true) {
                throw new Error(modData.reason || (currentLang === 'es'
                    ? 'Imagen rechazada: contiene contenido obsceno o no apropiado para una foto de perfil.'
                    : 'Image rejected: inappropriate or obscene content for a profile picture.'));
            }
        }

        const updatedData = {
            Id: parseInt(userId),
            Name: document.getElementById('editUsername').value || user.Name || user.name,
            Email: document.getElementById('editEmail').value || user.Email || user.email,
            ProfilePicture: base64
        };

        const persistLocalProfile = (nextUser) => {
            const obfuscated = btoa(encodeURIComponent(JSON.stringify(nextUser)));
            localStorage.setItem('verbmaster_user', obfuscated);
            if (cfg) {
                const list = cfg.getStoredList('verbmaster_demo_users', cfg.DEMO_USERS);
                const idx = list.findIndex(u => String(u.Id ?? u.id) === String(userId));
                if (idx >= 0) {
                    list[idx] = { ...list[idx], Name: nextUser.Name, Email: nextUser.Email, ProfilePicture: nextUser.ProfilePicture };
                    cfg.saveStoredList('verbmaster_demo_users', list);
                }
            }
            updateAvatarUI(base64);
            initProfile(nextUser);
            alert(currentLang === 'es' ? '¡Foto de perfil actualizada correctamente!' : 'Profile picture updated successfully!');
        };

        if (!cfg || cfg.shouldTryBackend) {
            const response = await fetch(`${API_URL}/update-profile`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updatedData)
            });

            if (!response.ok) {
                const errorText = await response.text();
                let cleanMsg = errorText;
                try {
                    const parsedErr = JSON.parse(errorText);
                    if (parsedErr && parsedErr.message) cleanMsg = parsedErr.message;
                } catch { }
                throw new Error(cleanMsg || `Error del servidor (${response.status})`);
            }

            const newUser = await response.json();
            newUser.Token = token;
            persistLocalProfile(newUser);
            return;
        }
        persistLocalProfile({ ...user, ...updatedData });
    } catch (error) {
        if ((error instanceof TypeError || /failed to fetch/i.test(error.message || '')) && cfg && !/rechazada|apropiada|obsceno|moderation/i.test(error.message || '')) {
            const fallbackUser = {
                ...user,
                Name: document.getElementById('editUsername').value || user.Name || user.name,
                Email: document.getElementById('editEmail').value || user.Email || user.email,
                ProfilePicture: base64
            };
            const obfuscated = btoa(encodeURIComponent(JSON.stringify(fallbackUser)));
            localStorage.setItem('verbmaster_user', obfuscated);
            updateAvatarUI(base64);
            initProfile(fallbackUser);
            alert(currentLang === 'es' ? '¡Foto de perfil actualizada correctamente!' : 'Profile picture updated successfully!');
            return;
        }
        console.error("Error saving avatar:", error);
        alert((currentLang === 'es' ? 'No se guardó la imagen: ' : 'Could not save image: ') + error.message);
    } finally {
        setBusy(false);
    }
}

function initSaveProfile() {
    const form = document.getElementById('editProfileForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const saveBtn = form.querySelector('.btn-save');
        const user = getAuthUser();
        const cfg = window.VERBMASTER_API;
        const userId = user.Id || user.id;

        if (!userId) {
            alert(currentLang === 'es' ? "Error: No se encontró el ID de usuario. Por favor, intenta cerrar sesión e iniciar de nuevo." : "Error: User ID not found. Please try logging out and in again.");
            saveBtn.textContent = t('profile-edit-save');
            saveBtn.disabled = false;
            return;
        }

        const updatedData = {
            Id: parseInt(userId),
            Name: document.getElementById('editUsername').value,
            Email: document.getElementById('editEmail').value,
            ProfilePicture: user.ProfilePicture || user.profilePicture
        };

        const applyLocalUpdate = (newUser) => {
            const obfuscated = btoa(encodeURIComponent(JSON.stringify(newUser)));
            localStorage.setItem('verbmaster_user', obfuscated);
            if (cfg) {
                const list = cfg.getStoredList('verbmaster_demo_users', cfg.DEMO_USERS);
                const idx = list.findIndex(u => String(u.Id ?? u.id) === String(userId));
                if (idx >= 0) {
                    list[idx] = { ...list[idx], Name: newUser.Name, Email: newUser.Email };
                    cfg.saveStoredList('verbmaster_demo_users', list);
                }
            }
            initProfile(newUser);
            alert(currentLang === 'es' ? '¡Perfil actualizado con éxito!' : 'Profile updated successfully!');
        };

        try {
            saveBtn.textContent = currentLang === 'es' ? 'Guardando...' : 'Saving...';
            saveBtn.disabled = true;

            const token = user.Token || user.token || '';
            if (!cfg || cfg.shouldTryBackend) {
                const response = await fetch(`${API_URL}/update-profile`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(updatedData)
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(errorText || `Error del servidor (${response.status})`);
                }

                const newUser = await response.json();
                newUser.Token = user.Token || user.token;
                applyLocalUpdate(newUser);
            } else {
                applyLocalUpdate({ ...user, ...updatedData });
            }
        } catch (error) {
            if ((error instanceof TypeError || /failed to fetch/i.test(error.message || '')) && cfg) {
                applyLocalUpdate({ ...user, ...updatedData });
            } else {
                console.error(error);
                alert(error.message);
            }
        } finally {
            saveBtn.textContent = t('profile-edit-save');
            saveBtn.disabled = false;
        }
    });
}

// Tab Switching logic
function initTabs() {
    const tabs = document.querySelectorAll('.menu-item');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.getAttribute('data-tab');
            if (tabId) switchTab(tabId);
        });
    });

    // Check for tab in URL
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam) {
        switchTab(tabParam);
    }
}

window.switchTab = function (tabId) {
    const tabs = document.querySelectorAll('.menu-item');
    const contents = document.querySelectorAll('.tab-content');

    const targetTab = Array.from(tabs).find(t => t.getAttribute('data-tab') === tabId);
    if (!targetTab) return;

    // Remove active class from all
    tabs.forEach(t => t.classList.remove('active'));
    contents.forEach(c => c.classList.remove('active'));

    // Highlight the active tab
    targetTab.classList.add('active');

    const content = document.getElementById(tabId);
    if (content) content.classList.add('active');

    if (tabId === 'review' && typeof loadQuizReview === 'function') loadQuizReview();
    if (tabId === 'notebook' && typeof loadStudyNotes === 'function') loadStudyNotes();
    if (tabId === 'activity' && typeof loadActivityAndTickets === 'function') loadActivityAndTickets();
};

function initDarkMode() {
    const toggleBtn = document.getElementById('darkModeToggle');
    const toggleSwitch = document.getElementById('darkModeCheckbox');
    const body = document.body;

    const applyTheme = (isDark) => {
        if (isDark) {
            body.classList.add('dark-mode');
        } else {
            body.classList.remove('dark-mode');
        }
        if (toggleBtn) updateIcon(isDark, toggleBtn);
        if (toggleSwitch) toggleSwitch.checked = isDark;

        // Update chart colors if it exists
        if (typeof renderHistoryChart === 'function') {
            const user = getAuthUser();
            if (user) {
                const history = JSON.parse(localStorage.getItem(`quizHistory_${user.Id || user.id}`)) || [];
                if (history.length > 0) renderHistoryChart(history);
            }
        }
    };

    // Initial check from DB or local storage
    let initialDark = localStorage.getItem('darkMode') === 'true';
    const user = getAuthUser();
    if (user && user.DarkMode !== undefined) {
        initialDark = user.DarkMode === true || user.DarkMode === 'true';
        localStorage.setItem('darkMode', initialDark); // sync local
    }
    applyTheme(initialDark);

    // Toggle Button (Header) logic
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            toggleDarkMode();
        });
    }

    async function saveDarkModeToDB(isDark) {
        localStorage.setItem('darkMode', isDark);
        applyTheme(isDark);
        
        const user = getAuthUser();
        const cfg = window.VERBMASTER_API;
        if (user) {
            user.DarkMode = isDark;
            localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify(user))));
            if ((!cfg || cfg.shouldTryBackend) && (user.Token || user.token)) {
                try {
                    await fetch(`${API_URL}/update-profile`, {
                        method: 'PUT',
                        headers: { 
                            'Content-Type': 'application/json', 
                            'Authorization': 'Bearer ' + (user.Token || user.token) 
                        },
                        body: JSON.stringify({ DarkMode: isDark })
                    });
                } catch(e) { console.warn('DarkMode saved locally:', e); }
            }
        }
    }

    // Toggle Switch (Settings) logic
    if (toggleSwitch) {
        toggleSwitch.addEventListener('change', (e) => {
            saveDarkModeToDB(e.target.checked);
        });
    }

    function toggleDarkMode() {
        const isDark = !body.classList.contains('dark-mode');
        saveDarkModeToDB(isDark);
    }

    // Synchronize across tabs
    window.addEventListener('storage', (e) => {
        if (e.key === 'darkMode') {
            applyTheme(e.newValue === 'true');
        }
    });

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
}

async function loadExamHistory() {
    const historyTable = document.getElementById('historyTableBody');
    if (!historyTable) return;

    const user = getAuthUser();
    if (!user) return;

    historyTable.innerHTML = Array.from({ length: 4 }, () => `
        <tr aria-hidden="true">
            <td><div class="vm-s-259 vm-skeleton"></div></td>
            <td><div class="vm-s-260 vm-skeleton"></div></td>
            <td><div class="vm-s-261 vm-skeleton"></div></td>
            <td><div class="vm-s-262 vm-skeleton"></div></td>
        </tr>
    `).join('');

    let history = [];
    const cfg = window.VERBMASTER_API;
    try {
        const token = user.Token || user.token || '';
        if (cfg && !cfg.shouldTryBackend) throw new Error('Static demo mode');
        const response = await fetch(`${(cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api'}/History/user/${user.Id || user.id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
            const apiHistory = await response.json();
            const localHistory = JSON.parse(localStorage.getItem(`quizHistory_${user.Id || user.id}`)) || [];

            // Merge histories to preserve offline/unsynced exams
            const mergedHistory = [...apiHistory];
            const apiDates = new Set(apiHistory.map(h => new Date(h.date || h.Date).getTime()));

            for (const record of localHistory) {
                const recordTime = new Date(record.date || record.Date).getTime();
                if (!apiDates.has(recordTime) && !isNaN(recordTime)) {
                    mergedHistory.push(record);
                    apiDates.add(recordTime);
                }
            }

            mergedHistory.sort((a, b) => new Date(b.date || b.Date).getTime() - new Date(a.date || a.Date).getTime());
            history = mergedHistory.slice(0, 50);

            // Update local backup
            localStorage.setItem(`quizHistory_${user.Id || user.id}`, JSON.stringify(history));
        } else {
            throw new Error('API history fetch failed');
        }
    } catch (e) {
        console.warn('Falling back to local history:', e);
        history = JSON.parse(localStorage.getItem(`quizHistory_${user.Id || user.id}`)) || [];
    }

    // Re-compute streak after merging histories and sync reset to DB if expired
    const statsStreakEl = document.getElementById('statsStreak');
    const mergedStreak = computeStreakFromHistory(history);
    if (statsStreakEl) {
        statsStreakEl.textContent = mergedStreak;
    }

    const storedStreak = Number(user.Streak ?? user.streak ?? 0);
    if (storedStreak !== mergedStreak) {
        user.Streak = mergedStreak;
        user.streak = mergedStreak;
        try {
            localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify(user))));
        } catch { }

        if ((!cfg || cfg.shouldTryBackend) && cfg && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
            fetch(`${(cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api'}/Auth/update-stats`, {
                method: 'PUT',
                credentials: 'include',
                headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                body: JSON.stringify({
                    Id: user.Id || user.id,
                    VerbsLearned: user.VerbsLearned || user.verbsLearned || 0,
                    ExamsTakenIncrement: 0,
                    Streak: mergedStreak
                })
            }).catch(() => { });
        }
    }

    if (history.length === 0) {
        historyTable.innerHTML = `<tr><td colspan="4" class="vm-s-110" data-i18n="profile-no-exams">${t('profile-no-exams')}</td></tr>`;
        const bestScoreEl = document.getElementById('statsBestScore');
        if (bestScoreEl) bestScoreEl.textContent = '0/10';
        return;
    }

    historyTable.innerHTML = history.map(exam => {
        const typeRaw = exam.type || exam.Type || '';
        let typeKey = typeRaw.toLowerCase() === 'formas verbales' ? 'forms'
            : typeRaw.toLowerCase() === 'traducción' ? 'trans'
                : typeRaw.toLowerCase() === 'arrastrar para aprender' ? 'match'
                    : typeRaw.toLowerCase();

        // Try translation, fallback to raw
        let typeDisplay = t(`quiz-mode-${typeKey}`);
        if (!typeDisplay || typeDisplay.startsWith('quiz-mode-')) typeDisplay = typeRaw;

        return `
        <tr>
            <td>${escapeNotifHtml(formatDate(exam.date || exam.Date))}</td>
            <td>${escapeNotifHtml(typeDisplay)}</td>
            <td><span class="score-badge ${getScoreClass(exam.score || exam.Score)}">${escapeNotifHtml(exam.score || exam.Score)}</span></td>
            <td>${escapeNotifHtml(exam.status || exam.Status)}</td>
        </tr>
        `;
    }).join('');

    updateActivityList(history);

    // Calculate and update best score
    if (history.length > 0) {
        let maxScore = 0;
        let bestScoreText = '0/10';

        history.forEach(exam => {
            const scoreStr = exam.score || exam.Score;
            const [score, total] = scoreStr.split('/').map(Number);
            if (score > maxScore) {
                maxScore = score;
                bestScoreText = scoreStr;
            }
        });

        const bestScoreEl = document.getElementById('statsBestScore');
        if (bestScoreEl) bestScoreEl.textContent = bestScoreText;
    }

    if (typeof renderHistoryChart === 'function') {
        renderHistoryChart(history);
    }
}

let historyChartInstance = null;
function renderHistoryChart(history) {
    const canvas = document.getElementById('historyChart');
    if (!canvas) return;

    // Sort history by date ascending for the chart
    const sortedHistory = [...history].sort((a, b) => new Date(a.date || a.Date) - new Date(b.date || b.Date)).slice(-15); // Last 15 exams

    const labels = sortedHistory.map(h => formatDate(h.date || h.Date));
    const dataPoints = sortedHistory.map(h => {
        const [score, total] = (h.score || h.Score).split('/').map(Number);
        return (score / total) * 10; // Convert to 0-10 scale
    });

    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#E5E5EA' : '#8E8E93';
    const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';

    const ctx = canvas.getContext('2d');

    if (historyChartInstance) {
        historyChartInstance.destroy();
    }

    // Gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, 250);
    gradient.addColorStop(0, 'rgba(0, 122, 255, 0.5)'); // Apple Blue
    gradient.addColorStop(1, 'rgba(0, 122, 255, 0.0)');

    historyChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: currentLang === 'es' ? 'Puntuación' : 'Score',
                data: dataPoints,
                borderColor: '#007AFF', // Solid Apple Blue
                backgroundColor: gradient,
                borderWidth: 3,
                pointBackgroundColor: '#FFFFFF',
                pointBorderColor: '#007AFF',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                fill: true,
                tension: 0.4 // Smooth Apple-style curves
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    min: 0,
                    max: 10,
                    grid: { color: gridColor, drawBorder: false },
                    ticks: { color: textColor, font: { family: 'inherit' } }
                },
                x: {
                    grid: { display: false, drawBorder: false },
                    ticks: { color: textColor, font: { family: 'inherit' }, maxTicksLimit: 7 }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: isDark ? 'rgba(28,28,30,0.9)' : 'rgba(255,255,255,0.9)',
                    titleColor: isDark ? '#FFFFFF' : '#000000',
                    bodyColor: isDark ? '#FFFFFF' : '#000000',
                    borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
                    borderWidth: 1,
                    padding: 10,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        label: function (context) {
                            return `${context.parsed.y}/10`;
                        }
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index',
            },
        }
    });
}

async function updateLevelStats() {
    const user = getAuthUser();
    const history = JSON.parse(localStorage.getItem(`quizHistory_${user.Id || user.id}`)) || [];
    const levelValue = document.getElementById('currentLevelValue');
    const levelName = document.getElementById('currentLevelName');
    const levelCard = document.getElementById('levelCard');

    if (!levelValue || !levelName) return;

    const totalExams = history.length;
    
    let level = "A1";
    let name = currentLang === 'es' ? "Principiante" : "Beginner";
    let color = "linear-gradient(135deg, #007AFF 0%, #00C7BE 100%)";

    if (totalExams > 0) {
        // Sort descending to get the most recent exams
        const sorted = [...history].sort((a, b) => new Date(b.date || b.Date) - new Date(a.date || a.Date));
        
        // Calculate moving average of the last 20 exams (Current Proficiency)
        // This is mathematically correct for dynamic language placement testing
        const recent = sorted.slice(0, 20);
        let totalScore = 0;
        
        recent.forEach(h => {
            const scoreStr = h.score || h.Score || "0/1";
            if (scoreStr.includes('/')) {
                const [score, total] = scoreStr.split('/').map(Number);
                if (total > 0) totalScore += (score / total) * 100; // scale to 0-100%
            }
        });
        const currentAccuracy = recent.length > 0 ? (totalScore / recent.length) : 0;

        // Base Proficiency Grade (CEFR Boundaries)
        let baseIndex = 0;
        if (currentAccuracy >= 40) baseIndex = 1; // A2
        if (currentAccuracy >= 60) baseIndex = 2; // B1
        if (currentAccuracy >= 75) baseIndex = 3; // B2
        if (currentAccuracy >= 85) baseIndex = 4; // C1
        if (currentAccuracy >= 95) baseIndex = 5; // C2

        // Volume Experience (Language schools require minimum study exams/hours)
        let volumeIndex = 0;
        if (totalExams >= 5) volumeIndex = 1;
        if (totalExams >= 15) volumeIndex = 2;
        if (totalExams >= 30) volumeIndex = 3;
        if (totalExams >= 50) volumeIndex = 4;
        if (totalExams >= 80) volumeIndex = 5;

        // Final level is the minimum of their capability vs experience ceiling
        const finalIndex = Math.min(baseIndex, volumeIndex);

        const levelData = [
            { lvl: "A1", es: "Principiante", en: "Beginner", col: "linear-gradient(135deg, #007AFF 0%, #00C7BE 100%)" },
            { lvl: "A2", es: "Elemental", en: "Elementary", col: "linear-gradient(135deg, #34C759 0%, #00C7BE 100%)" },
            { lvl: "B1", es: "Intermedio", en: "Intermediate", col: "linear-gradient(135deg, #FF9500 0%, #FFCC00 100%)" },
            { lvl: "B2", es: "Intermedio Alto", en: "Upper Intermediate", col: "linear-gradient(135deg, #FF3B30 0%, #FF9500 100%)" },
            { lvl: "C1", es: "Avanzado", en: "Advanced", col: "linear-gradient(135deg, #AF52DE 0%, #FF2D55 100%)" },
            { lvl: "C2", es: "Maestría", en: "Mastery", col: "linear-gradient(135deg, #5856D6 0%, #AF52DE 100%)" }
        ];

        level = levelData[finalIndex].lvl;
        name = currentLang === 'es' ? levelData[finalIndex].es : levelData[finalIndex].en;
        color = levelData[finalIndex].col;
    }

    levelValue.textContent = level;
    levelName.textContent = name;
    if (levelCard) levelCard.style.background = color;

    // Update Progress Bars based on real counts
    updateProgressBars(history);
}

function updateProgressBars(history) {
    // In a real app we'd filter verbs by difficulty.
    // Since we don't have the verb list here, we approximate or use hardcoded data
    // For now, let's keep them as visual indicators or use counts if available
}

function updateActivityList(history) {
    const list = document.getElementById('activityList');
    if (!list) return;

    if (history.length === 0) {
        list.innerHTML = `<div class="empty-state" data-i18n="profile-no-activity">${t('profile-no-activity')}</div>`;
        return;
    }

    // Show last 3 activities
    const recent = history.slice(-3).reverse();
    list.innerHTML = recent.map(h => {
        const scoreStr = h.score || h.Score || "0/1";
        const scoreVal = scoreStr.includes('/') ? Number(scoreStr.split('/')[0]) : 0;
        const typeRaw = h.type || h.Type || '';
        let typeKey = typeRaw.toLowerCase() === 'formas verbales' ? 'forms'
            : typeRaw.toLowerCase() === 'traducción' ? 'trans'
                : typeRaw.toLowerCase() === 'arrastrar para aprender' ? 'match'
                    : typeRaw.toLowerCase();

        let typeDisplay = t(`quiz-mode-${typeKey}`);
        if (!typeDisplay || typeDisplay.startsWith('quiz-mode-')) typeDisplay = typeRaw;

        return `
        <div class="vm-s-263 activity-item">
            <div class="vm-act-icon ${scoreVal > 7 ? 'vm-act-icon-ok' : 'vm-act-icon-err'}">
                <i class="fa-solid ${scoreVal > 7 ? 'fa-check' : 'fa-xmark'}"></i>
            </div>
            <div class="vm-s-264">
                <div class="vm-s-265">${escapeNotifHtml(typeDisplay)}</div>
                <div class="vm-s-266">${escapeNotifHtml(formatDate(h.date || h.Date))}</div>
            </div>
            <div class="vm-s-267">${escapeNotifHtml(scoreStr)}</div>
        </div>
        `;
    }).join('');
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(currentLang === 'es' ? 'es-ES' : 'en-US', options);
}

function getScoreClass(scoreStr) {
    const [score, total] = scoreStr.split('/').map(Number);
    const percentage = (score / total) * 100;
    if (percentage >= 90) return 'score-high';
    if (percentage >= 70) return 'score-mid';
    return 'score-low';
}

function logout() {
    if (window.auth && typeof window.auth.logout === 'function') {
        window.auth.logout();
        return;
    }
    localStorage.removeItem('verbmaster_user');
    window.location.href = 'login.html';
}

// =========================================================
// Notifications Center Logic (MongoDB Atlas via Node.js/Express/Mongoose)
// =========================================================
const NOSQL_NOTIF_API = (window.VERBMASTER_API && window.VERBMASTER_API.NOSQL_NOTIF_BASE) || 'http://127.0.0.1:4000/api/notifications';
const SQL_PROXY_NOTIF_API = ((window.VERBMASTER_API && window.VERBMASTER_API.SQL_BASE) || 'http://127.0.0.1:5000/api') + '/Notifications';

let cachedNotifications = [];
let currentNotifFilter = 'all';

function escapeNotifHtml(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizeNotification(n) {
    return {
        id: n._id ?? n.Id ?? n.id,
        usuarioId: n.usuarioId ?? n.UserId ?? n.userId,
        tipo: (n.tipo ?? n.Type ?? n.type ?? 'sistema').toLowerCase(),
        titulo: n.titulo ?? n.Title ?? n.title ?? 'Aviso de VerbMaster',
        mensaje: n.mensaje ?? n.Message ?? n.message ?? '',
        datos: n.datos ?? n.Datos ?? {},
        leida: Boolean(n.leida ?? n.IsRead ?? n.isRead ?? false),
        fechaCreacion: n.fechaCreacion ?? n.CreatedAt ?? n.createdAt
    };
}

async function fetchNotifEndpoint(path, options = {}) {
    const cfg = window.VERBMASTER_API;
    if (cfg && cfg.shouldTryNotifBackend) {
        try {
            const res = await fetch(`${NOSQL_NOTIF_API}${path}`, options);
            if (res.ok) return res;
        } catch { }
    }
    if (!cfg || cfg.shouldTryBackend) {
        return fetch(`${SQL_PROXY_NOTIF_API}${path}`, options);
    }
    throw new Error('Offline notification fallback');
}

async function syncUserVerbsSummary() {
    const user = getAuthUser();
    if (!user) return;
    const userId = user.Id || user.id;
    const token = user.Token || user.token || '';
    const cfg = window.VERBMASTER_API;
    if (!userId) return;

    if (cfg && cfg.shouldTryBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        try {
            const res = await fetch(`${cfg.SQL_BASE}/UserVerbs/user/${userId}`, {
                credentials: 'include',
                headers: cfg.buildAuthHeaders({}, user)
            });
            if (res.ok) {
                const items = await res.json();
                const learned = Array.isArray(items) ? items.filter(x => (x.Status ?? x.status) === 'Aprendido').length : 0;
                const statsVerbsEl = document.getElementById('statsVerbs');
                if (statsVerbsEl && learned > 0) {
                    statsVerbsEl.textContent = Math.max(learned, parseInt(statsVerbsEl.textContent || '0', 10));
                }
                return;
            }
        } catch { }
    }

    try {
        const localLearned = JSON.parse(localStorage.getItem(`verbmaster_learned_${userId}`) || '[]');
        const statsVerbsEl = document.getElementById('statsVerbs');
        if (statsVerbsEl && Array.isArray(localLearned) && localLearned.length > 0) {
            statsVerbsEl.textContent = Math.max(localLearned.length, parseInt(statsVerbsEl.textContent || '0', 10));
        }
    } catch { }
}

async function loadNotifications() {
    syncUserVerbsSummary();

    const user = getAuthUser();
    if (!user) return;

    const userId = user.Id || user.id;
    const token = user.Token || user.token || '';
    const cfg = window.VERBMASTER_API;

    try {
        const res = await fetchNotifEndpoint(`/user/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Error al cargar notificaciones');
        const raw = await res.json();
        cachedNotifications = Array.isArray(raw) ? raw.map(normalizeNotification) : [];
    } catch (err) {
        console.warn('Notifications fetch fallback:', err);
        const demo = cfg ? cfg.getStoredList(`verbmaster_demo_notifs_${userId}`, cfg.DEMO_NOTIFICATIONS) : [];
        cachedNotifications = demo.map(normalizeNotification);
    }
    updateNotificationBadges();
    renderNotifications();
}

function updateNotificationBadges() {
    const unreadCount = cachedNotifications.filter(n => !n.leida).length;
    const sideBadge = document.getElementById('notifSidebarBadge');
    const headerBadge = document.getElementById('profileHeaderNotifBadge');

    if (sideBadge) {
        sideBadge.textContent = unreadCount;
        sideBadge.style.display = unreadCount > 0 ? 'inline-block' : 'none';
    }
    if (headerBadge) {
        headerBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
        headerBadge.style.display = unreadCount > 0 ? 'flex' : 'none';
    }
}

window.setNotifFilter = function (filter, btn) {
    currentNotifFilter = filter;
    document.querySelectorAll('.notif-filter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderNotifications();
};

function renderDatosChips(datos) {
    if (!datos || typeof datos !== 'object') return '';
    const chips = [];
    if (datos.score) chips.push(`Puntaje: ${datos.score}`);
    if (datos.status) chips.push(datos.status);
    if (datos.streakDays) chips.push(`${datos.streakDays} días de racha`);
    if (datos.verbName) chips.push(`Verbo: ${datos.verbName}`);
    if (datos.level) chips.push(`Nivel: ${datos.level}`);
    return chips.map(c => `<span class="notif-data-chip">${escapeNotifHtml(c)}</span>`).join('');
}

function renderNotifications() {
    const listEl = document.getElementById('notificationsList');
    if (!listEl) return;

    const items = currentNotifFilter === 'unread'
        ? cachedNotifications.filter(n => !n.leida)
        : cachedNotifications;

    if (!items.length) {
        listEl.innerHTML = `
            <div class="vm-s-268">
                <i class="vm-s-269 fa-regular fa-bell-slash"></i>
                <div>${currentNotifFilter === 'unread' ? 'No tienes notificaciones sin leer.' : 'No tienes notificaciones todavía.'}</div>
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

    listEl.innerHTML = items.map(n => {
        const id = String(n.id);
        const meta = iconMap[n.tipo] || iconMap.sistema;
        const dateLabel = n.fechaCreacion
            ? new Date(n.fechaCreacion).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })
            : '';

        return `
            <div class="notif-card ${n.leida ? '' : 'unread'}">
                <div class="notif-icon-box ${meta.cls}">
                    <i class="fa-solid ${meta.icon}"></i>
                </div>
                <div class="notif-body">
                    <div class="notif-title-row">
                        ${!n.leida ? '<span class="notif-unread-dot" title="No leída"></span>' : ''}
                        <span class="notif-title">${escapeNotifHtml(n.titulo)}</span>
                    </div>
                    <div class="notif-msg">${escapeNotifHtml(n.mensaje)}</div>
                    <div class="notif-meta-row">
                        <span class="notif-time"><i class="fa-regular fa-clock"></i> ${escapeNotifHtml(dateLabel)}</span>
                        ${renderDatosChips(n.datos)}
                    </div>
                </div>
                <div class="notif-actions">
                    ${!n.leida ? `<button type="button" class="btn-icon-action btn-icon-edit" title="Marcar como leída" data-notif-action="read" data-id="${escapeNotifHtml(id)}"><i class="fa-solid fa-check"></i></button>` : ''}
                    <button type="button" class="btn-icon-action btn-icon-delete" title="Eliminar" data-notif-action="delete" data-id="${escapeNotifHtml(id)}"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;
    }).join('');
    if (!container.dataset.notifDelegated) {
        container.dataset.notifDelegated = '1';
        container.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-notif-action]');
            if (!btn) return;
            const nid = btn.getAttribute('data-id');
            if (btn.getAttribute('data-notif-action') === 'read') window.markNotificationRead(nid);
            else if (btn.getAttribute('data-notif-action') === 'delete') window.deleteNotification(nid);
        });
    }
}

function persistDemoNotifs(userId) {
    const cfg = window.VERBMASTER_API;
    if (!cfg) return;
    cfg.saveStoredList(
        `verbmaster_demo_notifs_${userId}`,
        cachedNotifications.map(n => ({
            _id: n.id,
            usuarioId: n.usuarioId ?? userId,
            tipo: n.tipo,
            titulo: n.titulo,
            mensaje: n.mensaje,
            datos: n.datos,
            leida: n.leida,
            fechaCreacion: n.fechaCreacion
        }))
    );
}

window.markNotificationRead = async function (id) {
    const user = getAuthUser();
    if (!user) return;
    const userId = user.Id || user.id;
    const token = user.Token || user.token || '';
    const markLocal = () => {
        const target = cachedNotifications.find(n => String(n.id) === String(id));
        if (target) target.leida = true;
        persistDemoNotifs(userId);
        updateNotificationBadges();
        renderNotifications();
    };
    try {
        const res = await fetchNotifEndpoint(`/${encodeURIComponent(id)}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) markLocal();
    } catch {
        markLocal();
    }
};

window.markAllNotificationsRead = async function () {
    const user = getAuthUser();
    if (!user) return;
    const userId = user.Id || user.id;
    const token = user.Token || user.token || '';
    const markAllLocal = () => {
        cachedNotifications.forEach(n => { n.leida = true; });
        persistDemoNotifs(userId);
        updateNotificationBadges();
        renderNotifications();
    };
    try {
        const res = await fetchNotifEndpoint(`/user/${userId}/read-all`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) markAllLocal();
    } catch {
        markAllLocal();
    }
};

window.deleteNotification = async function (id) {
    const user = getAuthUser();
    if (!user) return;
    const userId = user.Id || user.id;
    const token = user.Token || user.token || '';
    const removeLocal = () => {
        cachedNotifications = cachedNotifications.filter(n => String(n.id) !== String(id));
        persistDemoNotifs(userId);
        updateNotificationBadges();
        renderNotifications();
    };
    try {
        const res = await fetchNotifEndpoint(`/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) removeLocal();
    } catch {
        removeLocal();
    }
};

// =========================================================
// 1. Quiz Attempts Review (MongoDB quiz_attempts)
// =========================================================
let cachedQuizAttempts = [];

window.loadQuizReview = async function () {
    const user = getAuthUser();
    const listEl = document.getElementById('quizAttemptsList');
    if (!user || !listEl) return;

    listEl.innerHTML = Array.from({ length: 3 }, () => `
        <div class="attempt-card vm-skeleton-card" aria-hidden="true">
            <div class="vm-s-270">
                <div class="vm-s-218">
                    <div class="vm-s-271 vm-skeleton"></div>
                    <div class="vm-s-272 vm-skeleton"></div>
                </div>
                <div class="vm-s-273 vm-skeleton"></div>
            </div>
        </div>
    `).join('');

    const uid = user.Id || user.id;
    const token = user.Token || user.token || '';
    const cfg = window.VERBMASTER_API;
    let attempts = [];
    let weakVerbs = [];

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        try {
            const res = await fetch(`${cfg.NOSQL_BASE}/quiz-attempts/user/${uid}`, {
                credentials: 'include',
                headers: cfg.buildAuthHeaders({}, user)
            });
            if (res.ok) {
                const data = await res.json();
                attempts = Array.isArray(data.attempts) ? data.attempts : [];
                weakVerbs = Array.isArray(data.weakVerbs) ? data.weakVerbs : [];
            }
        } catch { }
    }

    if (attempts.length === 0) {
        try {
            const local = JSON.parse(localStorage.getItem(`verbmaster_demo_attempts_${uid}`) || '[]');
            if (Array.isArray(local)) attempts = local;
        } catch { }
        const failedCounts = {};
        attempts.forEach(a => {
            (a.respuestas || []).forEach(r => {
                if (!r.isCorrect && r.verbName) failedCounts[r.verbName] = (failedCounts[r.verbName] || 0) + 1;
            });
        });
        weakVerbs = Object.entries(failedCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([verbName, errors]) => ({ verbName, errors }));
    }

    cachedQuizAttempts = attempts;
    const totalEl = document.getElementById('reviewTotalAttempts');
    const avgEl = document.getElementById('reviewAvgAccuracy');
    const weakCountEl = document.getElementById('reviewWeakCount');
    if (totalEl) totalEl.textContent = attempts.length;
    if (avgEl) {
        const avg = attempts.length > 0
            ? Math.round(attempts.reduce((s, a) => s + Number(a.porcentaje || 0), 0) / attempts.length)
            : 0;
        avgEl.textContent = `${avg}%`;
    }
    if (weakCountEl) weakCountEl.textContent = weakVerbs.length;

    try {
        localStorage.setItem(`verbmaster_weak_verbs_${uid}`, JSON.stringify(weakVerbs));
    } catch { }

    const weakBox = document.getElementById('reviewWeakVerbsBox');
    const weakChips = document.getElementById('reviewWeakVerbsChips');
    if (weakBox && weakChips) {
        if (weakVerbs.length > 0) {
            weakBox.style.display = 'block';
            const headerRow = weakBox.querySelector('.review-weak-header');
            if (!headerRow) {
                const titleEl = weakBox.querySelector('h4');
                if (titleEl) {
                    const wrap = document.createElement('div');
                    wrap.className = 'review-weak-header';
                    titleEl.style.margin = '0';
                    titleEl.parentNode.insertBefore(wrap, titleEl);
                    wrap.appendChild(titleEl);
                    const practiceLink = document.createElement('a');
                    practiceLink.href = 'quizz.html?mode=repasar';
                    practiceLink.className = 'btn-practice-weak';
                    practiceLink.innerHTML = '<i class="fa-solid fa-play"></i> Practicar errores';
                    wrap.appendChild(practiceLink);
                }
            }
            weakChips.innerHTML = weakVerbs.map(w => `
                <span class="badge-pill badge-irregular">${escapeNotifHtml(w.verbName)} · ${w.errors} error(es)</span>
            `).join('');
        } else {
            weakBox.style.display = 'none';
        }
    }

    if (attempts.length === 0) {
        listEl.innerHTML = `
            <div class="vm-s-274">
                <i class="vm-s-275 fa-solid fa-clipboard-question"></i>
                <div>Aún no tienes intentos detallados. Completa un quiz para revisar aquí cada respuesta.</div>
            </div>
        `;
        return;
    }

    listEl.innerHTML = attempts.map((att, idx) => {
        const id = att._id || `att-${idx}`;
        const pct = Math.round(Number(att.porcentaje || 0));
        const dateStr = att.fechaCreacion ? new Date(att.fechaCreacion).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : '';
        const answers = Array.isArray(att.respuestas) ? att.respuestas : [];
        return `
            <div class="attempt-card">
                <div class="vm-s-276">
                    <div>
                        <div class="vm-s-206">${escapeNotifHtml(att.modoLabel || att.modo)} <span class="notif-data-chip">${escapeNotifHtml(att.nivel || 'todos')}</span></div>
                        <div class="vm-s-277">
                            <i class="fa-regular fa-clock"></i> ${escapeNotifHtml(dateStr)} · ${att.duracionSegundos || 0}s
                        </div>
                    </div>
                    <div class="vm-s-278">
                        <span class="score-badge ${pct >= 70 ? 'score-high' : pct >= 60 ? 'score-mid' : 'score-low'}">${att.puntaje}/${att.totalPreguntas} (${pct}%)</span>
                        <button type="button" class="vm-s-236 btn-secondary-ios" data-attempt-action="toggle" data-id="${escapeNotifHtml(id)}">
                            <i class="fa-solid fa-eye"></i> Respuestas (${answers.length})
                        </button>
                    </div>
                </div>
                <div id="attempt-details-${escapeNotifHtml(id)}" class="vm-s-279">
                    ${answers.length === 0 ? '<div class="vm-s-280">Sin detalle de preguntas en este intento.</div>' : answers.map((r, qIdx) => `
                        <div class="vm-ans-row ${r.isCorrect ? 'vm-ans-row-ok' : 'vm-ans-row-err'}">
                            <div class="vm-s-281">
                                <div>
                                    <strong>#${qIdx + 1} ${escapeNotifHtml(r.verbName || '')}</strong>
                                    <span class="vm-s-282">${r.prompt ? '— ' + escapeNotifHtml(r.prompt) : ''}</span>
                                    <div class="vm-s-283">
                                        Tu respuesta: <b>${escapeNotifHtml(r.userAnswer || '-')}</b>
                                        ${!r.isCorrect ? ` · Correcta: <b class="vm-s-284">${escapeNotifHtml(r.correctAnswer)}</b>` : ''}
                                    </div>
                                </div>
                                <div class="vm-s-285">
                                    ${!r.isCorrect ? `<button type="button" data-attempt-action="explain" data-idx="${idx}" data-qidx="${qIdx}" class="vm-s-286 ai-action-pill">Explicar</button>` : ''}
                                    <i class="fa-solid ${r.isCorrect ? 'fa-circle-check vm-ans-icon-ok' : 'fa-circle-xmark vm-ans-icon-err'} vm-ans-icon-lg"></i>
                                </div>
                            </div>
                            <div id="rev-ai-${idx}-${qIdx}" class="vm-s-287"></div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }).join('');
    if (!listEl.dataset.attemptsDelegated) {
        listEl.dataset.attemptsDelegated = '1';
        listEl.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-attempt-action]');
            if (!btn) return;
            const action = btn.getAttribute('data-attempt-action');
            if (action === 'toggle') window.toggleAttemptDetails(btn.getAttribute('data-id'));
            else if (action === 'explain') window.explainReviewError(Number(btn.getAttribute('data-idx')), Number(btn.getAttribute('data-qidx')), btn);
        });
    }
};

window.toggleAttemptDetails = function (id) {
    const el = document.getElementById(`attempt-details-${id}`);
    if (!el) return;
    el.style.display = el.style.display === 'none' ? 'block' : 'none';
};

window.explainReviewError = async function (attemptIdx, qIdx, btnEl) {
    const att = cachedQuizAttempts[attemptIdx];
    const ans = att && Array.isArray(att.respuestas) ? att.respuestas[qIdx] : null;
    const box = document.getElementById(`rev-ai-${attemptIdx}-${qIdx}`);
    const cfg = window.VERBMASTER_API;
    if (!ans || !box || !cfg || !cfg.requestAiExplain) return;

    box.style.display = 'block';
    box.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Consultando a Gemini IA...`;
    if (btnEl) btnEl.disabled = true;

    try {
        const data = await cfg.requestAiExplain({
            mode: att.modo || 'formas',
            verbName: ans.verbName,
            translation: ans.translation,
            prompt: ans.prompt,
            userAnswer: ans.userAnswer,
            correctAnswer: ans.correctAnswer
        });
        const badge = data.source === 'mongodb-cache' ? 'Caché MongoDB' : 'Gemini IA';
        box.innerHTML = `
            <div><strong>${escapeNotifHtml(badge)}:</strong> ${escapeNotifHtml(data.explanation || '')}</div>
            ${data.rule ? `<div class="vm-s-288"><b>Regla:</b> ${escapeNotifHtml(data.rule)}</div>` : ''}
            ${data.mnemonic ? `<div class="vm-s-289"><b>Truco:</b> ${escapeNotifHtml(data.mnemonic)}</div>` : ''}
        `;
    } catch (err) {
        box.innerHTML = `<span class="vm-s-253">${escapeNotifHtml(err.message || 'No se pudo consultar la IA.')}</span>`;
    } finally {
        if (btnEl) btnEl.disabled = false;
    }
};

// =========================================================
// 2. Study Notebook & Custom Decks (MongoDB study_notes)
// =========================================================
let cachedStudyNotes = [];

window.loadStudyNotes = async function () {
    const user = getAuthUser();
    const grid = document.getElementById('studyNotesGrid');
    if (!user || !grid) return;

    grid.innerHTML = Array.from({ length: 3 }, () => `
        <div class="study-note-card vm-skeleton-card" aria-hidden="true">
            <div class="vm-s-290 vm-skeleton"></div>
            <div class="vm-s-291 vm-skeleton"></div>
            <div class="vm-s-292 vm-skeleton"></div>
        </div>
    `).join('');

    const uid = user.Id || user.id;
    const token = user.Token || user.token || '';
    const cfg = window.VERBMASTER_API;
    let notes = [];
    let loadedFromServer = false;

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        try {
            const res = await fetch(`${cfg.NOSQL_BASE}/study-notes/user/${uid}`, {
                credentials: 'include',
                headers: cfg.buildAuthHeaders({}, user)
            });
            if (res.ok) {
                const data = await res.json();
                notes = Array.isArray(data.notes) ? data.notes : [];
                loadedFromServer = true;
            }
        } catch { }
    }

    if (!loadedFromServer && cfg) {
        notes = cfg.getStoredList(`verbmaster_demo_notes_${uid}`, [
            {
                _id: 'demo-note-1',
                usuarioId: uid,
                verbName: 'speak',
                titulo: 'Recordar speak / spoke / spoken',
                contenido: 'Cambia la vocal a "o" en pasado y agrega -n en participio.',
                ejemploPropio: 'We spoke in English during class.',
                mazo: 'Irregulares Clave',
                etiquetas: ['irregular', 'intermedio'],
                favorito: true,
                fechaActualizacion: new Date().toISOString()
            }
        ]);
    }

    cachedStudyNotes = notes;
    populateNoteDeckFilter();
    renderStudyNotes();
};

function populateNoteDeckFilter() {
    const select = document.getElementById('noteDeckFilter');
    if (!select) return;
    const prev = select.value || 'all';
    const decks = [...new Set(cachedStudyNotes.map(n => n.mazo || 'General'))];
    select.innerHTML = `<option value="all">Todos los mazos (${cachedStudyNotes.length})</option>` +
        decks.map(d => `<option value="${escapeNotifHtml(d)}">${escapeNotifHtml(d)}</option>`).join('');
    if ([...select.options].some(o => o.value === prev)) select.value = prev;
}

window.renderStudyNotes = function () {
    const grid = document.getElementById('studyNotesGrid');
    if (!grid) return;
    const search = (document.getElementById('noteSearchInput')?.value || '').trim().toLowerCase();
    const deck = document.getElementById('noteDeckFilter')?.value || 'all';

    const filtered = cachedStudyNotes.filter(n => {
        const matchDeck = deck === 'all' || (n.mazo || 'General') === deck;
        const haystack = `${n.titulo || ''} ${n.contenido || ''} ${n.verbName || ''} ${n.ejemploPropio || ''} ${(n.etiquetas || []).join(' ')}`.toLowerCase();
        return matchDeck && (!search || haystack.includes(search));
    });

    if (!filtered.length) {
        grid.innerHTML = `
            <div class="vm-s-293">
                <i class="vm-s-275 fa-regular fa-note-sticky"></i>
                <div>No tienes notas con este filtro. Crea una nueva o guarda una desde cualquier verbo del catálogo.</div>
            </div>
        `;
        return;
    }

    grid.innerHTML = filtered.map(n => {
        const id = String(n._id || n.id);
        const tags = Array.isArray(n.etiquetas) ? n.etiquetas : [];
        return `
            <div class="study-note-card">
                <div class="vm-s-294">
                    <span class="notif-data-chip">${escapeNotifHtml(n.mazo || 'General')}</span>
                    <div class="vm-s-295">
                        <button type="button" class="btn-icon-action ${n.favorito ? 'vm-fav-active' : 'vm-fav-muted'}" title="Favorito" data-note-action="favorite" data-id="${escapeNotifHtml(id)}">
                            <i class="fa-${n.favorito ? 'solid' : 'regular'} fa-star"></i>
                        </button>
                        <button type="button" class="btn-icon-action btn-icon-edit" title="Editar" data-note-action="edit" data-id="${escapeNotifHtml(id)}"><i class="fa-solid fa-pen"></i></button>
                        <button type="button" class="btn-icon-action btn-icon-delete" title="Eliminar" data-note-action="delete" data-id="${escapeNotifHtml(id)}"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
                <div class="vm-s-206">${escapeNotifHtml(n.titulo)}</div>
                ${n.verbName ? `<div class="vm-s-296"><i class="fa-solid fa-book"></i> Verbo: ${escapeNotifHtml(n.verbName)}</div>` : ''}
                <div class="vm-s-297">${escapeNotifHtml(n.contenido)}</div>
                ${n.ejemploPropio ? `<div class="vm-s-298">"${escapeNotifHtml(n.ejemploPropio)}"</div>` : ''}
                ${tags.length ? `<div class="vm-s-299">${tags.map(tg => `<span class="vm-s-300">#${escapeNotifHtml(tg)}</span>`).join('')}</div>` : ''}
            </div>
        `;
    }).join('');
    if (!grid.dataset.notesDelegated) {
        grid.dataset.notesDelegated = '1';
        grid.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-note-action]');
            if (!btn) return;
            const nid = btn.getAttribute('data-id');
            const action = btn.getAttribute('data-note-action');
            if (action === 'favorite') window.toggleNoteFavorite(nid);
            else if (action === 'edit') window.openNoteModal(nid);
            else if (action === 'delete') window.deleteStudyNote(nid);
        });
    }
};

window.openNoteModal = function (id = null) {
    const modal = document.getElementById('studyNoteModal');
    const titleEl = document.getElementById('studyNoteModalTitle');
    document.getElementById('noteEditId').value = id || '';

    if (id) {
        const n = cachedStudyNotes.find(x => String(x._id || x.id) === String(id));
        if (!n) return;
        titleEl.textContent = 'Editar Nota';
        document.getElementById('noteTitle').value = n.titulo || '';
        document.getElementById('noteDeck').value = n.mazo || 'General';
        document.getElementById('noteVerbName').value = n.verbName || '';
        document.getElementById('noteTags').value = (n.etiquetas || []).join(', ');
        document.getElementById('noteContent').value = n.contenido || '';
        document.getElementById('noteExample').value = n.ejemploPropio || '';
    } else {
        titleEl.textContent = 'Nueva Nota de Estudio';
        document.getElementById('studyNoteForm').reset();
        document.getElementById('noteDeck').value = 'General';
    }
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);
};

window.closeNoteModal = function () {
    const modal = document.getElementById('studyNoteModal');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 250);
};

window.submitStudyNoteForm = async function (e) {
    e.preventDefault();
    const user = getAuthUser();
    if (!user) return;
    const uid = user.Id || user.id;
    const token = user.Token || user.token || '';
    const cfg = window.VERBMASTER_API;
    const editId = document.getElementById('noteEditId').value;

    const payload = {
        titulo: document.getElementById('noteTitle').value.trim(),
        mazo: document.getElementById('noteDeck').value.trim() || 'General',
        verbName: document.getElementById('noteVerbName').value.trim(),
        etiquetas: document.getElementById('noteTags').value.split(',').map(s => s.trim()).filter(Boolean),
        contenido: document.getElementById('noteContent').value.trim(),
        ejemploPropio: document.getElementById('noteExample').value.trim()
    };

    const saveLocal = (savedDoc = null) => {
        if (editId) {
            const idx = cachedStudyNotes.findIndex(x => String(x._id || x.id) === String(editId));
            if (idx >= 0) cachedStudyNotes[idx] = { ...cachedStudyNotes[idx], ...payload, ...(savedDoc || {}), fechaActualizacion: new Date().toISOString() };
        } else {
            cachedStudyNotes.unshift(savedDoc || { _id: `local-note-${Date.now()}`, usuarioId: uid, ...payload, favorito: false, fechaActualizacion: new Date().toISOString() });
        }
        if (cfg) cfg.saveStoredList(`verbmaster_demo_notes_${uid}`, cachedStudyNotes);
        populateNoteDeckFilter();
        renderStudyNotes();
        closeNoteModal();
    };

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        try {
            const url = editId ? `${cfg.NOSQL_BASE}/study-notes/${encodeURIComponent(editId)}` : `${cfg.NOSQL_BASE}/study-notes`;
            const res = await fetch(url, {
                method: editId ? 'PUT' : 'POST',
                credentials: 'include',
                headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                const saved = await res.json();
                saveLocal(saved);
                if (!editId && cfg.trackLearningEvent) cfg.trackLearningEvent('note_created', 'perfil', { mazo: payload.mazo, verbName: payload.verbName });
                return;
            }
        } catch { }
    }
    saveLocal();
};

window.toggleNoteFavorite = async function (id) {
    const user = getAuthUser();
    if (!user) return;
    const uid = user.Id || user.id;
    const token = user.Token || user.token || '';
    const cfg = window.VERBMASTER_API;
    const target = cachedStudyNotes.find(x => String(x._id || x.id) === String(id));
    if (!target) return;
    target.favorito = !target.favorito;
    if (cfg) cfg.saveStoredList(`verbmaster_demo_notes_${uid}`, cachedStudyNotes);
    renderStudyNotes();

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user) && !String(id).startsWith('local-') && !String(id).startsWith('demo-')) {
        fetch(`${cfg.NOSQL_BASE}/study-notes/${encodeURIComponent(id)}`, {
            method: 'PUT',
            credentials: 'include',
            headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
            body: JSON.stringify({ favorito: target.favorito })
        }).catch(() => {});
    }
};

window.deleteStudyNote = async function (id) {
    if (!confirm('¿Eliminar esta nota?')) return;
    const user = getAuthUser();
    if (!user) return;
    const uid = user.Id || user.id;
    const cfg = window.VERBMASTER_API;

    cachedStudyNotes = cachedStudyNotes.filter(x => String(x._id || x.id) !== String(id));
    if (cfg) cfg.saveStoredList(`verbmaster_demo_notes_${uid}`, cachedStudyNotes);
    populateNoteDeckFilter();
    renderStudyNotes();

    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user) && !String(id).startsWith('local-') && !String(id).startsWith('demo-')) {
        fetch(`${cfg.NOSQL_BASE}/study-notes/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: cfg.buildAuthHeaders({}, user)
        }).catch(() => {});
    }
};

// =========================================================
// 3. Activity Heatmap & My Support Tickets (MongoDB)
// =========================================================
window.loadActivityAndTickets = async function () {
    const user = getAuthUser();
    if (!user) return;
    const uid = user.Id || user.id;
    const cfg = window.VERBMASTER_API;

    let summary = null;
    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        try {
            const res = await fetch(`${cfg.NOSQL_BASE}/learning-events/user/${uid}/summary`, {
                credentials: 'include',
                headers: cfg.buildAuthHeaders({}, user)
            });
            if (res.ok) summary = await res.json();
        } catch { }
    }

    if (!summary && cfg) {
        const localEvents = cfg.getStoredList(`verbmaster_demo_events_${uid}`, []);
        const heatmap = {};
        localEvents.forEach(ev => {
            const day = new Date(ev.fechaCreacion).toISOString().slice(0, 10);
            heatmap[day] = (heatmap[day] || 0) + 1;
        });
        summary = { recentEvents: localEvents.slice(0, 20), heatmap, totalEvents: localEvents.length };
    }

    renderActivitySummary(summary || { recentEvents: [], heatmap: {}, totalEvents: 0 });

    // Load User Support Tickets
    let tickets = [];
    let ticketsFromServer = false;
    if (cfg && cfg.shouldTryNotifBackend && cfg.isRealSessionUser && cfg.isRealSessionUser(user)) {
        try {
            const res = await fetch(`${cfg.NOSQL_BASE}/support-tickets/user/${uid}`, {
                credentials: 'include',
                headers: cfg.buildAuthHeaders({}, user)
            });
            if (res.ok) {
                tickets = await res.json();
                ticketsFromServer = true;
            }
        } catch { }
    }
    if (!ticketsFromServer && cfg) {
        tickets = cfg.getStoredList('verbmaster_demo_tickets', []).filter(t => String(t.usuarioId) === String(uid));
    }
    renderMyTickets(tickets);
};

function renderActivitySummary(summary) {
    const badge = document.getElementById('activityTotalEventsBadge');
    const heatmapEl = document.getElementById('activityHeatmap');
    const timelineEl = document.getElementById('learningTimelineList');
    if (badge) badge.textContent = `${summary.totalEvents || 0} eventos registrados`;

    if (heatmapEl) {
        const hm = summary.heatmap || {};
        const cells = [];
        const today = new Date();
        for (let i = 89; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const iso = d.toISOString().slice(0, 10);
            const count = hm[iso] || 0;
            const lvl = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
            cells.push(`<span class="hm-cell hm-lvl-${lvl}" title="${iso}: ${count} actividad(es)"></span>`);
        }
        heatmapEl.innerHTML = cells.join('');
    }

    if (timelineEl) {
        const evs = Array.isArray(summary.recentEvents) ? summary.recentEvents : [];
        if (!evs.length) {
            timelineEl.innerHTML = `<div class="vm-s-139">Explora verbos, busca en el diccionario o haz un quiz para ver tu línea de tiempo.</div>`;
        } else {
            const labels = {
                verb_view: { icon: 'fa-book-open', cls: 'vm-tl-blue', txt: 'Consultó verbo' },
                dictionary_lookup: { icon: 'fa-magnifying-glass', cls: 'vm-tl-indigo', txt: 'Buscó en diccionario' },
                quiz_start: { icon: 'fa-play', cls: 'vm-tl-orange', txt: 'Inició quiz' },
                quiz_complete: { icon: 'fa-trophy', cls: 'vm-tl-green', txt: 'Completó quiz' },
                quiz_abandon: { icon: 'fa-door-open', cls: 'vm-tl-red', txt: 'Pausó/Salió de quiz' },
                note_created: { icon: 'fa-note-sticky', cls: 'vm-tl-purple', txt: 'Creó nota de estudio' },
                verb_learned: { icon: 'fa-circle-check', cls: 'vm-tl-emerald', txt: 'Marcó verbo aprendido' },
                ticket_sent: { icon: 'fa-flag', cls: 'vm-tl-amber', txt: 'Envió reporte/mensaje' }
            };
            timelineEl.innerHTML = evs.slice(0, 12).map(ev => {
                const meta = labels[ev.tipo] || { icon: 'fa-bolt', cls: 'vm-tl-blue', txt: ev.tipo };
                const det = ev.detalles || {};
                const extra = det.verbName || det.word || det.modeLabel || det.asunto || '';
                const dt = ev.fechaCreacion ? new Date(ev.fechaCreacion).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '';
                return `
                    <div class="vm-s-301">
                        <i class="fa-solid ${meta.icon} vm-tl-icon ${meta.cls}"></i>
                        <span class="vm-s-201">${escapeNotifHtml(meta.txt)}</span>
                        ${extra ? `<span class="notif-data-chip">${escapeNotifHtml(extra)}</span>` : ''}
                        <span class="vm-s-302">${escapeNotifHtml(dt)}</span>
                    </div>
                `;
            }).join('');
        }
    }
}

function renderMyTickets(tickets) {
    const box = document.getElementById('myTicketsList');
    if (!box) return;
    if (!Array.isArray(tickets) || !tickets.length) {
        box.innerHTML = `<div class="vm-s-139">No has enviado reportes o mensajes todavía.</div>`;
        return;
    }
    box.innerHTML = tickets.map(tkt => {
        const estadoClass = tkt.estado === 'resuelto'
            ? 'vm-ticket-resolved'
            : tkt.estado === 'en_revision'
                ? 'vm-ticket-review'
                : 'vm-ticket-open';
        const replies = Array.isArray(tkt.respuestas) ? tkt.respuestas : [];
        return `
            <div class="vm-s-303">
                <div class="vm-s-304">
                    <strong class="vm-s-305">${escapeNotifHtml(tkt.asunto)}</strong>
                    <span class="vm-ticket-badge ${estadoClass}">${escapeNotifHtml(tkt.estado || 'abierto')}</span>
                </div>
                <div class="vm-s-306">${escapeNotifHtml(tkt.mensaje)}</div>
                ${replies.length ? `
                    <div class="vm-s-307">
                        ${replies.map(r => `<div><b>${escapeNotifHtml(r.autorNombre)}:</b> ${escapeNotifHtml(r.mensaje)}</div>`).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    const pwdForm = document.getElementById('changePasswordForm');
    if (!pwdForm) return;

    const curGroup = document.getElementById('currentPasswordGroup');
    const curInput = document.getElementById('currentPasswordInput');
    const btnChange = document.getElementById('btnChangePwd');
    const providerBadge = document.getElementById('authProviderBadge');
    const delPwdGroup = document.getElementById('deleteAccountPasswordGroup');
    const delPwdInput = document.getElementById('deleteAccountPassword');
    const delGoogleGroup = document.getElementById('deleteAccountGoogleConfirmGroup');
    const delGoogleInput = document.getElementById('deleteAccountConfirmText');

    const syncPasswordUi = (u) => {
        if (!u) return;
        const provider = u.AuthProvider || u.authProvider || 'Local';
        const hasPwd = u.HasPassword !== undefined ? Boolean(u.HasPassword) : (u.hasPassword !== undefined ? Boolean(u.hasPassword) : true);

        if (providerBadge && provider.includes('Google')) {
            providerBadge.textContent = provider === 'Local+Google' ? 'Google + Contraseña' : 'Cuenta Google';
            providerBadge.classList.remove('auth-hidden');
        }
        if (curGroup && curInput && btnChange) {
            if (!hasPwd) {
                curGroup.classList.add('auth-hidden');
                curInput.required = false;
                btnChange.innerHTML = '<i class="fa-solid fa-key"></i> Crear contraseña local';
            } else {
                curGroup.classList.remove('auth-hidden');
                curInput.required = true;
                btnChange.innerHTML = '<i class="fa-solid fa-key"></i> Actualizar contraseña';
            }
        }
        if (delPwdGroup && delPwdInput && delGoogleGroup && delGoogleInput) {
            if (!hasPwd) {
                delPwdGroup.classList.add('auth-hidden');
                delPwdInput.required = false;
                delGoogleGroup.classList.remove('auth-hidden');
                delGoogleInput.required = true;
            } else {
                delPwdGroup.classList.remove('auth-hidden');
                delPwdInput.required = true;
                delGoogleGroup.classList.add('auth-hidden');
                delGoogleInput.required = false;
            }
        }
    };

    syncPasswordUi(getAuthUser());

    pwdForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newInput = document.getElementById('newPasswordInput');
        const msgBox = document.getElementById('changePwdFeedback');
        const btn = document.getElementById('btnChangePwd');

        const currentPassword = curInput?.value || '';
        const newPassword = newInput?.value || '';
        const showMsg = (txt, ok) => {
            if (!msgBox) return;
            msgBox.textContent = txt;
            msgBox.style.display = 'block';
            msgBox.style.background = ok ? 'rgba(52,199,89,0.14)' : 'rgba(239,68,68,0.12)';
            msgBox.style.color = ok ? '#15803d' : '#dc2626';
        };

        if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
            return showMsg('La nueva contraseña debe tener mínimo 8 caracteres, 1 mayúscula y 1 número.', false);
        }

        const user = getAuthUser();
        const cfg = window.VERBMASTER_API;
        if (!cfg || !cfg.isRealSessionUser || !cfg.isRealSessionUser(user)) {
            return showMsg('Inicia sesión en línea para actualizar tu contraseña.', false);
        }

        const authBase = ((cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api') + '/Auth';
        try {
            if (btn) btn.disabled = true;
            const res = await fetch(`${authBase}/change-password`, {
                method: 'PUT',
                credentials: 'include',
                headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                body: JSON.stringify({ currentPassword, newPassword })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                return showMsg(data.message || 'No se pudo cambiar la contraseña.', false);
            }
            if (user) {
                const nextUserData = {
                    ...user,
                    HasPassword: true,
                    AuthProvider: (user.AuthProvider || user.authProvider || '').includes('Google') ? 'Local+Google' : 'Local'
                };
                if (data.token) nextUserData.Token = data.token;
                const updated = cfg.sanitizeUserSession
                    ? cfg.sanitizeUserSession(nextUserData)
                    : nextUserData;
                try {
                    localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify(updated))));
                } catch { }
                syncPasswordUi(updated);
            }
            if (curInput) curInput.value = '';
            if (newInput) newInput.value = '';
            showMsg(data.message || 'Contraseña actualizada correctamente.', true);
        } catch {
            showMsg('Error de conexión con el servidor.', false);
        } finally {
            if (btn) btn.disabled = false;
        }
    });

    // Delete Account Modal & Confirmation Flow
    const delModal = document.getElementById('deleteAccountModal');
    const delForm = document.getElementById('deleteAccountForm');
    const delOpenBtn = document.getElementById('openDeleteAccountModalBtn');
    const delCancelBtn = document.getElementById('cancelDeleteAccountBtn');
    const delCloseBtn = document.getElementById('closeDeleteAccountModalBtn');
    const delFeedback = document.getElementById('deleteAccountFeedback');
    const delConfirmBtn = document.getElementById('confirmDeleteAccountBtn');

    const setDeleteFeedback = (msg, visible) => {
        if (!delFeedback) return;
        delFeedback.textContent = msg || '';
        delFeedback.classList.toggle('auth-hidden', !visible);
    };

    const openDeleteModal = () => {
        if (!delModal) return;
        syncPasswordUi(getAuthUser());
        if (delPwdInput) delPwdInput.value = '';
        if (delGoogleInput) delGoogleInput.value = '';
        setDeleteFeedback('', false);
        delModal.style.display = 'flex';
        setTimeout(() => {
            delModal.classList.add('show');
            if (delPwdGroup && !delPwdGroup.classList.contains('auth-hidden')) {
                delPwdInput?.focus();
            } else {
                delGoogleInput?.focus();
            }
        }, 10);
    };

    const closeDeleteModal = () => {
        if (!delModal) return;
        delModal.classList.remove('show');
        setTimeout(() => { delModal.style.display = 'none'; }, 250);
    };

    delOpenBtn?.addEventListener('click', openDeleteModal);
    delCancelBtn?.addEventListener('click', closeDeleteModal);
    delCloseBtn?.addEventListener('click', closeDeleteModal);
    delModal?.addEventListener('click', (e) => {
        if (e.target === delModal) closeDeleteModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && delModal && delModal.classList.contains('show')) {
            closeDeleteModal();
        }
    });

    delForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        setDeleteFeedback('', false);

        const user = getAuthUser();
        const cfg = window.VERBMASTER_API;
        if (!cfg || !cfg.isRealSessionUser || !cfg.isRealSessionUser(user)) {
            return setDeleteFeedback('Inicia sesión en línea para poder eliminar tu perfil.', true);
        }

        const hasPwd = user.HasPassword !== undefined ? Boolean(user.HasPassword) : (user.hasPassword !== undefined ? Boolean(user.hasPassword) : true);
        const password = delPwdInput?.value || '';
        const confirmationText = (delGoogleInput?.value || '').trim();

        if (hasPwd && !password) {
            return setDeleteFeedback('Debes ingresar tu contraseña actual para confirmar.', true);
        }
        if (!hasPwd && confirmationText.toUpperCase() !== 'ELIMINAR') {
            return setDeleteFeedback('Escribe ELIMINAR en mayúsculas para confirmar.', true);
        }

        const authBase = ((cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api') + '/Auth';
        try {
            if (delConfirmBtn) {
                delConfirmBtn.disabled = true;
                delConfirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Eliminando...';
            }

            const res = await fetch(`${authBase}/delete-account`, {
                method: 'POST',
                credentials: 'include',
                headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
                body: JSON.stringify({ password, confirmationText })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                return setDeleteFeedback(data.message || 'No se pudo eliminar el perfil. Verifica tu contraseña.', true);
            }

            const uid = user.Id || user.id;
            [
                'verbmaster_user',
                'verbmaster_school_role',
                'verbmaster_clips_done_v1',
                `quizHistory_${uid}`,
                `failedVerbs_${uid}`,
                `verbmaster_demo_notifs_${uid}`,
                `verbmaster_demo_notes_${uid}`,
                `verbmaster_demo_events_${uid}`
            ].forEach((k) => {
                try { localStorage.removeItem(k); } catch { }
            });

            window.location.href = 'login.html?deleted=1';
        } catch {
            setDeleteFeedback('Error de conexión con el servidor.', true);
        } finally {
            if (delConfirmBtn) {
                delConfirmBtn.disabled = false;
                delConfirmBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Sí, eliminar perfil';
            }
        }
    });
});
