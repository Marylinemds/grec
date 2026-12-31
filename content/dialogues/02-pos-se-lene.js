/* Dialogue 2. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-2',
  type: 'dialogue',
  keep: ['me-lene', 'nai', 'ochi', 'edo', 'fili'],
  number: 2,
  title: 'Πώς σε λένε;',
  titleFr: 'Comment tu t’appelles ?',
  characters: {
    G: { el: 'Γιώργος', fr: 'le serveur' },
    K: { el: 'Κλερ', fr: 'une Française' }
  },
  lines: [
    { id: 'nom-1', speaker: 'G',
      parts: [['Καλημέρα!'],
              ['Πώς σε λένε;', 'Πώς λέγεσαι;']],
      fr: 'Bonjour ! Comment tu t’appelles ?',
      lit: 'Bonne-journée ! Comment t’appellent-ils ?' },
    { id: 'nom-2', speaker: 'K',
      parts: [['Με λένε Κλερ. Εσένα;', 'Με λένε Κλερ. Κι εσένα;', 'Με λένε Κλερ. Και εσένα;', 'Λέγομαι Κλερ. Εσύ;', 'Λέγομαι Κλερ. Κι εσύ;', 'Λέγομαι Κλερ. Και εσύ;']],
      fr: 'Je m’appelle Claire. Et toi ?',
      lit: 'M’appellent Claire. Toi ?',
      traps: [
        { contains: ' λενε η κλερ ', message: 'Après « με λένε », le prénom n’a pas d’article : **Με λένε Κλερ**.' }
      ] },
    { id: 'nom-3', speaker: 'G',
      parts: [['Με λένε Γιώργο.', 'Λέγομαι Γιώργος.'],
              ['Χαίρω πολύ!', 'Χάρηκα!', 'Χάρηκα πολύ!']],
      fr: 'Je m’appelle Giorgos. Enchanté !',
      lit: 'M’appellent Giorgos. (Je me) réjouis beaucoup !',
      traps: [
        { contains: ' λενε γιωργοσ ', message: 'Après « με λένε », Γιώργος est complément et perd son -ς : **Με λένε Γιώργο**.' },
        { contains: ' λεγομαι γιωργο ', message: 'Avec « λέγομαι », Γιώργος garde son -ς : **Λέγομαι Γιώργος**.' }
      ] },
    { id: 'nom-4', speaker: 'K',
      parts: [['Κι εγώ!', 'Και εγώ!'],
              ['Είσαι από εδώ;']],
      fr: 'Moi aussi ! Tu es d’ici ?',
      lit: 'Et moi ! Es de ici ?' },
    { id: 'nom-5', speaker: 'G',
      parts: [['Ναι, είμαι από το νησί.'],
              ['Εσύ, είσαι τουρίστρια;', 'Κι εσύ, είσαι τουρίστρια;', 'Και εσύ, είσαι τουρίστρια;']],
      fr: 'Oui, je suis de l’île. Et toi, tu es touriste ?',
      traps: [
        { contains: ' απο νησι ', message: 'Il faut l’article : από **το** νησί.' },
        { contains: ' τουριστασ ', message: 'Pour une femme : **τουρίστρια**. Τουρίστας se dit d’un homme.' }
      ] },
    { id: 'nom-6', speaker: 'K',
      parts: [['Όχι, δεν είμαι τουρίστρια.'],
              ['Είμαι φίλη!', 'Είμαι μια φίλη!', 'Είμαι μία φίλη!']],
      fr: 'Non, je ne suis pas touriste. Je suis une amie !',
      traps: [
        { notContains: 'δεν', message: 'La négation du verbe se dit **δεν** : **δεν** είμαι.' },
        { contains: ' φιλοσ ', message: 'Claire parle d’elle-même : **φίλη**, au féminin.' }
      ] }
  ],
  transforms: [
    { id: 'nom-t1', from: 'nom-3', swap: ['Γιώργο', 'Κλερ'], uses: 'nom-2',
      fr: 'Je m’appelle **Claire**. Enchantée !',
      parts: [['Με λένε Κλερ.', 'Λέγομαι Κλερ.'],
              ['Χαίρω πολύ!', 'Χάρηκα!', 'Χάρηκα πολύ!']] },
    { id: 'nom-t2', from: 'nom-4', swap: ['Είσαι', 'Είμαι'], uses: 'nom-5',
      fr: 'Moi aussi ! **Je suis** d’ici.',
      parts: [['Κι εγώ!', 'Και εγώ!'],
              ['Είμαι από εδώ.']],
      traps: [
        { contains: ' εισαι ', message: 'είσαι = tu es. Ici, « je suis » : **είμαι**.' }
      ] },
    { id: 'nom-t3', from: 'nom-5', swap: ['τουρίστρια', 'φίλη'], uses: 'nom-6',
      fr: 'Oui, je suis de l’île. Et toi, tu es **une amie** ?',
      parts: [['Ναι, είμαι από το νησί.'],
              ['Εσύ, είσαι', 'Κι εσύ, είσαι', 'Και εσύ, είσαι'],
              ['φίλη;', 'μια φίλη;', 'μία φίλη;']] },
    { id: 'nom-t4', from: 'nom-1', swap: ['σε', 'με'], uses: 'nom-2',
      fr: 'Bonjour ! Comment je **m’**appelle ?',
      parts: [['Καλημέρα!'],
              ['Πώς με λένε;', 'Πώς λέγομαι;']],
      traps: [
        { contains: ' σε λενε ', message: 'σε = te. Ici, « me » : Πώς **με** λένε;' }
      ] }
  ],
  notes: [
    '**Πώς σε λένε;** mot à mot « comment t’appellent-(ils) ? ». **με** = me, **σε** = te, comme en français. On entend aussi **Πώς λέγεσαι;**',
    '**Με λένε Γιώργο** : Γιώργος est complément, donc il perd son -ς, comme **καφές → καφέ** au premier dialogue.',
    '**είμαι** = je suis, **είσαι** = tu es, **είναι** = il / elle est. Pas besoin de dire « je » ou « tu » : la fin du verbe suffit. **εγώ** (→ *égocentrique*) et **εσύ** servent à insister.',
    '**δεν** + verbe = ne… pas. Un seul mot, toujours avant le verbe.',
    '**Χαίρω πολύ** = enchanté(e), mot à mot « je me réjouis beaucoup ». Même famille que **χαρά**, la joie.',
    '**ναι** = oui, **όχι** = non. Attention : **ναι** ressemble à « non » !',
    '**φίλος** (ami) → **φίλη** (amie). Même famille que *philosophie*, *cinéphile*.',
    'Au café, Giorgos disait **πάρετε** (vous). Maintenant il tutoie : en Grèce, on passe vite au « tu ».'
  ]
});
