GREC.addLesson({
  id: 'alpha-5',
  type: 'alphabet',
  number: 5,
  title: 'Les voyelles en duo',
  intro: [
    'Deux voyelles écrites, un seul son : **ου** = ou · **αι** = è · **ει** = i · **οι** = i.',
    'Bonus, très fréquent : **αυ** et **ευ** se lisent « av » et « èv » devant une voyelle ou une consonne sonore, mais « af » et « èf » devant θ, κ, ξ, π, σ, τ, φ, χ, ψ.',
    'Quand l’accent tombe sur un duo, il s’écrit sur la seconde lettre : είναι, αύριο.'
  ],
  letters: [
    { upper: 'ΟΥ', lower: 'ου', sound: 'ou', note: 'Le « ou » français.', example: 'μουσική' },
    { upper: 'ΑΙ', lower: 'αι', sound: 'è', note: 'Le même son que ε.', example: 'και' },
    { upper: 'ΕΙ', lower: 'ει', sound: 'i', note: 'Le même son que ι.', example: 'είναι' },
    { upper: 'ΟΙ', lower: 'οι', sound: 'i', note: 'Le même son que ι.', example: 'οικονομία' },
    { upper: 'ΑΥ', lower: 'αυ', sound: 'av / af', note: '« av » dans αύριο, « af » dans αυτοκίνητο.', example: 'αύριο' },
    { upper: 'ΕΥ', lower: 'ευ', sound: 'èv / èf', note: '« èv » dans Ευρώπη, « èf » dans ευχαριστώ.', example: 'ευχαριστώ' }
  ],
  handwriting: 'Les duos s’écrivent attachés, comme deux lettres ordinaires. L’accent se place sur la seconde voyelle du duo.',
  words: [
    { id: 'mousiki', sound: 'mousiKI', tip: 'Le son « ou » s’écrit **ου**. Le premier « i » s’écrit **ι**, le dernier **η**.',
      el: 'μουσική', article: 'η', fr: 'musique', keep: true,
      note: 'De Μούσα : les Muses.' },
    { id: 'kai', sound: 'kè', tip: 'Le son « è » s’écrit ici avec deux lettres : **αι**.',
      el: 'και', fr: 'et', keep: true,
      note: 'Un seul son : [kè].' },
    { id: 'einai', sound: 'Inè', tip: 'Le son « i » s’écrit ici **ει**, et « è » s’écrit **αι**.',
      el: 'είναι', fr: 'est, sont', keep: true,
      note: 'ει et αι dans le même mot : [Inè].' },
    { id: 'efcharisto', sound: 'èfkharisTO', tip: 'Le son « èf » s’écrit **ευ**, « kh » s’écrit **χ**, et le « o » final **ω**.',
      el: 'ευχαριστώ', fr: 'merci', keep: true,
      note: '[èfkharisTO] → *eucharistie* (action de grâce).' },
    { id: 'avrio', sound: 'Avrio', tip: 'Le son « av » s’écrit **αυ**, et « o » s’écrit **ο**.',
      el: 'αύριο', fr: 'demain', keep: true,
      note: '[Avrio] : αυ devant ρ se lit « av ».' },
    { id: 'ouranos', el: 'ουρανός', article: 'ο', fr: 'ciel',
      note: 'Ουρανός, le Ciel, père des Titans → *Uranus*.' },
    { id: 'kairos', el: 'καιρός', article: 'ο', fr: 'temps (météo) ; moment' },
    { id: 'oikonomia', el: 'οικονομία', article: 'η', fr: 'économie',
      note: 'Grec ancien οἰκονομία, « gestion de la maison ».' },
    { id: 'aigaio', el: 'Αιγαίο', article: 'το', fr: '(mer) Égée' },
    { id: 'peiratis', el: 'πειρατής', article: 'ο', fr: 'pirate' },
    { id: 'evropi', el: 'Ευρώπη', article: 'η', fr: 'Europe',
      note: 'Ευρώπη, la princesse enlevée par Zeus changé en taureau.' },
    { id: 'aftokinito', el: 'αυτοκίνητο', article: 'το', fr: 'voiture',
      note: '« Qui bouge tout seul » → *automobile*.' }
  ]
});
