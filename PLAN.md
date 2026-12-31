# Personal Modern Greek app · Plan v1 (for approval)

Nothing is coded yet. This document has three parts: **1. Plan**, **2. Screens**, **3. All Greek content**, then **4. Things I'm unsure of** and **5. Questions for you**.

---

## 1. Plan

### Tech
- Plain HTML + CSS + JavaScript. No framework, no build step, no server, no account.
- **Content separate from code**: one data file per lesson in `content/` (e.g. `content/alphabet/03.js`, `content/dialogues/01-kafeneio.js`), each containing only data (Greek, French, notes, items to review). Adding a lesson = adding one file + one line in `content/index.js`. Files are `.js` rather than `.json` so the app also works by simply opening `index.html` (browsers block JSON loading from `file://`).
- **Saving**: everything in the browser's `localStorage` on the device. Export = download a `.json` file; Import = choose that file.
- **Audio (since December 2026)**: saved recordings in the JOY voice, see README. The original v1 choice was: the device's built-in speech synthesis (Web Speech API), with a Greek voice (`el-GR`). At launch the app checks for one. If there is none, a clear banner explains it and shows how to install one (Android / iPhone / Windows steps), and audio buttons say « Pas de voix grecque sur cet appareil ». Speed setting (default slightly slow).
- **Typing Greek**: uses your device's Greek keyboard (setup instructions on first launch). No on-screen keyboard of my own.
- **Font**: GFS Didot (a classic Greek typeface from the Greek Font Society, free licence) for the big Greek letters, bundled with the app so it works offline. A simple system font for the French interface.
- **Tests**: the review schedule, the 80% rule, answer checking and the "green" rule are pure functions in `js/srs.js` / `js/compare.js`, with automated tests (`tests/`) run with Node, plus a `tests/test.html` page as a fallback.

### Order of learning
1. Alphabet lessons 1 → 6, as many per day as wanted (quick test between them).
2. Final reading test (can be taken any time after lesson 6; can be retaken).
3. Dialogue 1 « Στο καφενείο ».
4. After that, sessions are review only (+ « Je transforme une phrase » while some are left), until you add lessons.

### A session, step by step
1. **Test à froid** – every item due today (oldest first), no hints. For each item: French (+ audio for single words) → you produce the Greek **from memory**:
   - *typed* (default): checked automatically (see rules below), or
   - *spoken* (« Je réponds à voix haute »): you say it, then play the audio and the Greek appears; you judge yourself: « Juste » / « Raté ».
2. **Quick test** (no daily limit on lessons) – before each new lesson: all the items of the last lesson plus weaker older ones, 10 at most, from memory, in random order.
   - ≥ 80% on the first try → the next lesson opens at once.
   - < 80% → mistakes are corrected, then the test can be retaken immediately.
   - Skipped when today's reviews already contained the whole last lesson with ≥ 80%.
   - It never changes the review schedule, Progrès or the « 7 days apart » rule.
   - From the 3rd lesson of the day, one discreet line shows how many reviews are planned tomorrow.
3. **New lesson** (if allowed) – alphabet lesson or dialogue (detailed in Screens).
4. **Missed items** from step 1 come back once more at the end, until produced correctly (does not change the schedule).
5. **Je transforme une phrase** (after the first dialogue) – up to 3 a day. French variant of a known line with one word changed; the Greek is shown and you write only the changed word, from memory. Prepared and checked answers, usual correction rounds. Offered once the lesson is done and the new word was last written right without a hint. Right first time → done; otherwise it returns another day. Never part of the reviews, the 80% rule or Progrès.

### Review schedule
- Intervals: **1, 3, 7, 21, 60 days**, then every 60 days.
- Saying and writing are two separate challenges, each with its own schedule, never both on the same day for one item.
- New item learned today → due tomorrow (this is the Assimil "translate back the next day").
- Correct in the cold test → next interval.
- Missed → back to the start: due **tomorrow**, then 3, 7… again.
- A correct answer with a missing accent counts as correct.
- An item answered today is never due again the same day. Overdue items are simply tested; the next interval counts from the day you actually answered.
- A "day" = your local calendar day.

