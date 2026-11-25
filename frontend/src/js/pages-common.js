(function () {
  function initSharedDarkMode() {
    if (document.body.dataset.vmPageThemeManaged === '1') return;
    const btn = document.getElementById('darkModeToggle');
    if (!btn) return;
    const applyTheme = (isDark) => {
      document.body.classList.toggle('dark-mode', isDark);
      const icon = btn.querySelector('i');
      if (icon) icon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    };
    applyTheme(localStorage.getItem('darkMode') === 'true');
    btn.addEventListener('click', () => {
      const isDark = !document.body.classList.contains('dark-mode');
      localStorage.setItem('darkMode', isDark);
      applyTheme(isDark);
    });
  }

  function initHeaderNotificationButtons() {
    document.getElementById('notifBtn')?.addEventListener('click', (e) => {
      if (typeof window.toggleHeaderNotifDropdown === 'function') window.toggleHeaderNotifDropdown(e);
    });
    document.getElementById('headerNotifDropdown')?.addEventListener('click', (e) => e.stopPropagation());
    document.getElementById('markAllHeaderNotifsBtn')?.addEventListener('click', () => {
      if (typeof window.markAllHeaderNotificationsRead === 'function') window.markAllHeaderNotificationsRead();
    });
  }

  function initLoginPage() {
    const loginForm = document.querySelector('.auth-form');
    if (!loginForm || loginForm.classList.contains('auth-form-register')) return;

    const showError = (msg) => {
      const errBox = document.getElementById('form-error');
      if (!errBox) return;
      errBox.textContent = msg;
      errBox.style.display = 'block';
    };
    const clearError = () => {
      const errBox = document.getElementById('form-error');
      if (errBox) errBox.style.display = 'none';
    };

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const email = (document.getElementById('email')?.value || '').trim();
      const password = document.getElementById('password')?.value || '';
      const btn = document.querySelector('.btn-auth');

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return showError('Por favor, ingresa un correo electrónico válido.');
      }
      if (!password) {
        return showError('La contraseña es requerida.');
      }

      try {
        if (btn) {
          btn.textContent = 'Iniciando...';
          btn.disabled = true;
        }
        await window.auth.login(email, password);
        window.location.href = 'profile.html';
      } catch (error) {
        console.error(error);
        showError(error.message || 'Error al iniciar sesión.');
        if (btn) {
          btn.textContent = 'Iniciar Sesión';
          btn.disabled = false;
        }
      }
    });
  }

  function initRegisterPage() {
    const regForm = document.querySelector('.auth-form-register');
    if (!regForm) return;

    let selectedSchoolRole = null;

    function selectRole(role) {
      const studentBtn = document.getElementById('roleStudent');
      const teacherBtn = document.getElementById('roleTeacher');
      const featuresEl = document.getElementById('school-features');
      const featuresTextEl = document.getElementById('school-features-text');
      if (selectedSchoolRole === role) {
        selectedSchoolRole = null;
        studentBtn?.classList.remove('selected');
        teacherBtn?.classList.remove('selected');
        if (featuresEl) featuresEl.style.display = 'none';
        return;
      }
      selectedSchoolRole = role;
      studentBtn?.classList.toggle('selected', role === 'Student');
      teacherBtn?.classList.toggle('selected', role === 'Teacher');
      if (featuresEl) featuresEl.style.display = 'block';
      if (featuresTextEl) {
        featuresTextEl.innerHTML = role === 'Teacher'
          ? '✅ Panel de administración para profesores<br>✅ Reportes de progreso por alumno<br>✅ Contenido personalizable por nivel<br>✅ Integración con plataformas educativas'
          : '✅ Ejercicios asignados por tu profesor<br>✅ Seguimiento de tu progreso individual<br>✅ Contenido adaptado a tu nivel de grupo<br>✅ Sincronización con VerbMaster for Schools';
      }
    }

    document.getElementById('roleStudent')?.addEventListener('click', () => selectRole('Student'));
    document.getElementById('roleTeacher')?.addEventListener('click', () => selectRole('Teacher'));

    const pwdInput = document.getElementById('password');
    const strengthTxt = document.getElementById('password-strength');
    if (pwdInput && strengthTxt) {
      pwdInput.addEventListener('input', () => {
        strengthTxt.style.display = 'block';
        const val = pwdInput.value;
        const isValid = val.length >= 8 && /[A-Z]/.test(val) && /\d/.test(val);
        if (isValid) {
          strengthTxt.style.color = '#38A169';
          strengthTxt.innerHTML = '¡Contraseña fuerte! <i class="fa-solid fa-check"></i>';
        } else {
          strengthTxt.style.color = '#E53E3E';
          strengthTxt.textContent = 'Mínimo 8 caracteres, 1 mayúscula y 1 número.';
        }
      });
    }

    const showError = (msg) => {
      const errBox = document.getElementById('form-error');
      if (!errBox) return;
      errBox.textContent = msg;
      errBox.style.display = 'block';
    };
    const clearError = () => {
      const errBox = document.getElementById('form-error');
      if (errBox) errBox.style.display = 'none';
    };

    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const name = (document.getElementById('name')?.value || '').trim();
      const email = (document.getElementById('email')?.value || '').trim();
      const password = document.getElementById('password')?.value || '';
      const confirmPassword = document.getElementById('confirm-password')?.value || '';
      const btn = document.querySelector('.btn-auth');

      if (!selectedSchoolRole) {
        return showError('Por favor, selecciona tu perfil: Estudiante o Profesor.');
      }
      if (name.length < 3) {
        return showError('El nombre debe tener al menos 3 caracteres.');
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return showError('Por favor, ingresa un correo electrónico válido.');
      }
      if (password.length < 8 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
        return showError('La contraseña debe tener al menos 8 caracteres, incluir una mayúscula y un número.');
      }
      if (password !== confirmPassword) {
        return showError('Las contraseñas no coinciden.');
      }

      try {
        if (btn) {
          btn.textContent = 'Registrando...';
          btn.disabled = true;
        }
        const user = await window.auth.register(name, email, password, selectedSchoolRole);

        if (selectedSchoolRole && user) {
          const stored = localStorage.getItem('verbmaster_user');
          if (stored) {
            try {
              const parsed = JSON.parse(decodeURIComponent(atob(stored)));
              parsed.SchoolRole = selectedSchoolRole;
              const clean = window.VERBMASTER_API && window.VERBMASTER_API.sanitizeUserSession
                ? window.VERBMASTER_API.sanitizeUserSession(parsed)
                : parsed;
              localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify(clean))));
              localStorage.setItem('verbmaster_school_role', selectedSchoolRole);
            } catch { }
          }
        }
        window.location.href = '../index.html';
      } catch (error) {
        console.error(error);
        showError(error.message || 'Ocurrió un error al registrarse.');
        if (btn) {
          btn.textContent = 'Registrarse';
          btn.disabled = false;
        }
      }
    });
  }

  function initFaqPage() {
    const questions = document.querySelectorAll('.faq-question');
    if (!questions.length) return;
    questions.forEach((q) => {
      q.addEventListener('click', () => {
        const answer = q.nextElementSibling;
        const isOpen = q.classList.contains('open');
        document.querySelectorAll('.faq-question').forEach(el => el.classList.remove('open'));
        document.querySelectorAll('.faq-answer').forEach(el => el.classList.remove('open'));
        if (!isOpen) {
          q.classList.add('open');
          if (answer) answer.classList.add('open');
        }
      });
    });
  }

  function initContactPage() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const getUser = () => {
      const cfg = window.VERBMASTER_API;
      if (cfg && typeof cfg.getSessionUser === 'function') return cfg.getSessionUser();
      const s = localStorage.getItem('verbmaster_user');
      if (!s) return null;
      try { return JSON.parse(decodeURIComponent(atob(s))); }
      catch { try { return JSON.parse(s); } catch { return null; } }
    };

    const asuntoParam = new URLSearchParams(window.location.search).get('asunto');
    const subjectEl = document.getElementById('contactSubject');
    const catEl = document.getElementById('contactCategory');
    if (asuntoParam && subjectEl && !subjectEl.value) {
      subjectEl.value = asuntoParam;
      if (catEl) catEl.value = 'soporte';
    }

    const u = getUser();
    if (u) {
      const n = document.getElementById('contactName');
      const em = document.getElementById('contactEmail');
      if (n && !n.value) n.value = u.Name || u.name || '';
      if (em && !em.value) em.value = u.Email || u.email || '';
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const success = document.getElementById('contactSuccess');
      const btn = document.getElementById('contactSubmitBtn');
      const user = getUser();
      const cfg = window.VERBMASTER_API;

      const payload = {
        usuarioId: user ? (user.Id || user.id) : null,
        nombre: (document.getElementById('contactName')?.value || '').trim(),
        email: (document.getElementById('contactEmail')?.value || '').trim(),
        categoria: document.getElementById('contactCategory')?.value || 'contacto',
        asunto: (document.getElementById('contactSubject')?.value || '').trim(),
        mensaje: (document.getElementById('contactMessage')?.value || '').trim(),
        contexto: { pageUrl: window.location.pathname }
      };

      if (btn) btn.disabled = true;

      try {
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
          cfg.trackLearningEvent('ticket_sent', 'contacto', { categoria: payload.categoria, asunto: payload.asunto });
        }
      } catch (err) {
        console.warn('Ticket guardado localmente:', err);
      } finally {
        if (btn) btn.disabled = false;
      }

      form.style.display = 'none';
      if (success) success.style.display = 'block';
      setTimeout(() => {
        form.reset();
        const curUser = getUser();
        if (curUser) {
          const nEl = document.getElementById('contactName');
          const emEl = document.getElementById('contactEmail');
          if (nEl) nEl.value = curUser.Name || curUser.name || '';
          if (emEl) emEl.value = curUser.Email || curUser.email || '';
        }
        form.style.display = 'flex';
        if (success) success.style.display = 'none';
      }, 3500);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initSharedDarkMode();
    initHeaderNotificationButtons();
    initLoginPage();
    initRegisterPage();
    initFaqPage();
    initContactPage();
  });
})();
