/*
  Dialogue. Chaque réplique est un élément de révision : on voit le français, on retrouve le grec.

  « parts » : la réponse découpée en morceaux. Le premier choix de chaque morceau
  est la réponse de référence ; les suivants sont des variantes acceptées.
  Les morceaux se combinent librement.

  « traps » : erreurs fréquentes, avec une explication. Les tests se font sur la réponse
  sans accents ni ponctuation, en minuscules, ς remplacé par σ.
    contains    : l’erreur est présente si la réponse contient ce texte ;
    notContains : l’erreur est présente si la réponse ne contient pas ce texte.
*/
GREC.addLesson({
  id: 'dlg-1',
  type: 'dialogue',
  number: 1,
  title: 'Στο καφενείο',
  titleFr: 'Au café du village',
  characters: {
    G: { el: 'Γιώργος', fr: 'le serveur' },
    K: { el: 'Κλερ', fr: 'une touriste française' }
  },
  lines: [
    { id: 'kaf-1', speaker: 'G',
      parts: [['Καλημέρα!', 'Καλημέρα σας!', 'Γεια σας!'], ['Τι θα πάρετε;']],
      fr: 'Bonjour ! Qu’est-ce que vous prenez ?',
      lit: 'Bonne-journée ! Quoi allez-vous prendre ?' },
    { id: 'kaf-2', speaker: 'K',
      parts: [['Έναν ελληνικό καφέ, παρακαλώ.', 'Παρακαλώ, έναν ελληνικό καφέ.'],
              ['Πόσο κάνει;', 'Πόσο κοστίζει;', 'Πόσο είναι;']],
      fr: 'Un café grec, s’il vous plaît. C’est combien ?',
      lit: '… Combien fait-il ?',
      traps: [
        { contains: 'ενα ελληνικο', message: 'έναν garde son -ν devant une voyelle : **έναν ελληνικό**.' },
        { contains: 'καφεσ', message: 'Après « έναν », καφές perd son -ς : **έναν ελληνικό καφέ** (c’est le complément, à l’accusatif).' },
        { contains: 'ελληνικοσ', message: 'Après « έναν », ελληνικός perd son -ς : **έναν ελληνικό καφέ** (accusatif).' }
      ] },
    { id: 'kaf-3', speaker: 'G',
      parts: [['Δύο ευρώ.', 'Δυο ευρώ.'], ['Και το νερό είναι δωρεάν.', 'Και το νερό είναι τζάμπα.']],
      fr: 'Deux euros. Et l’eau est gratuite.',
      traps: [
        { notContains: 'και', message: 'Le français dit « **Et** l’eau… » : n’oubliez pas **Και**.' }
      ] },
    { id: 'kaf-4', speaker: 'K',
      parts: [['Τότε… μόνο νερό!', 'Μόνο νερό, τότε!']],
      fr: 'Alors… juste de l’eau !',
      lit: 'Alors… seulement eau !' },
    { id: 'kaf-5', speaker: 'G', stage: 'il rit',
      parts: [['Εντάξει, εντάξει!'],
              ['Ο καφές είναι κέρασμα.', 'Ο καφές είναι κερασμένος.', 'Ο καφές είναι δωρεάν.']],
      fr: 'D’accord, d’accord ! Le café est offert.',
      lit: '… Le café est (un) cadeau-de-la-maison.',
      traps: [
        { notContains: 'ενταξει ενταξει', message: 'Le français dit deux fois « D’accord » : **Εντάξει, εντάξει!**' },
        { contains: 'ο καφε ', message: 'Ici le café est le sujet : **ο καφές**, avec son -ς.' }
      ] },
    { id: 'kaf-6', speaker: 'K',
      parts: [['Ευχαριστώ πολύ!', 'Ευχαριστώ πάρα πολύ!'],
              ['Τότε… και ένα γλυκό;', 'Τότε… και ένα επιδόρπιο;']],
      fr: 'Merci beaucoup ! Alors… et un dessert ?' }
  ],
  notes: [
    '**Καλημέρα** = καλή (bonne) + μέρα (journée). Le matin et jusqu’en début d’après-midi ; ensuite **καλησπέρα**. Καλός a la même famille que *calligraphie* (« belle écriture »).',
    '**;** est le point d’interrogation grec. **θα** + verbe = futur, comme « aller + verbe ». **-ετε** = forme polie, comme le vouvoiement.',
    '**παρακαλώ** = s’il vous plaît, mais aussi « je vous en prie » et « allô ».',
    '**Έναν ελληνικό καφέ** : le café grec, préparé dans un petit μπρίκι et servi avec un verre d’eau. On choisit le sucre : **σκέτο** (sans), **μέτριο** (moyen), **γλυκό** (sucré). Le -ν de **έναν** et la chute du -ς de **καφές** marquent le complément (accusatif) ; on y reviendra.',
    '**Πόσο κάνει;** mot à mot « combien fait-(il) ? », exactement comme « ça fait combien ? ».',
    '**δωρεάν** = gratuit, de **δώρο** (cadeau), comme *Théodore* (« don de Dieu »).',
    '**μόνο** = seulement → *mono-*, *monologue*.',
    '**Εντάξει** = d’accord, mot à mot « en ordre » ; τάξη (ordre) → *taxinomie*. Le mot le plus utile de Grèce.',
    '**κέρασμα** = ce que la maison offre. En Grèce, on vous offre souvent un dessert ou un petit verre à la fin du repas.',
    '**Ευχαριστώ** : ευ se prononce [èf] devant χ, et le χ est une jota espagnole : [èfkharisTO].',
    '**γλυκό** = sucré, et aussi « un dessert, une douceur » → *glucose*, *glycémie*.'
  ]
});
