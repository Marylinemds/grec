"""
Génère les fichiers audio des leçons (normal + lent) avec la voix JOY.

    tools\\voice\\venv\\Scripts\\python tools\\make-audio.py

Ne crée que ce qui manque, supprime ce qui ne sert plus, et réécrit content/audio.js.
Installation sur un nouvel ordinateur : voir README.md, « Adding a lesson ».
"""
import hashlib, json, re, subprocess, sys, unicodedata, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOICE = ROOT / 'tools' / 'voice'
AUDIO = ROOT / 'audio'
MODEL = 'el_GR-joy-medium.onnx'
URL = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/el/el_GR/joy/medium/'
SHA = {
    MODEL: '31b1d51dc72dd43a5429b67798e27599f8cdcfce8a80265bc6f50d932bf144bc',
    MODEL + '.json': '451a8885a0ea72e4432fffe22e65a75bbd2e65f6757273d1a5a9ed8a3419852e',
}
RECIPE = 'joy-5'                          # à changer si la voix ou les réglages changent
SPEEDS = {'n': 1.1, 'l': 1.7}             # normal, lent (plus grand = plus lent)

# JOY a appris sur de longues phrases : un mot ou une phrase courte dits seuls sont peu clairs.
# On lui fait donc dire « Le mot suivant est, … » (ou « La phrase suivante est, … ») et on ne garde
# que la fin, coupée grâce aux durées qu'elle calcule.
CARRIER_WORD = 'Η επόμενη λέξη είναι, '
CARRIER_LINE = 'Η επόμενη φράση είναι, '
TAKES = 24
# Prononciation imposée : quand la leçon l'annonce ([LAmba], [KÈndro]), ou quand JOY exagère
# (Τόκιο sonnait « totso »). Changer une ligne ici régénère seulement ce mot.
FORCED = {'λάμπα': '[[lˈamba]]', 'κέντρο': '[[cˈendro]]', 'Τόκιο': '[[tˈokio]]'}
sys.stdout.reconfigure(encoding='utf-8')


def model():
    VOICE.mkdir(parents=True, exist_ok=True)
    for name, sha in SHA.items():
        p = VOICE / name
        if not p.exists():
            print('Téléchargement de', name)
            p.write_bytes(urllib.request.urlopen(URL + name).read())
        if hashlib.sha256(p.read_bytes()).hexdigest() != sha:
            sys.exit(f'{p} ne correspond pas au fichier attendu : supprimez-le et relancez.')
    # Copie de la voix qui donne aussi la durée de chaque son.
    timed = VOICE / 'joy-timed.onnx'
    if not timed.exists():
        import onnx
        from piper_tts.patch_voice_with_alignment import add_alignment_output
        m = onnx.load(str(VOICE / MODEL))
        add_alignment_output(m)
        onnx.save(m, str(timed))
        (VOICE / 'joy-timed.onnx.json').write_bytes((VOICE / (MODEL + '.json')).read_bytes())
    return timed


LATIN = dict(zip('αβγδεζηθικλμνξοπρσςτυφχψω',
                 'a v g d e z i th i k l m n x o p r s s t y f ch ps o'.split()))


def base(text):
    """Nom lisible + empreinte du texte exact : un texte modifié donne un nouveau fichier."""
    plain = ''.join(c for c in unicodedata.normalize('NFD', text.lower()) if not unicodedata.combining(c))
    slug = '-'.join(''.join(LATIN.get(c, ' ') for c in plain).split())[:32].strip('-')
    return slug + '-' + hashlib.sha256((RECIPE + '|' + text + FORCED.get(text, '')).encode()).hexdigest()[:8]


def voicing(a, rate):
    """Durée (ms) de la voix entendue avant l'ouverture : longue pour un vrai « b », presque nulle pour un « p »."""
    import numpy as np
    n, h = int(.02 * rate), int(.005 * rate)
    f = np.fft.rfftfreq(n, 1 / rate)
    spec = np.array([np.abs(np.fft.rfft(a[i:i + n] * np.hanning(n))) ** 2 for i in range(0, len(a) - n, h)])
    low, high = spec[:, (f >= 80) & (f <= 320)].sum(1), spec[:, (f >= 400) & (f <= 3500)].sum(1)
    opening = int(np.argmax(high > high.max() * 10 ** -1.5))
    k = opening
    while k > 0 and low[k - 1] > low.max() * 10 ** -2.5:
        k -= 1
    return (opening - k) * 5


