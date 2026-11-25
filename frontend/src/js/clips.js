(function () {
  const PROGRESS_KEY = 'verbmaster_clips_done_v1';

  const CLIPS = [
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

    document.getElementById('clipIpaValue').textContent = clip.ipa;
    document.getElementById('clipPhoneticEs').textContent = clip.phoneticEs;
    document.getElementById('clipFormsValue').textContent = clip.verbForms;
    document.getElementById('clipSpellingTip').textContent = clip.spellingTip;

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
    const allFilterBtn = document.querySelector('[data-clip-filter="todos"]');
    if (allFilterBtn) allFilterBtn.textContent = `Todos (${CLIPS.length})`;
    loadSelectedClip(false);
  });
})();
