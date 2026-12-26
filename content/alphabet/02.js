GREC.addLesson({
  id: 'alpha-2',
  type: 'alphabet',
  number: 2,
  title: 'Les faux amis',
  intro: [
    'Six lettres qui ressemblent à des lettres latines… mais qui mentent.',
    'Le son « i » s’écrit de plusieurs façons (ι, η, υ, et bientôt ει, οι). Le son « o » de deux façons (ο, ω). La prononciation est simple ; c’est l’orthographe qui garde la mémoire du grec ancien.'
  ],
  letters: [
    { upper: 'Β', lower: 'β', name: 'βήτα', sound: 'v', note: 'Toujours **v**, jamais b !', example: 'ταβέρνα' },
    { upper: 'Η', lower: 'η', name: 'ήτα', sound: 'i', note: 'Un **i**, pas un h ni un n.', example: 'μηχανή' },
    { upper: 'Ρ', lower: 'ρ', name: 'ρο', sound: 'r', note: 'Un **r** roulé simple, comme le r espagnol de « pero ».', example: 'ώρα' },
    { upper: 'Υ', lower: 'υ', name: 'ύψιλον', sound: 'i', note: 'Encore un **i**. La minuscule est arrondie en bas.', example: 'νύχτα' },
    { upper: 'Χ', lower: 'χ', name: 'χι', sound: 'kh', note: 'Comme la jota espagnole de « jamón ». Plus doux devant è et i, comme dans l’allemand « ich » : **ψυχή** [psiKHI].', example: 'χάος' },
    { upper: 'Ω', lower: 'ω', name: 'ωμέγα', sound: 'o', note: 'Un **o**, exactement le même son que ο.', example: 'ώρα' }
  ],
  handwriting: 'η a une longue jambe droite qui descend sous la ligne. ρ se trace en commençant par le bas. ω est un w tout rond. β monte au-dessus de la ligne et descend en dessous.',
  words: [
    { id: 'ora', tip: 'Le son « o » s’écrit **ω**, et « r » s’écrit **ρ**.',
      el: 'ώρα', article: 'η', fr: 'heure', hint: 'Ora', keep: true,
      note: 'Grec ancien ὥρα → latin *hora* → *heure*, *horoscope*.' },
    { id: 'nychta', tip: 'Le son « i » s’écrit **υ**, et « kh » s’écrit **χ**.',
      el: 'νύχτα', article: 'η', fr: 'nuit', hint: 'NIkhta', keep: true,
      note: 'Grec ancien νύξ → *nyctalope* (qui voit la nuit).' },
    { id: 'taverna', tip: 'Le son « v » s’écrit **β**, et « r » s’écrit **ρ**.',
      el: 'ταβέρνα', article: 'η', fr: 'taverne', hint: 'taVÈrna', keep: true },
    { id: 'michani', tip: 'Les deux « i » s’écrivent **η**, et « kh » s’écrit **χ**.',
      el: 'μηχανή', article: 'η', fr: 'machine ; moteur ; moto', prompt: 'machine ; moteur', hint: 'mikhaNI', keep: true,
      note: 'Grec ancien μηχανή → *machine*.' },
    { id: 'chaos', tip: 'Le son « kh » s’écrit **χ**. À la fin du mot, « s » s’écrit **ς**.',
      el: 'χάος', article: 'το', fr: 'chaos', hint: 'KHAos', keep: true },
    { id: 'chroma', el: 'χρώμα', article: 'το', fr: 'couleur', hint: 'KHROma',
      note: '→ *chromatique*.' },
    { id: 'icho', el: 'ηχώ', article: 'η', fr: 'écho', hint: 'iKHO',
      note: 'Ηχώ, la nymphe condamnée à répéter les derniers mots des autres.' },
    { id: 'metro', el: 'μέτρο', article: 'το', fr: 'mètre', hint: 'MÈtro' },
    { id: 'romi', el: 'Ρώμη', article: 'η', fr: 'Rome', hint: 'ROmi' },
    { id: 'krema', el: 'κρέμα', article: 'η', fr: 'crème', hint: 'KRÈma' }
  ]
});
