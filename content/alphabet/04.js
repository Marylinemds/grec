GREC.addLesson({
  id: 'alpha-4',
  type: 'alphabet',
  number: 4,
  title: 'Les sons qui n’existent pas en français',
  intro: [
    'Cinq lettres. Deux sons (γ et θ) n’existent pas en français, mais vous les connaissez par l’espagnol.',
    'Une lettre double se prononce simple : θάλασσα = [THAlasa].'
  ],
  letters: [
    { upper: 'Γ', lower: 'γ', name: 'γάμμα', sound: 'gh / y', note: 'Devant a, o, ou ou une consonne : le g espagnol de « lago », « agua » (un g doux, sans contact). Devant è et i : le **y** de « yo », comme dans **γη** [yi].', example: 'γάλα' },
    { upper: 'Θ', lower: 'θ', name: 'θήτα', sound: 'th', note: 'Le z espagnol (d’Espagne) de « zapato », le *th* anglais de « think ».', example: 'θάλασσα' },
    { upper: 'Ξ', lower: 'ξ', name: 'ξι', sound: 'ks', note: 'Une seule lettre pour **ks**.', example: 'ξένος' },
    { upper: 'Ψ', lower: 'ψ', name: 'ψι', sound: 'ps', note: 'Une seule lettre pour **ps**, même en début de mot.', example: 'ψωμί' },
    { upper: 'Ζ', lower: 'ζ', name: 'ζήτα', sound: 'z', note: 'Un **z**, comme dans « zéro ».', example: 'ζωή' }
  ],
  handwriting: 'γ, ζ, ξ et ψ descendent sous la ligne. θ : un ovale barré au milieu. ξ : comme un petit 3 avec une queue.',
  words: [
    { id: 'thalassa', sound: 'THAlassa', tip: 'Le son « th » s’écrit **θ**. Le « s » est double : **σσ**.',
      el: 'θάλασσα', article: 'η', fr: 'mer', keep: true,
      note: '→ *thalassothérapie*.' },
    { id: 'psomi', sound: 'psoMI', tip: 'Le son « ps » est une seule lettre : **ψ**. Le « o » s’écrit **ω**.',
      el: 'ψωμί', article: 'το', fr: 'pain', keep: true },
    { id: 'gala', sound: 'GHAla', tip: 'Le son « gh » s’écrit **γ**, et « l » s’écrit **λ**.',
      el: 'γάλα', article: 'το', fr: 'lait', keep: true,
      note: '→ *galaxie* : la « Voie lactée ».' },
    { id: 'zachari', sound: 'ZAkhari', tip: 'Le son « z » s’écrit **ζ**, « kh » s’écrit **χ**, et le « i » final **η**.',
      el: 'ζάχαρη', article: 'η', fr: 'sucre', keep: true,
      note: 'Même lointaine origine que *sucre*.' },
    { id: 'xenos', sound: 'KSÈnos', tip: 'Le son « ks » est une seule lettre : **ξ**. Le mot finit par **ς**.',
      el: 'ξένος', article: 'ο', fr: 'étranger ; invité', prompt: 'étranger (un homme)', keep: true,
      note: '→ *xénophobe*.' },
    { id: 'theatro', el: 'θέατρο', article: 'το', fr: 'théâtre' },
    { id: 'psychi', el: 'ψυχή', article: 'η', fr: 'âme',
      note: '→ *psychologie*. Ψυχή, la jeune femme aimée d’Éros.' },
    { id: 'taxi', el: 'ταξί', article: 'το', fr: 'taxi' },
    { id: 'zoi', el: 'ζωή', article: 'η', fr: 'vie',
      note: 'Même famille que *zoologie*.' },
    { id: 'gi', el: 'γη', article: 'η', fr: 'terre',
      note: '→ *géographie*. Ici γ est devant un son i : [yi].' },
    { id: 'glossa', el: 'γλώσσα', article: 'η', fr: 'langue',
      note: '→ *glossaire*.' }
  ]
});
