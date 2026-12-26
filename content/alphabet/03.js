GREC.addLesson({
  id: 'alpha-3',
  type: 'alphabet',
  number: 3,
  title: 'Les lettres des maths, et le sigma final',
  intro: [
    'Des lettres que vous connaissez peut-être des maths : π, Σ, Δ, φ, λ.',
    'Le sigma a deux formes minuscules : **σ** au début et au milieu du mot, **ς** à la fin. Toujours.',
    'À partir d’aujourd’hui, plus d’aide de prononciation écrite : écoutez l’audio.'
  ],
  letters: [
    { upper: 'Λ', lower: 'λ', name: 'λάμδα', sound: 'l', note: 'Un **l**, comme en français. Devant un ι sans accent + une autre voyelle, « li » se fond en un seul son, proche du « ll » espagnol traditionnel : **ήλιος**. Mais pas dans **βιβλίο**, où le ί est accentué.', example: 'λεμόνι' },
    { upper: 'Π', lower: 'π', name: 'πι', sound: 'p', note: 'Un **p**, sans souffle.', example: 'πόλη' },
    { upper: 'Σ', lower: 'σ ς', name: 'σίγμα', sound: 's', note: 'Un **s**. Devant β, γ, δ, μ, ρ, il se prononce plutôt « z » : κόσμος = [KOzmos].', example: 'φίλος' },
    { upper: 'Δ', lower: 'δ', name: 'δέλτα', sound: 'dh', note: 'Comme le d espagnol de « nada », ou le *th* anglais de « this ». La langue touche légèrement les dents.', example: 'δελφίνι' },
    { upper: 'Φ', lower: 'φ', name: 'φι', sound: 'f', note: 'Un **f**.', example: 'καφές' }
  ],
  handwriting: 'σ au début et au milieu, ς à la fin, toujours. δ se trace d’un seul geste, en commençant par le haut. φ : un rond traversé par une barre verticale qui descend sous la ligne.',
  words: [
    { id: 'kafes', sound: 'kaFÈS', tip: 'Le son « f » s’écrit **φ**. À la fin du mot, « s » s’écrit **ς**.',
      el: 'καφές', article: 'ο', fr: 'café', keep: true,
      note: 'Regardez le sigma final ς.' },
    { id: 'filos', sound: 'FIlos', tip: 'Le son « f » s’écrit **φ**, et « i » s’écrit **ι**. Le mot finit par **ς**.',
      el: 'φίλος', article: 'ο', fr: 'ami', prompt: 'ami (un homme)', keep: true,
      note: '→ *philo-* : philosophie = amour de la sagesse.' },
    { id: 'nisi', sound: 'niSI', tip: 'Le premier « i » s’écrit **η**, le second **ι**.',
      el: 'νησί', article: 'το', fr: 'île', keep: true,
      note: 'Grec ancien νῆσος → *Polynésie* (« beaucoup d’îles »).' },
    { id: 'spiti', sound: 'SPIti', tip: 'Le son « p » s’écrit **π**. Les deux « i » s’écrivent **ι**.',
      el: 'σπίτι', article: 'το', fr: 'maison', keep: true },
    { id: 'ilios', sound: 'Ilios', tip: 'Le premier « i » s’écrit **η**, le second **ι**. Le mot finit par **ς**.',
      el: 'ήλιος', article: 'ο', fr: 'soleil', keep: true,
      note: '→ *hélium*, *héliotrope*.' },
    { id: 'vivlio', el: 'βιβλίο', article: 'το', fr: 'livre',
      note: '→ *bibliothèque*.' },
    { id: 'poli', el: 'πόλη', article: 'η', fr: 'ville',
      note: '→ *métropole*, *politique*.' },
    { id: 'delfini', el: 'δελφίνι', article: 'το', fr: 'dauphin' },
    { id: 'salata', el: 'σαλάτα', article: 'η', fr: 'salade' },
    { id: 'lemoni', el: 'λεμόνι', article: 'το', fr: 'citron' }
  ]
});
