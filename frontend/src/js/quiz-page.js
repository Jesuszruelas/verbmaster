(function () {
  function getAuthUser() {
    const cfg = window.VERBMASTER_API;
    if (cfg && typeof cfg.getSessionUser === 'function') return cfg.getSessionUser();
    const userStr = localStorage.getItem('verbmaster_user');
    if (!userStr) return null;
    try { return JSON.parse(decodeURIComponent(atob(userStr))); }
    catch { try { return JSON.parse(userStr); } catch { return null; } }
  }

  window.selectedTense = window.selectedTense || 'pasado';

  window.toggleFilterMenu = function (category) {
    if (category === 'tense') {
      document.getElementById('tenseDropdown')?.classList.toggle('show');
    }
  };

  function setQuizTense(tense, targetElement) {
    window.selectedTense = tense;
    const label = document.getElementById('tenseLabel');
    if (label && targetElement) {
      label.textContent = targetElement.textContent;
      const i18nKey = targetElement.getAttribute('data-i18n');
      if (i18nKey) label.setAttribute('data-i18n', i18nKey);
    }
    document.querySelectorAll('#tenseDropdown .filter-opt').forEach(opt => opt.classList.remove('active'));
    if (targetElement) targetElement.classList.add('active');
    document.getElementById('tenseDropdown')?.classList.remove('show');
    if (typeof window.syncQuizTense === 'function') {
      window.syncQuizTense(tense);
    }
  }

  window.logout = function () {
    if (window.auth && typeof window.auth.logout === 'function') {
      window.auth.logout();
      return;
    }
    localStorage.removeItem('verbmaster_user');
    window.location.href = '../index.html';
  };

  const user = getAuthUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      let displayName = user.Name || user.name || user.username;
      if (!displayName || displayName.trim() === '') {
        const displayEmail = user.Email || user.email;
        if (displayEmail && displayEmail.includes('@')) {
          const namePart = displayEmail.split('@')[0];
          displayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
        }
      }
      if (!displayName) displayName = 'Usuario';

      const profileLinkEl = document.getElementById('userProfileLink');
      if (profileLinkEl) {
        profileLinkEl.title = displayName;
        profileLinkEl.setAttribute('aria-label', displayName);
      }

      const avatarContainer = document.getElementById('userAvatarContainer');
      if (avatarContainer) {
        const safeAvatarFn = window.VERBMASTER_API && window.VERBMASTER_API.sanitizeAvatarUrl;
        const avatarImg = safeAvatarFn ? safeAvatarFn(user.ProfilePicture || user.profilePicture) : '';
        avatarContainer.innerHTML = '';
        if (avatarImg) {
          const imgEl = document.createElement('img');
          imgEl.src = avatarImg;
          imgEl.alt = 'Avatar';
          imgEl.className = 'vm-avatar-img';
          avatarContainer.appendChild(imgEl);
        } else {
          const iconEl = document.createElement('i');
          iconEl.className = 'fa-solid fa-user-circle vm-avatar-fallback-icon';
          avatarContainer.appendChild(iconEl);
        }
      }
    } catch {
      console.error('Error parsing user data');
    }

    document.getElementById('notifBtn')?.addEventListener('click', (e) => {
      if (typeof window.toggleHeaderNotifDropdown === 'function') window.toggleHeaderNotifDropdown(e);
    });
    document.getElementById('headerNotifDropdown')?.addEventListener('click', (e) => e.stopPropagation());
    document.getElementById('markAllHeaderNotifsBtn')?.addEventListener('click', () => {
      if (typeof window.markAllHeaderNotificationsRead === 'function') window.markAllHeaderNotificationsRead();
    });

    document.getElementById('tenseMainBtn')?.addEventListener('click', () => window.toggleFilterMenu('tense'));
    document.querySelectorAll('#tenseDropdown .filter-opt').forEach(opt => {
      opt.addEventListener('click', (e) => {
        setQuizTense(e.currentTarget.dataset.tense, e.currentTarget);
      });
    });

    window.addEventListener('click', (e) => {
      if (!e.target.closest('.filter-group')) {
        document.getElementById('tenseDropdown')?.classList.remove('show');
      }
    });

    document.querySelectorAll('#quizMenu .quiz-option-card[data-mode]').forEach((card) => {
      card.addEventListener('click', () => {
        const mode = card.getAttribute('data-mode');
        if (mode && typeof window.selectQuizMode === 'function') {
          window.selectQuizMode(mode);
        }
      });
    });

    document.querySelectorAll('#timeAttackConfigBar .mk-btn[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const secs = Number(btn.getAttribute('data-time'));
        if (typeof window.changeTimeAttackDuration === 'function') {
          window.changeTimeAttackDuration(secs, btn);
        }
      });
    });

    document.querySelectorAll('#survivalConfigBar .mk-btn[data-survival-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = btn.getAttribute('data-survival-level');
        if (typeof window.changeSurvivalDifficulty === 'function') {
          window.changeSurvivalDifficulty(lvl, btn);
        }
      });
    });

    document.getElementById('quizBackMenuBtn')?.addEventListener('click', () => {
      if (typeof window.showMainMenu === 'function') window.showMainMenu();
    });
    document.getElementById('reportQuizBtn')?.addEventListener('click', () => {
      if (typeof window.openQuizReportModal === 'function') window.openQuizReportModal();
    });
    document.getElementById('quizReportModal')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget && typeof window.closeQuizReportModal === 'function') {
        window.closeQuizReportModal();
      }
    });
    document.querySelectorAll('[data-close-quiz-report]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof window.closeQuizReportModal === 'function') window.closeQuizReportModal();
      });
    });
    document.getElementById('quizReportForm')?.addEventListener('submit', (e) => {
      if (typeof window.submitQuizReport === 'function') window.submitQuizReport(e);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const reportModal = document.getElementById('quizReportModal');
      if (reportModal && reportModal.style.display === 'flex' && typeof window.closeQuizReportModal === 'function') {
        window.closeQuizReportModal();
      }
    });

    const requestedMode = new URLSearchParams(window.location.search).get('mode');
    const verbsReady = typeof window.loadQuizVerbs === 'function' ? window.loadQuizVerbs() : Promise.resolve();
    Promise.resolve(verbsReady).then(async () => {
      if (typeof window.syncWeakVerbsFromCloud === 'function') {
        await window.syncWeakVerbsFromCloud();
      } else if (typeof window.updateWeakVerbsBadge === 'function') {
        window.updateWeakVerbsBadge();
      }
      if (requestedMode && typeof window.selectQuizMode === 'function') {
        window.selectQuizMode(requestedMode);
      }
    });
  });
})();
