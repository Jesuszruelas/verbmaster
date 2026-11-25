(function () {
  const PROGRESS_KEY = 'verbmaster_clips_done_v1';

  const CLIPS = [
    {
      id: 'tos-follow',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 24.5,
      end: 30.8,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'follow',
      verbForms: 'follow · followed · followed',
      ipa: '/ˈfɒl.oʊ/',
      phoneticEs: 'FÓ-lou',
      quoteFull: 'Look Celia, we have to follow our passions; you have your robotics, and I just want to be awesome in space.',
      quoteGap: 'Look Celia, we have to [GAP] our passions.',
      translationEs: 'Mira Celia, debemos seguir nuestras pasiones.',
      spellingTip: 'Se escribe con doble "l" (f-o-l-l-o-w) y termina en "ow", aunque suena /ou/ como "go".',
      options: ['follow', 'followed', 'following', 'find']
    },
    {
      id: 'tos-heard',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 130.2,
      end: 134.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'heard',
      verbForms: 'hear · heard · heard',
      ipa: '/hɜːrd/',
      phoneticEs: 'jerd',
      quoteFull: 'I heard you guys talking last night.',
      quoteGap: 'I [GAP] you guys talking last night.',
      translationEs: 'Los escuché hablando anoche.',
      spellingTip: 'Pasado irregular de "hear": mantiene "ear" y solo agrega "d" al final (heard), pero cambia la vocal al pronunciarse (/jerd/, no "jiard").',
      options: ['heard', 'hear', 'hearing', 'heared']
    },
    {
      id: 'tos-remind',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 244.5,
      end: 248.5,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'remind',
      verbForms: 'remind · reminded · reminded',
      ipa: '/rɪˈmaɪnd/',
      phoneticEs: 'ri-MÁIND',
      quoteFull: 'Remind her what love is.',
      quoteGap: '[GAP] her what love is.',
      translationEs: 'Recuérdale lo que es el amor.',
      spellingTip: '"Re" + "mind" (recordar a alguien algo). En pronunciación la fuerza va en "MÁIND" y suena claro el diptongo /ai/.',
      options: ['remind', 'remember', 'reminded', 'remain']
    },
    {
      id: 'tos-want',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 324.5,
      end: 328.6,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'want',
      verbForms: 'want · wanted · wanted',
      ipa: '/wɑːnt/',
      phoneticEs: 'uánt',
      quoteFull: 'And I just want to be awesome in space.',
      quoteGap: 'And I just [GAP] to be awesome in space.',
      translationEs: 'Y yo solo quiero ser fantástico en el espacio.',
      spellingTip: 'Observa la combinación rápida "want to" en diálogo real: en inglés hablado suele enlazarse suave (/wɑːn tə/). Al escribirlo en ejercicios formales va separado: "want to".',
      options: ['want', 'wanted', 'went', 'wait']
    },
    {
      id: 'tos-destroy',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 360.5,
      end: 364.2,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'destroy',
      verbForms: 'destroy · destroyed · destroyed',
      ipa: '/dɪˈstrɔɪ/',
      phoneticEs: 'dis-TRÓI',
      quoteFull: "But that's no reason to destroy the world.",
      quoteGap: "But that's no reason to [GAP] the world.",
      translationEs: 'Pero esa no es razón para destruir el mundo.',
      spellingTip: 'Se escribe "de-stroy" (con "e" al inicio, no "i") y termina en "oy" (/ói/). En pasado solo añade "-ed": destroyed.',
      options: ['destroy', 'destroyed', 'decide', 'discover']
    },
    {
      id: 'tos-broke',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 382.5,
      end: 386.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'broke',
      verbForms: 'break · broke · broken',
      ipa: '/broʊk/',
      phoneticEs: 'brouk',
      quoteFull: 'You broke my heart.',
      quoteGap: 'You [GAP] my heart.',
      translationEs: 'Me rompiste el corazón.',
      spellingTip: 'Pasado irregular de "break". Lleva "o" + "k" + "e" muda al final; esa "e" muda alarga la "o" para sonar /ou/ ("brouk").',
      options: ['broke', 'break', 'broken', 'brought']
    },
    {
      id: 'tos-forgot',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 386.5,
      end: 390.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'forgot',
      verbForms: 'forget · forgot · forgotten',
      ipa: '/fərˈɡɑːt/',
      phoneticEs: 'fer-GÁT',
      quoteFull: 'You forgot me on earth.',
      quoteGap: 'You [GAP] me on earth.',
      translationEs: 'Me olvidaste en la tierra.',
      spellingTip: 'Pasado irregular de "forget": cambia la "e" por "o" (for-got). Cuidado: no duplica la "t" en pasado simple, solo en participio ("forgotten").',
      options: ['forgot', 'forget', 'forgotten', 'forgave']
    },
    {
      id: 'tos-learned',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 561.5,
      end: 565.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'learned',
      verbForms: 'learn · learned / learnt · learned / learnt',
      ipa: '/lɜːrnd/',
      phoneticEs: 'lernd',
      quoteFull: "There's a lesson to be learned from this.",
      quoteGap: "There's a lesson to be [GAP] from this.",
      translationEs: 'Hay una lección que aprender de esto.',
      spellingTip: 'En inglés americano se escribe comúnmente "learned" (con "-ed"); se pronuncia en una sola sílaba: /lernd/ (sin separar "lear-ned").',
      options: ['learned', 'learn', 'leaning', 'left']
    },
    {
      id: 'sintel-has',
      series: 'Sintel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Sintel/sintel-2048-stereo_512kb.mp4',
      start: 18.2,
      end: 22.0,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'has',
      verbForms: 'have · has (3.ª pers.) · had',
      ipa: '/hæz/',
      phoneticEs: 'jas',
      quoteFull: 'This blade has a dark past.',
      quoteGap: 'This blade [GAP] a dark past.',
      translationEs: 'Esta hoja tiene un pasado oscuro.',
      spellingTip: 'Con "it / this blade" (3.ª persona singular) el verbo "have" cambia a "has". La "h" suena suave aspirada como una "j" ligera y la "s" vibra suave como /z/.',
      options: ['has', 'have', 'had', 'is']
    },
    {
      id: 'sintel-searching',
      series: 'Sintel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Sintel/sintel-2048-stereo_512kb.mp4',
      start: 56.8,
      end: 60.5,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'searching',
      verbForms: 'search · searched · searching',
      ipa: '/ˈsɜːrtʃɪŋ/',
      phoneticEs: 'SÉR-ching',
      quoteFull: "I'm searching for someone.",
      quoteGap: "I'm [GAP] for someone.",
      translationEs: 'Estoy buscando a alguien.',
      spellingTip: 'Se escribe s-e-a-r-c-h + ing ("searching"). Recuerda que "ea" aquí suena /er/ (como en "earth" o "learn"), nunca como "siarch".',
      options: ['searching', 'search', 'seeking', 'seeing']
    }
  ];

  let activeFilter = 'todos';
  let activeClipIndex = 0;
  let subtitleMode = 'both'; // 'en' | 'both' | 'hide'
  let playbackRate = 1.0;
  let completedIds = new Set();

  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
    if (Array.isArray(raw)) completedIds = new Set(raw);
  } catch { }

  function saveCompleted(id) {
    completedIds.add(id);
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify([...completedIds]));
    } catch { }
    updateProgressBadge();
  }

  function updateProgressBadge() {
    const el = document.getElementById('clipsProgressCount');
    if (el) el.textContent = `${completedIds.size} / ${CLIPS.length}`;
  }

  let bufferSafetyTimer = null;
  function showBufferOverlay(show) {
    const status = document.getElementById('clipBufferStatus');
    if (!status) return;
    if (bufferSafetyTimer) {
      clearTimeout(bufferSafetyTimer);
      bufferSafetyTimer = null;
    }
    if (show) {
      status.style.display = 'flex';
      bufferSafetyTimer = setTimeout(() => {
        status.style.display = 'none';
      }, 4000);
    } else {
      status.style.display = 'none';
    }
  }

  function getFilteredClips() {
    return CLIPS.filter((c) => {
      if (activeFilter === 'regulares') return c.type === 'Regular';
      if (activeFilter === 'irregulares') return c.type === 'Irregular';
      if (activeFilter === 'tos') return c.series === 'Tears of Steel';
      if (activeFilter === 'sintel') return c.series === 'Sintel';
      return true;
    });
  }

  function getActiveClip() {
    const list = getFilteredClips();
    if (!list.length) return CLIPS[0];
    if (activeClipIndex >= list.length) activeClipIndex = 0;
    return list[activeClipIndex];
  }

  function playFragment() {
    const video = document.getElementById('clipVideoPlayer');
    const clip = getActiveClip();
    if (!video || !clip) return;

    const fallbackBox = document.getElementById('clipVideoFallback');
    if (fallbackBox) fallbackBox.style.display = 'none';

    const seekAndPlay = () => {
      try {
        video.playbackRate = playbackRate;
        if (Math.abs(video.currentTime - clip.start) > 0.6 || video.currentTime >= clip.end - 0.2) {
          video.currentTime = clip.start;
        }
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => showBufferOverlay(false));
        }
      } catch {
        showBufferOverlay(false);
      }
    };

    showBufferOverlay(true);
    if (video.readyState >= 1) {
      seekAndPlay();
    } else {
      video.addEventListener('loadedmetadata', seekAndPlay, { once: true });
      video.load();
    }
  }

  function speakTargetWord(rate) {
    const clip = getActiveClip();
    if (!clip || typeof speechSynthesis === 'undefined') return;
    speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clip.targetVerb);
    utter.lang = 'en-US';
    utter.rate = rate || 0.9;
    const voices = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
    const enVoice = voices.find((v) => /^en[-_]US/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
    if (enVoice) utter.voice = enVoice;
    speechSynthesis.speak(utter);
  }

  function speakFullPhrase() {
    const clip = getActiveClip();
    if (!clip || typeof speechSynthesis === 'undefined') return;
    speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clip.quoteFull);
    utter.lang = 'en-US';
    utter.rate = playbackRate < 1 ? 0.78 : 0.95;
    const voices = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
    const enVoice = voices.find((v) => /^en[-_]US/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
    if (enVoice) utter.voice = enVoice;
    speechSynthesis.speak(utter);
  }

  function renderSubtitles() {
    const subBox = document.getElementById('clipSubtitleOverlay');
    const clip = getActiveClip();
    if (!subBox || !clip) return;

    if (subtitleMode === 'hide') {
      subBox.innerHTML = `<div class="clip-sub-hidden">Subtítulos ocultos · Escucha la escena y completa el ejercicio</div>`;
      return;
    }

    const highlightedEn = clip.quoteFull.replace(
      new RegExp(`\\b(${clip.targetVerb})\\b`, 'i'),
      '<span class="clip-word-highlight">$1</span>'
    );

    subBox.innerHTML = `
      <div class="clip-sub-en">${highlightedEn}</div>
      ${subtitleMode === 'both' ? `<div class="clip-sub-es">${clip.translationEs}</div>` : ''}
    `;
  }

  function renderClipList() {
    const container = document.getElementById('clipPlaylist');
    const list = getFilteredClips();
    if (!container) return;

    container.innerHTML = list
      .map((c, idx) => {
        const isDone = completedIds.has(c.id);
        const isActive = idx === activeClipIndex;
        return `
          <button type="button" class="clip-list-item ${isActive ? 'active' : ''}" data-clip-idx="${idx}">
            <div class="clip-list-top">
              <span class="clip-series-tag">${c.series}</span>
              ${isDone ? '<span class="clip-done-badge"><i class="fa-solid fa-check"></i> Listo</span>' : ''}
            </div>
            <div class="clip-list-verb">${c.targetVerb} <span class="clip-list-ipa">${c.ipa}</span></div>
            <div class="clip-list-quote">"${c.quoteGap.replace('[GAP]', '_____')}"</div>
          </button>
        `;
      })
      .join('');

    container.querySelectorAll('[data-clip-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeClipIndex = parseInt(btn.getAttribute('data-clip-idx'), 10) || 0;
        loadSelectedClip(false);
      });
    });
  }

  function loadSelectedClip(autoPlay) {
    const clip = getActiveClip();
    const video = document.getElementById('clipVideoPlayer');
    if (!clip || !video) return;

    renderClipList();
    renderSubtitles();

    document.getElementById('clipSeriesTitle').textContent = `${clip.series} · "${clip.targetVerb}"`;
    document.getElementById('clipLicenseBadge').textContent = clip.license;
    document.getElementById('clipGapPrompt').innerHTML = clip.quoteGap.replace(
      '[GAP]',
      '<span class="clip-gap-blank">_______</span>'
    );
    document.getElementById('clipGapEs').textContent = clip.translationEs;

    document.getElementById('clipIpaValue').textContent = clip.ipa;
    document.getElementById('clipPhoneticEs').textContent = clip.phoneticEs;
    document.getElementById('clipFormsValue').textContent = clip.verbForms;
    document.getElementById('clipSpellingTip').textContent = clip.spellingTip;

    const dictInput = document.getElementById('clipWriteInput');
    if (dictInput) {
      dictInput.value = '';
      dictInput.disabled = false;
    }
    const feedback = document.getElementById('clipExerciseFeedback');
    if (feedback) {
      feedback.style.display = 'none';
      feedback.textContent = '';
    }
    const micFeedback = document.getElementById('clipMicFeedback');
    if (micFeedback) {
      micFeedback.style.display = 'none';
      micFeedback.textContent = '';
    }

    const choicesBox = document.getElementById('clipQuickChoices');
    if (choicesBox) {
      const shuffled = [...clip.options].sort(() => Math.random() - 0.5);
      choicesBox.innerHTML = shuffled
        .map((opt) => `<button type="button" class="clip-choice-pill" data-clip-opt="${opt}">${opt}</button>`)
        .join('');
      choicesBox.querySelectorAll('[data-clip-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-clip-opt') || '';
          if (dictInput) dictInput.value = val;
          checkClipAnswer(val);
        });
      });
    }

    const fallbackBox = document.getElementById('clipVideoFallback');
    if (fallbackBox) fallbackBox.style.display = 'none';
    showBufferOverlay(false);

    const expectedSrc = clip.videoUrl;
    if (!video.getAttribute('data-loaded-src') || video.getAttribute('data-loaded-src') !== expectedSrc) {
      video.setAttribute('data-loaded-src', expectedSrc);
      video.src = expectedSrc;
      video.addEventListener(
        'loadedmetadata',
        () => {
          try {
            video.currentTime = clip.start;
          } catch { }
          showBufferOverlay(false);
          if (autoPlay) playFragment();
        },
        { once: true }
      );
      video.load();
    } else {
      try {
        video.pause();
        video.currentTime = clip.start;
      } catch { }
      if (autoPlay) playFragment();
    }
  }

  function checkClipAnswer(rawAnswer) {
    const clip = getActiveClip();
    const feedback = document.getElementById('clipExerciseFeedback');
    const input = document.getElementById('clipWriteInput');
    const answer = String(rawAnswer ?? input?.value ?? '').trim().toLowerCase();

    if (!answer) {
      if (feedback) {
        feedback.style.display = 'block';
        feedback.className = 'clip-feedback clip-feedback-warn';
        feedback.textContent = 'Escribe o selecciona el verbo/palabra que escuchaste en la escena.';
      }
      return;
    }

    const isCorrect = answer === clip.targetVerb.toLowerCase();
    if (feedback) {
      feedback.style.display = 'block';
      feedback.className = isCorrect ? 'clip-feedback clip-feedback-ok' : 'clip-feedback clip-feedback-err';
      feedback.innerHTML = isCorrect
        ? `<strong>Correcto: "${clip.targetVerb}"</strong> · Se escucha <em>${clip.ipa}</em> (${clip.phoneticEs}). ${clip.spellingTip}`
        : `Escuchaste otro parecido. Pista: empieza por "<strong>${clip.targetVerb[0]}</strong>", tiene ${clip.targetVerb.length} letras y suena <em>${clip.phoneticEs}</em>.`;
    }

    if (isCorrect) {
      saveCompleted(clip.id);
      renderClipList();
      if (window.VERBMASTER_API && window.VERBMASTER_API.trackLearningEvent) {
        window.VERBMASTER_API.trackLearningEvent('clip_exercise', 'clips', {
          clipId: clip.id,
          series: clip.series,
          targetVerb: clip.targetVerb
        });
      }
    }
  }

  function practiceClipPronunciation() {
    const clip = getActiveClip();
    const out = document.getElementById('clipMicFeedback');
    const btn = document.getElementById('clipPronounceBtn');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRec) {
      if (out) {
        out.style.display = 'block';
        out.className = 'clip-feedback clip-feedback-warn';
        out.textContent = 'Tu navegador no soporta micrófono Web Speech. Prueba en Chrome, Edge o Safari.';
      }
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 3;

      if (btn) btn.classList.add('is-listening');
      if (out) {
        out.style.display = 'block';
        out.className = 'clip-feedback clip-feedback-info';
        out.textContent = `Di en voz alta "${clip.targetVerb}" en inglés...`;
      }

      rec.onresult = (ev) => {
        const heardList = Array.from(ev.results[0] || []).map((r) => (r.transcript || '').trim().toLowerCase());
        const matched = heardList.some((h) => h.includes(clip.targetVerb.toLowerCase()));
        if (out) {
          out.className = matched ? 'clip-feedback clip-feedback-ok' : 'clip-feedback clip-feedback-warn';
          out.textContent = matched
            ? `Excelente pronunciación: el micrófono reconoció "${clip.targetVerb}".`
            : `El micrófono captó "${heardList[0] || '...'}". Intenta pronunciarlo más claro: ${clip.phoneticEs}.`;
        }
      };

      rec.onerror = () => {
        if (out) {
          out.className = 'clip-feedback clip-feedback-warn';
          out.textContent = 'No se pudo usar el micrófono. Revisa el permiso del navegador.';
        }
      };

      rec.onend = () => {
        if (btn) btn.classList.remove('is-listening');
      };

      rec.start();
    } catch {
      if (btn) btn.classList.remove('is-listening');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const video = document.getElementById('clipVideoPlayer');
    const fallbackBox = document.getElementById('clipVideoFallback');

    if (video) {
      video.addEventListener('waiting', () => {
        if (!video.paused) showBufferOverlay(true);
      });
      ['loadedmetadata', 'loadeddata', 'canplay', 'canplaythrough', 'seeked', 'playing', 'pause', 'ended'].forEach((evt) => {
        video.addEventListener(evt, () => showBufferOverlay(false));
      });
      video.addEventListener('error', () => {
        showBufferOverlay(false);
        if (fallbackBox) fallbackBox.style.display = 'block';
      });
      video.addEventListener('timeupdate', () => {
        const clip = getActiveClip();
        if (clip && !video.paused && video.currentTime >= clip.end) {
          video.pause();
        }
      });
    }

    document.getElementById('clipFallbackRetryBtn')?.addEventListener('click', () => {
      if (!video) return;
      if (fallbackBox) fallbackBox.style.display = 'none';
      video.removeAttribute('data-loaded-src');
      loadSelectedClip(true);
    });
    document.getElementById('clipFallbackAudioBtn')?.addEventListener('click', speakFullPhrase);

    document.querySelectorAll('[data-clip-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-clip-filter]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.getAttribute('data-clip-filter') || 'todos';
        activeClipIndex = 0;
        loadSelectedClip(false);
      });
    });

    document.querySelectorAll('[data-sub-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-sub-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        subtitleMode = btn.getAttribute('data-sub-mode') || 'both';
        renderSubtitles();
      });
    });

    document.querySelectorAll('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-speed]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        playbackRate = parseFloat(btn.getAttribute('data-speed') || '1') || 1;
        if (video) video.playbackRate = playbackRate;
      });
    });

    document.getElementById('clipReplayBtn')?.addEventListener('click', playFragment);
    document.getElementById('clipNextBtn')?.addEventListener('click', () => {
      const list = getFilteredClips();
      activeClipIndex = (activeClipIndex + 1) % list.length;
      loadSelectedClip(true);
    });
    document.getElementById('clipSpeakWordSlowBtn')?.addEventListener('click', () => speakTargetWord(0.72));
    document.getElementById('clipSpeakWordNormalBtn')?.addEventListener('click', () => speakTargetWord(0.95));
    document.getElementById('clipSpeakPhraseBtn')?.addEventListener('click', speakFullPhrase);
    document.getElementById('clipPronounceBtn')?.addEventListener('click', practiceClipPronunciation);
    document.getElementById('clipAskMishiBtn')?.addEventListener('click', () => {
      const clip = getActiveClip();
      if (typeof window.openCatAiChat === 'function') {
        window.openCatAiChat(`Explícame cómo se pronuncia y usa "${clip.targetVerb}" en la frase "${clip.quoteFull}"`);
      }
    });

    document.getElementById('clipHintBtn')?.addEventListener('click', () => {
      const clip = getActiveClip();
      const input = document.getElementById('clipWriteInput');
      if (!clip || !input) return;
      input.value = clip.targetVerb.slice(0, Math.min(2, clip.targetVerb.length));
      input.focus();
    });

    document.getElementById('clipExerciseForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      checkClipAnswer();
    });

    updateProgressBadge();
    loadSelectedClip(false);
  });
})();
