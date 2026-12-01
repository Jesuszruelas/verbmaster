(function () {
  if (window.__verbMasterCatInitialized) return;
  window.__verbMasterCatInitialized = true;

  const HISTORY_PREFIX = 'verbmaster_cat_history_v2_';
  const TTS_PREF_KEY = 'verbmaster_cat_tts_enabled';
  const MIC_LANG_KEY = 'verbmaster_cat_mic_lang';

  const isLocalHost =
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === 'localhost' ||
    window.location.protocol === 'file:';

  function getAiBaseUrl() {
    const cfg = window.VerbMasterConfig || window.VERBMASTER_API;
    if (cfg && cfg.NOSQL_BASE) return cfg.NOSQL_BASE;
    const customNotif = isLocalHost
      ? (localStorage.getItem('verbmaster_notif_url') || '').trim().replace(/\/+$/, '')
      : '';
    if (customNotif && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/i.test(customNotif)) {
      return customNotif.replace(/\/notifications\/?$/, '');
    }
    return isLocalHost
      ? 'http://127.0.0.1:4000/api'
      : 'https://verbmaster-notifications-production.up.railway.app/api';
  }

  function getAuthUser() {
    const raw = localStorage.getItem('verbmaster_user');
    if (!raw) return null;
    try {
      return JSON.parse(decodeURIComponent(atob(raw)));
    } catch {
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
  }

  function isUserRegisteredForAi() {
    const u = getAuthUser();
    return Boolean(u && (u.Id || u.id || u.Email || u.email));
  }

  function getAuthPageUrl(pageName) {
    const inPages = (window.location.pathname || '').toLowerCase().includes('/pages/');
    return inPages ? `${pageName}.html` : `pages/${pageName}.html`;
  }

  function ensureMishiAuthAlertModal() {
    let overlay = document.getElementById('catAuthAlertOverlay');
    if (overlay) return overlay;

    const modalHtml = `
      <div id="catAuthAlertOverlay" class="vm-s-002 cat-auth-alert-overlay" role="alertdialog" aria-modal="true" aria-labelledby="catAuthAlertTitle">
        <div class="cat-auth-alert-card">
          <div class="cat-auth-alert-badge">
            ${createCatHeadSvg('')}
          </div>
          <h3 id="catAuthAlertTitle" class="cat-auth-alert-title">Crea tu cuenta para hablar con Mishi IA</h3>
          <p class="cat-auth-alert-desc">
            Para conversar con Mishi por texto o voz y guardar tu historial de aprendizaje, necesitas tener una cuenta en VerbMaster. <strong>¿Quieres registrarte ahora?</strong>
          </p>
          <div class="cat-auth-alert-actions">
            <a id="catAuthRegisterBtn" href="${getAuthPageUrl('register')}" class="cat-auth-btn-primary">
              <i class="fa-solid fa-user-plus"></i> Sí, quiero registrarme
            </a>
            <a id="catAuthLoginBtn" href="${getAuthPageUrl('login')}" class="cat-auth-btn-secondary">
              <i class="fa-solid fa-right-to-bracket"></i> Ya tengo cuenta (Iniciar sesión)
            </a>
            <button type="button" id="catAuthCancelBtn" class="cat-auth-btn-cancel">
              Ahora no
            </button>
          </div>
        </div>
      </div>`;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    overlay = document.getElementById('catAuthAlertOverlay');
    document.getElementById('catAuthCancelBtn')?.addEventListener('click', () => {
      overlay.style.display = 'none';
    });
    overlay?.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.style.display = 'none';
    });
    return overlay;
  }

  function showMishiAuthAlert() {
    const overlay = ensureMishiAuthAlertModal();
    if (!overlay) return;
    const regLink = document.getElementById('catAuthRegisterBtn');
    const loginLink = document.getElementById('catAuthLoginBtn');
    if (regLink) regLink.href = getAuthPageUrl('register');
    if (loginLink) loginLink.href = getAuthPageUrl('login');
    overlay.style.display = 'flex';
  }

  function getCurrentOwnerId() {
    const u = getAuthUser();
    const uid = u?.Id || u?.id;
    return uid ? `u_${uid}` : 'guest';
  }

  function getHistoryKey(ownerKey) {
    return HISTORY_PREFIX + (ownerKey || getCurrentOwnerId());
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createCatHeadSvg(extraClass) {
    return `
      <svg class="cat-svg-head ${extraClass || ''}" viewBox="0 0 100 94" aria-hidden="true">
        <defs>
          <linearGradient id="mishiFurGrad" x1="50" y1="8" x2="50" y2="88" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#A6AEBA"/>
            <stop offset="100%" stop-color="#6B7280"/>
          </linearGradient>
        </defs>
        <g class="cat-ear cat-ear-left">
          <path d="M18 46 L14 10 C13.5 6.5 17.5 4.8 20.5 7.4 L41 25 Z" fill="url(#mishiFurGrad)" stroke="#4B5563" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M22 39 L20 17 L35 28 Z" fill="#F4A8BE"/>
        </g>
        <g class="cat-ear cat-ear-right">
          <path d="M82 46 L86 10 C86.5 6.5 82.5 4.8 79.5 7.4 L59 25 Z" fill="url(#mishiFurGrad)" stroke="#4B5563" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M78 39 L80 17 L65 28 Z" fill="#F4A8BE"/>
        </g>
        <ellipse cx="50" cy="56" rx="36" ry="30" fill="url(#mishiFurGrad)" stroke="#4B5563" stroke-width="2.5"/>
        <path d="M50 27 V36 M42 29 L44 35 M58 29 L56 35" stroke="#4B5563" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="50" cy="67" rx="16" ry="10.5" fill="#E5E7EB"/>
        <g class="cat-eyes">
          <ellipse cx="35.5" cy="53.5" rx="5.2" ry="6" fill="#1F2937"/>
          <ellipse cx="64.5" cy="53.5" rx="5.2" ry="6" fill="#1F2937"/>
          <circle cx="37.2" cy="51.3" r="1.9" fill="#FFFFFF"/>
          <circle cx="66.2" cy="51.3" r="1.9" fill="#FFFFFF"/>
        </g>
        <path d="M46 61.5 H54 L50 66 Z" fill="#F48FB1"/>
        <g class="cat-mouth">
          <path d="M50 66 C50 69 46 70.5 43.5 68.5 M50 66 C50 69 54 70.5 56.5 68.5" stroke="#374151" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        </g>
        <path d="M12 58 L26 60 M11 65 L26 64.5" stroke="#E5E7EB" stroke-width="2" stroke-linecap="round"/>
        <path d="M88 58 L74 60 M89 65 L74 64.5" stroke="#E5E7EB" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
  }

  let chatOpen = false;
  let isBusy = false;
  let isListening = false;
  let recognition = null;
  let speechUnlockedByVoice = false;
  let micLang = localStorage.getItem(MIC_LANG_KEY) || 'es-MX';
  let ttsEnabled = localStorage.getItem(TTS_PREF_KEY) === 'true';

  let activeOwnerKey = getCurrentOwnerId();
  let lastSyncedOwnerKey = '';
  let messages = [];

  function loadLocalHistory(ownerKey) {
    try {
      const saved = localStorage.getItem(getHistoryKey(ownerKey));
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(-40);
      }
    } catch { }
    return [];
  }

  messages = loadLocalHistory(activeOwnerKey);

  function persistHistory() {
    try {
      localStorage.setItem(getHistoryKey(activeOwnerKey), JSON.stringify(messages.slice(-40)));
    } catch { }
  }

  async function syncUserConversationFromServer(force) {
    const owner = getCurrentOwnerId();
    if (owner !== activeOwnerKey) {
      activeOwnerKey = owner;
      messages = loadLocalHistory(owner);
      lastSyncedOwnerKey = '';
      renderMessages();
    }

    const user = getAuthUser();
    const cfg = window.VERBMASTER_API;
    const hasRealSession = cfg && cfg.isRealSessionUser
        ? cfg.isRealSessionUser(user)
        : Boolean(user && (user.Token || user.token) && (user.Token || user.token) !== 'demo-jwt-token');
    if (!hasRealSession) return;
    if (!force && lastSyncedOwnerKey === owner) return;

    try {
      const headers = cfg && cfg.buildAuthHeaders
        ? cfg.buildAuthHeaders({}, user)
        : { Authorization: `Bearer ${user.Token || user.token || ''}` };
      const res = await fetch(`${getAiBaseUrl()}/ai/chat/history`, {
        credentials: 'include',
        headers,
      });
      if (!res.ok) return;
      const data = await res.json();
      if (getCurrentOwnerId() !== owner) return;
      lastSyncedOwnerKey = owner;
      if (Array.isArray(data.messages) && (data.messages.length > 0 || messages.length === 0)) {
        messages = data.messages.slice(-40).map((m) => ({
          role: m.role === 'user' ? 'user' : 'bot',
          text: String(m.text || ''),
          followups: Array.isArray(m.followups) ? m.followups : [],
          suggestedVerb: m.suggestedVerb || '',
        }));
        persistHistory();
        if (chatOpen) renderMessages();
      }
    } catch { }
  }

  function detectContext() {
    const path = (window.location.pathname || '').toLowerCase();
    let page = 'Catálogo Principal';
    if (path.includes('quizz')) page = 'Módulo de Quizzes';
    else if (path.includes('clips')) page = 'Ejercicios con Clips';
    else if (path.includes('profile')) page = 'Perfil y Progreso';
    else if (path.includes('admin')) page = 'Panel de Administración';
    else if (path.includes('contacto')) page = 'Soporte y Contacto';

    let verb = '';
    const detailModal = document.getElementById('verbDetailModal');
    if (detailModal && detailModal.style.display !== 'none') {
      const h2 = detailModal.querySelector('h2');
      if (h2) verb = h2.textContent.trim();
    }

    const user = getAuthUser();
    return {
      page,
      verb,
      userName: user?.Name || user?.name || '',
      stats: user ? { streak: user.Streak ?? user.streak ?? 0, verbsLearned: user.VerbsLearned ?? user.verbsLearned ?? 0 } : null,
    };
  }

  function setCatState(state) {
    const launcher = document.getElementById('catAiLauncher');
    const avatar = document.getElementById('catHeaderAvatar');
    const statusText = document.getElementById('catStatusSubtitle');
    const allTargets = [launcher, avatar].filter(Boolean);
    allTargets.forEach((el) => {
      el.classList.remove('cat-state-idle', 'cat-state-listening', 'cat-state-thinking', 'cat-state-speaking');
      el.classList.add(`cat-state-${state}`);
    });
    if (statusText) {
      if (state === 'listening') statusText.textContent = `Escuchando (${micLang === 'en-US' ? 'EN' : 'ES'})...`;
      else if (state === 'thinking') statusText.textContent = 'Pensando respuesta...';
      else if (state === 'speaking') statusText.textContent = 'Hablando contigo...';
      else statusText.textContent = 'Mascota IA · Texto y Voz';
    }
  }

  let cachedVoices = [];
  if ('speechSynthesis' in window) {
    try {
      cachedVoices = window.speechSynthesis.getVoices() || [];
      window.speechSynthesis.onvoiceschanged = () => {
        cachedVoices = window.speechSynthesis.getVoices() || [];
      };
    } catch {}
  }

  function pickMishiVoice() {
    const voices = (window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || cachedVoices || [];
    const esVoices = voices.filter((v) => /^es/i.test(v.lang));
    if (!esVoices.length) return null;

    const brightPattern = /(dalia|paulina|paloma|sabina|helena|laura|monica|mónica|sofia|sofía|camila|lucia|lucía|elena|valeria|ximena|google español|natural)/i;
    const malePattern = /(jorge|raul|raúl|alvaro|álvaro|pablo|tomas|tomás|carlos|enrique|diego|mateo)/i;

    return (
      esVoices.find((v) => /es[-_](MX|US|419)/i.test(v.lang) && brightPattern.test(v.name)) ||
      esVoices.find((v) => brightPattern.test(v.name)) ||
      esVoices.find((v) => /es[-_](MX|US|419)/i.test(v.lang) && !malePattern.test(v.name)) ||
      esVoices.find((v) => !malePattern.test(v.name)) ||
      esVoices[0]
    );
  }

  function playMishiMeowChime() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.24);

      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(1280, now);
      harmonic.frequency.exponentialRampToValueAtTime(1920, now + 0.08);
      harmonic.frequency.exponentialRampToValueAtTime(1040, now + 0.24);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.22, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      harmonic.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 0.26);
      harmonic.stop(now + 0.26);
      osc.onended = () => {
        try { ctx.close(); } catch {}
      };
    } catch {}
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    if (!isListening && !isBusy) setCatState('idle');
  }

  function speakReply(text, forceSpeak) {
    if (!('speechSynthesis' in window)) return;
    if (!ttsEnabled && !forceSpeak) return;
    const clean = String(text || '').replace(/[*_`#]/g, '').trim();
    if (!clean) return;
    try {
      window.speechSynthesis.cancel();
      playMishiMeowChime();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = 'es-MX';
      utter.rate = 1.08;
      utter.pitch = 1.52;
      const mishiVoice = pickMishiVoice();
      if (mishiVoice) {
        utter.voice = mishiVoice;
        if (mishiVoice.lang) utter.lang = mishiVoice.lang;
      }
      utter.onstart = () => setCatState('speaking');
      utter.onend = () => {
        if (!isListening && !isBusy) setCatState('idle');
      };
      utter.onerror = () => {
        if (!isListening && !isBusy) setCatState('idle');
      };
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  function focusVerbInCatalog(verbName) {
    if (!verbName) return;
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.value = verbName;
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      if (typeof window.openVerbDetailModal === 'function') {
        const matchCard = document.querySelector(`.verb-card[data-verb="${verbName.toLowerCase()}"]`);
        if (matchCard) matchCard.click();
      }
      if (window.innerWidth <= 640) toggleCatChat(false);
    } else {
      window.location.href = (window.location.pathname.includes('/pages/') ? '../index.html' : 'index.html') + `?q=${encodeURIComponent(verbName)}`;
    }
  }

  function renderMessages() {
    const container = document.getElementById('catMessages');
    if (!container) return;

    if (!messages.length) {
      const user = getAuthUser();
      const firstName = (user?.Name || user?.name || '').split(' ')[0];
      const greeting = firstName
        ? `Hola ${escapeHtml(firstName)}, soy Mishi, tu gato guía en VerbMaster. Pregúntame por texto o micrófono sobre cualquier verbo, tiempo verbal o función de la app.`
        : 'Hola, soy Mishi, el gato gris de VerbMaster. Escríbeme o usa el micrófono para resolver cualquier duda de verbos, pronunciación o uso de la app.';

      container.innerHTML = `
        <div class="cat-welcome-card">
          <div class="cat-welcome-avatar">${createCatHeadSvg('cat-svg-lg')}</div>
          <p class="cat-welcome-text">${greeting}</p>
          <div class="cat-quick-chips">
            <button type="button" class="cat-chip-btn" data-cat-prompt="¿Cuál es el pasado y participio de go y un ejemplo?">Pasado y participio de go</button>
            <button type="button" class="cat-chip-btn" data-cat-prompt="¿Cuál es la diferencia entre look, watch y see?">Look vs watch vs see</button>
            <button type="button" class="cat-chip-btn" data-cat-prompt="¿Cómo funciona la racha diaria y los quizzes?">Cómo funciona la racha</button>
          </div>
        </div>`;
      bindQuickChipButtons(container);
      return;
    }

    container.innerHTML = messages
      .map((msg, idx) => {
        if (msg.role === 'user') {
          return `
            <div class="cat-msg-row cat-msg-user">
              <div class="cat-bubble cat-bubble-user">${escapeHtml(msg.text)}</div>
            </div>`;
        }

        const followupsHtml =
          Array.isArray(msg.followups) && msg.followups.length && idx === messages.length - 1
            ? `<div class="cat-followups">${msg.followups
                .map((q) => `<button type="button" class="cat-chip-btn" data-cat-prompt="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
                .join('')}</div>`
            : '';

        const verbBtnHtml = msg.suggestedVerb
          ? `<button type="button" class="cat-verb-jump-btn" data-cat-verb="${escapeHtml(msg.suggestedVerb)}"><i class="fa-solid fa-book-open"></i> Ver "${escapeHtml(msg.suggestedVerb)}"</button>`
          : '';

        return `
          <div class="cat-msg-row cat-msg-bot">
            <div class="cat-mini-avatar">${createCatHeadSvg('')}</div>
            <div class="cat-bot-col">
              <div class="cat-bubble cat-bubble-bot">
                <div class="cat-bubble-text">${escapeHtml(msg.text)}</div>
                <div class="cat-bubble-tools">
                  <button type="button" class="cat-tool-btn" data-cat-speak="${idx}" title="Escuchar respuesta">
                    <i class="fa-solid fa-volume-high"></i> Escuchar
                  </button>
                  ${verbBtnHtml}
                </div>
              </div>
              ${followupsHtml}
            </div>
          </div>`;
      })
      .join('');

    if (isBusy) {
      container.insertAdjacentHTML(
        'beforeend',
        `<div class="cat-msg-row cat-msg-bot" id="catThinkingRow">
          <div class="cat-mini-avatar">${createCatHeadSvg('')}</div>
          <div class="cat-bubble cat-bubble-bot cat-thinking-bubble">
            <span></span><span></span><span></span>
          </div>
        </div>`
      );
    }

    bindQuickChipButtons(container);
    container.querySelectorAll('[data-cat-speak]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const i = parseInt(btn.getAttribute('data-cat-speak'), 10);
        const target = messages[i];
        if (target) speakReply(target.text, true);
      });
    });
    container.querySelectorAll('[data-cat-verb]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        focusVerbInCatalog(btn.getAttribute('data-cat-verb'));
      });
    });

    container.scrollTop = container.scrollHeight;
  }

  function bindQuickChipButtons(root) {
    root.querySelectorAll('[data-cat-prompt]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const q = btn.getAttribute('data-cat-prompt');
        if (q) sendCatMessage(q, false);
      });
    });
  }

  async function sendCatMessage(rawText, fromVoice) {
    if (!isUserRegisteredForAi()) {
      toggleCatChat(false);
      showMishiAuthAlert();
      return;
    }
    const text = String(rawText || '').trim();
    if (!text || isBusy) return;

    const input = document.getElementById('catInput');
    if (input) {
      input.value = '';
      input.style.height = 'auto';
    }

    messages.push({ role: 'user', text });
    persistHistory();
    isBusy = true;
    setCatState('thinking');
    renderMessages();

    const user = getAuthUser();
    const cfg = window.VERBMASTER_API;
    const headers = cfg && cfg.buildAuthHeaders
      ? cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user)
      : { 'Content-Type': 'application/json' };
    if (!cfg || !cfg.buildAuthHeaders) {
      const token = user?.Token || user?.token || '';
      if (token && token !== 'demo-jwt-token') headers.Authorization = `Bearer ${token}`;
    }

    try {
      const res = await fetch(`${getAiBaseUrl()}/ai/chat`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          message: text,
          history: messages.slice(0, -1).slice(-12).map((m) => ({
            role: m.role === 'bot' ? 'assistant' : 'user',
            text: m.text,
          })),
          context: detectContext(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        isBusy = false;
        setCatState('idle');
        messages.pop();
        persistHistory();
        toggleCatChat(false);
        showMishiAuthAlert();
        return;
      }
      if (!res.ok) {
        throw new Error(data.message || `Error ${res.status} al consultar IA.`);
      }

      const replyText = data.reply || 'Aquí estoy para ayudarte.';
      messages.push({
        role: 'bot',
        text: replyText,
        followups: Array.isArray(data.followups) ? data.followups : [],
        suggestedVerb: data.suggestedVerb || '',
      });
      persistHistory();
      isBusy = false;
      renderMessages();

      if (fromVoice || ttsEnabled) {
        speakReply(replyText, Boolean(fromVoice && speechUnlockedByVoice));
      } else {
        setCatState('idle');
      }
    } catch (err) {
      isBusy = false;
      messages.push({
        role: 'bot',
        text: err.message || 'No pude conectarme con el servicio de IA ahora mismo.',
        followups: [],
      });
      persistHistory();
      setCatState('idle');
      renderMessages();
    }
  }

  function updateVoiceUi() {
    const micBtn = document.getElementById('catMicBtn');
    const bar = document.getElementById('catVoiceStatusBar');
    const langBtn = document.getElementById('catMicLangBtn');
    if (langBtn) {
      langBtn.textContent = micLang === 'en-US' ? 'EN' : 'ES';
      langBtn.title = micLang === 'en-US' ? 'Voz en Inglés (clic para cambiar a Español)' : 'Voz en Español (clic para cambiar a Inglés)';
    }
    if (micBtn) {
      micBtn.classList.toggle('is-listening', isListening);
      micBtn.title = isListening ? 'Detener micrófono' : 'Hablar por micrófono';
    }
    if (bar) {
      bar.style.display = isListening ? 'flex' : 'none';
    }
  }

  function stopListening() {
    isListening = false;
    if (recognition) {
      try {
        recognition.stop();
      } catch {}
    }
    updateVoiceUi();
    if (!isBusy) setCatState('idle');
  }

  function toggleVoiceInput() {
    if (!isUserRegisteredForAi()) {
      toggleCatChat(false);
      showMishiAuthAlert();
      return;
    }
    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      messages.push({
        role: 'bot',
        text: 'Tu navegador actual no soporta reconocimiento de voz Web Speech. Puedes escribirme aquí o abrir VerbMaster en Chrome, Edge o Safari para hablarme por micrófono.',
        followups: [],
      });
      persistHistory();
      renderMessages();
      return;
    }

    stopSpeaking();
    speechUnlockedByVoice = true;

    try {
      recognition = new SpeechRec();
      recognition.lang = micLang;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      let finalTranscript = '';
      const input = document.getElementById('catInput');
      const liveHint = document.getElementById('catVoiceTranscript');

      isListening = true;
      setCatState('listening');
      updateVoiceUi();
      if (liveHint) liveHint.textContent = `Escuchando en ${micLang === 'en-US' ? 'inglés' : 'español'}... habla ahora`;

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) finalTranscript += chunk + ' ';
          else interim += chunk;
        }
        const combined = (finalTranscript + interim).trim();
        if (input) input.value = combined;
        if (liveHint && combined) liveHint.textContent = `"${combined}"`;
      };

      recognition.onerror = (ev) => {
        isListening = false;
        updateVoiceUi();
        setCatState('idle');
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          messages.push({
            role: 'bot',
            text: 'El navegador bloqueó el acceso al micrófono. Activa el permiso de micrófono en la barra de dirección para hablar conmigo.',
            followups: [],
          });
          persistHistory();
          renderMessages();
        }
      };

      recognition.onend = () => {
        const wasListening = isListening;
        isListening = false;
        updateVoiceUi();
        const textToSend = (finalTranscript || input?.value || '').trim();
        if (wasListening && textToSend) {
          sendCatMessage(textToSend, true);
        } else if (!isBusy) {
          setCatState('idle');
        }
      };

      recognition.start();
    } catch {
      isListening = false;
      updateVoiceUi();
      setCatState('idle');
    }
  }

  function toggleCatChat(forceState) {
    const popover = document.getElementById('catAiPopover');
    const launcher = document.getElementById('catAiLauncher');
    if (!popover) return;
    const nextState = typeof forceState === 'boolean' ? forceState : !chatOpen;
    if (nextState && !isUserRegisteredForAi()) {
      chatOpen = false;
      popover.style.display = 'none';
      popover.classList.remove('open');
      if (launcher) launcher.setAttribute('aria-expanded', 'false');
      showMishiAuthAlert();
      return;
    }
    chatOpen = nextState;
    popover.style.display = chatOpen ? 'flex' : 'none';
    popover.classList.toggle('open', chatOpen);
    if (launcher) launcher.setAttribute('aria-expanded', String(chatOpen));
    if (chatOpen) {
      const notifDropdown = document.getElementById('headerNotifDropdown');
      if (notifDropdown) notifDropdown.style.display = 'none';
      syncUserConversationFromServer(false);
      renderMessages();
      setTimeout(() => document.getElementById('catInput')?.focus(), 80);
    } else {
      if (isListening) stopListening();
    }
  }

  window.openCatAiChat = function (prefillPrompt) {
    if (!isUserRegisteredForAi()) {
      showMishiAuthAlert();
      return;
    }
    toggleCatChat(true);
    if (prefillPrompt) sendCatMessage(prefillPrompt, false);
  };

  function updateTtsBtnUi() {
    const btn = document.getElementById('catSpeakToggle');
    if (!btn) return;
    btn.classList.toggle('is-active', ttsEnabled);
    btn.innerHTML = ttsEnabled
      ? '<i class="fa-solid fa-volume-high"></i>'
      : '<i class="fa-solid fa-volume-xmark"></i>';
    btn.title = ttsEnabled ? 'Voz automática activada' : 'Activar voz automática';
  }

  function mountCatAssistant() {
    if (document.getElementById('catAiLauncher')) return;

    const launcherHtml = `
      <div class="cat-ai-wrap" id="catAiWrap">
        <button type="button" id="catAiLauncher" class="glass-pill cat-ai-launcher cat-state-idle" aria-expanded="false" title="Mishi — Pregúntame por texto o micrófono">
          <span class="cat-ears-badge">
            ${createCatHeadSvg('cat-svg-launcher')}
            <span class="cat-listening-ring"></span>
          </span>
          <span class="cat-launcher-label">
            <span class="cat-launcher-title">Mishi</span>
          </span>
        </button>
      </div>`;

    const homeHeader = document.querySelector('.header');
    const slimHeader = document.querySelector('.nav-header-slim');

    if (homeHeader) {
      homeHeader.insertAdjacentHTML('beforeend', launcherHtml);
      document.getElementById('catAiWrap')?.classList.add('cat-ai-wrap-home');
    } else if (slimHeader) {
      const backLink = slimHeader.querySelector('a.glass-pill');
      if (backLink) {
        const leftGroup = document.createElement('div');
        leftGroup.className = 'nav-slim-left-group';
        slimHeader.insertBefore(leftGroup, backLink);
        leftGroup.appendChild(backLink);
        leftGroup.insertAdjacentHTML('beforeend', launcherHtml);
      } else {
        slimHeader.insertAdjacentHTML('afterbegin', launcherHtml);
      }
    } else {
      document.body.insertAdjacentHTML('beforeend', launcherHtml);
      document.getElementById('catAiWrap')?.classList.add('cat-ai-wrap-floating');
    }

    const popoverHtml = `
      <div id="catAiPopover" class="vm-s-002 cat-ai-popover" role="dialog" aria-label="Chat con Mishi IA">
        <div class="cat-popover-header">
          <div class="cat-header-identity">
            <div id="catHeaderAvatar" class="cat-header-avatar cat-state-idle">
              ${createCatHeadSvg('')}
            </div>
            <div>
              <div class="cat-header-title">Mishi IA <span class="cat-gemini-pill">Gemini</span></div>
              <div id="catStatusSubtitle" class="cat-header-subtitle">Mascota IA · Texto y Voz</div>
            </div>
          </div>
          <div class="cat-header-actions">
            <button type="button" id="catSpeakToggle" class="cat-icon-btn" title="Activar voz automática">
              <i class="fa-solid fa-volume-xmark"></i>
            </button>
            <button type="button" id="catClearBtn" class="cat-icon-btn" title="Limpiar chat">
              <i class="fa-solid fa-trash-can"></i>
            </button>
            <button type="button" id="catCloseBtn" class="cat-icon-btn" title="Cerrar">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div id="catMessages" class="cat-messages"></div>

        <div id="catVoiceStatusBar" class="vm-s-002 cat-voice-bar">
          <span class="cat-voice-dots"><i></i><i></i><i></i></span>
          <span id="catVoiceTranscript" class="cat-voice-transcript">Escuchando...</span>
          <button type="button" id="catVoiceStopBtn" class="cat-voice-stop-btn">Listo</button>
        </div>

        <form id="catComposerForm" class="cat-composer">
          <button type="button" id="catMicLangBtn" class="cat-lang-pill" title="Idioma del micrófono">ES</button>
          <button type="button" id="catMicBtn" class="cat-mic-btn" title="Hablar por micrófono">
            <i class="fa-solid fa-microphone"></i>
          </button>
          <textarea id="catInput" class="cat-input" rows="1" placeholder="Pregúntale a Mishi..." maxlength="600"></textarea>
          <button type="submit" id="catSendBtn" class="cat-send-btn" title="Enviar">
            <i class="fa-solid fa-arrow-up"></i>
          </button>
        </form>
      </div>`;

    document.body.insertAdjacentHTML('beforeend', popoverHtml);

    document.getElementById('catAiLauncher')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCatChat();
    });
    document.getElementById('catCloseBtn')?.addEventListener('click', () => toggleCatChat(false));
    document.getElementById('catClearBtn')?.addEventListener('click', async () => {
      stopSpeaking();
      messages = [];
      persistHistory();
      renderMessages();
      const user = getAuthUser();
      const cfg = window.VERBMASTER_API;
      const hasRealSession = cfg && cfg.isRealSessionUser
        ? cfg.isRealSessionUser(user)
        : Boolean(user && (user.Token || user.token) && (user.Token || user.token) !== 'demo-jwt-token');
      if (hasRealSession) {
        try {
          const headers = cfg && cfg.buildAuthHeaders
            ? cfg.buildAuthHeaders({}, user)
            : { Authorization: `Bearer ${user.Token || user.token || ''}` };
          await fetch(`${getAiBaseUrl()}/ai/chat/history`, {
            method: 'DELETE',
            credentials: 'include',
            headers,
          });
        } catch { }
      }
    });
    document.getElementById('catSpeakToggle')?.addEventListener('click', () => {
      ttsEnabled = !ttsEnabled;
      localStorage.setItem(TTS_PREF_KEY, String(ttsEnabled));
      if (!ttsEnabled) stopSpeaking();
      updateTtsBtnUi();
    });
    document.getElementById('catMicBtn')?.addEventListener('click', toggleVoiceInput);
    document.getElementById('catVoiceStopBtn')?.addEventListener('click', stopListening);
    document.getElementById('catMicLangBtn')?.addEventListener('click', () => {
      micLang = micLang === 'es-MX' ? 'en-US' : 'es-MX';
      localStorage.setItem(MIC_LANG_KEY, micLang);
      updateVoiceUi();
    });

    const inputEl = document.getElementById('catInput');
    inputEl?.addEventListener('input', () => {
      inputEl.style.height = 'auto';
      inputEl.style.height = Math.min(inputEl.scrollHeight, 84) + 'px';
    });
    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendCatMessage(inputEl.value, false);
      }
    });

    document.getElementById('catComposerForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      sendCatMessage(inputEl?.value || '', false);
    });

    document.getElementById('catAiPopover')?.addEventListener('click', (e) => e.stopPropagation());
    document.getElementById('notifBtn')?.addEventListener('click', () => {
      if (chatOpen) toggleCatChat(false);
    });
    document.addEventListener('click', () => {
      if (chatOpen) toggleCatChat(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const alertOverlay = document.getElementById('catAuthAlertOverlay');
        if (alertOverlay && alertOverlay.style.display !== 'none') {
          alertOverlay.style.display = 'none';
        }
      }
    });

    document.getElementById('heroCatMascot')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCatChat(true);
    });

    mountMobileTabBar();

    updateTtsBtnUi();
    updateVoiceUi();
    renderMessages();
    syncUserConversationFromServer(true);

    window.addEventListener('storage', (ev) => {
      if (ev.key === 'verbmaster_user') {
        if (!isUserRegisteredForAi() && chatOpen) toggleCatChat(false);
        syncUserConversationFromServer(true);
        mountMobileTabBar();
      }
    });
  }

  const prefetchedDocUrls = new Set();
  const TAB_PREV_KEY = 'vm_nav_prev_tab';
  const TAB_PREV_TS_KEY = 'vm_nav_prev_ts';

  function prefetchDocUrl(rawUrl) {
    if (!rawUrl || typeof document === 'undefined') return;
    try {
      if (navigator.connection && navigator.connection.saveData) return;
      const absUrl = new URL(rawUrl, window.location.href).href;
      if (new URL(absUrl).origin !== window.location.origin) return;
      if (prefetchedDocUrls.has(absUrl)) return;
      prefetchedDocUrls.add(absUrl);

      if (document.head) {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'document';
        link.href = absUrl;
        document.head.appendChild(link);
      }

      fetch(absUrl, { credentials: 'same-origin' }).catch(() => {});
    } catch {}
  }

  function mountMobileTabBar() {
    const existing = document.getElementById('vmMobileTabBar');
    if (existing) existing.remove();

    const path = (window.location.pathname || '').toLowerCase();
    const inPages = path.includes('/pages/');
    const homeHref = inPages ? '../index.html' : 'index.html';
    const clipsHref = inPages ? 'clips.html' : 'pages/clips.html';
    const quizHref = inPages ? 'quizz.html' : 'pages/quizz.html';
    const loginHref = inPages ? 'login.html' : 'pages/login.html';
    const profileHref = inPages ? 'profile.html' : 'pages/profile.html';

    const user = getAuthUser();
    const isClips = path.includes('clips');
    const isQuiz = path.includes('quizz');
    const isProfile = path.includes('profile') || path.includes('admin');
    const isHome = !isClips && !isQuiz && !isProfile && (path.endsWith('/') || path.endsWith('index.html') || !inPages);

    const activeIdx = isHome ? 0 : isClips ? 1 : isQuiz ? 2 : isProfile ? 4 : 0;

    const barHtml = `
      <nav id="vmMobileTabBar" class="vm-mobile-tabbar has-indicator" aria-label="Navegación rápida">
        <span class="vm-tab-indicator" id="vmTabIndicator" aria-hidden="true"></span>
        <a href="${homeHref}" id="vmTabHomeBtn" data-tab-idx="0" draggable="false" class="vm-tab-item ${activeIdx === 0 ? 'is-active' : ''}">
          <i class="fa-solid fa-book-open"></i>
          <span>Verbos</span>
        </a>
        <a href="${user ? clipsHref : loginHref}" id="vmTabClipsBtn" data-tab-idx="1" draggable="false" class="vm-tab-item ${activeIdx === 1 ? 'is-active' : ''}">
          <i class="fa-solid fa-film" aria-hidden="true"></i>
          <span>Videoclips</span>
        </a>
        <button type="button" id="vmTabQuizBtn" data-tab-idx="2" class="vm-tab-item ${activeIdx === 2 ? 'is-active' : ''}">
          <i class="fa-solid fa-circle-question" aria-hidden="true"></i>
          <span>Práctica</span>
        </button>
        <button type="button" id="vmTabDictBtn" data-tab-idx="3" class="vm-tab-item">
          <i class="fa-solid fa-book"></i>
          <span>Diccionario</span>
        </button>
        <a href="${user ? profileHref : loginHref}" id="vmTabProfileBtn" data-tab-idx="4" draggable="false" class="vm-tab-item ${activeIdx === 4 ? 'is-active' : ''}">
          <i class="fa-solid fa-user"></i>
          <span>${user ? 'Perfil' : 'Entrar'}</span>
        </a>
      </nav>`;

    document.body.insertAdjacentHTML('beforeend', barHtml);
    document.body.classList.add('vm-has-tabbar');

    const barEl = document.getElementById('vmMobileTabBar');
    const indicatorEl = document.getElementById('vmTabIndicator');
    const tabEls = barEl ? Array.from(barEl.querySelectorAll('.vm-tab-item')) : [];
    let currentTabIdx = activeIdx;
    let navTimer = null;

    function positionTabIndicator(idx, animate) {
      const target = tabEls[idx];
      if (!barEl || !indicatorEl || !target) return false;
      const w = target.offsetWidth;
      const x = target.offsetLeft;
      if (w <= 0) return false;

      tabEls.forEach((el, i) => el.classList.toggle('is-active', i === idx));
      currentTabIdx = idx;

      if (!animate) indicatorEl.classList.add('no-anim');
      else indicatorEl.classList.remove('no-anim');

      indicatorEl.style.width = `${w}px`;
      indicatorEl.style.transform = `translate3d(${x}px, 0, 0)`;
      indicatorEl.classList.add('is-ready');

      if (!animate) {
        void indicatorEl.offsetWidth;
        indicatorEl.classList.remove('no-anim');
      }
      return true;
    }

    // Animate indicator smoothly from previous page's tab if coming from a tab transition
    let prevIdx = null;
    try {
      const storedIdx = sessionStorage.getItem(TAB_PREV_KEY);
      const storedTs = Number(sessionStorage.getItem(TAB_PREV_TS_KEY) || 0);
      sessionStorage.removeItem(TAB_PREV_KEY);
      sessionStorage.removeItem(TAB_PREV_TS_KEY);
      if (storedIdx !== null && storedIdx !== '' && Date.now() - storedTs < 4500) {
        const parsed = Number(storedIdx);
        if (Number.isInteger(parsed) && parsed >= 0 && parsed < tabEls.length && parsed !== activeIdx) {
          prevIdx = parsed;
        }
      }
    } catch {}

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prevIdx !== null && !reduceMotion && positionTabIndicator(prevIdx, false)) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => positionTabIndicator(activeIdx, true));
      });
    } else {
      window.requestAnimationFrame(() => positionTabIndicator(activeIdx, false));
    }

    if (!window.__vmTabIndicatorResizeBound) {
      window.__vmTabIndicatorResizeBound = true;
      window.addEventListener('resize', () => {
        const b = document.getElementById('vmMobileTabBar');
        const ind = document.getElementById('vmTabIndicator');
        const act = b?.querySelector('.vm-tab-item.is-active');
        if (!ind || !act || act.offsetWidth <= 0) return;
        ind.classList.add('no-anim');
        ind.style.width = `${act.offsetWidth}px`;
        ind.style.transform = `translate3d(${act.offsetLeft}px, 0, 0)`;
        void ind.offsetWidth;
        ind.classList.remove('no-anim');
      }, { passive: true });
    }

    function navigateViaTab(targetIdx, href) {
      prefetchDocUrl(href);
      try {
        sessionStorage.setItem(TAB_PREV_KEY, String(currentTabIdx));
        sessionStorage.setItem(TAB_PREV_TS_KEY, String(Date.now()));
      } catch {}
      positionTabIndicator(targetIdx, true);
      if (navTimer) clearTimeout(navTimer);
      if (reduceMotion) {
        window.location.href = href;
        return;
      }
      navTimer = setTimeout(() => {
        window.location.href = href;
      }, 95);
    }

    // Warm up destination HTML documents on pointerdown/touchstart for instant click navigation
    const quizDest = Boolean(localStorage.getItem('verbmaster_user')) ? quizHref : loginHref;
    const clipsDest = Boolean(localStorage.getItem('verbmaster_user')) ? clipsHref : loginHref;
    const profileDest = user ? profileHref : loginHref;
    const warmTargets = [
      ['vmTabHomeBtn', homeHref],
      ['vmTabClipsBtn', clipsDest],
      ['vmTabQuizBtn', quizDest],
      ['vmTabProfileBtn', profileDest],
    ];
    warmTargets.forEach(([id, dest]) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      const warm = () => prefetchDocUrl(dest);
      btn.addEventListener('touchstart', warm, { passive: true, once: true });
      btn.addEventListener('pointerdown', warm, { passive: true, once: true });
      btn.addEventListener('mouseenter', warm, { passive: true, once: true });
    });

    // Also warm desktop header navigation links on hover/touch
    document.querySelectorAll('.header-buttons a[href], .nav-header-slim a[href]').forEach((a) => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const warm = () => prefetchDocUrl(href);
      a.addEventListener('touchstart', warm, { passive: true, once: true });
      a.addEventListener('pointerdown', warm, { passive: true, once: true });
      a.addEventListener('mouseenter', warm, { passive: true, once: true });
    });

    // Background idle prefetch for navbar routes so switching tabs hits local cache at 0ms
    const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 350));
    scheduleIdle(() => {
      [homeHref, clipsDest, quizDest, profileDest].forEach((u) => prefetchDocUrl(u));
    });

    function activateTab(idx, clickEvent) {
      const hasModifier = clickEvent && (clickEvent.metaKey || clickEvent.ctrlKey || clickEvent.shiftKey || clickEvent.altKey);
      if (idx === 0) {
        if (isHome) {
          if (clickEvent) clickEvent.preventDefault();
          const dm = document.getElementById('dictionaryModal');
          if (dm && dm.style.display !== 'none' && typeof window.closeDictionaryModal === 'function') {
            window.closeDictionaryModal();
          }
          positionTabIndicator(0, true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (hasModifier) return;
        if (clickEvent) clickEvent.preventDefault();
        navigateViaTab(0, homeHref);
        return;
      }

      if (idx === 1) {
        if (isClips) {
          if (clickEvent) clickEvent.preventDefault();
          positionTabIndicator(1, true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (hasModifier) return;
        if (clickEvent) clickEvent.preventDefault();
        const hasUser = Boolean(localStorage.getItem('verbmaster_user'));
        navigateViaTab(1, hasUser ? clipsHref : loginHref);
        return;
      }

      if (idx === 2) {
        if (isQuiz) {
          positionTabIndicator(2, true);
          const quizMenu = document.getElementById('quizMenu');
          if (quizMenu && quizMenu.classList.contains('hidden') && typeof window.showMainMenu === 'function') {
            window.showMainMenu();
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const hasUser = Boolean(localStorage.getItem('verbmaster_user'));
        navigateViaTab(2, hasUser ? quizHref : loginHref);
        return;
      }

      if (idx === 3) {
        if (typeof window.openDictionaryModal === 'function') {
          const dictModal = document.getElementById('dictionaryModal');
          const isAlreadyOpen = dictModal && dictModal.style.display !== 'none' && dictModal.classList.contains('show');
          barEl?.classList.remove('is-hidden');
          if (isAlreadyOpen && typeof window.closeDictionaryModal === 'function') {
            window.closeDictionaryModal();
            positionTabIndicator(activeIdx, true);
            return;
          }
          positionTabIndicator(3, true);
          window.openDictionaryModal();
          const closeBtn = document.getElementById('closeDictModalBtn');
          const restoreHomeTab = () => positionTabIndicator(activeIdx, true);
          closeBtn?.addEventListener('click', restoreHomeTab, { once: true });
          dictModal?.addEventListener('click', (ev) => {
            if (ev.target === dictModal) {
              if (typeof window.closeDictionaryModal === 'function') window.closeDictionaryModal();
              restoreHomeTab();
            }
          }, { once: true });
        } else {
          navigateViaTab(3, `${homeHref}?open=dict`);
        }
        return;
      }

      if (idx === 4) {
        if (isProfile) {
          if (clickEvent) clickEvent.preventDefault();
          positionTabIndicator(4, true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (hasModifier) return;
        if (clickEvent) clickEvent.preventDefault();
        navigateViaTab(4, profileDest);
      }
    }

    let suppressNextClick = false;
    let suppressTimer = null;

    const tabClickIds = ['vmTabHomeBtn', 'vmTabClipsBtn', 'vmTabQuizBtn', 'vmTabDictBtn', 'vmTabProfileBtn'];
    tabClickIds.forEach((btnId, idx) => {
      document.getElementById(btnId)?.addEventListener('click', (e) => {
        if (suppressNextClick) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        activateTab(idx, e);
      });
    });

    // iOS-style interactive liquid-glass scrubbing across the bottom navbar pill
    if (barEl && indicatorEl && tabEls.length > 0) {
      let dragState = null;

      barEl.addEventListener('dragstart', (e) => e.preventDefault());

      const findClosestTabByCenter = (centerX) => {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < tabEls.length; i++) {
          const el = tabEls[i];
          const elCenter = el.offsetLeft + (el.offsetWidth / 2);
          const dist = Math.abs(centerX - elCenter);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
          }
        }
        return bestIdx;
      };

      const computeMorphWidth = (centerX) => {
        if (!tabEls.length) return 60;
        for (let i = 0; i < tabEls.length - 1; i++) {
          const a = tabEls[i];
          const b = tabEls[i + 1];
          const cA = a.offsetLeft + (a.offsetWidth / 2);
          const cB = b.offsetLeft + (b.offsetWidth / 2);
          if (centerX >= cA && centerX <= cB && cB > cA) {
            const t = (centerX - cA) / (cB - cA);
            return a.offsetWidth + (b.offsetWidth - a.offsetWidth) * t;
          }
        }
        return centerX < (tabEls[0].offsetLeft + tabEls[0].offsetWidth / 2)
          ? tabEls[0].offsetWidth
          : tabEls[tabEls.length - 1].offsetWidth;
      };

      const applyScrubFrame = () => {
        if (!dragState || !dragState.scrubbing) return;
        dragState.rafId = null;

        const barRect = dragState.barRect;
        const localPointerX = dragState.latestClientX - barRect.left;
        const firstTab = tabEls[0];
        const lastTab = tabEls[tabEls.length - 1];
        const minLeft = firstTab.offsetLeft;

        let rawLeft = dragState.grabbedActivePill
          ? dragState.indicatorStartLeft + (dragState.latestClientX - dragState.startX)
          : localPointerX - (dragState.indicatorStartWidth / 2);

        const approxCenter = rawLeft + (dragState.indicatorStartWidth / 2);
        const pillWidth = computeMorphWidth(approxCenter);
        const maxLeft = (lastTab.offsetLeft + lastTab.offsetWidth) - pillWidth;

        // Subtle iOS rubber-band damping if pulled slightly past edge
        let clampedLeft = rawLeft;
        if (rawLeft < minLeft) {
          clampedLeft = minLeft - Math.min(10, (minLeft - rawLeft) * 0.2);
        } else if (rawLeft > maxLeft) {
          clampedLeft = maxLeft + Math.min(10, (rawLeft - maxLeft) * 0.2);
        }

        const pillCenter = clampedLeft + (pillWidth / 2);
        const hoveredIdx = findClosestTabByCenter(pillCenter);

        if (hoveredIdx !== dragState.hoveredIdx) {
          dragState.hoveredIdx = hoveredIdx;
          tabEls.forEach((el, i) => el.classList.toggle('is-active', i === hoveredIdx));
          if (!reduceMotion && typeof navigator.vibrate === 'function') {
            try { navigator.vibrate(6); } catch {}
          }
        }

        indicatorEl.style.width = `${pillWidth.toFixed(1)}px`;
        indicatorEl.style.transform = `translate3d(${clampedLeft.toFixed(1)}px, 0, 0) scale(1.06, 1.08)`;
      };

      const finishScrub = (cancelled) => {
        if (!dragState) return;
        const state = dragState;
        dragState = null;

        if (state.rafId !== null) {
          window.cancelAnimationFrame(state.rafId);
        }

        try {
          if (barEl.hasPointerCapture && barEl.hasPointerCapture(state.pointerId)) {
            barEl.releasePointerCapture(state.pointerId);
          }
        } catch {}

        barEl.classList.remove('is-scrubbing');
        indicatorEl.classList.remove('is-dragging');

        if (!state.scrubbing) return;

        suppressNextClick = true;
        if (suppressTimer) clearTimeout(suppressTimer);
        suppressTimer = setTimeout(() => { suppressNextClick = false; }, 320);

        if (cancelled) {
          positionTabIndicator(currentTabIdx, true);
          return;
        }

        const targetIdx = state.hoveredIdx;
        positionTabIndicator(targetIdx, true);
        activateTab(targetIdx, null);
      };

      barEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (!tabEls.length) return;

        const activeEl = tabEls[currentTabIdx] || tabEls[0];
        const barRect = barEl.getBoundingClientRect();
        const itemEl = e.target && e.target.closest ? e.target.closest('.vm-tab-item') : null;
        const pressedIdx = itemEl ? Number(itemEl.getAttribute('data-tab-idx')) : currentTabIdx;

        dragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          latestClientX: e.clientX,
          barRect,
          indicatorStartLeft: activeEl.offsetLeft,
          indicatorStartWidth: activeEl.offsetWidth,
          grabbedActivePill: pressedIdx === currentTabIdx,
          hoveredIdx: currentTabIdx,
          scrubbing: false,
          rafId: null
        };
      });

      barEl.addEventListener('pointermove', (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;

        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;

        if (!dragState.scrubbing) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          if (Math.abs(dy) > Math.abs(dx) * 1.4 && Math.abs(dx) < 8) {
            dragState = null;
            return;
          }
          dragState.scrubbing = true;
          barEl.classList.add('is-scrubbing');
          indicatorEl.classList.add('is-dragging');
          indicatorEl.classList.add('is-ready');
          try {
            if (barEl.setPointerCapture) barEl.setPointerCapture(e.pointerId);
          } catch {}
        }

        dragState.latestClientX = e.clientX;
        if (dragState.rafId === null) {
          dragState.rafId = window.requestAnimationFrame(applyScrubFrame);
        }
      });

      barEl.addEventListener('pointerup', (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        finishScrub(false);
      });

      barEl.addEventListener('pointercancel', (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        finishScrub(true);
      });
    }

    if (!window.__vmTabBarScrollBound) {
      window.__vmTabBarScrollBound = true;
      let lastScrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
      let scrollTicking = false;

      window.addEventListener(
        'scroll',
        () => {
          if (scrollTicking) return;
          scrollTicking = true;
          window.requestAnimationFrame(() => {
            scrollTicking = false;
            const bar = document.getElementById('vmMobileTabBar');
            if (!bar) return;

            const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);
            const delta = currentY - lastScrollY;

            if (currentY <= 40) {
              bar.classList.remove('is-hidden');
              lastScrollY = currentY;
              return;
            }

            if (Math.abs(delta) < 8) return;

            if (delta > 0 && currentY > 72) {
              bar.classList.add('is-hidden');
            } else if (delta < 0) {
              bar.classList.remove('is-hidden');
            }
            lastScrollY = currentY;
          });
        },
        { passive: true }
      );
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountCatAssistant);
  } else {
    mountCatAssistant();
  }
})();