### Checking typed answers
Compared after ignoring capitals, punctuation (`;` `,` `.` `!` `…`) and extra spaces.
- Exact → **Juste**.
- Only accents missing / misplaced → **Juste, petite faute d'accent**, the accents are shown highlighted.
- `σ` typed at the end of a word instead of `ς` → also a small mistake, accepted.
- Anything else → **Raté**, with your answer and the correct one shown side by side, differences highlighted.
- **Valid alternatives** are listed in each lesson file (see section 3b). An answer matching one counts as **Juste, variante acceptée**, and the reference answer is shown too, so you learn the reference. There is no override button. If you find another valid answer, tell me and I'll add it to the lesson file.

### Progress page (« Ce que je sais produire »)
- Headline: « Je sais produire seul(e) : N mots · M phrases » = items whose last cold recall was correct.
- Milestone « Je sais lire le grec » once the final test is passed.
- 4 « Je sais… » items, each linked to specific items. **An item turns green when every linked item has two correct cold recalls at least 7 days apart, with no miss after them.** A miss turns it back to grey until two new successes 7+ days apart. Each shows e.g. « 3 / 4 phrases acquises ».
- All levels labelled « A1 (début) — estimation personnelle, pas un résultat officiel ».
- Still no points, streaks or badges. « Mes mots » shows only real counts: words unlocked, words mastered, right answers.

---

## 2. Screens

All mobile first: one column, large touch targets, cream background, deep blue ink, Greek in large GFS Didot.

1. **Aujourd'hui** (home)
   - Date, « 7 éléments à revoir aujourd'hui », what the new lesson would be (« Ensuite : Alphabet 3 — Les lettres des maths »).
   - Big button « Commencer la séance ».
   - Voice banner if no Greek voice.
   - Links: Progrès · Leçons · Réglages.
2. **Test à froid**
   - One card at a time: French prompt (+ ▶ audio for words), input field (or « à voix haute »), « Vérifier ».
   - Result shown under the card, then « Suivant ». Counter « 3 / 7 », with no score shown during the test.
3. **Bilan du test**: « 6 / 7 justes (86 %) → nouvelle leçon » or « 5 / 8 (62 %) → aujourd'hui, on révise ». Short, calm wording, no judgement.
4. **Leçon alphabet** (3 steps, progress dots):
   1. *Lettres*: one card per letter: huge capital + lowercase, ▶ example word, sound explained in French (with Spanish comparison when useful), handwriting tip.
   2. *Lire*: each word in big Greek, no French. You read it aloud → ▶ to check → « Juste » / « Raté » (self-judged) → then the meaning and the French connection appear.
   3. (Removed: writing on paper, redundant with typing the same words.)
   4. *Mots à garder*: the 5 kept words, produced once from French + audio by typing (repeat until correct). They enter the review schedule.
5. **Dialogue** (5 steps):
   1. *Écouter*: whole dialogue, Greek only, ▶ all / ▶ per line.
   2. *Comprendre*: Greek and French side by side (Greek left, French right; stacked on narrow screens), literal translation in grey where useful, numbered notes under it.
   3. *Répéter*: line by line: ▶, repeat aloud (shadowing), self-judge.
   4. *Cinq mots*: only 5 words are learned: shown one by one, then typed, with hints.
   5. *Compléter*: French + the Greek line with one learned word missing; type that word, repeat until correct. No choices.
   6. The 5 words and the 6 lines with gaps enter the schedule. Translating whole lines is only an optional challenge on the lesson page.
6. **Je transforme une phrase**: French sentence with the changed word in bold, Greek field, usual correction.
7. **Test final « Je sais lire le grec »**:
   - Part 1 *Lire*: 8 unseen words; read aloud, ▶, self-judge.
   - Part 2 *Dictée*: 8 words already learned in the alphabet lessons, audio only (repeatable, slow option); type them.
   - Pass: at least 7/8 in each part. Retake allowed any time. Needs a Greek voice (clear message otherwise).
8. **Progrès** (as described above).
   **Mots**: number of unlocked words, cards by lesson, search, page per word (audio, right answers, dates). **Cartes rapides**: French → say it aloud → tap to see the Greek → swipe right (right) or left (wrong).
