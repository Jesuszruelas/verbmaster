(function () {
const AUTH_AUTH_API_URL = ((window.VERBMASTER_API && window.VERBMASTER_API.SQL_BASE) || 'http://127.0.0.1:5000/api') + '/Auth';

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
    match.LastActivity = new Date().toISOString();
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
    const created = {
        Id: nextId,
        Name: name,
        Email: email,
        Password: password,
        Role: 'User',
        SchoolRole: schoolRole || 'Student',
        VerbsLearned: 0,
        Streak: 0,
        ExamsTaken: 0,
        DarkMode: localStorage.getItem('darkMode') === 'true',
        LastActivity: new Date().toISOString()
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
                    const error = await response.text();
                    throw new Error(error || 'Credenciales inválidas.');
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
                    const error = await response.text();
                    throw new Error(error || 'Error al registrarse');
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
