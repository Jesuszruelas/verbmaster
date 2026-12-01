(function () {
const AUTH_API_URL = ((window.VERBMASTER_API && window.VERBMASTER_API.SQL_BASE) || 'http://127.0.0.1:5000/api') + '/Auth';

function persistUserSession(user) {
    const cleanUser = window.VERBMASTER_API
        ? window.VERBMASTER_API.sanitizeUserSession(user)
        : user;
    const obfuscated = btoa(encodeURIComponent(JSON.stringify(cleanUser)));
    localStorage.setItem('verbmaster_user', obfuscated);
    return cleanUser;
}

function demoLogin(email, password) {
    const cfg = window.VERBMASTER_API;
    const users = cfg.getStoredList('verbmaster_demo_users', cfg.DEMO_USERS);
    const match = users.find(
        u => (u.Email || u.email || '').toLowerCase() === email.toLowerCase()
    );
    if (!match || String(match.Password || '') !== String(password)) {
        throw new Error('Correo o contraseña incorrectos.');
    }
    if (typeof cfg.applyDemoLoginStreak === 'function') {
        cfg.applyDemoLoginStreak(match);
    } else {
        match.LastActivity = new Date().toISOString();
    }
    cfg.saveStoredList('verbmaster_demo_users', users);
    return persistUserSession(match);
}

function demoRegister(name, email, password, schoolRole) {
    const cfg = window.VERBMASTER_API;
    const users = cfg.getStoredList('verbmaster_demo_users', cfg.DEMO_USERS);
    const exists = users.some(
        u => (u.Email || u.email || '').toLowerCase() === email.toLowerCase()
    );
    if (exists) {
        throw new Error('Ya existe un usuario registrado con ese correo electrónico.');
    }
    const nextId = users.reduce((m, u) => Math.max(m, Number(u.Id || u.id || 0)), 0) + 1;
    const nowIso = new Date().toISOString();
    const created = {
        Id: nextId,
        Name: name,
        Email: email,
        Password: password,
        Role: 'User',
        SchoolRole: schoolRole || 'Student',
        VerbsLearned: 0,
        Streak: 1,
        ExamsTaken: 0,
        DarkMode: localStorage.getItem('darkMode') === 'true',
        LastActivity: nowIso,
        LastLoginStreakUtc: nowIso
    };
    users.push(created);
    cfg.saveStoredList('verbmaster_demo_users', users);
    cfg.appendDemoAudit('INSERT', 'Users', `Nuevo usuario registrado: ${name} (${email})`, `${name} (${email})`);
    return persistUserSession(created);
}

const auth = {
    async login(email, password) {
        const cfg = window.VERBMASTER_API;
        if (!cfg || cfg.shouldTryBackend) {
            try {
                const response = await fetch(`${AUTH_API_URL}/login`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                if (!response.ok) {
                    const msg = await this.parseErrorResponse(response, 'Credenciales inválidas.');
                    throw new Error(msg);
                }

                const user = await response.json();
                return persistUserSession(user);
            } catch (error) {
                const isNetworkErr = error instanceof TypeError || /failed to fetch|networkerror/i.test(error.message || '');
                if (!isNetworkErr || !cfg) {
                    console.error('Login error:', error);
                    throw error;
                }
                console.warn('Backend Auth no disponible; usando modo demostración local.');
            }
        }
        return demoLogin(email, password);
    },

    async getGoogleConfig() {
        if (window.VERBMASTER_GOOGLE_CLIENT_ID) {
            return { enabled: true, clientId: String(window.VERBMASTER_GOOGLE_CLIENT_ID).trim() };
        }
        const metaClientId = typeof document !== 'undefined'
            ? document.querySelector('meta[name="google-client-id"]')?.getAttribute('content')?.trim()
            : '';
        if (metaClientId) {
            return { enabled: true, clientId: metaClientId };
        }

        const cfg = window.VERBMASTER_API;
        if (cfg && !cfg.shouldTryBackend) {
            return { enabled: false, clientId: null };
        }

        try {
            const response = await fetch(`${AUTH_API_URL}/google-config`, {
                method: 'GET',
                credentials: 'include'
            });
            if (!response.ok) return { enabled: false, clientId: null };
            const data = await response.json().catch(() => null);
            if (data && !Array.isArray(data) && data.enabled && data.clientId) {
                return { enabled: true, clientId: String(data.clientId).trim() };
            }
        } catch { }
        return { enabled: false, clientId: null };
    },

    async loginWithGoogle(credential, schoolRole = null) {
        const cfg = window.VERBMASTER_API;
        if (cfg && !cfg.shouldTryBackend) {
            throw new Error('El inicio de sesión con Google requiere conexión con la API en línea.');
        }

        const bodyData = { credential };
        if (schoolRole) bodyData.schoolRole = schoolRole;

        const response = await fetch(`${AUTH_API_URL}/google`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyData)
        });

        if (!response.ok) {
            const msg = await this.parseErrorResponse(response, 'No se pudo iniciar sesión con Google.');
            throw new Error(msg);
        }

        const user = await response.json();
        return persistUserSession(user);
    },

    async register(name, email, password, schoolRole = null) {
        const cfg = window.VERBMASTER_API;
        if (!cfg || cfg.shouldTryBackend) {
            try {
                const bodyData = { name, email, password };
                if (schoolRole) bodyData.schoolRole = schoolRole;

                const response = await fetch(`${AUTH_API_URL}/register`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bodyData)
                });

                if (!response.ok) {
                    const msg = await this.parseErrorResponse(response, 'Error al registrarse');
                    throw new Error(msg);
                }

                const user = await response.json();
                return persistUserSession(user);
            } catch (error) {
                const isNetworkErr = error instanceof TypeError || /failed to fetch|networkerror/i.test(error.message || '');
                if (!isNetworkErr || !cfg) {
                    console.error('Registration error:', error);
                    throw error;
                }
                console.warn('Backend Register no disponible; guardando usuario en modo demostración local.');
            }
        }
        return demoRegister(name, email, password, schoolRole);
    },

    async parseErrorResponse(response, fallbackMsg) {
        try {
            const raw = await response.text();
            if (!raw) return fallbackMsg;
            try {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed.message === 'string' && parsed.message.trim()) {
                    return parsed.message.trim();
                }
            } catch { }
            return raw;
        } catch {
            return fallbackMsg;
        }
    },

    async requestPasswordReset(email) {
        const cfg = window.VERBMASTER_API;
        if (cfg && !cfg.shouldTryBackend) {
            throw new Error('La recuperación automática por correo requiere conexión con la API en línea.');
        }

        const response = await fetch(`${AUTH_API_URL}/forgot-password`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });

        if (!response.ok) {
            const msg = await this.parseErrorResponse(response, 'No se pudo enviar el correo de recuperación.');
            throw new Error(msg);
        }

        return await response.json();
    },

    async resetPassword(email, token, newPassword) {
        const cfg = window.VERBMASTER_API;
        if (cfg && !cfg.shouldTryBackend) {
            throw new Error('El restablecimiento de contraseña requiere conexión con la API en línea.');
        }

        const response = await fetch(`${AUTH_API_URL}/reset-password`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, token, newPassword })
        });

        if (!response.ok) {
            const msg = await this.parseErrorResponse(response, 'No se pudo restablecer la contraseña.');
            throw new Error(msg);
        }

        return await response.json();
    },

    async logout() {
        localStorage.removeItem('verbmaster_user');
        const cfg = window.VERBMASTER_API;
        if (!cfg || cfg.shouldTryBackend) {
            try {
                await Promise.race([
                    fetch(`${AUTH_API_URL}/logout`, {
                        method: 'POST',
                        credentials: 'include',
                        keepalive: true
                    }).catch(() => { }),
                    new Promise((resolve) => setTimeout(resolve, 250))
                ]);
            } catch { }
        }
        window.location.href = 'login.html';
    },

    getCurrentUser() {
        const userStr = localStorage.getItem('verbmaster_user');
        if (!userStr) return null;
        try {
            const decoded = decodeURIComponent(atob(userStr));
            return JSON.parse(decoded);
        } catch (e) {
            try { return JSON.parse(userStr); }
            catch (err) { return null; }
        }
    },

    isAuthenticated() {
        return !!this.getCurrentUser();
    },

    requireAuth() {
        if (!this.isAuthenticated()) {
            window.location.href = 'login.html';
        }
    }
};

window.auth = auth;
})();