9. **Leçons**: list of all lessons; completed ones can be re-read (reading doesn't affect the schedule). Below, **Textes**: tap the words you recognise, then see the ones you missed.
10. **Réglages**: Greek voice choice + speed + test button; Greek keyboard help; Exporter / Importer; Réinitialiser (with confirmation).

---

## 3. All Greek content

Pronunciation hints in [brackets] use French spelling, CAPITALS = stressed syllable. They appear only in lessons 1–2; after that, audio only. Kept words (enter the review schedule) are marked ★.

### Shared intro note (lesson 1)
> Le grec moderne a exactement **les 5 voyelles de l'espagnol** : a, è, i, o, ou. Pas de « u » français, pas de « eu », pas de nasales.
> Chaque mot de plusieurs syllabes porte **un accent écrit** (´) sur la syllabe forte, comme le tilde espagnol, mais toujours écrit. En MAJUSCULES, on ne l'écrit pas.

### Alphabet 1 — Les lettres amies
Letters: **Α α** a · **Ε ε** è · **Ι ι** i · **Ο ο** o · **Κ κ** k · **Μ μ** m · **Ν ν** n (⚠ la minuscule ressemble à un v : c'est un n !) · **Τ τ** t

| Greek | Hint | French | Note |
|---|---|---|---|
| ★ άτομο | [Atomo] | atome ; personne | grec ancien ἄτομος « qu'on ne peut couper » → *atome* |
| ★ μοκέτα | [moKÈta] | moquette | emprunté au français |
| κανό | [kaNO] | canoë | |
| ★ νότα | [NOta] | note de musique | |
| Τόκιο | [TOkio] | Tokyo | |
| ★ μετά | [méTA] | après | → le préfixe *méta-* |
| ★ κάτι | [KAti] | quelque chose | |
| κόμμα | [KOma] | virgule ; parti politique | lettre double = prononcée simple |

Handwriting tip: ν se termine en pointe en bas (υ, qu'on verra, est arrondi).

### Alphabet 2 — Les faux amis
Letters that look Latin but lie:
**Β β** v (jamais b !) · **Η η** i · **Ρ ρ** r roulé simple, comme le r espagnol de « pero » · **Υ υ** i · **Χ χ** comme la jota espagnole de « jamón » (plus doux devant è et i) · **Ω ω** o (même son que ο)

> Note : le son « i » s'écrit de plusieurs façons (ι, η, υ, et bientôt ει, οι). Le son « o » de deux façons (ο, ω). La prononciation est simple ; c'est l'orthographe qui garde la mémoire du grec ancien.

| Greek | Hint | French | Note |
|---|---|---|---|
| ★ ώρα | [Ora] | heure | ὥρα → latin *hora* → *heure*, *horoscope* |
| ★ νύχτα | [NIkhta] | nuit | ancien νύξ → *nyctalope* |
| ★ ταβέρνα | [taVÈrna] | taverne | |
| ★ μηχανή | [mikhaNI] | machine ; moteur ; moto | ancien μηχανή → *machine* |
| ★ χάος | [KHAos] | chaos | |
| χρώμα | [KHROma] | couleur | → *chromatique* |
| ηχώ | [iKHO] | écho | Ηχώ, la nymphe condamnée à répéter les derniers mots des autres |
| μέτρο | [MÈtro] | mètre | |
| Ρώμη | [ROmi] | Rome | |
| κρέμα | [KRÈma] | crème | |

Handwriting tip: η a une longue jambe droite qui descend sous la ligne ; ρ se trace en commençant par le bas ; ω est un w tout rond.

### Alphabet 3 — Les lettres des maths, et le sigma final
Letters: **Λ λ** l · **Π π** p · **Σ σ ς** s (ς seulement en fin de mot) · **Δ δ** comme le d espagnol de « nada » (ou le *th* anglais de « this ») · **Φ φ** f

> Note : σ devant β, γ, δ, μ, ρ se prononce plutôt « z » (κόσμος = [KOzmos]).

| Greek | French | Note |
|---|---|---|
| ★ καφές | café | sigma final ς |
| ★ φίλος | ami | → *philo-* (philosophie = amour de la sagesse) |
| ★ νησί | île | ancien νῆσος → *Polynésie* (« beaucoup d'îles ») |
| ★ σπίτι | maison | |
| ★ ήλιος | soleil | → *hélium*, *héliotrope* |
| βιβλίο | livre | → *bibliothèque* |
| πόλη | ville | → *métropole*, *politique* |
| δελφίνι | dauphin | |
| σαλάτα | salade | |
| λεμόνι | citron | |

Handwriting tip: σ au début et au milieu, ς à la fin, toujours. δ se trace d'un seul geste, en commençant par le haut.

### Alphabet 4 — Les sons qui n'existent pas en français
Letters: **Γ γ** devant a, o, ou ou une consonne : le g espagnol de « lago », « agua » ; devant è et i : le y de « yo » · **Θ θ** le *z* espagnol (d'Espagne) de « zapato », le *th* anglais de « think » · **Ξ ξ** ks · **Ψ ψ** ps · **Ζ ζ** z

| Greek | French | Note |
|---|---|---|
| ★ θάλασσα | mer | → *thalassothérapie* |
| ★ ψωμί | pain | |
| ★ γάλα | lait | → *galaxie*, la « Voie lactée » |
| ★ ζάχαρη | sucre | même lointaine origine que *sucre* |
| ★ ξένος | étranger ; invité | → *xénophobe* |
| θέατρο | théâtre | |
| ψυχή | âme | → *psychologie* ; Ψυχή, aimée d'Éros |
| ταξί | taxi | |
| ζωή | vie | même famille que *zoologie* |
| γη | terre | → *géographie* ; γ devant i = « y » |
| γλώσσα | langue | → *glossaire* |

Handwriting tip: γ, ζ, ξ, ψ descendent sous la ligne. θ = un ovale barré au milieu.

### Alphabet 5 — Les voyelles en duo
**ου** = ou · **αι** = è · **ει** = i · **οι** = i
Bonus, very frequent: **αυ** / **ευ** = av / èv devant une voyelle ou une consonne sonore, af / èf devant θ, κ, ξ, π, σ, τ, φ, χ, ψ.

| Greek | French | Note |
|---|---|---|
| ★ μουσική | musique | de Μούσα, les Muses |
| ★ και | et | un seul son : [kè] |
| ★ είναι | est, sont | ει et αι dans le même mot : [Inè] |
| ★ ευχαριστώ | merci | [èfkharisTO] → *eucharistie* (action de grâce) |
| ★ αύριο | demain | [Avrio] |
| ουρανός | ciel | Ουρανός, le Ciel, père des Titans → *Uranus* |
| καιρός | temps (météo) ; moment | |
| οικονομία | économie | ancien οἰκονομία, « gestion de la maison » |
| Αιγαίο | (mer) Égée | |
| πειρατής | pirate | |
| Ευρώπη | Europe | Ευρώπη, la princesse enlevée par Zeus changé en taureau |
| αυτοκίνητο | voiture | « qui bouge tout seul » → *automobile* |

### Alphabet 6 — Les consonnes en duo
**μπ** = b · **ντ** = d · **γκ** = g, en début de mot. Au milieu d'un mot, on entend souvent mb / nd / ng : suivez l'audio.
Review: accents, capitals without accents (ΚΑΦΕΣ = καφές).

| Greek | French | Note |
|---|---|---|
| ★ μπύρα | bière | |
| ★ μπουζούκι | bouzouki | l'instrument du rebetiko |
| ★ ντομάτα | tomate | de l'espagnol *tomate* |
| ★ γκαρσόνι | serveur | du français *garçon* (un peu vieilli : on dit aussi σερβιτόρος) |
| ★ αντίο | au revoir | de l'italien *addio* |
| μπαλκόνι | balcon | |
| λάμπα | lampe | [LAmba] |
| ντους | douche | du français |
| κέντρο | centre | [KÈndro] |
| γκρι | gris | du français |

### Final test (reading: words never seen in lessons; dictation: learned words)
Part 1, read aloud: παραλία (plage) · κουζίνα (cuisine) · μπουκάλι (bouteille) · ξενοδοχείο (hôtel) · θησαυρός (trésor) · ψαράς (pêcheur) · ντολμάδες (feuilles de vigne farcies) · γκαράζ (garage)

Part 2, dictation: νύχτα · μηχανή · ψωμί · θάλασσα · ξένος · αύριο · ευχαριστώ · μπουζούκι

Dictation rule (decided): **strict**. The word must be spelled exactly right: φαγιτό for φαγητό is **Raté**. Only a missing or misplaced accent stays a small mistake, as everywhere else in the app.

### Dialogue 1 — Στο καφενείο (Au café du village)
Characters: **ο Γιώργος** (le serveur) and **η Κλερ** (une touriste française).

| # | Greek | French (natural) | Literal |
|---|---|---|---|
| 1 | **Γιώργος:** Καλημέρα! Τι θα πάρετε; | Bonjour ! Qu'est-ce que vous prenez ? | Bonne-journée ! Quoi allez-vous prendre ? |
| 2 | **Κλερ:** Έναν ελληνικό καφέ, παρακαλώ. Πόσο κάνει; | Un café grec, s'il vous plaît. C'est combien ? | … Combien fait-il ? |
| 3 | **Γιώργος:** Δύο ευρώ. Και το νερό είναι δωρεάν. | Deux euros. Et l'eau est gratuite. | |
| 4 | **Κλερ:** Τότε… μόνο νερό! | Alors… juste de l'eau ! | Alors… seulement eau ! |
| 5 | **Γιώργος:** *(il rit)* Εντάξει, εντάξει! Ο καφές είναι κέρασμα. | D'accord, d'accord ! Le café est offert. | … Le café est (un) cadeau-de-la-maison. |
| 6 | **Κλερ:** Ευχαριστώ πολύ! Τότε… και ένα γλυκό; | Merci beaucoup ! Alors… et un dessert ? | |

Notes (French, as shown in the app):
1. **Καλημέρα** = καλή (bonne) + μέρα (journée). Le matin et jusqu'en début d'après-midi ; ensuite **καλησπέρα**. Καλός a la même famille que *calligraphie* (« belle écriture »).
2. **;** est le point d'interrogation grec. **θα** + verbe = futur, comme « aller + verbe ». **-ετε** = forme polie, comme le vouvoiement.
3. **παρακαλώ** = s'il vous plaît, mais aussi « je vous en prie » et « allô ».
4. **Έναν ελληνικό καφέ** : le café grec, préparé dans un petit μπρίκι et servi avec un verre d'eau. On choisit le sucre : **σκέτο** (sans), **μέτριο** (moyen), **γλυκό** (sucré). Le -ν de **έναν** et la chute du -ς de **καφές** marquent le complément (accusatif) ; on y reviendra.
5. **Πόσο κάνει;** mot à mot « combien fait-(il) ? », exactement comme « ça fait combien ? ».
6. **δωρεάν** = gratuit, de **δώρο** (cadeau), comme *Théodore* (« don de Dieu »).
7. **μόνο** = seulement → *mono-*, *monologue*.
8. **Εντάξει** = d'accord, mot à mot « en ordre » ; τάξη (ordre) → *taxinomie*. Le mot le plus utile de Grèce.
9. **κέρασμα** = ce que la maison offre. En Grèce, on vous offre souvent un dessert ou un petit verre à la fin du repas.
10. **Ευχαριστώ** : ευ se prononce [èf] devant χ, et le χ est une jota espagnole : [èfkharisTO].
11. **γλυκό** = sucré, et aussi « un dessert, une douceur » → *glucose*, *glycémie*.

Review items: the 6 lines, prompt = French natural translation, answer = the full Greek line, without the speaker's name.

### Progress « Je sais… » items
- **Je sais lire le grec** — milestone from the final test.
- **Je sais écrire de mémoire une trentaine de mots courants** → the 30 ★ words.
- **Je sais saluer, remercier et dire d'accord** → lines 1, 5, 6.
- **Je sais commander au café** → lines 2, 4, 6.
- **Je sais demander un prix et comprendre la réponse** → lines 2, 3.

All labelled « A1 (début) — estimation ».

---

## 3b. Valid alternative answers

Apply to all typed answers. Capitals, punctuation and spaces are already ignored. Missing accents are still a small mistake on top of a variant.

### General rule for the 30 words
- **Article optional** for nouns: « ο καφές » is accepted for « café ». The article is shown in the correction (ο / η / το), so you learn the gender.
- **Prompts are unambiguous**, so one answer is expected:
  - φίλος → « ami (un homme) »
  - ξένος → « étranger (un homme) »
  - γκαρσόνι → « serveur (le mot venu du français) »
  - άτομο → « atome ; personne »
  - μηχανή → « machine ; moteur »

### Word variants

| Reference | Also accepted | Why |
|---|---|---|
| μπύρα | μπίρα | both spellings are current; dictionaries differ |
| ντομάτα | τομάτα | older spelling, still correct |

No other word among the 30 has a common variant spelling.

### Dialogue lines

| # | Reference | Also accepted |
|---|---|---|
| 1 | Καλημέρα! Τι θα πάρετε; | Καλημέρα σας! Τι θα πάρετε; · Γεια σας! Τι θα πάρετε; |
| 2 | Έναν ελληνικό καφέ, παρακαλώ. Πόσο κάνει; | Πόσο κοστίζει; or Πόσο είναι; instead of Πόσο κάνει; · Παρακαλώ at the start instead of the end |
| 3 | Δύο ευρώ. Και το νερό είναι δωρεάν. | Δυο (without accent, a common spelling) · τζάμπα instead of δωρεάν (colloquial « gratos ») |
| 4 | Τότε… μόνο νερό! | Μόνο νερό, τότε! |
| 5 | Εντάξει, εντάξει! Ο καφές είναι κέρασμα. | Ο καφές είναι κερασμένος. · Ο καφές είναι δωρεάν. (correct, but loses the « offered by the house » nuance) |
| 6 | Ευχαριστώ πολύ! Τότε… και ένα γλυκό; | Ευχαριστώ πάρα πολύ! · επιδόρπιο instead of γλυκό (more formal « dessert ») |

Parts of a line combine freely: line 2 with both « Παρακαλώ » first and « Πόσο είναι; » is accepted.

### Not accepted (common traps), with a specific explanation shown
- **Ένα ελληνικό καφέ** (line 2): before a vowel, έναν keeps its -ν. Shown: « έναν garde son -ν devant une voyelle ».
- **Ο καφέ** / **έναν καφές**: wrong case. The note on the accusative is shown.
- **Dropping Και** (line 3) or **one Εντάξει only** (line 5): the French has « Et » and « D'accord, d'accord ». Marked Raté with the missing word highlighted.

## 4. Things I'm unsure of

I checked every word for spelling, accents and naturalness. These are the points I'd still have a native speaker glance at:

1. **κανό** for "canoë": I believe it's the usual form (το κανό). Not a kept word.
2. **γκαρσόνι**: correct and understood, but a bit old-fashioned; **σερβιτόρος** is more current. I kept it because it comes from the French *garçon*, and the note says so.
3. **"Ο καφές είναι κέρασμα"**: natural as far as I know. **"Κερνάει το σπίτι"** is also common but grammatically harder for line 5.
4. **Line 2, "Πόσο κάνει;"**: natural. Asking the price right after ordering is slightly unusual in real life, but it sets up the joke.
5. **Mid-word μπ/ντ/γκ** (mb/nd/ng): this varies by speaker and region. I give a simplified rule and say to follow the audio.
6. **αυ/ευ**: not on your list, but needed for ευχαριστώ. I added them as a short bonus in lesson 5.
7. **Device voices**: quality varies by device. Some voices may stress foreign words like **γκαράζ** or **Τόκιο** oddly.
8. **μπύρα / μπίρα**: both are widely used. I believe the Triantafyllidis dictionary prefers μπίρα, while μπύρα is more common on menus. I could make μπίρα the reference instead.
9. Not covered in v1 (→ LATER.md): diaeresis (ϊ), γγ, τσ/τζ, γι + vowel (γιαγιά).

---

## 5. Decisions (your answers)

1. **Phone**: hosted for free on GitHub Pages. It's a static site: the app still has no server and no account, and your progress stays on your phone. You'll need a free GitHub account; I'll guide you through publishing once it's built.
2. **Font**: GFS Didot downloaded once from Google Fonts and bundled with the app.
3. **Dictation**: strict spelling (accents still count as a small mistake).
4. **Override button**: replaced by the list of valid alternatives in section 3b.
