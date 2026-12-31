/*
  Dialogue. On écoute, on comprend et on répète tout ; on n'apprend par cœur que 5 mots.

  « keep » : ces 5 mots (identifiants de content/words.js). Ce sont des éléments de révision.
  Chaque réplique en est un aussi, sous forme de phrase à trou : un seul mot manque, toujours un mot appris
  (choisi par Words.gapWords ; « gap » dans la réplique impose lequel). Les autres mots se découvrent à l'entraînement.

  « parts » : la réponse découpée en morceaux. Le premier choix de chaque morceau
  est la réponse de référence ; les suivants sont des variantes acceptées.
  Les morceaux se combinent librement.

  « traps » : erreurs fréquentes, avec une explication. Les tests se font sur la réponse
  sans accents ni ponctuation, en minuscules, ς remplacé par σ.
    contains    : l’erreur est présente si la réponse contient ce texte ;
    notContains : l’erreur est présente si la réponse ne contient pas ce texte.

  « transforms » (« Je transforme une phrase ») : une réplique connue, avec UN SEUL mot changé.
  N’utiliser que des mots et des formes déjà appris (node tests/run.js le vérifie).
    from : la réplique de départ ;  swap : [mot de départ, nouveau mot] ;
    uses : la réplique ou le mot où le nouveau mot a été vu ;
    Seul le nouveau mot est demandé, et seulement une fois appris (Words.swapGap).
    fr   : la consigne, avec le mot changé en **gras** ;  parts, traps : comme ci-dessus.
  Elles sont proposées dans l’ordre de la liste, et n’entrent pas dans les révisions.
*/
GREC.addLesson({
  id: 'dlg-1',
  type: 'dialogue',
  keep: ['kalimera', 'parakalo', 'nero', 'dyo', 'evro'],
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
    { id: 'kaf-2', speaker: 'K', gap: 'kafes',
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
  transforms: [
    { id: 'kaf-t1', from: 'kaf-3', swap: ['Δύο', 'Ένα'], uses: 'kaf-6',
      fr: '**Un** euro. Et l’eau est gratuite.',
      parts: [['Ένα ευρώ.'], ['Και το νερό είναι δωρεάν.', 'Και το νερό είναι τζάμπα.']],
      traps: [
        { contains: ' ενασ ', message: 'ευρώ est neutre, comme γλυκό : **ένα** ευρώ.' },
        { contains: ' εναν ', message: 'ευρώ est neutre, comme γλυκό : **ένα** ευρώ.' },
        { notContains: 'και', message: 'Le français dit « **Et** l’eau… » : n’oubliez pas **Και**.' }
      ] },
    { id: 'kaf-t2', from: 'kaf-4', swap: ['νερό', 'ψωμί'], uses: 'psomi',
      fr: 'Alors… juste **du pain** !',
      parts: [['Τότε… μόνο ψωμί!', 'Μόνο ψωμί, τότε!']],
      traps: [
        { contains: ' το ψωμι ', message: '« du pain » se dit sans article : μόνο **ψωμί**.' }
      ] },
    { id: 'kaf-t3', from: 'kaf-5', swap: ['κέρασμα', 'δωρεάν'], uses: 'kaf-3',
      fr: 'D’accord, d’accord ! Le café est **gratuit**.',
      parts: [['Εντάξει, εντάξει!'], ['Ο καφές είναι δωρεάν.', 'Ο καφές είναι τζάμπα.']],
      traps: [
        { contains: ' κερασμα ', message: 'κέρασμα = offert par la maison. Ici, « gratuit » : **δωρεάν**.' },
        { notContains: 'ενταξει ενταξει', message: 'Le français dit deux fois « D’accord » : **Εντάξει, εντάξει!**' },
        { contains: ' ο καφε ', message: 'Ici le café est le sujet : **ο καφές**, avec son -ς.' }
      ] },
    { id: 'kaf-t4', from: 'kaf-6', swap: ['Τότε', 'Μετά'], uses: 'meta',
      fr: 'Merci beaucoup ! **Après**… et un dessert ?',
      parts: [['Ευχαριστώ πολύ!', 'Ευχαριστώ πάρα πολύ!'],
              ['Μετά… και ένα γλυκό;', 'Μετά… και ένα επιδόρπιο;', 'Ύστερα… και ένα γλυκό;', 'Έπειτα… και ένα γλυκό;']],
      traps: [
        { contains: ' τοτε ', message: 'τότε = alors. Ici, « après » : **μετά**.' }
      ] },
    { id: 'kaf-t5', from: 'kaf-3', swap: ['νερό', 'γάλα'], uses: 'gala',
      fr: 'Deux euros. Et **le lait** est gratuit.',
      parts: [['Δύο ευρώ.', 'Δυο ευρώ.'], ['Και το γάλα είναι δωρεάν.', 'Και το γάλα είναι τζάμπα.']],
      traps: [
        { contains: ' ο γαλα ', message: 'γάλα est neutre, comme νερό : **το** γάλα.' },
        { contains: ' η γαλα ', message: 'γάλα est neutre, comme νερό : **το** γάλα.' },
        { notContains: 'και', message: 'Le français dit « **Et** le lait… » : n’oubliez pas **Και**.' }
      ] },
    { id: 'kaf-t6', from: 'kaf-4', swap: ['νερό', 'καφέ'], uses: 'kaf-2',
      fr: 'Alors… juste **du café** !',
      parts: [['Τότε… μόνο καφέ!', 'Μόνο καφέ, τότε!']],
      traps: [
        { contains: ' καφεσ ', message: 'Comme dans « έναν ελληνικό καφέ », c’est le complément : **καφέ**, sans -ς.' },
        { contains: ' εναν ', message: '« du café », pas « un café » : μόνο **καφέ**, sans έναν.' }
      ] },
    { id: 'kaf-t7', from: 'kaf-3', swap: ['δωρεάν', 'κέρασμα'], uses: 'kaf-5',
      fr: 'Deux euros. Et l’eau est **offerte**.',
      parts: [['Δύο ευρώ.', 'Δυο ευρώ.'], ['Και το νερό είναι κέρασμα.', 'Και το νερό είναι κερασμένο.']],
      traps: [
        { contains: ' δωρεαν ', message: 'δωρεάν = gratuit. Ici, « offerte » par la maison : **κέρασμα**.' },
        { contains: ' κερασμενοσ ', message: 'νερό est neutre : **κερασμένο**, ou simplement **κέρασμα**.' },
        { notContains: 'και', message: 'Le français dit « **Et** l’eau… » : n’oubliez pas **Και**.' }
      ] },
    { id: 'kaf-t8', from: 'kaf-4', swap: ['Τότε', 'Αύριο'], uses: 'avrio',
      fr: '**Demain**… juste de l’eau !',
      parts: [['Αύριο… μόνο νερό!', 'Μόνο νερό, αύριο!']],
      traps: [
        { contains: ' τοτε ', message: 'τότε = alors. Ici, « demain » : **αύριο**.' }
      ] }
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
