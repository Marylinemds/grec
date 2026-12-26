GREC.addLesson({
  id: 'alpha-6',
  type: 'alphabet',
  number: 6,
  title: 'Les consonnes en duo',
  intro: [
    'Le grec n’a pas de lettre pour b, d, g. Il les écrit avec deux lettres : **μπ** = b · **ντ** = d · **γκ** = g, en début de mot.',
    'Au milieu d’un mot, on entend souvent mb, nd, ng : λάμπα = [LAmba], κέντρο = [KÈndro]. Cela varie selon les gens : suivez l’audio.',
    'Rappel : en MAJUSCULES, pas d’accent. ΚΑΦΕΣ = καφές.'
  ],
  letters: [
    { upper: 'ΜΠ', lower: 'μπ', sound: 'b / mb', note: '**b** en début de mot ; souvent « mb » au milieu.', example: 'μπύρα' },
    { upper: 'ΝΤ', lower: 'ντ', sound: 'd / nd', note: '**d** en début de mot ; souvent « nd » au milieu.', example: 'ντομάτα' },
    { upper: 'ΓΚ', lower: 'γκ', sound: 'g / ng', note: '**g** dur en début de mot, comme dans « gare » ; souvent « ng » au milieu.', example: 'γκαρσόνι' }
  ],
  handwriting: 'Les duos s’écrivent comme deux lettres ordinaires. Vérifiez le μ (queue qui descend) et le γ (qui descend aussi).',
  words: [
    { id: 'byra', sound: 'BIra', tip: 'Le son « b » s’écrit avec deux lettres : **μπ**. Le « i » s’écrit **υ**.',
      el: 'μπύρα', article: 'η', fr: 'bière', keep: true, alts: ['μπίρα'],
      note: 'On voit aussi l’orthographe μπίρα ; les deux sont acceptées.' },
    { id: 'bouzouki', sound: 'bouZOUki', tip: 'Le son « b » s’écrit **μπ**, et « ou » s’écrit **ου**, les deux fois.',
      el: 'μπουζούκι', article: 'το', fr: 'bouzouki', keep: true,
      note: 'L’instrument du rebetiko.' },
    { id: 'ntomata', sound: 'doMAta', tip: 'Le son « d » s’écrit avec deux lettres : **ντ**. Le « o » s’écrit **ο**.',
      el: 'ντομάτα', article: 'η', fr: 'tomate', keep: true, alts: ['τομάτα'],
      note: 'De l’espagnol *tomate*. L’ancienne orthographe τομάτα est acceptée.' },
    { id: 'garsoni', sound: 'garSOni', tip: 'Le son « g » s’écrit avec deux lettres : **γκ**. Le « o » s’écrit **ο**, et « i » **ι**.',
      el: 'γκαρσόνι', article: 'το', fr: 'serveur', prompt: 'serveur (le mot venu du français)', keep: true,
      note: 'Du français *garçon*. Un peu vieilli : on dit aussi σερβιτόρος.' },
    { id: 'antio', sound: 'anDIo', tip: 'Le son « d » s’écrit avec deux lettres : **ντ**. Le « o » s’écrit **ο**.',
      el: 'αντίο', fr: 'au revoir', prompt: 'au revoir (le mot venu de l’italien)', keep: true,
      note: 'De l’italien *addio*.' },
    { id: 'balkoni', el: 'μπαλκόνι', article: 'το', fr: 'balcon' },
    { id: 'lampa', el: 'λάμπα', article: 'η', fr: 'lampe',
      note: '[LAmba].' },
    { id: 'ntous', el: 'ντους', article: 'το', fr: 'douche',
      note: 'Du français *douche*.' },
    { id: 'kentro', el: 'κέντρο', article: 'το', fr: 'centre',
      note: '[KÈndro].' },
    { id: 'gri', el: 'γκρι', fr: 'gris',
      note: 'Du français *gris*.' }
  ]
});
