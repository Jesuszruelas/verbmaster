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

  function initGoogleAuthWidget({ mode = 'login', getSchoolRole = null, redirectUrl = 'profile.html', showError = null, clearError = null }) {
    const section = document.getElementById('googleAuthSection');
    const slot = document.getElementById('googleSignInButton');
    const fallbackBtn = document.getElementById('googleFallbackBtn');
    if (!section || !slot || !window.auth || typeof window.auth.getGoogleConfig !== 'function') return;

    let gsiReady = false;
    let gsiEnabled = null;
    let pendingPrompt = false;

    const activateOfficialSlot = () => {
      slot.classList.add('is-loaded');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (fallbackBtn) {
            fallbackBtn.hidden = true;
            fallbackBtn.classList.add('auth-hidden');
          }
        });
      });
    };

    const handleCredential = async (response) => {
      if (!response || !response.credential) {
        if (showError) showError('No se recibió la credencial de Google.');
        return;
      }
      if (clearError) clearError();
      try {
        if (fallbackBtn) fallbackBtn.disabled = true;
        const schoolRole = typeof getSchoolRole === 'function' ? getSchoolRole() : null;
        const user = await window.auth.loginWithGoogle(response.credential, schoolRole);
        const resolvedRole = (user && (user.SchoolRole || user.schoolRole)) || schoolRole;
        if (resolvedRole) {
          try { localStorage.setItem('verbmaster_school_role', resolvedRole); } catch { }
        }
        window.location.href = redirectUrl;
      } catch (err) {
        if (showError) showError((err && err.message) || 'No se pudo iniciar sesión con Google.');
        if (fallbackBtn) fallbackBtn.disabled = false;
      }
    };

    fallbackBtn?.addEventListener('click', () => {
      if (clearError) clearError();
      if (gsiReady && window.google?.accounts?.id) {
        window.google.accounts.id.prompt();
        return;
      }
      if (gsiEnabled === false) {
        if (showError) {
          showError('El acceso con Google requiere conexión y configuración activa en el servidor.');
        }
        return;
      }
      pendingPrompt = true;
      const label = fallbackBtn.querySelector('span:last-child');
      if (label) label.textContent = 'Conectando con Google...';
      fallbackBtn.disabled = true;
    });

    const loadGsiScript = () => new Promise((resolve, reject) => {
      if (window.google?.accounts?.id) return resolve();
      const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('GSI load error')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('GSI load error'));
      document.head.appendChild(script);
    });

    window.auth.getGoogleConfig()
      .then(async (cfg) => {
        if (!cfg || !cfg.enabled || !cfg.clientId) {
          gsiEnabled = false;
          return;
        }
        gsiEnabled = true;
        await loadGsiScript();
        if (!window.google?.accounts?.id) {
          gsiEnabled = false;
          return;
        }

        window.google.accounts.id.initialize({
          client_id: cfg.clientId,
          callback: handleCredential,
          auto_select: false,
          cancel_on_tap_outside: true
        });

        const isDark = document.body.classList.contains('dark-mode');
        const measuredW = section.clientWidth || (section.parentElement ? section.parentElement.clientWidth : 320);
        const width = Math.min(360, Math.max(220, Math.floor(measuredW || 320)));
        slot.innerHTML = '';
        window.google.accounts.id.renderButton(slot, {
          type: 'standard',
          theme: isDark ? 'filled_black' : 'outline',
          size: 'large',
          width,
          text: mode === 'register' ? 'signup_with' : 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'center'
        });
        gsiReady = true;

        const gsiIframe = slot.querySelector('iframe');
        if (gsiIframe) {
          let revealed = false;
          let fallbackTimer = null;
          const showWhenReady = () => {
            if (revealed) return;
            revealed = true;
            if (fallbackTimer) clearTimeout(fallbackTimer);
            activateOfficialSlot();
            if (pendingPrompt) {
              pendingPrompt = false;
              window.google.accounts.id.prompt();
            }
          };
          gsiIframe.addEventListener('load', () => {
            setTimeout(showWhenReady, 650);
          }, { once: true });
          fallbackTimer = setTimeout(showWhenReady, 2500);
        } else {
          activateOfficialSlot();
          if (pendingPrompt) {
            pendingPrompt = false;
            window.google.accounts.id.prompt();
          }
        }
      })
      .catch(() => {
        gsiEnabled = false;
        if (pendingPrompt && fallbackBtn) {
          pendingPrompt = false;
          const label = fallbackBtn.querySelector('span:last-child');
          if (label) label.textContent = mode === 'register' ? 'Acceder con Google' : 'Continuar con Google';
          fallbackBtn.disabled = false;
          if (showError) showError('No se pudo conectar con Google. Revisa tu conexión.');
        }
      });
  }

  function initLoginPage() {
    const loginForm = document.getElementById('loginForm') || document.querySelector('.auth-form');
    if (!loginForm || loginForm.classList.contains('auth-form-register')) return;

    const loginPanel = document.getElementById('loginPanel');
    const forgotPanel = document.getElementById('forgotPasswordPanel');
    const resetPanel = document.getElementById('resetPasswordPanel');

    const setFeedback = (id, msg, visible) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (typeof msg === 'string') el.textContent = msg;
      el.classList.toggle('auth-hidden', !visible);
      el.style.display = visible ? 'block' : 'none';
    };

    const showError = (msg) => setFeedback('form-error', msg, true);
    const clearError = () => setFeedback('form-error', '', false);

    const switchPanel = (target) => {
      const panels = [
        { key: 'login', el: loginPanel },
        { key: 'forgot', el: forgotPanel },
        { key: 'reset', el: resetPanel }
      ];
      panels.forEach(({ key, el }) => {
        if (!el) return;
        const active = key === target;
        el.classList.toggle('auth-hidden', !active);
        el.style.display = active ? 'block' : 'none';
      });
    };

    document.getElementById('openForgotPasswordBtn')?.addEventListener('click', () => {
      const currentEmail = (document.getElementById('email')?.value || '').trim();
      const forgotEmailInput = document.getElementById('forgotEmail');
      if (currentEmail && forgotEmailInput && !forgotEmailInput.value) {
        forgotEmailInput.value = currentEmail;
      }
      setFeedback('forgot-error', '', false);
      setFeedback('forgot-success', '', false);
      switchPanel('forgot');
    });

    document.getElementById('goToResetStepBtn')?.addEventListener('click', () => {
      const forgotEmail = (document.getElementById('forgotEmail')?.value || '').trim();
      const resetEmailInput = document.getElementById('resetEmail');
      if (forgotEmail && resetEmailInput && !resetEmailInput.value) {
        resetEmailInput.value = forgotEmail;
      }
      setFeedback('reset-error', '', false);
      setFeedback('reset-success', '', false);
      switchPanel('reset');
    });

    document.getElementById('resendForgotBtn')?.addEventListener('click', () => {
      setFeedback('forgot-error', '', false);
      setFeedback('forgot-success', '', false);
      switchPanel('forgot');
    });

    document.getElementById('backToLoginFromForgotBtn')?.addEventListener('click', () => switchPanel('login'));
    document.getElementById('backToLoginFromResetBtn')?.addEventListener('click', () => switchPanel('login'));

    const params = new URLSearchParams(window.location.search);
    if (params.get('deleted') === '1') {
      setFeedback('login-success-banner', 'Tu perfil y todos tus datos han sido eliminados correctamente.', true);
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
    const resetEmailParam = params.get('resetEmail');
    const resetTokenParam = params.get('resetToken');
    if (resetEmailParam || resetTokenParam) {
      const resetEmailEl = document.getElementById('resetEmail');
      const resetTokenEl = document.getElementById('resetToken');
      if (resetEmailEl && resetEmailParam) resetEmailEl.value = resetEmailParam;
      if (resetTokenEl && resetTokenParam) resetTokenEl.value = resetTokenParam;
      switchPanel('reset');
    }

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();
      setFeedback('login-success-banner', '', false);

      const email = (document.getElementById('email')?.value || '').trim();
      const password = document.getElementById('password')?.value || '';
      const btn = loginForm.querySelector('.btn-auth');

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

    initGoogleAuthWidget({
      mode: 'login',
      redirectUrl: 'profile.html',
      showError,
      clearError
    });

    const forgotForm = document.getElementById('forgotPasswordForm');
    forgotForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setFeedback('forgot-error', '', false);
      setFeedback('forgot-success', '', false);

      const email = (document.getElementById('forgotEmail')?.value || '').trim();
      const btn = document.getElementById('forgotSubmitBtn');
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return setFeedback('forgot-error', 'Por favor, ingresa un correo electrónico válido.', true);
      }

      try {
        if (btn) {
          btn.textContent = 'Enviando...';
          btn.disabled = true;
        }
        const data = await window.auth.requestPasswordReset(email);
        const resetEmailEl = document.getElementById('resetEmail');
        if (resetEmailEl && !resetEmailEl.value) resetEmailEl.value = email;
        setFeedback('forgot-success', (data && data.message) || 'Revisa tu correo para continuar.', true);
      } catch (error) {
        setFeedback('forgot-error', error.message || 'No se pudo enviar el correo de recuperación.', true);
      } finally {
        if (btn) {
          btn.textContent = 'Enviar enlace de recuperación';
          btn.disabled = false;
        }
      }
    });

    const resetForm = document.getElementById('resetPasswordForm');
    resetForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setFeedback('reset-error', '', false);
      setFeedback('reset-success', '', false);

      const email = (document.getElementById('resetEmail')?.value || '').trim();
      const token = (document.getElementById('resetToken')?.value || '').trim();
      const newPassword = document.getElementById('resetNewPassword')?.value || '';
      const confirmPassword = document.getElementById('resetConfirmPassword')?.value || '';
      const btn = document.getElementById('resetSubmitBtn');

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return setFeedback('reset-error', 'Por favor, ingresa un correo electrónico válido.', true);
      }
      if (!token) {
        return setFeedback('reset-error', 'Ingresa el código de recuperación enviado a tu correo.', true);
      }
      if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
        return setFeedback('reset-error', 'La nueva contraseña debe tener al menos 8 caracteres, 1 mayúscula y 1 número.', true);
      }
      if (newPassword !== confirmPassword) {
        return setFeedback('reset-error', 'Las contraseñas no coinciden.', true);
      }

      try {
        if (btn) {
          btn.textContent = 'Guardando...';
          btn.disabled = true;
        }
        const res = await window.auth.resetPassword(email, token, newPassword);
        const loginEmailEl = document.getElementById('email');
        if (loginEmailEl) loginEmailEl.value = email;
        setFeedback('login-success-banner', (res && res.message) || 'Contraseña restablecida. Inicia sesión con tu nueva contraseña.', true);
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        switchPanel('login');
      } catch (error) {
        setFeedback('reset-error', error.message || 'No se pudo restablecer la contraseña.', true);
      } finally {
        if (btn) {
          btn.textContent = 'Guardar Nueva Contraseña';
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

    initGoogleAuthWidget({
      mode: 'register',
      getSchoolRole: () => selectedSchoolRole,
      redirectUrl: '../index.html',
      showError,
      clearError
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
