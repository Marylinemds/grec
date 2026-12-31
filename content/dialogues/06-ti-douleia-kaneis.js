/* Dialogue 6. Format expliqué en haut de 01-kafeneio.js. */
GREC.addLesson({
  id: 'dlg-6',
  type: 'dialogue',
  keep: ['douleia', 'scholeio', 'proi', 'vrady', 'pote'],
  number: 6,
  title: 'Τι δουλειά κάνεις;',
  titleFr: 'Tu fais quoi comme travail ?',
  characters: {
    G: { el: 'Γιώργος', fr: 'le serveur' },
    K: { el: 'Κλερ', fr: 'une Française' }
  },
  lines: [
    { id: 'dou-1', speaker: 'G',
      parts: [['Τι δουλειά κάνεις, Κλερ;', 'Κλερ, τι δουλειά κάνεις;']],
      fr: 'Qu’est-ce que tu fais comme travail, Claire ?',
      lit: 'Quel travail fais, Claire ?' },
    { id: 'dou-2', speaker: 'K',
      parts: [['Είμαι δασκάλα.'],
              ['Δουλεύω', 'Εργάζομαι'],
              ['σε ένα σχολείο.', 'σ’ ένα σχολείο.', 'σε σχολείο.']],
      fr: 'Je suis institutrice. Je travaille dans une école.',
      traps: [
        { contains: ' μια δασκαλα ', message: 'Pas d’article devant un métier : Είμαι **δασκάλα**.' },
        { contains: ' δασκαλοσ ', message: 'Pour une femme : **δασκάλα**.' }
      ] },
    { id: 'dou-3', speaker: 'G',
      parts: [['Εγώ το πρωί είμαι', 'Το πρωί εγώ είμαι'],
              ['σερβιτόρος.', 'γκαρσόνι.']],
      fr: 'Moi, le matin, je suis serveur.',
      traps: [
        { notContains: 'εγω', message: 'Le français insiste : « **Moi**, … » : **Εγώ** το πρωί…' },
        { contains: ' ενασ σερβιτοροσ ', message: 'Pas d’article devant un métier : είμαι **σερβιτόρος**.' }
      ] },
    { id: 'dou-4', speaker: 'K',
      parts: [['Και το βράδυ;'],
              ['Τι κάνεις;']],
      fr: 'Et le soir ? Qu’est-ce que tu fais ?' },
    { id: 'dou-5', speaker: 'G',
      parts: [['Το βράδυ είμαι μουσικός.', 'Είμαι μουσικός το βράδυ.'],
              ['Παίζω μπουζούκι!']],
      fr: 'Le soir, je suis musicien. Je joue du bouzouki !',
      traps: [
        { contains: ' μουσικη ', message: 'μουσική = la musique. « musicien » : **μουσικός**.' },
        { contains: ' παιζω το μπουζουκι ', message: '« jouer d’un instrument » se dit sans article : Παίζω **μπουζούκι**.' }
      ] },
    { id: 'dou-6', speaker: 'K',
      parts: [['Και πότε κοιμάσαι;']],
      fr: 'Et quand est-ce que tu dors ?',
      traps: [
        { notContains: 'και', message: 'Le français dit « **Et** quand… » : n’oubliez pas **Και**.' },
        { contains: ' που κοιμασαι ', message: 'πού = où. Ici, « quand » : **πότε**.' }
      ] }
  ],
  transforms: [
    { id: 'dou-t1', from: 'dou-1', swap: ['Κλερ', 'Γιώργο'], uses: 'nom-3',
      fr: 'Qu’est-ce que tu fais comme travail, **Giorgos** ?',
      parts: [['Τι δουλειά κάνεις, Γιώργο;', 'Γιώργο, τι δουλειά κάνεις;']],
      traps: [
        { contains: ' γιωργοσ ', message: 'Quand on appelle quelqu’un, Γιώργος perd son -ς : **Γιώργο**!' }
      ] },
    { id: 'dou-t2', from: 'dou-3', swap: ['πρωί', 'βράδυ'], uses: 'dou-4',
      fr: 'Moi, **le soir**, je suis serveur.',
      parts: [['Εγώ το βράδυ είμαι', 'Το βράδυ εγώ είμαι'],
              ['σερβιτόρος.', 'γκαρσόνι.']] },
    { id: 'dou-t3', from: 'dou-6', swap: ['πότε', 'πού'], uses: 'pou-1',
      fr: 'Et **où** est-ce que tu dors ?',
      parts: [['Και πού κοιμάσαι;']],
      traps: [
        { contains: ' ποτε ', message: 'πότε = quand. Ici, « où » : **πού**.' }
      ] },
    { id: 'dou-t4', from: 'dou-2', swap: ['δασκάλα', 'γιατρός'], uses: 'oik-5',
      fr: 'Je suis **médecin**. Je travaille dans une école.',
      parts: [['Είμαι γιατρός.'],
              ['Δουλεύω', 'Εργάζομαι'],
              ['σε ένα σχολείο.', 'σ’ ένα σχολείο.', 'σε σχολείο.']] }
  ],
  notes: [
    '**Τι δουλειά κάνεις;** = quel travail fais-tu ? **κάνω** = faire ; c’est le verbe de **Πόσο κάνει;** (« ça fait combien ? »).',
    'Pas d’article devant un métier, comme en français : **είμαι δασκάλα**.',
    '**δάσκαλος** / **δασκάλα** = maître / maîtresse d’école → *didactique*.',
    '**σχολείο** = école, le même mot, venu du grec ancien.',
    '**το πρωί** = le matin, **το βράδυ** = le soir. L’article suffit, comme en français.',
    '**μουσικός** = musicien, **μουσική** = musique. **παίζω** = jouer, pour les jeux et les instruments.',
    'Les questions : **πού** (où), **πότε** (quand), **πώς** (comment), **τι** (quoi), **πόσο** (combien). **τότε** (alors) répond à **πότε**.',
    '**κοιμάσαι** = tu dors → *cimetière*, « l’endroit où l’on dort ».'
  ]
});
