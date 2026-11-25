(function () {
  function getAuthUser() {
    const cfg = window.VERBMASTER_API;
    if (cfg && typeof cfg.getSessionUser === 'function') return cfg.getSessionUser();
    const userStr = localStorage.getItem('verbmaster_user');
    if (!userStr) return null;
    try { return JSON.parse(decodeURIComponent(atob(userStr))); }
    catch { try { return JSON.parse(userStr); } catch { return null; } }
  }

  window.handleQuizClick = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    const user = localStorage.getItem('verbmaster_user');
    window.location.href = user ? 'pages/quizz.html' : 'pages/login.html';
  };

  window.logout = function () {
    if (window.auth && typeof window.auth.logout === 'function') {
      window.auth.logout();
      return;
    }
    localStorage.removeItem('verbmaster_user');
    window.location.reload();
  };

  window.openDictionaryModal = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    const modal = document.getElementById('dictionaryModal');
    if (!modal) return;
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);
    document.getElementById('dictInput')?.focus();
  };

  window.closeDictionaryModal = function () {
    const modal = document.getElementById('dictionaryModal');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 300);
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('openDictNavBtn')?.addEventListener('click', window.openDictionaryModal);
    document.getElementById('openQuizNavBtn')?.addEventListener('click', window.handleQuizClick);
    document.getElementById('closeDictModalBtn')?.addEventListener('click', window.closeDictionaryModal);
    document.getElementById('closeVerbDetailModalBtn')?.addEventListener('click', () => {
      if (typeof window.closeVerbDetailModal === 'function') window.closeVerbDetailModal();
    });
    document.getElementById('verbDetailModal')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget && typeof window.closeVerbDetailModal === 'function') {
        window.closeVerbDetailModal();
      }
    });

    document.getElementById('notifBtn')?.addEventListener('click', (e) => {
      if (typeof window.toggleHeaderNotifDropdown === 'function') window.toggleHeaderNotifDropdown(e);
    });
    document.getElementById('headerNotifDropdown')?.addEventListener('click', (e) => e.stopPropagation());
    document.getElementById('markAllHeaderNotifsBtn')?.addEventListener('click', () => {
      if (typeof window.markAllHeaderNotificationsRead === 'function') window.markAllHeaderNotificationsRead();
    });

    document.getElementById('tenseMainBtn')?.addEventListener('click', () => {
      if (typeof window.toggleFilterMenu === 'function') window.toggleFilterMenu('tense');
    });
    document.getElementById('typeMainBtn')?.addEventListener('click', () => {
      if (typeof window.toggleFilterMenu === 'function') window.toggleFilterMenu('type');
    });
    document.getElementById('levelMainBtn')?.addEventListener('click', () => {
      if (typeof window.toggleFilterMenu === 'function') window.toggleFilterMenu('level');
    });

    const user = getAuthUser();
    const statusEl = document.getElementById('userStatus');
    const goLogin = () => { window.location.href = 'pages/login.html'; };

    if (statusEl) {
      if (user) {
        try {
          let displayName = user.Name || user.name || user.username;
          const displayEmail = user.Email || user.email;
          if (!displayName || displayName.trim() === '') {
            if (displayEmail && displayEmail.includes('@')) {
              const namePart = displayEmail.split('@')[0];
              displayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
            }
          }
          if (!displayName) displayName = 'Usuario';

          const cfg = window.VERBMASTER_API;
          const cfgEsc = cfg && cfg.escapeHtml
            ? cfg.escapeHtml
            : (s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
          const cfgSanitizeAvatar = cfg && cfg.sanitizeAvatarUrl ? cfg.sanitizeAvatarUrl : (() => '');
          const safeAvatarSrc = cfgSanitizeAvatar(user.ProfilePicture || user.profilePicture);
          const avatarHtml = safeAvatarSrc
            ? `<img src="${cfgEsc(safeAvatarSrc)}" alt="" style="width: calc(100% - 6px); height: calc(100% - 6px); border-radius: 50%; object-fit: cover; display: block;">`
            : `<i class="fa-solid fa-user-circle"></i>`;

          const userRole = user.Role || user.role || 'User';
          const ADMIN_EMAILS = ['jesus@gmail.com', 'jesus@verbmaster.com', 'admin@verbmaster.com'];
          if (userRole === 'Admin' || (displayEmail && ADMIN_EMAILS.includes(displayEmail))) {
            const adminBtn = document.getElementById('adminSimBtn');
            if (adminBtn) adminBtn.style.display = 'flex';
          }

          const notifWrap = document.getElementById('headerNotifWrap');
          const notifBtn = document.getElementById('notifBtn');
          if (notifWrap && notifBtn) {
            notifWrap.style.display = 'inline-flex';
            const uid = user.Id || user.id;
            const applyNotifItems = (items) => {
              const list = Array.isArray(items) ? items : [];
              if (typeof window.setHeaderNotifications === 'function') {
                window.setHeaderNotifications(list);
              } else {
                window.__pendingHeaderNotifs = list;
                const unread = list.filter(n => !(n.leida ?? n.IsRead ?? n.isRead)).length;
                const badge = document.getElementById('headerNotifBadge');
                if (badge) {
                  badge.textContent = unread > 9 ? '9+' : unread;
                  badge.style.display = unread > 0 ? 'flex' : 'none';
                }
              }
            };
            const isReal = cfg && cfg.isRealSessionUser ? cfg.isRealSessionUser(user) : false;
            if (uid && cfg && cfg.shouldTryNotifBackend && isReal) {
              const hdrs = cfg.buildAuthHeaders({}, user);
              fetch(`${cfg.NOSQL_NOTIF_BASE}/user/${uid}`, { credentials: 'include', headers: hdrs })
                .then(r => r.ok ? r.json() : (cfg.shouldTryBackend ? fetch(`${cfg.SQL_BASE}/Notifications/user/${uid}`, { credentials: 'include', headers: hdrs }).then(r2 => r2.ok ? r2.json() : null) : null))
                .then(items => applyNotifItems(items || cfg.getStoredList(`verbmaster_demo_notifs_${uid}`, cfg.DEMO_NOTIFICATIONS)))
                .catch(() => applyNotifItems(cfg.getStoredList(`verbmaster_demo_notifs_${uid}`, cfg.DEMO_NOTIFICATIONS)));
            } else if (uid && cfg) {
              applyNotifItems(cfg.getStoredList(`verbmaster_demo_notifs_${uid}`, cfg.DEMO_NOTIFICATIONS));
            }
          }

          statusEl.innerHTML = `
            <a href="pages/profile.html" aria-label="Mi Perfil" style="width: 100%; height: 100%; color: white; text-decoration: none; display: flex; align-items: center; justify-content: center; border-radius: 50%; overflow: hidden;">
                ${avatarHtml}
            </a>`;
          statusEl.removeAttribute('data-i18n');
          statusEl.style.cursor = '';
          statusEl.title = displayName;
          statusEl.querySelector('a')?.setAttribute('aria-label', displayName);
          statusEl.classList.add('glass-pill', 'glass-pill-icon');
          statusEl.style.background = '';
        } catch (err) {
          console.error('Error parsing user data', err);
          statusEl.textContent = 'Invitado';
          statusEl.style.cursor = 'pointer';
          statusEl.title = 'Iniciar sesión';
          statusEl.addEventListener('click', goLogin);
        }
      } else {
        statusEl.textContent = 'Invitado';
        statusEl.style.cursor = 'pointer';
        statusEl.title = 'Iniciar sesión';
        statusEl.addEventListener('click', goLogin);
      }
    }

    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    const openModal = params.get('open');
    const input = document.getElementById('searchInput');
    if (q && input) {
      setTimeout(() => {
        input.value = q;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, 350);
    }
    if (openModal === 'dict') {
      setTimeout(() => window.openDictionaryModal(), 120);
    }
  });
})();
