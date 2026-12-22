/*
  Clavier grec à l'écran (disposition grecque standard).
  - ⇧ : majuscule pour une lettre ; deux appuis : verrouillage.
  - ΄ puis une voyelle : ά έ ή ί ό ύ ώ. ⇧ + ΄ (¨) puis ι ou υ : ϊ ϋ.
  - Les lettres s'insèrent à l'emplacement du curseur.
  - Aucune touche n'est jamais mise en avant : seuls ⇧ et ΄ montrent leur propre état.

  apply() est une fonction pure (testée) ; attach() relie le clavier à un champ.
*/
(function (root) {
  'use strict';

  var ACUTE = { 'α': 'ά', 'ε': 'έ', 'η': 'ή', 'ι': 'ί', 'ο': 'ό', 'υ': 'ύ', 'ω': 'ώ',
                'Α': 'Ά', 'Ε': 'Έ', 'Η': 'Ή', 'Ι': 'Ί', 'Ο': 'Ό', 'Υ': 'Ύ', 'Ω': 'Ώ' };
  var DIAER = { 'ι': 'ϊ', 'υ': 'ϋ', 'Ι': 'Ϊ', 'Υ': 'Ϋ' };

  var ROWS = [
    [';', 'ς', 'ε', 'ρ', 'τ', 'υ', 'θ', 'ι', 'ο', 'π'],
    ['α', 'σ', 'δ', 'φ', 'γ', 'η', 'ξ', 'κ', 'λ', 'ACCENT'],
    ['SHIFT', 'ζ', 'χ', 'ψ', 'ω', 'β', 'ν', 'μ', 'BACK'],
    [',', '.', 'SPACE', '!']
  ];

  function isLetter(ch) { return /[α-ωά-ώϊϋΐΰς]/.test(ch); }

  function upper(ch) { return ch === 'ς' ? 'Σ' : ch.toUpperCase(); }

  /*
    state : { value, start, end, shift: 'off' | 'once' | 'lock', dead: null | 'acute' | 'diaeresis' }
    key   : un caractère, ou 'SHIFT', 'ACCENT', 'BACK', 'SPACE'
  */
  function apply(state, key) {
    var s = { value: state.value, start: state.start, end: state.end, shift: state.shift || 'off', dead: state.dead || null };

    if (key === 'SHIFT') {
      s.shift = s.shift === 'off' ? 'once' : s.shift === 'once' ? 'lock' : 'off';
      return s;
    }
    if (key === 'ACCENT') {
      var wanted = s.shift !== 'off' ? 'diaeresis' : 'acute';
      if (s.shift === 'once') s.shift = 'off';
      s.dead = s.dead === wanted ? null : wanted;
      return s;
    }
    if (key === 'BACK') {
      if (s.dead) { s.dead = null; return s; }
      if (s.start !== s.end) return insert(s, '');
      if (s.start === 0) return s;
      s.value = s.value.slice(0, s.start - 1) + s.value.slice(s.end);
      s.start = s.end = s.start - 1;
      return s;
    }

    var ch = key === 'SPACE' ? ' ' : key;
    if (isLetter(ch) && s.shift !== 'off') ch = upper(ch);
    if (s.dead === 'acute' && ACUTE[ch]) ch = ACUTE[ch];
    else if (s.dead === 'diaeresis' && DIAER[ch]) ch = DIAER[ch];
    s.dead = null;
    if (s.shift === 'once') s.shift = 'off';
    return insert(s, ch);
  }

  function insert(s, text) {
    s.value = s.value.slice(0, s.start) + text + s.value.slice(s.end);
    s.start = s.end = s.start + text.length;
    return s;
  }

  // Relie un clavier à un champ <input> ou <textarea>. Renvoie l'élément du clavier.
  function attach(field) {
    var mode = { shift: 'off', dead: null };
    var ours = false;
    var keys = [];
    var kb = document.createElement('div');
    kb.className = 'kbd';
    kb.setAttribute('aria-label', 'Clavier grec');

    // Le téléphone n'ouvre pas son propre clavier ; un clavier physique reste utilisable.
    field.setAttribute('inputmode', 'none');

    function label(k) {
      if (k === 'SHIFT') return '⇧';
      if (k === 'ACCENT') return mode.shift !== 'off' ? '¨' : '΄';
      if (k === 'BACK') return '⌫';
      if (k === 'SPACE') return 'espace';
      return isLetter(k) && mode.shift !== 'off' ? upper(k) : k;
    }

    function refresh() {
      keys.forEach(function (b) {
        var k = b.dataset.key;
        b.textContent = label(k);
        if (k === 'SHIFT') {
          b.classList.toggle('on', mode.shift !== 'off');
          b.classList.toggle('lock', mode.shift === 'lock');
          b.setAttribute('aria-pressed', mode.shift !== 'off');
        }
        if (k === 'ACCENT') {
          b.classList.toggle('on', !!mode.dead);
          b.setAttribute('aria-pressed', !!mode.dead);
        }
      });
    }

    function press(k) {
      if (field.disabled || field.readOnly) return;
      var start = field.selectionStart, end = field.selectionEnd;
      if (start === null || start === undefined) { start = end = field.value.length; }
      var r = apply({ value: field.value, start: start, end: end, shift: mode.shift, dead: mode.dead }, k);
      mode.shift = r.shift;
      mode.dead = r.dead;
      if (r.value !== field.value) {
        ours = true;
        field.value = r.value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        ours = false;
      }
      field.focus({ preventScroll: true });
      try { field.setSelectionRange(r.start, r.end); } catch (e) { /* champ non sélectionnable */ }
      refresh();
    }

    // Saisie au clavier physique : on oublie un accent ou un ⇧ en attente.
    field.addEventListener('input', function () {
      if (ours) return;
      mode.dead = null;
      if (mode.shift === 'once') mode.shift = 'off';
      refresh();
    });

    ROWS.forEach(function (row) {
      var r = document.createElement('div');
      r.className = 'kbd-row';
      row.forEach(function (k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.dataset.key = k;
        b.className = 'key' + (k.length > 1 ? ' key-' + k.toLowerCase() : '');
        if (k === 'SHIFT') b.setAttribute('aria-label', 'Majuscule');
        if (k === 'ACCENT') b.setAttribute('aria-label', 'Accent');
        if (k === 'BACK') b.setAttribute('aria-label', 'Effacer');
        // Garder le curseur dans le champ.
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () { press(k); });
        keys.push(b);
        r.appendChild(b);
      });
      kb.appendChild(r);
    });
    refresh();
    return kb;
  }

  var api = { apply: apply, attach: attach, ROWS: ROWS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Keyboard = api;
})(this);
