(function () {
  const PROGRESS_KEY = 'verbmaster_clips_done_v1';

  const CLIPS = [
    {
      id: 'woody-freeze',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Pájaro Loco',
      series: 'Woody Woodpecker (1941)',
      license: 'Dominio Público · Caricatura clásica (Pantry Panic)',
      videoUrl: 'https://archive.org/download/woody_woodpecker_pantry_panic2/woody_woodpecker_pantry_panic.mp4',
      start: 101.5,
      end: 105.6,
      level: 'intermedio',
      type: 'Irregular',
      targetVerb: 'freeze',
      verbForms: 'freeze · froze · frozen',
      ipa: '/friːz/',
      phoneticEs: 'friz',
      quoteFull: "You'll freeze to death if you stay here!",
      quoteGap: "You'll [GAP] to death if you stay here!",
      translationEs: '¡Te morirás de frío si te quedas aquí!',
      spellingTip: 'Se escribe con doble "e" ("f-r-e-e-z-e") y "z" al final (sonido vibrante). Su pasado es irregular: "froze".',
      options: ['freeze', 'froze', 'frozen', 'feel']
    },
    {
      id: 'woody-worry',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Pájaro Loco',
      series: 'Woody Woodpecker (1941)',
      license: 'Dominio Público · Caricatura clásica (Pantry Panic)',
      videoUrl: 'https://archive.org/download/woody_woodpecker_pantry_panic2/woody_woodpecker_pantry_panic.mp4',
      start: 107.0,
      end: 110.2,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'worry',
      verbForms: 'worry · worried · worried',
      ipa: '/ˈwɜːr.i/',
      phoneticEs: 'UÉ-ri',
      quoteFull: "Don't worry about me! I got plenty of food!",
      quoteGap: "Don't [GAP] about me! I got plenty of food!",
      translationEs: '¡No te preocupes por mí! ¡Tengo mucha comida!',
      spellingTip: 'Lleva doble "r" (w-o-r-r-y). La "o" suena como /e/ cerrada americana (/uéri/), nunca como "worri".',
      options: ['worry', 'worried', 'wait', 'want']
    },
    {
      id: 'woody-eat',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Pájaro Loco',
      series: 'Woody Woodpecker (1941)',
      license: 'Dominio Público · Caricatura clásica (Pantry Panic)',
      videoUrl: 'https://archive.org/download/woody_woodpecker_pantry_panic2/woody_woodpecker_pantry_panic.mp4',
      start: 241.0,
      end: 249.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'eat',
      verbForms: 'eat · ate · eaten',
      ipa: '/iːt/',
      phoneticEs: 'it',
      quoteFull: "I'm so hungry I could eat a woodpecker.",
      quoteGap: "I'm so hungry I could [GAP] a woodpecker.",
      translationEs: 'Tengo tanta hambre que podría comerme un pájaro carpintero.',
      spellingTip: 'Se escribe "e-a-t", pero las dos vocales juntas suenan como una "i" larga y tensa (/it/).',
      options: ['eat', 'ate', 'eaten', 'hit']
    },
    {
      id: 'woody-step',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Pájaro Loco',
      series: 'Woody Woodpecker (1941)',
      license: 'Dominio Público · Caricatura clásica (Pantry Panic)',
      videoUrl: 'https://archive.org/download/woody_woodpecker_pantry_panic2/woody_woodpecker_pantry_panic.mp4',
      start: 290.5,
      end: 295.8,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'step',
      verbForms: 'step · stepped · stepped',
      ipa: '/step/',
      phoneticEs: 'step',
      quoteFull: 'Step over by the fire and get warm for dinner.',
      quoteGap: '[GAP] over by the fire and get warm for dinner.',
      translationEs: 'Acércate al fuego y caliéntate para la cena.',
      spellingTip: 'Cuidado al pronunciar "st-" al inicio: evita decir "estep", empieza directo con la "s" (/step/).',
      options: ['step', 'stepped', 'stop', 'stay']
    },
    {
      id: 'popeye-spoiled',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Popeye',
      series: 'Popeye the Sailor (1957)',
      license: 'Dominio Público · Caricatura clásica (Patriotic Popeye)',
      videoUrl: 'https://archive.org/download/popeye_patriotic_popeye/popeye_patriotic_popeye_512kb.mp4',
      start: 51.5,
      end: 55.2,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'spoiled',
      verbForms: 'spoil · spoiled · spoiled',
      ipa: '/spɔɪld/',
      phoneticEs: 'spóild',
      quoteFull: 'You spoiled our 4th of July.',
      quoteGap: 'You [GAP] our 4th of July.',
      translationEs: 'Arruinaste nuestro 4 de julio.',
      spellingTip: 'Pasado regular de "spoil" (arruinar o consentir). Las letras "oi" suenan /oi/ y la "-ed" se une como /d/.',
      options: ['spoiled', 'spoil', 'spent', 'spoke']
    },
    {
      id: 'popeye-wants',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Popeye',
      series: 'Popeye the Sailor (1957)',
      license: 'Dominio Público · Caricatura clásica (Patriotic Popeye)',
      videoUrl: 'https://archive.org/download/popeye_patriotic_popeye/popeye_patriotic_popeye_512kb.mp4',
      start: 63.4,
      end: 67.0,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'wants',
      verbForms: 'want · wants (3.ª pers.) · wanted',
      ipa: '/wɑːnts/',
      phoneticEs: 'uánts',
      quoteFull: 'Aw, who wants to be safe?',
      quoteGap: 'Aw, who [GAP] to be safe?',
      translationEs: 'Ay, ¿quién quiere estar seguro?',
      spellingTip: 'Cuando "who" pregunta por el sujeto, el verbo lleva "-s" de tercera persona singular: "who wants".',
      options: ['wants', 'want', 'wanted', 'waits']
    },
    {
      id: 'popeye-play',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Popeye',
      series: 'Popeye the Sailor (1957)',
      license: 'Dominio Público · Caricatura clásica (Patriotic Popeye)',
      videoUrl: 'https://archive.org/download/popeye_patriotic_popeye/popeye_patriotic_popeye_512kb.mp4',
      start: 82.0,
      end: 85.2,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'play',
      verbForms: 'play · played · played',
      ipa: '/pleɪ/',
      phoneticEs: 'pléi',
      quoteFull: "Come on Uncle Popeye, let's play baseball.",
      quoteGap: "Come on Uncle Popeye, let's [GAP] baseball.",
      translationEs: 'Vamos tío Popeye, juguemos béisbol.',
      spellingTip: 'Después de "let\'s" (let us) el verbo siempre va en forma base sin "to": "let\'s play".',
      options: ['play', 'played', 'plan', 'pay']
    },
    {
      id: 'popeye-enjoying',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Popeye',
      series: 'Popeye the Sailor (1957)',
      license: 'Dominio Público · Caricatura clásica (Patriotic Popeye)',
      videoUrl: 'https://archive.org/download/popeye_patriotic_popeye/popeye_patriotic_popeye_512kb.mp4',
      start: 208.2,
      end: 211.8,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'enjoying',
      verbForms: 'enjoy · enjoyed · enjoying',
      ipa: '/ɪnˈdʒɔɪ.ɪŋ/',
      phoneticEs: 'in-YÓI-ing',
      quoteFull: 'I hope you kids is enjoying the countryside.',
      quoteGap: 'I hope you kids is [GAP] the countryside.',
      translationEs: 'Espero que ustedes chicos estén disfrutando el campo.',
      spellingTip: 'Como "enjoy" termina en vocal + "y", la "y" no cambia al agregar "-ing": e-n-j-o-y-i-n-g.',
      options: ['enjoying', 'enjoy', 'enjoyed', 'joining']
    },
    {
      id: 'betty-enjoy',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Betty Boop',
      series: 'Betty Boop (1934)',
      license: 'Dominio Público · Caricatura clásica (Poor Cinderella)',
      videoUrl: 'https://archive.org/download/bb_poor_cinderella/bb_poor_cinderella_512kb.mp4',
      start: 155.5,
      end: 159.0,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'enjoy',
      verbForms: 'enjoy · enjoyed · enjoyed',
      ipa: '/ɪnˈdʒɔɪ/',
      phoneticEs: 'in-YÓI',
      quoteFull: 'I hope you enjoy the ball.',
      quoteGap: 'I hope you [GAP] the ball.',
      translationEs: 'Espero que disfrutes el baile.',
      spellingTip: 'Se escribe con "e" al inicio ("en-joy") y "oy" al final (/ói/). Significa disfrutar.',
      options: ['enjoy', 'enjoyed', 'join', 'hope']
    },
    {
      id: 'betty-listen',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Betty Boop',
      series: 'Betty Boop (1934)',
      license: 'Dominio Público · Caricatura clásica (Poor Cinderella)',
      videoUrl: 'https://archive.org/download/bb_poor_cinderella/bb_poor_cinderella_512kb.mp4',
      start: 185.0,
      end: 190.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'listen',
      verbForms: 'listen · listened · listened',
      ipa: '/ˈlɪs.ən/',
      phoneticEs: 'LÍ-sen',
      quoteFull: "I'm your fairy godmother, listen to me.",
      quoteGap: "I'm your fairy godmother, [GAP] to me.",
      translationEs: 'Soy tu hada madrina, escúchame.',
      spellingTip: '¡La "t" en "l-i-s-t-e-n" es muda! Se pronuncia /lísen/ y siempre va con "to" antes de la persona ("listen to me").',
      options: ['listen', 'listened', 'learn', 'look']
    },
    {
      id: 'betty-bring',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Betty Boop',
      series: 'Betty Boop (1934)',
      license: 'Dominio Público · Caricatura clásica (Poor Cinderella)',
      videoUrl: 'https://archive.org/download/bb_poor_cinderella/bb_poor_cinderella_512kb.mp4',
      start: 203.5,
      end: 208.0,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'bring',
      verbForms: 'bring · brought · brought',
      ipa: '/brɪŋ/',
      phoneticEs: 'bring',
      quoteFull: 'Six mice and two lizards, and bring them right here.',
      quoteGap: 'Six mice and two lizards, and [GAP] them right here.',
      translationEs: 'Seis ratones y dos lagartijas, y tráelos justo aquí.',
      spellingTip: '"Bring" (traer hacia acá) cambia completamente en pasado a "brought" (con "gh" muda).',
      options: ['bring', 'brought', 'break', 'take']
    },
    {
      id: 'betty-remember',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Betty Boop',
      series: 'Betty Boop (1934)',
      license: 'Dominio Público · Caricatura clásica (Poor Cinderella)',
      videoUrl: 'https://archive.org/download/bb_poor_cinderella/bb_poor_cinderella_512kb.mp4',
      start: 309.5,
      end: 314.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'remember',
      verbForms: 'remember · remembered · remembered',
      ipa: '/rɪˈmem.bər/',
      phoneticEs: 'ri-MÉM-ber',
      quoteFull: 'Remember, when the clock strikes twelve, you must be home by then.',
      quoteGap: '[GAP], when the clock strikes twelve, you must be home by then.',
      translationEs: 'Recuerda, cuando el reloj marque las doce, debes estar en casa para entonces.',
      spellingTip: 'Recuerda escribir "m" antes de "b" en "re-mem-ber". El acento fuerte cae en "MÉM".',
      options: ['remember', 'remind', 'return', 'remain']
    },
    {
      id: 'mmf-made',
      category: 'caricatura',
      categoryLabel: 'Caricatura Clásica · 1948',
      series: 'Make Mine Freedom (1948)',
      license: 'Dominio Público · Corto animado clásico',
      videoUrl: 'https://archive.org/download/MakeMine1948/MakeMine1948.mp4',
      start: 103.8,
      end: 107.0,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'made',
      verbForms: 'make · made · made',
      ipa: '/meɪd/',
      phoneticEs: 'méid',
      quoteFull: 'It is these freedoms that have made America strong.',
      quoteGap: 'It is these freedoms that have [GAP] America strong.',
      translationEs: 'Son estas libertades las que han hecho fuerte a América.',
      spellingTip: 'Pasado y participio irregular de "make": cambia la "k" por "d" ("made") y suena /méid/.',
      options: ['made', 'make', 'met', 'meant']
    },
    {
      id: 'mmf-cure',
      category: 'caricatura',
      categoryLabel: 'Caricatura Clásica · 1948',
      series: 'Make Mine Freedom (1948)',
      license: 'Dominio Público · Corto animado clásico',
      videoUrl: 'https://archive.org/download/MakeMine1948/MakeMine1948.mp4',
      start: 143.0,
      end: 146.5,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'cure',
      verbForms: 'cure · cured · cured',
      ipa: '/kjʊr/',
      phoneticEs: 'kiúr',
      quoteFull: 'ISM will cure any ailment of the body politic.',
      quoteGap: 'ISM will [GAP] any ailment of the body politic.',
      translationEs: 'El ISM curará cualquier malestar del cuerpo político.',
      spellingTip: 'Se escribe "c-u-r-e" (curar). Aunque empieza con "cu", en inglés suena /kiúr/.',
      options: ['cure', 'cured', 'care', 'cause']
    },
    {
      id: 'dragnet-changed',
      category: 'serie',
      categoryLabel: 'Serie Policiaca · Dragnet',
      series: 'Dragnet (1951)',
      license: 'Dominio Público · Serie clásica de TV (S01E01)',
      videoUrl: 'https://archive.org/download/Dragnet1951/Dragnet/Season%201/Dragnet%20(1951)%20-%20S01E01%20-%20The%20Human%20Bomb.mp4',
      start: 11.5,
      end: 17.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'changed',
      verbForms: 'change · changed · changed',
      ipa: '/tʃeɪndʒd/',
      phoneticEs: 'chéindchd',
      quoteFull: 'The names have been changed to protect the innocent.',
      quoteGap: 'The names have been [GAP] to protect the innocent.',
      translationEs: 'Los nombres han sido cambiados para proteger a los inocentes.',
      spellingTip: 'Participio regular de "change": como ya termina en "e", solo se agrega "-d" ("changed").',
      options: ['changed', 'change', 'charged', 'chosen']
    },
    {
      id: 'dragnet-meet',
      category: 'serie',
      categoryLabel: 'Serie Policiaca · Dragnet',
      series: 'Dragnet (1951)',
      license: 'Dominio Público · Serie clásica de TV (S01E01)',
      videoUrl: 'https://archive.org/download/Dragnet1951/Dragnet/Season%201/Dragnet%20(1951)%20-%20S01E01%20-%20The%20Human%20Bomb.mp4',
      start: 57.5,
      end: 61.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'meet',
      verbForms: 'meet · met · met',
      ipa: '/miːt/',
      phoneticEs: 'mit',
      quoteFull: 'In my job you get a chance to meet them all.',
      quoteGap: 'In my job you get a chance to [GAP] them all.',
      translationEs: 'En mi trabajo tienes la oportunidad de conocerlos a todos.',
      spellingTip: 'El verbo "conocer / reunirse" lleva doble "e" (m-e-e-t); "meat" con "ea" significa carne.',
      options: ['meet', 'met', 'mean', 'make']
    },
    {
      id: 'dragnet-stop',
      category: 'serie',
      categoryLabel: 'Serie Policiaca · Dragnet',
      series: 'Dragnet (1951)',
      license: 'Dominio Público · Serie clásica de TV (S01E01)',
      videoUrl: 'https://archive.org/download/Dragnet1951/Dragnet/Season%201/Dragnet%20(1951)%20-%20S01E01%20-%20The%20Human%20Bomb.mp4',
      start: 93.3,
      end: 96.8,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'stop',
      verbForms: 'stop · stopped · stopped',
      ipa: '/stɑːp/',
      phoneticEs: 'stop',
      quoteFull: 'We had 26 minutes to try and stop it.',
      quoteGap: 'We had 26 minutes to try and [GAP] it.',
      translationEs: 'Teníamos 26 minutos para intentar detenerlo.',
      spellingTip: 'Forma base con una "p" ("stop"); al pasar a pasado duplica la consonante: "stopped".',
      options: ['stop', 'stopped', 'step', 'stay']
    },
    {
      id: 'bh-bought',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Beverly Hillbillies',
      series: 'The Beverly Hillbillies (1962)',
      license: 'Dominio Público · Serie clásica de TV (Ep. 1)',
      videoUrl: 'https://archive.org/download/Beverly_Hillbillies_Ep01_The_Clampetts_Strike_Oil/BH01_The_Clampetts_Strike_Oil.mp4',
      start: 34.0,
      end: 44.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'bought',
      verbForms: 'buy · bought · bought',
      ipa: '/bɔːt/',
      phoneticEs: 'bot',
      quoteFull: "Well, come on, let's find that house we bought.",
      quoteGap: "Well, come on, let's find that house we [GAP].",
      translationEs: 'Bueno, vamos, encontremos esa casa que compramos.',
      spellingTip: 'Pasado de "buy". Se escribe "b-o-u-g-h-t" (sin "r", no confundir con "brought") y "gh" es muda.',
      options: ['bought', 'buy', 'brought', 'built']
    },
    {
      id: 'bh-fighting',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Beverly Hillbillies',
      series: 'The Beverly Hillbillies (1962)',
      license: 'Dominio Público · Serie clásica de TV (Ep. 1)',
      videoUrl: 'https://archive.org/download/Beverly_Hillbillies_Ep01_The_Clampetts_Strike_Oil/BH01_The_Clampetts_Strike_Oil.mp4',
      start: 88.0,
      end: 91.0,
      level: 'intermedio',
      type: 'Irregular',
      targetVerb: 'fighting',
      verbForms: 'fight · fought · fighting',
      ipa: '/ˈfaɪ.tɪŋ/',
      phoneticEs: 'FÁI-ting',
      quoteFull: 'Fighting with a bobcat.',
      quoteGap: '[GAP] with a bobcat.',
      translationEs: 'Peleando con un lince.',
      spellingTip: 'Derivado de "fight" (f-i-g-h-t): lleva "gh" muda en medio antes de "-ing".',
      options: ['fighting', 'fight', 'fought', 'finding']
    },
    {
      id: 'bh-speak',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Beverly Hillbillies',
      series: 'The Beverly Hillbillies (1962)',
      license: 'Dominio Público · Serie clásica de TV (Ep. 1)',
      videoUrl: 'https://archive.org/download/Beverly_Hillbillies_Ep01_The_Clampetts_Strike_Oil/BH01_The_Clampetts_Strike_Oil.mp4',
      start: 150.0,
      end: 153.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'speak',
      verbForms: 'speak · spoke · spoken',
      ipa: '/spiːk/',
      phoneticEs: 'spik',
      quoteFull: "Yeah, well, I'll speak to her.",
      quoteGap: "Yeah, well, I'll [GAP] to her.",
      translationEs: 'Sí, bueno, hablaré con ella.',
      spellingTip: 'Se escribe "s-p-e-a-k": "ea" suena /i/ larga y la "s" inicial va sin vocal delante.',
      options: ['speak', 'spoke', 'spoken', 'sleep']
    },
    {
      id: 'dvd-planning',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Dick Van Dyke',
      series: 'The Dick Van Dyke Show (1961)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/The_Dick_van_Dyke_Show/A_MANS_TEETH_ARE_NOT_HIS_OWN.mp4',
      start: 26.5,
      end: 29.5,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'planning',
      verbForms: 'plan · planned · planning',
      ipa: '/ˈplæn.ɪŋ/',
      phoneticEs: 'PLÁ-ning',
      quoteFull: "No, I'm not planning any getaways for a while.",
      quoteGap: "No, I'm not [GAP] any getaways for a while.",
      translationEs: 'No, no estoy planeando ninguna escapada por un tiempo.',
      spellingTip: '¡Ojo a la doble "n"! "Plan" termina en consonante-vocal-consonante, así que duplica la "n": p-l-a-n-n-i-n-g.',
      options: ['planning', 'plan', 'playing', 'paying']
    },
    {
      id: 'dvd-belong',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Dick Van Dyke',
      series: 'The Dick Van Dyke Show (1961)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/The_Dick_van_Dyke_Show/A_MANS_TEETH_ARE_NOT_HIS_OWN.mp4',
      start: 44.8,
      end: 48.5,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'belong',
      verbForms: 'belong · belonged · belonged',
      ipa: '/bɪˈlɔːŋ/',
      phoneticEs: 'bi-LÓNG',
      quoteFull: 'You may have grown them, but those teeth in your head belong to me.',
      quoteGap: 'You may have grown them, but those teeth in your head [GAP] to me.',
      translationEs: 'Puede que los hayas hecho crecer, pero esos dientes en tu cabeza me pertenecen.',
      spellingTip: 'Siempre usa "to" después de "belong" para decir a quién pertenece algo ("belong to me").',
      options: ['belong', 'belonged', 'believe', 'become']
    },
    {
      id: 'dvd-listen',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Dick Van Dyke',
      series: 'The Dick Van Dyke Show (1961)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/The_Dick_van_Dyke_Show/A_MANS_TEETH_ARE_NOT_HIS_OWN.mp4',
      start: 52.0,
      end: 56.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'listen',
      verbForms: 'listen · listened · listened',
      ipa: '/ˈlɪs.ən/',
      phoneticEs: 'LÍ-sen',
      quoteFull: "I'm going to listen to a lecture on prosthetics.",
      quoteGap: "I'm going to [GAP] to a lecture on prosthetics.",
      translationEs: 'Voy a escuchar una conferencia sobre prótesis.',
      spellingTip: 'Recuerda que la "t" en "listen" es completamente silenciosa: se escribe l-i-s-t-e-n, se dice /lísen/.',
      options: ['listen', 'listened', 'learn', 'leave']
    },
    {
      id: 'lucy-help',
      category: 'serie',
      categoryLabel: 'Serie Comedia · The Lucy Show',
      series: 'The Lucy Show (Lucille Ball)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/TLS_Lucy_Meets_John_Wayne/TLS_Lucy_Meets_John_Wayne.mp4',
      start: 111.0,
      end: 113.8,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'help',
      verbForms: 'help · helped · helped',
      ipa: '/help/',
      phoneticEs: 'jelp',
      quoteFull: "I can't help it. He's my all-time favorite.",
      quoteGap: "I can't [GAP] it. He's my all-time favorite.",
      translationEs: 'No puedo evitarlo. Es mi favorito de todos los tiempos.',
      spellingTip: 'La expresión "I can\'t help it" significa "no puedo evitarlo". La "h" inicial suena suave como una "j" española.',
      options: ['help', 'helped', 'hope', 'hold']
    },
    {
      id: 'lucy-wish',
      category: 'serie',
      categoryLabel: 'Serie Comedia · The Lucy Show',
      series: 'The Lucy Show (Lucille Ball)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/TLS_Lucy_Meets_John_Wayne/TLS_Lucy_Meets_John_Wayne.mp4',
      start: 117.0,
      end: 121.8,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'wish',
      verbForms: 'wish · wished · wished',
      ipa: '/wɪʃ/',
      phoneticEs: 'uísh',
      quoteFull: 'I just wish he was here to pick up the pieces.',
      quoteGap: 'I just [GAP] he was here to pick up the pieces.',
      translationEs: 'Solo desearía que él estuviera aquí para recoger los pedazos.',
      spellingTip: 'Termina en "sh" suave (/uísh/). En pasado agrega "-ed": "wished".',
      options: ['wish', 'wished', 'wait', 'watch']
    },
    {
      id: 'lucy-sent',
      category: 'serie',
      categoryLabel: 'Serie Comedia · The Lucy Show',
      series: 'The Lucy Show (Lucille Ball)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/TLS_Lucy_Meets_John_Wayne/TLS_Lucy_Meets_John_Wayne.mp4',
      start: 139.0,
      end: 143.0,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'sent',
      verbForms: 'send · sent · sent',
      ipa: '/sent/',
      phoneticEs: 'sent',
      quoteFull: 'Enclosed herewith is the movie script you sent us.',
      quoteGap: 'Enclosed herewith is the movie script you [GAP] us.',
      translationEs: 'Adjunto aquí está el guion de la película que nos enviaste.',
      spellingTip: 'Pasado irregular de "send": cambia "d" por "t" ("sent", igual pronunciación final marcada con /t/).',
      options: ['sent', 'send', 'spent', 'seen']
    },
    {
      id: 'mred-talk',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Mister Ed',
      series: 'Mister Ed (1961)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/Ed_the_Beneficiary/Mr_Ed.ia.mp4',
      start: 7.0,
      end: 14.8,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'talk',
      verbForms: 'talk · talked · talked',
      ipa: '/tɔːk/',
      phoneticEs: 'tok',
      quoteFull: 'A horse is a horse, of course, of course, and no one can talk to a horse.',
      quoteGap: 'A horse is a horse, of course, of course, and no one can [GAP] to a horse.',
      translationEs: 'Un caballo es un caballo, por supuesto, y nadie puede hablar con un caballo.',
      spellingTip: '¡La "l" en "t-a-l-k" no se pronuncia! Suena /tok/ y se combina con "to": "talk to".',
      options: ['talk', 'talked', 'tell', 'take']
    },
    {
      id: 'mred-read',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Mister Ed',
      series: 'Mister Ed (1961)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/Ed_the_Beneficiary/Mr_Ed.ia.mp4',
      start: 80.0,
      end: 82.8,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'read',
      verbForms: 'read · read · read',
      ipa: '/riːd/',
      phoneticEs: 'rid',
      quoteFull: 'I like to read it with my eggs.',
      quoteGap: 'I like to [GAP] it with my eggs.',
      translationEs: 'Me gusta leerlo con mis huevos.',
      spellingTip: 'En presente "read" suena /rid/; aunque su pasado y participio se escriben igual, se pronuncian /red/.',
      options: ['read', 'write', 'ride', 'reach']
    },
    {
      id: 'mred-buy',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Mister Ed',
      series: 'Mister Ed (1961)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/Ed_the_Beneficiary/Mr_Ed.ia.mp4',
      start: 109.0,
      end: 114.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'buy',
      verbForms: 'buy · bought · bought',
      ipa: '/baɪ/',
      phoneticEs: 'bái',
      quoteFull: 'He could buy himself 40 or 50 cows, have a lifetime supply of milk.',
      quoteGap: 'He could [GAP] himself 40 or 50 cows, have a lifetime supply of milk.',
      translationEs: 'Podría comprarse 40 o 50 vacas y tener leche de por vida.',
      spellingTip: 'Se escribe "b-u-y" (con "u" muda) y suena /bái/. Su pasado irregular es "bought".',
      options: ['buy', 'bought', 'bring', 'build']
    },
    {
      id: 'andy-split',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Andy Griffith',
      series: 'The Andy Griffith Show',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/Andy_Griffith_The_Bighouse/Bighouse.mp4',
      start: 24.0,
      end: 27.0,
      level: 'intermedio',
      type: 'Irregular',
      targetVerb: 'split',
      verbForms: 'split · split · split',
      ipa: '/splɪt/',
      phoneticEs: 'split',
      quoteFull: 'The four bandits have split up.',
      quoteGap: 'The four bandits have [GAP] up.',
      translationEs: 'Los cuatro bandidos se han separado.',
      spellingTip: '¡Verbo invariable! Presente, pasado y participio se escriben exactamente igual: "split".',
      options: ['split', 'spent', 'spoke', 'sleep']
    },
    {
      id: 'andy-captured',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Andy Griffith',
      series: 'The Andy Griffith Show',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/Andy_Griffith_The_Bighouse/Bighouse.mp4',
      start: 38.2,
      end: 42.2,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'captured',
      verbForms: 'capture · captured · captured',
      ipa: '/ˈkæp.tʃərd/',
      phoneticEs: 'KÁP-cherd',
      quoteFull: 'Two of the holed up gang have been captured.',
      quoteGap: 'Two of the holed up gang have been [GAP].',
      translationEs: 'Dos miembros de la banda atrincherada han sido capturados.',
      spellingTip: '"Capture" termina en "-ure" (suena /cher/); en participio solo agrega "-d" ("captured").',
      options: ['captured', 'capture', 'caught', 'carried']
    },
    {
      id: 'bonanza-win',
      category: 'serie',
      categoryLabel: 'Serie Western · Bonanza',
      series: 'Bonanza (1959)',
      license: 'Dominio Público · Serie clásica de TV (S01E19)',
      videoUrl: 'https://archive.org/download/Bonanza_pd/Bonanza%20s01e19.mp4',
      start: 59.5,
      end: 62.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'win',
      verbForms: 'win · won · won',
      ipa: '/wɪn/',
      phoneticEs: 'uín',
      quoteFull: "You can't win them all.",
      quoteGap: "You can't [GAP] them all.",
      translationEs: 'No se pueden ganar todas.',
      spellingTip: 'Verbo corto irregular ("win" → "won"). Frase muy usada en inglés: "You can\'t win them all".',
      options: ['win', 'won', 'want', 'wait']
    },
    {
      id: 'bonanza-riding',
      category: 'serie',
      categoryLabel: 'Serie Western · Bonanza',
      series: 'Bonanza (1959)',
      license: 'Dominio Público · Serie clásica de TV (S01E19)',
      videoUrl: 'https://archive.org/download/Bonanza_pd/Bonanza%20s01e19.mp4',
      start: 80.8,
      end: 83.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'riding',
      verbForms: 'ride · rode · riding',
      ipa: '/ˈraɪ.dɪŋ/',
      phoneticEs: 'RÁI-ding',
      quoteFull: "I'm sure glad they're riding on through.",
      quoteGap: "I'm sure glad they're [GAP] on through.",
      translationEs: 'Seguro me alegra que sigan cabalgando de largo.',
      spellingTip: 'Como "ride" termina en "e" muda, al añadir "-ing" la "e" desaparece: r-i-d-i-n-g.',
      options: ['riding', 'ride', 'rode', 'reading']
    },
    {
      id: 'bonanza-ride',
      category: 'serie',
      categoryLabel: 'Serie Western · Bonanza',
      series: 'Bonanza (1959)',
      license: 'Dominio Público · Serie clásica de TV (S01E19)',
      videoUrl: 'https://archive.org/download/Bonanza_pd/Bonanza%20s01e19.mp4',
      start: 91.0,
      end: 94.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'ride',
      verbForms: 'ride · rode · ridden',
      ipa: '/raɪd/',
      phoneticEs: 'ráid',
      quoteFull: 'Remind me to ride clear of that place, will you?',
      quoteGap: 'Remind me to [GAP] clear of that place, will you?',
      translationEs: 'Recuérdame mantenerme lejos de ese lugar, ¿quieres?',
      spellingTip: 'La "e" final es muda y convierte la "i" en diptongo /ai/ ("ráid"). Su pasado es "rode".',
      options: ['ride', 'rode', 'ridden', 'read']
    },
    {
      id: 'lt-wake',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Looney Tunes',
      series: 'Looney Tunes (Porky Pig)',
      license: 'Dominio Público · Caricatura clásica (1943)',
      videoUrl: 'https://archive.org/download/ConfusionsOfANutzySpy1943/Confusions%20of%20a%20Nutzy%20Spy%20%281943%29-b0uVtS7nrCA.mp4',
      start: 95.2,
      end: 100.3,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'wake',
      verbForms: 'wake · woke · woken',
      ipa: '/weɪk/',
      phoneticEs: 'uéik',
      quoteFull: 'Good morning! Wake up everybody!',
      quoteGap: 'Good morning! [GAP] up everybody!',
      translationEs: '¡Buenos días! ¡Despierten todos!',
      spellingTip: '"Wake up" significa despertar. La "e" final es muda y alarga la "a" para sonar /uéik/.',
      options: ['wake', 'woke', 'walk', 'wait']
    },
    {
      id: 'lt-open',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Looney Tunes',
      series: 'Looney Tunes (Porky Pig)',
      license: 'Dominio Público · Caricatura clásica (1943)',
      videoUrl: 'https://archive.org/download/ConfusionsOfANutzySpy1943/Confusions%20of%20a%20Nutzy%20Spy%20%281943%29-b0uVtS7nrCA.mp4',
      start: 108.0,
      end: 113.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'open',
      verbForms: 'open · opened · opened',
      ipa: '/ˈoʊ.pən/',
      phoneticEs: 'ÓU-pen',
      quoteFull: 'Open those windows, take a deep breath.',
      quoteGap: '[GAP] those windows, take a deep breath.',
      translationEs: 'Abran esas ventanas, respiren hondo.',
      spellingTip: 'Verbo regular de una "p" (o-p-e-n). En pasado solo agrega "-ed": opened (sin duplicar la "p").',
      options: ['open', 'opened', 'offer', 'close']
    },
    {
      id: 'lt-catch',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Looney Tunes',
      series: 'Looney Tunes (Porky Pig)',
      license: 'Dominio Público · Caricatura clásica (1943)',
      videoUrl: 'https://archive.org/download/ConfusionsOfANutzySpy1943/Confusions%20of%20a%20Nutzy%20Spy%20%281943%29-b0uVtS7nrCA.mp4',
      start: 131.2,
      end: 136.4,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'catch',
      verbForms: 'catch · caught · caught',
      ipa: '/kætʃ/',
      phoneticEs: 'kach',
      quoteFull: "We've got to catch a spy.",
      quoteGap: "We've got to [GAP] a spy.",
      translationEs: 'Tenemos que atrapar a un espía.',
      spellingTip: 'Lleva "t" antes de "ch" ("cat-ch"), aunque suena simplemente /kach/. Su pasado es irregular: "caught".',
      options: ['catch', 'caught', 'watch', 'teach']
    },
    {
      id: 'lt-seen',
      category: 'caricatura',
      categoryLabel: 'Caricatura · Looney Tunes',
      series: 'Looney Tunes (Porky Pig)',
      license: 'Dominio Público · Caricatura clásica (1943)',
      videoUrl: 'https://archive.org/download/ConfusionsOfANutzySpy1943/Confusions%20of%20a%20Nutzy%20Spy%20%281943%29-b0uVtS7nrCA.mp4',
      start: 231.0,
      end: 235.0,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'seen',
      verbForms: 'see · saw · seen',
      ipa: '/siːn/',
      phoneticEs: 'sin',
      quoteFull: 'Say, have you seen a spy around here?',
      quoteGap: 'Say, have you [GAP] a spy around here?',
      translationEs: 'Oye, ¿has visto a un espía por aquí?',
      spellingTip: 'Después de "have / has" se usa el participio "seen" (con doble "e"), nunca el pasado "saw".',
      options: ['seen', 'saw', 'see', 'sent']
    },
    {
      id: 'sup-change',
      category: 'serie',
      categoryLabel: 'Serie Clásica · Superman',
      series: 'The Adventures of Superman (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/StampDayForSUPERMAN/StampDayForSUPERMAN.mp4',
      start: 33.0,
      end: 39.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'change',
      verbForms: 'change · changed · changed',
      ipa: '/tʃeɪndʒ/',
      phoneticEs: 'chéindch',
      quoteFull: 'The man who can change the course of mighty rivers.',
      quoteGap: 'The man who can [GAP] the course of mighty rivers.',
      translationEs: 'El hombre que puede cambiar el curso de ríos caudalosos.',
      spellingTip: 'La "ch" suena fuerte (/ch/) y la "g" suave (/dch/) gracias a la "e" muda final ("c-h-a-n-g-e").',
      options: ['change', 'changed', 'choose', 'chase']
    },
    {
      id: 'sup-take',
      category: 'serie',
      categoryLabel: 'Serie Clásica · Superman',
      series: 'The Adventures of Superman (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/StampDayForSUPERMAN/StampDayForSUPERMAN.mp4',
      start: 88.5,
      end: 93.8,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'take',
      verbForms: 'take · took · taken',
      ipa: '/teɪk/',
      phoneticEs: 'téik',
      quoteFull: 'At this rate it will take me into the middle of next week.',
      quoteGap: 'At this rate it will [GAP] me into the middle of next week.',
      translationEs: 'A este paso me va a tomar hasta mediados de la próxima semana.',
      spellingTip: 'Con "it will..." expresa cuánto tiempo tomará algo. La "a" suena /ei/ por la "e" muda final.',
      options: ['take', 'took', 'taken', 'make']
    },
    {
      id: 'stooges-laugh',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Tres Chiflados',
      series: 'The Three Stooges (1949)',
      license: 'Dominio Público · Comedia clásica de TV',
      videoUrl: 'https://archive.org/download/3StoogesPilot/ThreeStooges1949FailedPilot.mp4',
      start: 38.2,
      end: 44.0,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'laugh',
      verbForms: 'laugh · laughed · laughed',
      ipa: '/læf/',
      phoneticEs: 'laf',
      quoteFull: 'And they all laugh, and I need to find him.',
      quoteGap: 'And they all [GAP], and I need to find him.',
      translationEs: 'Y todos se ríen, y necesito encontrarlo.',
      spellingTip: '¡Ortografía tramposa! Se escribe "l-a-u-g-h", pero las letras "gh" al final suenan como una "f" (/laf/).',
      options: ['laugh', 'laughed', 'leave', 'love']
    },
    {
      id: 'stooges-send',
      category: 'serie',
      categoryLabel: 'Serie Comedia · Tres Chiflados',
      series: 'The Three Stooges (1949)',
      license: 'Dominio Público · Comedia clásica de TV',
      videoUrl: 'https://archive.org/download/3StoogesPilot/ThreeStooges1949FailedPilot.mp4',
      start: 66.5,
      end: 71.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'send',
      verbForms: 'send · sent · sent',
      ipa: '/send/',
      phoneticEs: 'send',
      quoteFull: 'Remind me to send your head to the clinic.',
      quoteGap: 'Remind me to [GAP] your head to the clinic.',
      translationEs: 'Recuérdame enviar tu cabeza a la clínica.',
      spellingTip: 'En presente termina en "d" ("send"); en pasado y participio cambia esa "d" por "t" ("sent").',
      options: ['send', 'sent', 'spend', 'said']
    },
    {
      id: 'hhh-show',
      category: 'pelicula',
      categoryLabel: 'Película Clásica · Misterio',
      series: 'House on Haunted Hill (1959)',
      license: 'Dominio Público · Película clásica (Vincent Price)',
      videoUrl: 'https://archive.org/download/house_on_haunted_hill_ipod/house_on_haunted_hill.mp4',
      start: 56.5,
      end: 62.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'show',
      verbForms: 'show · showed · shown',
      ipa: '/ʃoʊ/',
      phoneticEs: 'shou',
      quoteFull: "In just a minute I'll show you the only really haunted house.",
      quoteGap: "In just a minute I'll [GAP] you the only really haunted house.",
      translationEs: 'En solo un minuto les mostraré la única casa realmente embrujada.',
      spellingTip: '"Sh" suena suave como mandando callar (/sh/), y "ow" suena /ou/ ("shou").',
      options: ['show', 'shown', 'saw', 'shine']
    },
    {
      id: 'hhh-spent',
      category: 'pelicula',
      categoryLabel: 'Película Clásica · Misterio',
      series: 'House on Haunted Hill (1959)',
      license: 'Dominio Público · Película clásica (Vincent Price)',
      videoUrl: 'https://archive.org/download/house_on_haunted_hill_ipod/house_on_haunted_hill.mp4',
      start: 71.5,
      end: 78.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'spent',
      verbForms: 'spend · spent · spent',
      ipa: '/spent/',
      phoneticEs: 'spent',
      quoteFull: 'I only spent one night there, and when they found me in the morning I was almost dead.',
      quoteGap: 'I only [GAP] one night there, and when they found me I was almost dead.',
      translationEs: 'Solo pasé una noche allí, y cuando me encontraron por la mañana estaba casi muerto.',
      spellingTip: 'Pasado irregular de "spend" (pasar tiempo o gastar dinero): cambia "d" por "t" (s-p-e-n-t).',
      options: ['spent', 'spend', 'sent', 'slept']
    },
    {
      id: 'hhh-give',
      category: 'pelicula',
      categoryLabel: 'Película Clásica · Misterio',
      series: 'House on Haunted Hill (1959)',
      license: 'Dominio Público · Película clásica (Vincent Price)',
      videoUrl: 'https://archive.org/download/house_on_haunted_hill_ipod/house_on_haunted_hill.mp4',
      start: 111.5,
      end: 116.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'give',
      verbForms: 'give · gave · given',
      ipa: '/ɡɪv/',
      phoneticEs: 'guiv',
      quoteFull: "I'll give you each ten thousand dollars.",
      quoteGap: "I'll [GAP] you each ten thousand dollars.",
      translationEs: 'Les daré a cada uno diez mil dólares.',
      spellingTip: 'La "g" siempre es dura (/gu/, como en "guitarra") y la "e" final no suena.',
      options: ['give', 'gave', 'given', 'get']
    },
    {
      id: 'topper-see',
      category: 'serie',
      categoryLabel: 'Serie Clásica · Topper',
      series: 'Topper (1953)',
      license: 'Dominio Público · Serie clásica de comedia',
      videoUrl: 'https://archive.org/download/Topper-HenriettaSellsTheHouse/TopperHenriettaSellsTheHouse.mp4',
      start: 41.0,
      end: 47.0,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'see',
      verbForms: 'see · saw · seen',
      ipa: '/siː/',
      phoneticEs: 'si',
      quoteFull: 'There are only three people in the world who can see or hear them.',
      quoteGap: 'There are only three people in the world who can [GAP] or hear them.',
      translationEs: 'Solo hay tres personas en el mundo que pueden verlos u oírlos.',
      spellingTip: 'Se escribe con doble "e" ("s-e-e") y suena como una "i" larga (/si/).',
      options: ['see', 'saw', 'seen', 'say']
    },
    {
      id: 'topper-understand',
      category: 'serie',
      categoryLabel: 'Serie Clásica · Topper',
      series: 'Topper (1953)',
      license: 'Dominio Público · Serie clásica de comedia',
      videoUrl: 'https://archive.org/download/Topper-HenriettaSellsTheHouse/TopperHenriettaSellsTheHouse.mp4',
      start: 84.5,
      end: 89.0,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'understand',
      verbForms: 'understand · understood · understood',
      ipa: '/ˌʌn.dərˈstænd/',
      phoneticEs: 'an-der-STÁND',
      quoteFull: "Sure I understand there's been a big turn around.",
      quoteGap: "Sure I [GAP] there's been a big turn around.",
      translationEs: 'Claro que entiendo que ha habido un gran cambio.',
      spellingTip: 'Compuesto por "under" + "stand". Su pasado es irregular igual que "stand": "understood".',
      options: ['understand', 'understood', 'undertake', 'remember']
    },
    {
      id: 'hgf-want',
      category: 'pelicula',
      categoryLabel: 'Película Clásica · Cary Grant',
      series: 'His Girl Friday (1940)',
      license: 'Dominio Público · Comedia clásica',
      videoUrl: 'https://archive.org/download/his_girl_friday/his_girl_friday_512kb.mp4',
      start: 127.0,
      end: 131.0,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'want',
      verbForms: 'want · wanted · wanted',
      ipa: '/wɑːnt/',
      phoneticEs: 'uánt',
      quoteFull: "I don't want to go in with you.",
      quoteGap: "I don't [GAP] to go in with you.",
      translationEs: 'No quiero entrar contigo.',
      spellingTip: 'Con "don\'t" el verbo siempre queda en su forma base ("want"), sin "-ed" ni "-s".',
      options: ['want', 'wanted', 'went', 'wait']
    },
    {
      id: 'hgf-hope',
      category: 'pelicula',
      categoryLabel: 'Película Clásica · Cary Grant',
      series: 'His Girl Friday (1940)',
      license: 'Dominio Público · Comedia clásica',
      videoUrl: 'https://archive.org/download/his_girl_friday/his_girl_friday_512kb.mp4',
      start: 136.5,
      end: 140.0,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'hope',
      verbForms: 'hope · hoped · hoped',
      ipa: '/hoʊp/',
      phoneticEs: 'joup',
      quoteFull: "Well, you know how I hope you'll come back.",
      quoteGap: "Well, you know how I [GAP] you'll come back.",
      translationEs: 'Bueno, ya sabes cuánto espero que regreses.',
      spellingTip: 'Lleva solo una "p" (h-o-p-e, esperar/desear). Con doble "p" en pasado sería "hopped" (saltó).',
      options: ['hope', 'hoped', 'help', 'hold']
    },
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
      id: 'cl-know',
      category: 'caricatura',
      categoryLabel: 'Caricatura 3D',
      series: 'Cosmos Laundromat',
      license: 'CC BY 4.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/CosmosLaundromatFirstCycle/Cosmos%20Laundromat%20-%20First%20Cycle%20%281080p%29.mp4',
      start: 184.5,
      end: 188.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'know',
      verbForms: 'know · knew · known',
      ipa: '/noʊ/',
      phoneticEs: 'nou',
      quoteFull: 'Oh yeah? How would you know?',
      quoteGap: 'Oh yeah? How would you [GAP]?',
      translationEs: '¿Ah sí? ¿Cómo lo sabrías?',
      spellingTip: 'La "k" inicial y la "w" final no suenan como en español: se pronuncia simplemente /nou/.',
      options: ['know', 'knew', 'known', 'now']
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
      id: 'cl-flies',
      category: 'caricatura',
      categoryLabel: 'Caricatura 3D',
      series: 'Cosmos Laundromat',
      license: 'CC BY 4.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/CosmosLaundromatFirstCycle/Cosmos%20Laundromat%20-%20First%20Cycle%20%281080p%29.mp4',
      start: 311.5,
      end: 315.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'flies',
      verbForms: 'fly · flew · flown',
      ipa: '/flaɪz/',
      phoneticEs: 'fláis',
      quoteFull: 'Time flies.',
      quoteGap: 'Time [GAP].',
      translationEs: 'El tiempo vuela.',
      spellingTip: 'Como "fly" termina en consonante + "y", en 3.ª persona cambia la "y" por "-ies": f-l-i-e-s ("flies").',
      options: ['flies', 'fly', 'flew', 'flows']
    },
    {
      id: 'ed-think',
      category: 'caricatura',
      categoryLabel: 'Animación',
      series: 'Elephants Dream',
      license: 'CC BY 2.5 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/elephants-dream_202601/Elephants%20Dream.mp4',
      start: 51.8,
      end: 56.2,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'think',
      verbForms: 'think · thought · thought',
      ipa: '/θɪŋk/',
      phoneticEs: 'zink',
      quoteFull: "I don't think so.",
      quoteGap: "I don't [GAP] so.",
      translationEs: 'No lo creo.',
      spellingTip: 'La "th" se pronuncia poniendo la lengua suave entre los dientes (sin sonido de "t" ni "s" fuerte).',
      options: ['think', 'thought', 'thank', 'thing']
    },
    {
      id: 'ed-follow',
      category: 'caricatura',
      categoryLabel: 'Animación',
      series: 'Elephants Dream',
      license: 'CC BY 2.5 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/elephants-dream_202601/Elephants%20Dream.mp4',
      start: 94.2,
      end: 98.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'follow',
      verbForms: 'follow · followed · followed',
      ipa: '/ˈfɒl.oʊ/',
      phoneticEs: 'FÓ-lou',
      quoteFull: 'Follow me.',
      quoteGap: '[GAP] me.',
      translationEs: 'Sígueme.',
      spellingTip: 'Imperativo directo y muy usado ("Follow me"). Lleva doble "l" y termina en "-ow".',
      options: ['follow', 'found', 'feel', 'fall']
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
      spellingTip: 'Con "it / this blade" (3.ª persona singular) el verbo "have" cambia a "has". La "h" suena suave aspirada como una "j" ligera.',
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
      spellingTip: 'Se escribe s-e-a-r-c-h + ing ("searching"). Recuerda que "ea" aquí suena /er/ (como en "earth"), nunca "siarch".',
      options: ['searching', 'search', 'seeking', 'seeing']
    },
    {
      id: 'sh1-looking',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 1',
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
      id: 'sh1-return',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 1',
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
      id: 'sh1-sharing',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 1',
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
      id: 'sh1-saw',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 1',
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
      id: 'sh2-solved',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 2',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2002%20The%20Case%20Of%20Lady%20Beryl.mp4',
      start: 108.0,
      end: 113.2,
      level: 'intermedio',
      type: 'Regular',
      targetVerb: 'solved',
      verbForms: 'solve · solved · solved',
      ipa: '/sɑːlvd/',
      phoneticEs: 'solvd',
      quoteFull: 'You and I both know that it was Sherlock Holmes who solved the Cunningham case.',
      quoteGap: 'It was Sherlock Holmes who [GAP] the Cunningham case.',
      translationEs: 'Fue Sherlock Holmes quien resolvió el caso Cunningham.',
      spellingTip: 'Como "solve" termina en "e", solo agregas "d" en pasado ("solved"). Se pronuncia en una sílaba: /solvd/.',
      options: ['solved', 'solve', 'saved', 'showed']
    },
    {
      id: 'sh2-agree',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 2',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2002%20The%20Case%20Of%20Lady%20Beryl.mp4',
      start: 127.0,
      end: 130.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'agree',
      verbForms: 'agree · agreed · agreed',
      ipa: '/əˈɡriː/',
      phoneticEs: 'a-GRÍ',
      quoteFull: 'I absolutely agree with you.',
      quoteGap: 'I absolutely [GAP] with you.',
      translationEs: 'Estoy totalmente de acuerdo contigo.',
      spellingTip: 'En español decimos "estar de acuerdo", pero en inglés "agree" ya es verbo directo (nunca digas "I am agree"). Lleva doble "e" al final.',
      options: ['agree', 'agreed', 'argue', 'ask']
    },
    {
      id: 'sh2-give',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 2',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2002%20The%20Case%20Of%20Lady%20Beryl.mp4',
      start: 141.5,
      end: 144.8,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'give',
      verbForms: 'give · gave · given',
      ipa: '/ɡɪv/',
      phoneticEs: 'guiv',
      quoteFull: 'Well, look, you must give him my kind regards.',
      quoteGap: 'You must [GAP] him my kind regards.',
      translationEs: 'Debes darle mis más cordiales saludos.',
      spellingTip: 'La "g" suena suave (/g/ como en "gato", nunca como "yiv") y la "e" final es muda.',
      options: ['give', 'gave', 'given', 'get']
    },
    {
      id: 'sh3-remember',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 3',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2003%20The%20Case%20of%20the%20Pennsylvania%20Gun.mp4',
      start: 138.8,
      end: 142.8,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'remember',
      verbForms: 'remember · remembered · remembered',
      ipa: '/rɪˈmem.bər/',
      phoneticEs: 'ri-MÉM-ber',
      quoteFull: 'Oh, yes, yes, I remember.',
      quoteGap: 'Oh, yes, yes, I [GAP].',
      translationEs: 'Ah, sí, sí, lo recuerdo.',
      spellingTip: 'Se escribe "re-mem-ber" (recuerda "m" antes de "b"). Diferencia: "remember" es recordar por uno mismo; "remind" es hacer recordar a alguien.',
      options: ['remember', 'remind', 'remained', 'return']
    },
    {
      id: 'sh3-found',
      category: 'serie',
      categoryLabel: 'Serie de TV · Ep. 3',
      series: 'Sherlock Holmes (1954)',
      license: 'Dominio Público · Serie clásica de TV',
      videoUrl: 'https://archive.org/download/SherlockHolmes1954/Sherlock%20Holmes%2003%20The%20Case%20of%20the%20Pennsylvania%20Gun.mp4',
      start: 158.0,
      end: 164.8,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'found',
      verbForms: 'find · found · found',
      ipa: '/faʊnd/',
      phoneticEs: 'fáund',
      quoteFull: 'Four hours after the bridge is raised, the body of Squire Douglas is found in his study.',
      quoteGap: 'The body of Squire Douglas is [GAP] in his study.',
      translationEs: 'El cuerpo del terrateniente Douglas es encontrado en su estudio.',
      spellingTip: 'Participio y pasado irregular de "find". "ou" suena /au/ ("fáund", como en "sound" o "around").',
      options: ['found', 'find', 'fell', 'felt']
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
      spellingTip: 'Pasado irregular de "hear": mantiene "ear" y solo agrega "d" al final (heard), pero cambia la vocal al pronunciarse (/jerd/).',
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
      id: 'tos-want',
      category: 'pelicula',
      categoryLabel: 'Película Sci-Fi',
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
      spellingTip: 'Observa la combinación "want to": en diálogo rápido suena fluido, pero al escribirlo siempre va separado ("want to").',
      options: ['want', 'wanted', 'went', 'wait']
    },
    {
      id: 'tos-destroy',
      category: 'pelicula',
      categoryLabel: 'Película Sci-Fi',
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
      spellingTip: 'Se escribe "de-stroy" (con "e" al inicio, no "i") y termina en "oy" (/ói/).',
      options: ['destroy', 'destroyed', 'decide', 'discover']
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
      id: 'tos-learned',
      category: 'pelicula',
      categoryLabel: 'Película Sci-Fi',
      series: 'Tears of Steel',
      license: 'CC BY 3.0 · Blender Foundation (Libre de copyright)',
      videoUrl: 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4',
      start: 561.5,
      end: 565.5,
      level: 'comun',
      type: 'Regular',
      targetVerb: 'learned',
      verbForms: 'learn · learned / learnt · learned',
      ipa: '/lɜːrnd/',
      phoneticEs: 'lernd',
      quoteFull: "There's a lesson to be learned from this.",
      quoteGap: "There's a lesson to be [GAP] from this.",
      translationEs: 'Hay una lección que aprender de esto.',
      spellingTip: 'En inglés americano se escribe "learned" (con "-ed") y se pronuncia en una sola sílaba (/lernd/).',
      options: ['learned', 'learn', 'leaning', 'left']
    },
    {
      id: 'lsh-knows',
      category: 'pelicula',
      categoryLabel: 'Película Comedia',
      series: 'Little Shop of Horrors (1960)',
      license: 'Dominio Público · Comedia clásica',
      videoUrl: 'https://archive.org/download/TheLittleShopOfHorrors1960/The-Little-Shop-of-Horrors_512kb.mp4',
      start: 10.0,
      end: 13.5,
      level: 'comun',
      type: 'Irregular',
      targetVerb: 'knows',
      verbForms: 'know · knows (3.ª pers.) · knew',
      ipa: '/noʊz/',
      phoneticEs: 'nouz',
      quoteFull: 'The part of town that everybody knows about, but nobody wants to see.',
      quoteGap: 'The part of town that everybody [GAP] about, but nobody wants to see.',
      translationEs: 'La parte de la ciudad que todos conocen, pero nadie quiere ver.',
      spellingTip: 'Con "everybody" siempre se usa el verbo en singular (+ "s"): everybody knows (igual pronunciación "nouz" con "k" muda).',
      options: ['knows', 'know', 'knew', 'needs']
    },
    {
      id: 'lsh-thought',
      category: 'pelicula',
      categoryLabel: 'Película Comedia',
      series: 'Little Shop of Horrors (1960)',
      license: 'Dominio Público · Comedia clásica',
      videoUrl: 'https://archive.org/download/TheLittleShopOfHorrors1960/The-Little-Shop-of-Horrors_512kb.mp4',
      start: 122.5,
      end: 128.0,
      level: 'intermedio',
      type: 'Irregular',
      targetVerb: 'thought',
      verbForms: 'think · thought · thought',
      ipa: '/θɔːt/',
      phoneticEs: 'zot',
      quoteFull: 'I never thought I would.',
      quoteGap: 'I never [GAP] I would.',
      translationEs: 'Nunca pensé que lo haría.',
      spellingTip: 'Pasado irregular de "think": aunque se escribe con "-ought" (7 letras), "gh" es totalmente muda y suena corto como /zot/.',
      options: ['thought', 'think', 'taught', 'though']
    }
  ];

  let clipSearchQuery = '';

  let activeFilter = 'todos';
  let activeClipIndex = 0;
  let subtitleMode = 'both'; // 'en' | 'both' | 'hide'
  let playbackRate = 1.0;
  let completedIds = new Set();

  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
    if (Array.isArray(raw)) completedIds = new Set(raw);
  } catch { }

  function getClipsAuthUser() {
    const cfg = window.VERBMASTER_API;
    if (cfg && typeof cfg.getSessionUser === 'function') return cfg.getSessionUser();
    const rawUser = localStorage.getItem('verbmaster_user');
    if (!rawUser) return null;
    try { return JSON.parse(decodeURIComponent(atob(rawUser))); }
    catch { try { return JSON.parse(rawUser); } catch { return null; } }
  }

  function persistLocalCompleted() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify([...completedIds]));
    } catch { }
    updateProgressBadge();
  }

  function syncClipsProgressToCloud() {
    const cfg = window.VERBMASTER_API;
    const user = getClipsAuthUser();
    if (!cfg || !cfg.shouldTryNotifBackend || !cfg.isRealSessionUser || !cfg.isRealSessionUser(user)) return;
    const uid = user.Id || user.id;
    if (!uid) return;
    fetch(`${cfg.NOSQL_BASE}/clips-progress/user/${uid}`, {
      method: 'PUT',
      credentials: 'include',
      headers: cfg.buildAuthHeaders({ 'Content-Type': 'application/json' }, user),
      body: JSON.stringify({ completedIds: [...completedIds] })
    }).catch(() => { });
  }

  async function syncClipsProgressFromCloud() {
    const cfg = window.VERBMASTER_API;
    const user = getClipsAuthUser();
    if (!cfg || !cfg.shouldTryNotifBackend || !cfg.isRealSessionUser || !cfg.isRealSessionUser(user)) return;
    const uid = user.Id || user.id;
    if (!uid) return;
    try {
      const res = await fetch(`${cfg.NOSQL_BASE}/clips-progress/user/${uid}`, {
        credentials: 'include',
        headers: cfg.buildAuthHeaders({}, user)
      });
      if (!res.ok) return;
      const data = await res.json();
      const remoteIds = Array.isArray(data.completedIds) ? data.completedIds : [];
      const prevSize = completedIds.size;
      remoteIds.forEach((cid) => completedIds.add(cid));
      if (completedIds.size !== prevSize) {
        persistLocalCompleted();
        renderClipList();
      }
      if (completedIds.size > remoteIds.length) {
        syncClipsProgressToCloud();
      }
    } catch { }
  }

  function saveCompleted(id) {
    const prevSize = completedIds.size;
    completedIds.add(id);
    persistLocalCompleted();
    if (completedIds.size !== prevSize) {
      syncClipsProgressToCloud();
    }
  }

  let nextClipPreloadEl = null;
  function preloadNextClipMetadata() {
    if (navigator.connection && navigator.connection.saveData) return;
    const list = getFilteredClips();
    if (list.length <= 1) return;
    const nextClip = list[(activeClipIndex + 1) % list.length];
    if (!nextClip || !nextClip.videoUrl) return;
    if (!nextClipPreloadEl) {
      nextClipPreloadEl = document.createElement('video');
      nextClipPreloadEl.preload = 'metadata';
      nextClipPreloadEl.muted = true;
      nextClipPreloadEl.playsInline = true;
      nextClipPreloadEl.style.display = 'none';
    }
    if (nextClipPreloadEl.getAttribute('data-preload-src') !== nextClip.videoUrl) {
      nextClipPreloadEl.setAttribute('data-preload-src', nextClip.videoUrl);
      nextClipPreloadEl.src = nextClip.videoUrl;
    }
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
    const q = clipSearchQuery.trim().toLowerCase();
    return CLIPS.filter((c) => {
      if (activeFilter === 'regulares' && c.type !== 'Regular') return false;
      if (activeFilter === 'irregulares' && c.type !== 'Irregular') return false;
      if (activeFilter === 'caricaturas' && c.category !== 'caricatura') return false;
      if (activeFilter === 'series' && c.category !== 'serie') return false;
      if (activeFilter === 'peliculas' && c.category !== 'pelicula') return false;
      if (q) {
        const hay = `${c.targetVerb} ${c.series} ${c.categoryLabel} ${c.quoteFull} ${c.translationEs}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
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
        if (window.innerWidth <= 960) {
          document.querySelector('.clip-stage-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  function loadSelectedClip(autoPlay) {
    const clip = getActiveClip();
    const video = document.getElementById('clipVideoPlayer');
    if (!clip || !video) return;

    renderClipList();
    renderSubtitles();

    document.getElementById('clipSeriesTitle').textContent = `${clip.series} · ${clip.categoryLabel}`;
    document.getElementById('clipLicenseBadge').textContent = clip.license;
    document.getElementById('clipGapPrompt').innerHTML = clip.quoteGap.replace(
      '[GAP]',
      '<span class="clip-gap-blank">_______</span>'
    );
    document.getElementById('clipGapEs').textContent = clip.translationEs;

    const ipaEl = document.getElementById('clipIpaValue');
    if (ipaEl) ipaEl.textContent = clip.ipa;
    const phoneticEsEl = document.getElementById('clipPhoneticEs');
    if (phoneticEsEl) phoneticEsEl.textContent = clip.phoneticEs;
    const formsEl = document.getElementById('clipFormsValue');
    if (formsEl) formsEl.textContent = clip.verbForms;
    const spellingTipEl = document.getElementById('clipSpellingTip');
    if (spellingTipEl) spellingTipEl.textContent = clip.spellingTip;

    const writtenGuide = document.getElementById('clipWrittenGuide');
    const toggleWrittenBtn = document.getElementById('clipToggleWrittenBtn');
    const alreadyDone = completedIds.has(clip.id);
    if (writtenGuide) writtenGuide.style.display = alreadyDone ? 'block' : 'none';
    if (toggleWrittenBtn) {
      toggleWrittenBtn.innerHTML = alreadyDone
        ? '<i class="fa-solid fa-eye-slash"></i> Ocultar escritura'
        : '<i class="fa-solid fa-eye"></i> Mostrar cómo se escribe';
    }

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
    preloadNextClipMetadata();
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
      const writtenGuide = document.getElementById('clipWrittenGuide');
      const toggleWrittenBtn = document.getElementById('clipToggleWrittenBtn');
      if (writtenGuide) writtenGuide.style.display = 'block';
      if (toggleWrittenBtn) toggleWrittenBtn.innerHTML = '<i class="fa-solid fa-eye-slash"></i> Ocultar escritura';
      if (feedback) {
        feedback.innerHTML = `<strong>Correcto: "${clip.targetVerb}"</strong> · Frase completa: <em>"${clip.quoteFull}"</em><br>Pronunciación: ${clip.ipa} (${clip.phoneticEs}). ${clip.spellingTip}`;
      }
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

    document.getElementById('clipSearchInput')?.addEventListener('input', (e) => {
      clipSearchQuery = e.target.value || '';
      activeClipIndex = 0;
      const list = getFilteredClips();
      if (list.length > 0) loadSelectedClip(false);
      else renderClipList();
    });

    document.querySelectorAll('[data-clip-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-clip-filter]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.getAttribute('data-clip-filter') || 'todos';
        activeClipIndex = 0;
        loadSelectedClip(false);
      });
    });

    document.getElementById('clipToggleWrittenBtn')?.addEventListener('click', () => {
      const guide = document.getElementById('clipWrittenGuide');
      const btn = document.getElementById('clipToggleWrittenBtn');
      if (!guide || !btn) return;
      const open = guide.style.display === 'none';
      guide.style.display = open ? 'block' : 'none';
      btn.innerHTML = open
        ? '<i class="fa-solid fa-eye-slash"></i> Ocultar escritura'
        : '<i class="fa-solid fa-eye"></i> Mostrar cómo se escribe';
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
    syncClipsProgressFromCloud();

    try {
      const cfg = window.VERBMASTER_API;
      const u = cfg && cfg.getSessionUser ? cfg.getSessionUser() : null;
      const profileLink = document.getElementById('clipsProfileLink');
      const avatarBox = document.getElementById('clipsAvatarContainer');
      if (u && profileLink) {
        const displayName = u.Name || u.name || 'Mi Perfil';
        profileLink.style.display = 'inline-flex';
        profileLink.title = displayName;
        profileLink.setAttribute('aria-label', displayName);
        if (avatarBox) {
          const safeSrc = cfg && cfg.sanitizeAvatarUrl ? cfg.sanitizeAvatarUrl(u.ProfilePicture || u.profilePicture) : '';
          avatarBox.innerHTML = '';
          if (safeSrc) {
            const imgEl = document.createElement('img');
            imgEl.src = safeSrc;
            imgEl.alt = 'Avatar';
            imgEl.style.cssText = 'width: calc(100% - 6px); height: calc(100% - 6px); border-radius: 50%; object-fit: cover; display: block;';
            avatarBox.appendChild(imgEl);
          } else {
            const iconEl = document.createElement('i');
            iconEl.className = 'fa-solid fa-user-circle';
            iconEl.style.cssText = 'color: white; font-size: 18px;';
            avatarBox.appendChild(iconEl);
          }
        }
      }
    } catch { }
    const counts = {
      todos: CLIPS.length,
      caricaturas: CLIPS.filter((c) => c.category === 'caricatura').length,
      series: CLIPS.filter((c) => c.category === 'serie').length,
      peliculas: CLIPS.filter((c) => c.category === 'pelicula').length,
      regulares: CLIPS.filter((c) => c.type === 'Regular').length,
      irregulares: CLIPS.filter((c) => c.type === 'Irregular').length
    };
    const labels = {
      todos: `Todos (${counts.todos})`,
      caricaturas: `Caricaturas (${counts.caricaturas})`,
      series: `Series (${counts.series})`,
      peliculas: `Películas (${counts.peliculas})`,
      regulares: `Regulares (${counts.regulares})`,
      irregulares: `Irregulares (${counts.irregulares})`
    };
    Object.entries(labels).forEach(([key, label]) => {
      const el = document.querySelector(`[data-clip-filter="${key}"]`);
      if (el) el.textContent = label;
    });
    loadSelectedClip(false);
  });
})();
