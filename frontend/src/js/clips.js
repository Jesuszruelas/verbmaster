(function () {
  const PROGRESS_KEY = 'verbmaster_clips_done_v1';

  const CLIPS = [
    {
      id: 'cl-come',
      category: 'caricatura',
      categoryLabel: 'Caricatura 3D',
      series: 'Cosmos Laundromat',
      license: 'CC BY 4.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/CosmosLaundromatFirstCycle/Cosmos%20Laundromat%20-%20First%20Cycle%20%281080p%29.mp4',
      start: 156.5,
      end: 160.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'come',
      verbForms: 'come · came · come',
      ipa: '/kʌm/',
      phoneticEs: 'kam',
      quoteFull: "I've come a long way for you, Franck.",
      quoteGap: "I've [GAP] a long way for you, Franck.",
      translationEs: 'He recorrido un largo camino por ti, Franck.',
      spellingTip: 'El participio de "come" se escribe igual que el presente ("come", no "came") y suena corto como /kam/.',
      options: ['come', 'came', 'coming', 'goes']
    },
    {
      id: 'cl-wait',
      category: 'caricatura',
      categoryLabel: 'Caricatura 3D',
      series: 'Cosmos Laundromat',
      license: 'CC BY 4.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/CosmosLaundromatFirstCycle/Cosmos%20Laundromat%20-%20First%20Cycle%20%281080p%29.mp4',
      start: 228.2,
      end: 232.0,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'wait',
      verbForms: 'wait · waited · waited',
      ipa: '/weɪt/',
      phoneticEs: 'uéit',
      quoteFull: 'No. No no no, Franck. Wait wait wait.',
      quoteGap: 'No. No no no, Franck. [GAP], wait, wait.',
      translationEs: 'No, no, no, Franck. Espera, espera, espera.',
      spellingTip: 'Se escribe con "ai" (w-a-i-t) y suena /uéit/. No confundas con "weight" (peso), que suena igual.',
      options: ['wait', 'waited', 'want', 'watch']
    },
    {
      id: 'cl-choose',
      category: 'caricatura',
      categoryLabel: 'Caricatura 3D',
      series: 'Cosmos Laundromat',
      license: 'CC BY 4.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/CosmosLaundromatFirstCycle/Cosmos%20Laundromat%20-%20First%20Cycle%20%281080p%29.mp4',
      start: 197.5,
      end: 202.5,
      level: 'intermedio',
      type: 'Irregular',
      targetVerb: 'choose',
      verbForms: 'choose · chose · chosen',
      ipa: '/tʃuːz/',
      phoneticEs: 'chuz',
      quoteFull: 'Tell me, does one choose to be alone?',
      quoteGap: 'Tell me, does one [GAP] to be alone?',
      translationEs: 'Dime, ¿acaso uno elige estar solo?',
      spellingTip: 'En presente lleva doble "o" ("choose" /chuz/); en pasado pierde una "o" ("chose" /chouz/).',
      options: ['choose', 'chose', 'chosen', 'change']
    },
    {
      id: 'cl-knew',
      category: 'caricatura',
      categoryLabel: 'Caricatura 3D',
      series: 'Cosmos Laundromat',
      license: 'CC BY 4.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/CosmosLaundromatFirstCycle/Cosmos%20Laundromat%20-%20First%20Cycle%20%281080p%29.mp4',
      start: 264.8,
      end: 269.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'knew',
      verbForms: 'know · knew · known',
      ipa: '/njuː/',
      phoneticEs: 'niú',
      quoteFull: 'I knew it. I knew it.',
      quoteGap: 'I [GAP] it. I knew it.',
      translationEs: 'Lo sabía. Lo sabía.',
      spellingTip: 'La "k" inicial es completamente muda: se escribe "k-n-e-w", pero se pronuncia /niú/ (igual que "new").',
      options: ['knew', 'know', 'known', 'noticed']
    },
    {
      id: 'sh-looking',
      category: 'serie',
      categoryLabel: 'Serie de TV',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2001%20The%20Case%20of%20the%20Cunningham%20Heritage.mp4',
      start: 122.8,
      end: 126.2,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'looking',
      verbForms: 'look · looked · looking',
      ipa: '/ˈlʊk.ɪŋ/',
      phoneticEs: 'LÚ-king',
      quoteFull: "I'm looking for lodgings.",
      quoteGap: "I'm [GAP] for lodgings.",
      translationEs: 'Estoy buscando alojamiento.',
      spellingTip: '"Look for" es un phrasal verb muy común para decir "buscar". Con "-ing" conserva las dos "o" sin cambios.',
      options: ['looking', 'looked', 'living', 'leaving']
    },
    {
      id: 'sh-return',
      category: 'serie',
      categoryLabel: 'Serie de TV',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2001%20The%20Case%20of%20the%20Cunningham%20Heritage.mp4',
      start: 60.0,
      end: 69.0,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'return',
      verbForms: 'return · returned · returned',
      ipa: '/rɪˈtɜːrn/',
      phoneticEs: 'ri-TÉRN',
      quoteFull: 'The city you consider as home is never so attractive as when you return to it.',
      quoteGap: 'The city you consider as home is never so attractive as when you [GAP] to it.',
      translationEs: 'La ciudad que consideras hogar nunca es tan atractiva como cuando regresas a ella.',
      spellingTip: 'Se escribe "re-turn" (volver/regresar). La sílaba fuerte es "TÉRN" y la "u" suena cerrada /ɜːr/.',
      options: ['return', 'returned', 'remember', 'remain']
    },
    {
      id: 'sh-sharing',
      category: 'serie',
      categoryLabel: 'Serie de TV',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2001%20The%20Case%20of%20the%20Cunningham%20Heritage.mp4',
      start: 146.8,
      end: 150.5,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'sharing',
      verbForms: 'share · shared · sharing',
      ipa: '/ˈʃer.ɪŋ/',
      phoneticEs: 'SHÉ-ring',
      quoteFull: "I wouldn't mind sharing a flat with somebody.",
      quoteGap: "I wouldn't mind [GAP] a flat with somebody.",
      translationEs: 'No me importaría compartir un departamento con alguien.',
      spellingTip: 'Como "share" termina en "e" muda, al añadir "-ing" la "e" desaparece: s-h-a-r-i-n-g.',
      options: ['sharing', 'share', 'showing', 'staying']
    },
    {
      id: 'sh-saw',
      category: 'serie',
      categoryLabel: 'Serie de TV',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2001%20The%20Case%20of%20the%20Cunningham%20Heritage.mp4',
      start: 161.2,
      end: 165.8,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'saw',
      verbForms: 'see · saw · seen',
      ipa: '/sɔː/',
      phoneticEs: 'so',
      quoteFull: 'When I saw him this morning, he was doing some research.',
      quoteGap: 'When I [GAP] him this morning, he was doing some research.',
      translationEs: 'Cuando lo vi esta mañana, estaba haciendo una investigación.',
      spellingTip: 'Pasado irregular de "see". Se escribe "s-a-w", pero "aw" suena como una "o" abierta (/so/).',
      options: ['saw', 'see', 'seen', 'said']
    },
    {
      id: 'ed-answer',
      category: 'caricatura',
      categoryLabel: 'Animación',
      series: 'Elephants Dream',
      license: 'CC BY 2.5 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/elephants-dream_202601/Elephants%20Dream.mp4',
      start: 171.2,
      end: 175.0,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'answer',
      verbForms: 'answer · answered · answered',
      ipa: '/ˈæn.sər/',
      phoneticEs: 'ÁN-ser',
      quoteFull: 'I just want to answer the phone.',
      quoteGap: 'I just want to [GAP] the phone.',
      translationEs: 'Solo quiero contestar el teléfono.',
      spellingTip: '¡Cuidado al escribir y hablar! Lleva una "w" silenciosa ("ans-w-e-r"), pero esa "w" NO se pronuncia (/án-ser/).',
      options: ['answer', 'ask', 'answered', 'agree']
    },
    {
      id: 'ed-learn',
      category: 'caricatura',
      categoryLabel: 'Animación',
      series: 'Elephants Dream',
      license: 'CC BY 2.5 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/elephants-dream_202601/Elephants%20Dream.mp4',
      start: 179.5,
      end: 183.6,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'learn',
      verbForms: 'learn · learned / learnt · learned',
      ipa: '/lɜːrn/',
      phoneticEs: 'lern',
      quoteFull: 'You have to learn to listen.',
      quoteGap: 'You have to [GAP] to listen.',
      translationEs: 'Tienes que aprender a escuchar.',
      spellingTip: 'Se escribe "l-e-a-r-n" con "ea", pero ese grupo suena como /er/ ("lern"), igual que en "earth".',
      options: ['learn', 'listen', 'leave', 'look']
    },
    {
      id: 'ed-close',
      category: 'caricatura',
      categoryLabel: 'Animación',
      series: 'Elephants Dream',
      license: 'CC BY 2.5 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/elephants-dream_202601/Elephants%20Dream.mp4',
      start: 341.2,
      end: 345.0,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'close',
      verbForms: 'close · closed · closed',
      ipa: '/kloʊz/',
      phoneticEs: 'klouz',
      quoteFull: 'Emo, close your eyes.',
      quoteGap: 'Emo, [GAP] your eyes.',
      translationEs: 'Emo, cierra tus ojos.',
      spellingTip: 'Como verbo ("cerrar"), la "s" de "close" suena vibrante como /z/ (/klouz/) y la "e" final es muda.',
      options: ['close', 'closed', 'clean', 'call']
    },
    {
      id: 'tos-follow',
      category: 'pelicula',
      categoryLabel: 'Película Sci-Fi',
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
      category: 'pelicula',
      categoryLabel: 'Película Sci-Fi',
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
      category: 'pelicula',
      categoryLabel: 'Película Sci-Fi',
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
      id: 'tos-broke',
      category: 'pelicula',
      categoryLabel: 'Película Sci-Fi',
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
      category: 'pelicula',
      categoryLabel: 'Película Sci-Fi',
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
      id: 'sintel-has',
      category: 'caricatura',
      categoryLabel: 'Animación 3D',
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
      category: 'caricatura',
      categoryLabel: 'Animación 3D',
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
      if (activeFilter === 'caricaturas') return c.category === 'caricatura';
      if (activeFilter === 'series') return c.category === 'serie';
      if (activeFilter === 'peliculas') return c.category === 'pelicula';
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
              <span class="clip-series-tag">${c.categoryLabel} · ${c.series}</span>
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
