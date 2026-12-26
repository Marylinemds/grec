/*
  Collection « Mes mots » : les mots appris dans les dialogues, par leçon.
  Les mots des leçons d'alphabet y sont ajoutés tout seuls (js/words.js).

  Un mot :  { id, el, fr, article, forms, base, note, quick }
    el     : ce que montre la carte ;  fr : la question des cartes rapides, sans ambiguïté ;
    forms  : autres formes du mot dans les dialogues, variantes comprises. Une forme de plusieurs mots
             (« με λένε ») passe avant les mots séparés ;
    base   : true si « el » est la forme de base (dictionnaire), vue seulement sous une autre forme ;
    seen, ask : avec « base », la forme vraiment apprise et sa question : la carte rapide demande celle-là ;
    quick  : false pour les petits mots impossibles à deviner seuls (pas de carte rapide).
    also   : autres réponses justes quand on écrit le mot seul (« με » dit la même chose autrement) ;
  { id, forms } sans « el » : nouvelles formes d'un mot d'une leçon d'alphabet.

  node tests/run.js vérifie que chaque mot des dialogues est ici.
*/
GREC.names = ['Κλερ', 'Γιώργο', 'Γιώργος', 'Ελένη'];   // prénoms : pas dans la collection
GREC.words = {
  'dlg-1': [
    { id: 'kalimera', el: 'καλημέρα', fr: 'bonjour' },
    { id: 'ti', el: 'τι', fr: 'que ; quoi ; quel' },
    { id: 'tha', el: 'θα', fr: 'marque du futur', quick: false, note: '**θα** + verbe = « aller + verbe ».' },
    { id: 'parete', el: 'θα πάρετε', fr: 'vous allez prendre', forms: ['πάρετε'] },
    { id: 'ena', also: ['μία', 'μια'], el: 'ένα', fr: 'un ; une', forms: ['έναν', 'μία', 'μια'], note: '**έναν** au masculin (complément), **μία** au féminin, **ένα** au neutre.' },
    { id: 'ellinikos', el: 'ελληνικός', fr: 'grec (adjectif)', forms: ['ελληνικό'], base: true, seen: 'ελληνικό', ask: 'grec (« un café… »)' },
    { id: 'parakalo', el: 'παρακαλώ', fr: 's’il vous plaît' },
    { id: 'poso', el: 'πόσο', fr: 'combien' },
    { id: 'kanei', el: 'κάνει', fr: 'il fait', forms: ['κάνεις', 'κάνουν', 'κάνουμε'] },
    { id: 'dyo', also: ['δυο'], el: 'δύο', fr: 'deux', forms: ['δυο'] },
    { id: 'evro', el: 'ευρώ', article: 'το', fr: 'euro' },
    { id: 'o', el: 'ο, η, το', fr: 'le, la', forms: ['ο', 'η', 'το', 'τον', 'την', 'τη', 'τα', 'τις'], base: true, quick: false, note: 'Masculin **ο**, féminin **η**, neutre **το**. L’article change avec le rôle du mot : **τον**, **την**, **τα**, **τις**.' },
    { id: 'nero', el: 'νερό', article: 'το', fr: 'eau' },
    { id: 'dorean', el: 'δωρεάν', fr: 'gratuit' },
    { id: 'tote', el: 'τότε', fr: 'alors' },
    { id: 'mono', el: 'μόνο', fr: 'seulement' },
    { id: 'entaxei', el: 'εντάξει', fr: 'd’accord' },
    { id: 'kerasma', el: 'κέρασμα', article: 'το', fr: 'offert par la maison' },
    { id: 'poly', el: 'πολύ', fr: 'très ; beaucoup' },
    { id: 'glyko', el: 'γλυκό', article: 'το', fr: 'dessert ; sucré' },
    { id: 'kafes', forms: ['καφέ'] }
  ],
  'dlg-2': [
    { id: 'pos', el: 'πώς', fr: 'comment' },
    { id: 'me-lene', also: ['λέγομαι'], el: 'με λένε', fr: 'je m’appelle', forms: ['λέγομαι'] },
    { id: 'se-lene', also: ['Πώς λέγεσαι;'], el: 'Πώς σε λένε;', fr: 'Comment tu t’appelles ?', forms: ['σε λένε', 'λέγεσαι'] },
    { id: 'esy', el: 'εσύ', fr: 'toi', forms: ['εσένα'] },
    { id: 'chairo', also: ['χάρηκα'], el: 'χαίρω πολύ', fr: 'enchanté(e)', forms: ['χάρηκα'] },
    { id: 'ego', el: 'εγώ', fr: 'moi' },
    { id: 'apo', el: 'από', fr: 'de ; depuis' },
    { id: 'edo', el: 'εδώ', fr: 'ici' },
    { id: 'nai', el: 'ναι', fr: 'oui' },
    { id: 'touristria', el: 'τουρίστρια', article: 'η', fr: 'touriste (une femme)' },
    { id: 'ochi', el: 'όχι', fr: 'non' },
    { id: 'den', el: 'δεν', fr: 'ne… pas' },
    { id: 'fili', el: 'φίλη', article: 'η', fr: 'amie' },
    { id: 'kai', forms: ['κι'] },
    { id: 'einai', forms: ['είμαι', 'είσαι', 'είστε'] }
  ],
  'dlg-3': [
    { id: 'pou', el: 'πού', fr: 'où' },
    { id: 'gallia', el: 'Γαλλία', article: 'η', fr: 'France' },
    { id: 'meno', el: 'μένω', fr: 'j’habite ; je reste', forms: ['μένει'] },
    { id: 'se', el: 'σε', fr: 'à ; dans', forms: ['στο', 'στη', 'στην', 'στις'], base: true, quick: false, note: '**σε** se colle à l’article : **στο**, **στη(ν)**, **στις**.' },
    { id: 'parisi', el: 'Παρίσι', article: 'το', fr: 'Paris' },
    { id: 'megalos', el: 'μεγάλος', fr: 'grand', forms: ['μεγάλο'], base: true, seen: 'μεγάλο', ask: 'grand (« Paris est… »)' },
    { id: 'aresei', also: ['σ’ αρέσει'], el: 'σου αρέσει', fr: 'ça te plaît', forms: ['σ αρέσει'] },
    { id: 'alla', el: 'αλλά', fr: 'mais' },
    { id: 'echei', el: 'έχει', fr: 'il a ; il y a (le mot de « j’ai »)' },
    { id: 'ilios', forms: ['ήλιο'] }
  ],
  'dlg-4': [
    { id: 'kalispera', el: 'καλησπέρα', fr: 'bonsoir' },
    { id: 'milao', also: ['μιλώ'], el: 'μιλάω', fr: 'je parle', forms: ['μιλάς', 'μιλώ'] },
    { id: 'ellinika', el: 'ελληνικά', article: 'τα', fr: 'le grec (la langue)' },
    { id: 'ligo', el: 'λίγο', fr: 'un peu' },
    { id: 'mathaino', el: 'μαθαίνω', fr: 'j’apprends' },
    { id: 'me', el: 'με', fr: 'avec' },
    { id: 'bravo', el: 'μπράβο', fr: 'bravo' },
    { id: 'poies', el: 'ποιες', fr: 'quelles', note: 'Au féminin pluriel. Au masculin singulier : **ποιος**.' },
    { id: 'gallika', el: 'γαλλικά', article: 'τα', fr: 'le français (la langue)' },
    { id: 'ispanika', el: 'ισπανικά', article: 'τα', fr: 'l’espagnol (la langue)' },
    { id: 'anglika', el: 'αγγλικά', article: 'τα', fr: 'l’anglais (la langue)' },
    { id: 'pio', el: 'πιο', fr: 'plus (plus lentement, plus grand…)' },
    { id: 'arga', el: 'αργά', fr: 'lentement' },
    { id: 'katalavaino', el: 'καταλαβαίνω', fr: 'je comprends' },
    { id: 'glossa', forms: ['γλώσσες'] }
  ],
  'dlg-5': [
    { id: 'echo', el: 'έχω', fr: 'j’ai', forms: ['έχεις', 'έχετε'] },
    { id: 'aderfia', also: ['αδέλφια'], el: 'αδέρφια', article: 'τα', fr: 'frères et sœurs', forms: ['αδέλφια'] },
    { id: 'aderfos', also: ['αδελφό'], el: 'αδερφός', article: 'ο', fr: 'frère', forms: ['αδερφό', 'αδελφό'], base: true, seen: 'αδερφό', ask: 'frère (« j’ai un… »)' },
    { id: 'aderfi', also: ['αδελφή'], el: 'αδερφή', article: 'η', fr: 'sœur', forms: ['αδελφή'] },
    { id: 'paidi', el: 'παιδί', article: 'το', fr: 'enfant', forms: ['παιδιά'], base: true, seen: 'παιδιά', ask: 'enfants' },
    { id: 'gios', el: 'γιος', article: 'ο', fr: 'fils' },
    { id: 'mou', el: 'μου', fr: 'mon ; ma', note: 'Se place après le nom : ο γιος **μου**.' },
    { id: 'alitheia', el: 'αλήθεια', article: 'η', fr: 'vérité ; « c’est vrai ? »' },
    { id: 'kori', el: 'κόρη', article: 'η', fr: 'fille (de quelqu’un)' },
    { id: 'sas', el: 'σας', fr: 'votre', note: 'Se place après le nom : η κόρη **σας**. Aussi « vous » : καλησπέρα **σας**.' },
    { id: 'athina', el: 'Αθήνα', article: 'η', fr: 'Athènes' },
    { id: 'giatros', el: 'γιατρός', article: 'ο / η', fr: 'médecin' },
    { id: 'oraios', el: 'ωραίος', fr: 'beau', forms: ['ωραία'], base: true, seen: 'ωραία', ask: 'belle' },
    { id: 'oikogeneia', el: 'οικογένεια', article: 'η', fr: 'famille' }
  ],
  'dlg-6': [
    { id: 'douleia', el: 'δουλειά', article: 'η', fr: 'travail' },
    { id: 'daskala', el: 'δασκάλα', article: 'η', fr: 'institutrice' },
    { id: 'doulevo', el: 'δουλεύω', fr: 'je travaille' },
    { id: 'scholeio', el: 'σχολείο', article: 'το', fr: 'école' },
    { id: 'proi', el: 'πρωί', article: 'το', fr: 'matin' },
    { id: 'servitoros', el: 'σερβιτόρος', article: 'ο', fr: 'serveur (pas le mot venu du français)' },
    { id: 'vrady', el: 'βράδυ', article: 'το', fr: 'soir' },
    { id: 'mousikos', el: 'μουσικός', article: 'ο', fr: 'musicien' },
    { id: 'paizo', el: 'παίζω', fr: 'je joue' },
    { id: 'pote', el: 'πότε', fr: 'quand ?' },
    { id: 'koimasai', el: 'κοιμάσαι', fr: 'tu dors' }
  ],
  'dlg-7': [
    { id: 'trapezi', el: 'τραπέζι', article: 'το', fr: 'table' },
    { id: 'konta', el: 'κοντά', fr: 'près' },
    { id: 'vevaios', el: 'βεβαίως', fr: 'bien sûr' },
    { id: 'fate', el: 'θα φάτε', fr: 'vous allez manger', forms: ['φάτε'] },
    { id: 'choriatiki', el: 'χωριάτικη', fr: 'du village (la salade grecque)' },
    { id: 'salata', forms: [] },
    { id: 'psari', el: 'ψάρι', article: 'το', fr: 'poisson' },
    { id: 'pieite', el: 'θα πιείτε', fr: 'vous allez boire', forms: ['πιείτε'] },
    { id: 'krasi', el: 'κρασί', article: 'το', fr: 'vin' },
    { id: 'or', el: 'ή', fr: 'ou (l’un ou l’autre)' },
    { id: 'logariasmos', el: 'λογαριασμός', article: 'ο', fr: 'addition (au restaurant)', forms: ['λογαριασμό'], base: true, seen: 'λογαριασμό', ask: 'addition (« l’…, s’il vous plaît ! »)' }
  ],
  'dlg-8': [
    { id: 'oriste', el: 'ορίστε', fr: 'je vous écoute ; voici' },
    { id: 'thelo', el: 'θέλω', fr: 'je veux', forms: ['θέλετε'] },
    { id: 'kilo', el: 'κιλό', article: 'το', fr: 'kilo' },
    { id: 'kalos', el: 'καλός', fr: 'bon', forms: ['καλές'], base: true, seen: 'καλές', ask: 'bonnes' },
    { id: 'elia', el: 'ελιά', article: 'η', fr: 'olive', forms: ['ελιές'], base: true, seen: 'ελιές', ask: 'olives' },
    { id: 'misos', el: 'μισός', fr: 'demi', forms: ['μισό', 'μισή'], base: true, seen: 'μισό', ask: 'demi (« un demi-kilo »)' },
    { id: 'ola', el: 'όλα', fr: 'tout (toutes les choses)' },
    { id: 'mazi', el: 'μαζί', fr: 'ensemble' },
    { id: 'pente', el: 'πέντε', fr: 'cinq' },
    { id: 'doro', el: 'δώρο', article: 'το', fr: 'cadeau' },
    { id: 'ellada', el: 'Ελλάδα', article: 'η', fr: 'Grèce' },
    { id: 'lemoni', forms: [] },
    { id: 'ntomata', forms: ['ντομάτες', 'τομάτες'] }
  ],
  'dlg-9': [
    { id: 'treis', el: 'τρεις', fr: 'trois', note: '**τρία** au neutre.' },
    { id: 'magazi', el: 'μαγαζί', article: 'το', fr: 'magasin' },
    { id: 'anoichtos', also: ['ανοικτό'], el: 'ανοιχτός', fr: 'ouvert', forms: ['ανοιχτό', 'ανοικτό'], base: true, seen: 'ανοιχτό', ask: 'ouvert (« le magasin est… »)' },
    { id: 'tora', el: 'τώρα', fr: 'maintenant' },
    { id: 'kleistos', el: 'κλειστός', fr: 'fermé', forms: ['κλειστό'], base: true, seen: 'κλειστό', ask: 'fermé (« le magasin est… »)' },
    { id: 'anoigei', el: 'ανοίγει', fr: 'il ouvre' },
    { id: 'exi', el: 'έξι', fr: 'six' },
    { id: 'mechri', el: 'μέχρι', fr: 'jusqu’à' },
    { id: 'tipota', also: ['τίποτε'], el: 'τίποτα', fr: 'rien', forms: ['τίποτε'] },
    { id: 'gia', el: 'για', fr: 'pour' },
    { id: 'ypnos', el: 'ύπνος', article: 'ο', fr: 'sommeil', forms: ['ύπνο'], base: true, seen: 'ύπνο', ask: 'sommeil (« pour le… »)' }
  ],
  'dlg-10': [
    { id: 'syngnomi', also: ['συγνώμη'], el: 'συγγνώμη', fr: 'pardon', forms: ['συγνώμη'] },
    { id: 'paralia', el: 'παραλία', article: 'η', fr: 'plage' },
    { id: 'pigaine', el: 'πήγαινε', fr: 'va !' },
    { id: 'eftheia', el: 'ευθεία', fr: 'tout droit' },
    { id: 'dexia', el: 'δεξιά', fr: 'à droite' },
    { id: 'makria', el: 'μακριά', fr: 'loin' },
    { id: 'lepto', el: 'λεπτό', article: 'το', fr: 'minute', forms: ['λεπτά'], base: true, seen: 'λεπτά', ask: 'minutes' },
    { id: 'podi', el: 'πόδι', article: 'το', fr: 'pied ; jambe', forms: ['πόδια'], base: true, seen: 'πόδια', ask: 'pieds' },
    { id: 'yparchei', el: 'υπάρχει', fr: 'il existe ; il y a' },
    { id: 'ekei', el: 'εκεί', fr: 'là-bas' },
    { id: 'aristera', el: 'αριστερά', fr: 'à gauche' },
    { id: 'diki-mou', also: ['δικιά μου'], el: 'δική μου', fr: 'à moi ; la mienne', forms: ['δικιά μου'] }
  ],
  'dlg-11': [
    { id: 'eisitirio', el: 'εισιτήριο', article: 'το', fr: 'billet' },
    { id: 'kriti', el: 'Κρήτη', article: 'η', fr: 'Crète' },
    { id: 'epistrofi', el: 'επιστροφή', article: 'η', fr: 'retour' },
    { id: 'fevgei', el: 'φεύγει', fr: 'il part' },
    { id: 'ploio', el: 'πλοίο', article: 'το', fr: 'bateau', note: 'Aussi **καράβι**, plus courant dans la vie de tous les jours.' },
    { id: 'okto', also: ['οχτώ'], el: 'οκτώ', fr: 'huit', forms: ['οχτώ'] },
    { id: 'ftanei', also: ['φθάνει'], el: 'φτάνει', fr: 'il arrive', forms: ['φθάνει'] },
    { id: 'an', el: 'αν', fr: 'si (à condition que)' },
    { id: 'aeras', el: 'αέρας', article: 'ο', fr: 'vent ; air', forms: ['αέρα'], base: true, seen: 'αέρα', ask: 'vent (« s’il y a du… »)' }
  ]
};
