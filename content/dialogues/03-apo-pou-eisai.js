/* Dialogue 3. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-3',
  type: 'dialogue',
  keep: ['pou', 'gallia', 'parisi', 'alla', 'meno'],
  number: 3,
  title: 'Από πού είσαι;',
  titleFr: 'Tu es d’où ?',
  characters: {
    G: { el: 'Γιώργος', fr: 'le serveur' },
    K: { el: 'Κλερ', fr: 'une Française' }
  },
  lines: [
    { id: 'pou-1', speaker: 'G',
      parts: [['Από πού είσαι, Κλερ;', 'Κλερ, από πού είσαι;']],
      fr: 'Tu es d’où, Claire ?',
      lit: 'De où es, Claire ?' },
    { id: 'pou-2', speaker: 'K',
      parts: [['Είμαι από τη Γαλλία.', 'Είμαι από την Γαλλία.'],
              ['Μένω στο Παρίσι.']],
      fr: 'Je suis de France. J’habite à Paris.',
      lit: 'Suis de la France. Habite au Paris.',
      traps: [
        { contains: ' απο γαλλια ', message: 'Les pays prennent l’article : από **τη** Γαλλία.' },
        { contains: ' στη παρισι ', message: 'Παρίσι est neutre : **στο** Παρίσι.' },
        { contains: ' στην παρισι ', message: 'Παρίσι est neutre : **στο** Παρίσι.' },
        { contains: ' σε παρισι ', message: 'σε + το = **στο** : στο Παρίσι.' }
      ] },
    { id: 'pou-3', speaker: 'G',
      parts: [['Το Παρίσι είναι μεγάλο!'],
              ['Σου αρέσει;', 'Σ’ αρέσει;']],
      fr: 'Paris est grand ! Ça te plaît ?',
      lit: 'Le Paris est grand ! Te plaît ?',
      traps: [
        { contains: ' μεγαλοσ ', message: 'Παρίσι est neutre : **μεγάλο**, sans -ς.' },
        { notContains: 'το παρισι', message: 'Les villes prennent l’article : **Το** Παρίσι.' }
      ] },
    { id: 'pou-4', speaker: 'K',
      parts: [['Ναι, αλλά', 'Ναι, όμως'],
              ['δεν έχει θάλασσα.', 'δεν υπάρχει θάλασσα.']],
      fr: 'Oui, mais il n’y a pas la mer.',
      lit: 'Oui, mais pas a mer.',
      traps: [
        { contains: ' η θαλασσα ', message: 'Ici, le grec ne met pas d’article : δεν έχει **θάλασσα**.' },
        { contains: ' τη θαλασσα ', message: 'Ici, le grec ne met pas d’article : δεν έχει **θάλασσα**.' }
      ] },
    { id: 'pou-5', speaker: 'G',
      parts: [['Εδώ έχει θάλασσα, ήλιο… και καφέ!']],
      fr: 'Ici, il y a la mer, du soleil… et du café !',
      traps: [
        { contains: ' ηλιοσ ', message: 'Après « έχει », c’est le complément : **ήλιο**, sans -ς.' },
        { contains: ' καφεσ ', message: 'Après « έχει », c’est le complément : **καφέ**, sans -ς.' }
      ] },
    { id: 'pou-6', speaker: 'K',
      parts: [['Τότε, μένω εδώ!', 'Μένω εδώ, τότε!']],
      fr: 'Alors, je reste ici !' }
  ],
  transforms: [
    { id: 'pou-t1', from: 'pou-1', swap: ['Κλερ', 'Γιώργο'], uses: 'nom-3',
      fr: 'Tu es d’où, **Giorgos** ?',
      parts: [['Από πού είσαι, Γιώργο;', 'Γιώργο, από πού είσαι;']],
      traps: [
        { contains: ' γιωργοσ ', message: 'Quand on appelle quelqu’un, Γιώργος perd son -ς : **Γιώργο**!' }
      ] },
    { id: 'pou-t2', from: 'pou-2', swap: ['Παρίσι', 'νησί'], uses: 'nisi',
      fr: 'Je suis de France. J’habite sur **l’île**.',
      parts: [['Είμαι από τη Γαλλία.', 'Είμαι από την Γαλλία.'],
              ['Μένω στο νησί.']] },
    { id: 'pou-t3', from: 'pou-3', swap: ['Παρίσι', 'νησί'], uses: 'nisi',
      fr: '**L’île** est grande ! Ça te plaît ?',
      parts: [['Το νησί είναι μεγάλο!'],
              ['Σου αρέσει;', 'Σ’ αρέσει;']],
      traps: [
        { contains: ' μεγαλη ', message: '« île » est féminin en français, mais νησί est neutre : **μεγάλο**.' },
        { contains: ' η νησι ', message: 'νησί est neutre : **το** νησί.' }
      ] },
    { id: 'pou-t4', from: 'pou-4', swap: ['θάλασσα', 'ήλιο'], uses: 'pou-5',
      fr: 'Oui, mais il n’y a pas **de soleil**.',
      parts: [['Ναι, αλλά', 'Ναι, όμως'],
              ['δεν έχει ήλιο.', 'δεν υπάρχει ήλιος.']],
      traps: [
        { contains: ' εχει ηλιοσ ', message: 'Après « έχει », c’est le complément : **ήλιο**, sans -ς.' }
      ] }
  ],
  notes: [
    '**Από πού είσαι;** = d’où es-tu ? **από** = de, depuis ; **πού** = où.',
    'Les pays et les villes ont un article : **η Γαλλία**, **το Παρίσι**. **Κλερ, από πού είσαι;** — **από τη Γαλλία**.',
    '**στο** = σε + το (à + le), comme « au » en français. Au féminin : **στη** ou **στην**.',
    '**μένω** = habiter **et** rester. C’est la plaisanterie de la fin.',
    '**έχει** = il / elle a, et aussi « il y a », comme *hay* en espagnol.',
    '**Σου αρέσει;** fonctionne comme *¿te gusta?* en espagnol : « à toi plaît ».',
    '**μεγάλο** = grand → *mégalopole*, *mégaphone*.',
    '**ήλιος** devient **ήλιο** comme complément. **θάλασσα** ne change pas.'
  ]
});