def synth(voice, text, scale):
    """μπ, ντ, γκ en début de mot : après une pause, JOY les dit presque p, t, k. On les fait donc dire
    juste après une voyelle, et on garde, sur plusieurs prises, celle où b, d, g s'entendent le mieux."""
    if hard(text):
        takes = [take(voice, text, scale) for _ in range(TAKES)]
        return max(takes, key=lambda x: min(voicing(*x), 110))
    return take(voice, text, scale)


def hard(text):
    return ' ' not in text and text[:2] in ('μπ', 'ντ', 'γκ')


def take(voice, text, scale):
    import numpy as np
    from piper_tts import SynthesisConfig
    cfg = SynthesisConfig(length_scale=scale, noise_scale=0.4, noise_w_scale=0.0)
    rate = voice.config.sample_rate
    parts = []
    carrier = CARRIER_LINE if ' ' in text else CARRIER_WORD
    for sentence in re.split(r'(?<=[.;!])\s+', text):
        said = FORCED.get(sentence, sentence) + ('' if sentence[-1] in '.;!' else '.')
        chunk, = voice.synthesize((carrier.replace(',', '') if hard(text) else carrier) + said, cfg, include_alignments=True)
        sounds = [(x.phoneme, x.num_samples) for x in chunk.phoneme_alignments]
        if hard(text):
            space = [i for i, (p, _) in enumerate(sounds) if p == ' '][carrier.count(' ') - 1]
            first = next(i for i in range(space, len(sounds)) if sounds[i][0] in 'bdɡ')
            start, before, fade = sum(n for _, n in sounds[:first]), 0, int(.012 * rate)
        else:
            comma = next(i for i, (p, _) in enumerate(sounds) if p == ',')
            start, fade = sum(n for _, n in sounds[:comma + 2]), int(.008 * rate)
            before = min(int(.06 * rate), sum(n for _, n in sounds[comma:comma + 2]) // 2)
        piece = chunk.audio_float_array[start - before:].copy()
        piece[:fade] *= np.linspace(0, 1, fade)
        if parts:
            parts.append(np.zeros(int(.2 * rate)))
        parts.append(piece / np.abs(piece).max())
    a = np.concatenate(parts)
    peak = np.abs(a).max()
    on = np.where(np.abs(a) > 0.01 * peak)[0]
    a = a[max(0, on[0] - int(.04 * rate)):on[-1] + int(.1 * rate)] / peak * .85
    # Court silence au début : la sortie audio du téléphone a le temps de se réveiller.
    a = np.concatenate([np.zeros(int(.15 * rate)), a, np.zeros(int(.1 * rate))])
    return a, rate


def mp3(a, rate):
    import lameenc
    e = lameenc.Encoder()
    e.set_bit_rate(64); e.set_in_sample_rate(rate); e.set_channels(1); e.set_quality(2); e.silence()
    return bytes(e.encode((a * 32767).astype('<i2').tobytes()) + e.flush())


def main():
    texts = json.loads(subprocess.run(['node', str(ROOT / 'tools' / 'audio-list.js')],
                                      capture_output=True, check=True).stdout.decode('utf-8'))
    AUDIO.mkdir(exist_ok=True)
    names = {t: base(t) for t in texts}
    todo = [(t, s) for t in texts for s in SPEEDS if not (AUDIO / f'{names[t]}-{s}.mp3').exists()]
    if todo:
        from piper_tts import PiperVoice
        voice = PiperVoice.load(str(model()))
        for t, s in todo:
            a, rate = synth(voice, t, SPEEDS[s])
            (AUDIO / f'{names[t]}-{s}.mp3').write_bytes(mp3(a, rate))
            print(f'{t}  [{s}]  {len(a) / rate:.2f} s  voix {voicing(a, rate)} ms  /{"".join(sum(voice.phonemize(FORCED.get(t, t)), []))}/')
    keep = {f'{n}-{s}.mp3' for n in names.values() for s in SPEEDS}
    old = [p for p in AUDIO.glob('*.mp3') if p.name not in keep]
    for p in old:
        p.unlink()
    lines = ',\n'.join(f'  {json.dumps(t, ensure_ascii=False)}: {json.dumps(names[t])}' for t in texts)
    (ROOT / 'content' / 'audio.js').write_text(
        '/* Fichier généré par tools/make-audio.py : ne pas modifier à la main.\n'
        '   Texte exact → audio/<nom>-n.mp3 (normal) et audio/<nom>-l.mp3 (lent). */\n'
        'GREC.audio = {\n' + lines + '\n};\n', encoding='utf-8', newline='\n')
    print(f'\n{len(texts)} textes, {len(todo)} fichiers créés, {len(old)} supprimés.')


main()
