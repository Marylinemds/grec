GREC.addLesson({
  id: 'alpha-1',
  type: 'alphabet',
  number: 1,
  title: 'Les lettres amies',
  intro: [
    'Le grec moderne a exactement **les 5 voyelles de l’espagnol** : a, è, i, o, ou. Pas de « u » français, pas de « eu », pas de nasales.',
    'Chaque mot de plusieurs syllabes porte **un accent écrit** (´) sur la syllabe forte, comme le tilde espagnol, mais toujours écrit. En MAJUSCULES, on ne l’écrit pas : ΑΤΟΜΟ = άτομο.',
    'Aujourd’hui, huit lettres qui ressemblent aux nôtres et se prononcent presque pareil.'
  ],
  letters: [
    { upper: 'Α', lower: 'α', name: 'άλφα', sound: 'a', note: 'Le « a » français ou espagnol.', example: 'άτομο' },
    { upper: 'Ε', lower: 'ε', name: 'έψιλον', sound: 'è', note: 'Entre « é » et « è », comme le e espagnol.', example: 'μετά' },
    { upper: 'Ι', lower: 'ι', name: 'γιώτα', sound: 'i', note: 'Toujours « i ». Pas de point sur la minuscule.', example: 'κάτι' },
    { upper: 'Ο', lower: 'ο', name: 'όμικρον', sound: 'o', note: 'Le « o » espagnol, ni trop ouvert ni trop fermé.', example: 'νότα' },
    { upper: 'Κ', lower: 'κ', name: 'κάπα', sound: 'k', note: 'Un **k** sans souffle. Dur devant α, ο, ου : **καλά** [kaLA]. Plus doux devant les sons « è » et « i » : **και** [kè].', example: 'κανό' },
    { upper: 'Μ', lower: 'μ', name: 'μι', sound: 'm', note: 'La minuscule a une petite queue qui descend à gauche.', example: 'μοκέτα' },
    { upper: 'Ν', lower: 'ν', name: 'νι', sound: 'n', note: '⚠ La minuscule ressemble à un v : c’est un **n** !', example: 'νότα' },
    { upper: 'Τ', lower: 'τ', name: 'ταυ', sound: 't', note: 'Comme en français.', example: 'Τόκιο' }
  ],
  handwriting: 'ν se termine en pointe en bas (υ, qu’on verra plus tard, est arrondi). Le μ minuscule commence par une jambe qui descend sous la ligne.',
  words: [
    { id: 'atomo', tip: 'Les deux « o » s’écrivent **ο**. L’accent est sur la première lettre.',
      el: 'άτομο', article: 'το', fr: 'atome ; personne', hint: 'Atomo', keep: true,
      note: 'Grec ancien ἄτομος, « qu’on ne peut couper » → *atome*. En grec moderne, le mot veut aussi dire « une personne ».' },
    { id: 'moketa', tip: 'Le son « k » s’écrit **κ**, et « è » s’écrit **ε**.',
      el: 'μοκέτα', article: 'η', fr: 'moquette', hint: 'moKÈta', keep: true,
      note: 'Emprunté au français.' },
    { id: 'kano', el: 'κανό', article: 'το', fr: 'canoë', hint: 'kaNO' },
    { id: 'nota', tip: 'Le son « n » s’écrit **ν**, et « o » s’écrit **ο**.',
      el: 'νότα', article: 'η', fr: 'note de musique', hint: 'NOta', keep: true,
      note: 'De l’italien *nota*.' },
    { id: 'tokio', el: 'Τόκιο', article: 'το', fr: 'Tokyo', hint: 'TOkio' },
    { id: 'meta', tip: 'Le son « è » s’écrit **ε**. L’accent est sur la dernière lettre.',
      el: 'μετά', fr: 'après', hint: 'méTA', keep: true,
      note: 'Le préfixe français *méta-* vient de là.' },
    { id: 'kati', tip: 'Le son « k » s’écrit **κ**, et « i » s’écrit **ι**.',
      el: 'κάτι', fr: 'quelque chose', hint: 'KAti', keep: true },
    { id: 'komma', el: 'κόμμα', article: 'το', fr: 'virgule ; parti politique', hint: 'KOma',
      note: 'Une lettre double se prononce simple : [KOma].' }
  ]
});
