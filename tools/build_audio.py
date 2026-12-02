#!/usr/bin/env python3
"""LEGACY audio builder for the already-rendered 03_casino short.

New projects must use tools/elevenlabs/build_audio.mjs (ElevenLabs is the default
narration provider). This file is kept only so the existing committed audio remains
reproducible; it is not part of the upgraded production system.

Narration/character speech: Google's public Translate TTS endpoint (no API key).
Music + SFX: deterministic synthesis with numpy. Everything is mixed to a single
WAV so the Remotion composition only needs one <Audio> node.

Run:  python3 tools/build_audio.py
"""
import json, math, os, subprocess, sys, urllib.parse, urllib.request, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT / 'public' / 'casino'
TMP = ROOT / 'out' / 'tts'
PUB.mkdir(parents=True, exist_ok=True)
TMP.mkdir(parents=True, exist_ok=True)
SR = 48000
SPEED = 1.28  # Google TTS is slow; story formula wants ~3.3-3.8 words/s

# shot, speaker, text, silence after the line (seconds)
LINES = [
    ('hook',      'narr',  'A twelve-year-old cracked the unbreakable puzzle in the grandest casino in town without placing a single bet.', 0.42),
    ('arrive',    'narr',  'For thirty years, nobody solved it. The owner dared every genius in the city.', 0.34),
    ('challenge', 'owner', 'A children\'s riddle, boy? Solve it, and the grand prize is yours.', 0.24),
    ('challenge', 'kid',   'I don\'t gamble, sir. I watch.', 0.40),
    ('puzzle',    'narr',  'On a velvet tray: gold, key, mirror. The plaque asked: what does this house fear most?', 0.32),
    ('tries',     'narr',  'The big man took the gold. Nothing. The lady tried the key. Nothing. Then the owner did something he never noticed.', 0.34),
    ('notice',    'narr',  'Every time anyone got close, he straightened the mirror. One small turn.', 0.22),
    ('notice',    'kid',   'Not gold. Not a key. The one thing money can\'t buy.', 0.38),
    ('solve',     'narr',  'He raised the mirror. Chandelier light hit the brass dial and a word hidden in shadow burned bright: TRUTH.', 0.44),
    ('stunned',   'owner', 'That\'s... that\'s not possible.', 0.26),
    ('stunned',   'kid',   'No, sir. Just visible.', 0.44),
    ('twist',     'narr',  'Then the kid held up the prize, a gold key.', 0.20),
    ('twist',     'kid',   'You said nobody beats this house. You\'re right. They don\'t win here. They get hired. That crowd? Your staff.', 0.30),
    ('twist',     'kid',   'So I didn\'t come to beat the casino. I came to apply.', 0.30),
    ('twist',     'narr',  'He took the job. And changed the sign.', 0.42),
]
PITCH = {'narr': 1.0, 'owner': 0.86, 'kid': 1.13}


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def tts(line, path):
    q = urllib.parse.quote(line)
    url = f'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q={q}'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=40) as r:
        path.write_bytes(r.read())


def read_wav(path):
    with wave.open(str(path), 'rb') as w:
        assert w.getframerate() == SR and w.getnchannels() == 1
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0


def write_wav(path, a):
    a = np.clip(a, -1, 1)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((a * 32767).astype('<i2').tobytes())


def env(n, a=0.012, d=0.05, s=0.85, r=0.09):
    e = np.ones(n, dtype=np.float32)
    ai, di, ri = int(a * SR), int(d * SR), int(r * SR)
    e[:ai] = np.linspace(0, 1, min(ai, n))[:len(e[:ai])]
    if di:
        e[ai:ai + di] = np.linspace(1, s, min(di, n - ai))
    if ri:
        e[-ri:] = np.linspace(1, 0, min(ri, n))[-len(e[-ri:]):]
    return e


def tone(freq, dur, amp=1.0, harmonics=1, detune=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    y = np.zeros(n, dtype=np.float32)
    for h in range(1, harmonics + 1):
        y += (amp / h) * np.sin(2 * np.pi * (freq * h + detune * h) * t)
    return (y * env(n)).astype(np.float32)


def noise(dur, amp=1.0):
    n = int(dur * SR)
    return (np.random.default_rng(int(dur * SR)).normal(0, amp, n).astype(np.float32))


def lowpass(y, cutoff):
    # one-pole low pass, deterministic
    a = math.exp(-2 * math.pi * cutoff / SR)
    out = np.empty_like(y); prev = 0.0
    for i, v in enumerate(y):
        prev = a * prev + (1 - a) * v
        out[i] = prev
    return out


def place(buf, start, snd, gain=1.0):
    i = int(start * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(snd))
    buf[i:j] += snd[:j - i] * gain


# ---------------- speech ----------------
voice_parts, line_meta, words = [], [], []
cursor = 0.0
for idx, (shot, who, text, gap) in enumerate(LINES):
    mp3 = TMP / f'{idx:02d}.mp3'
    wavp = TMP / f'{idx:02d}.wav'
    tts(text, mp3)
    r = PITCH[who]
    speed = SPEED * (1 / r if abs(r - 1) > 1e-6 else 1)
    filt = f'atempo={speed:.4f}'
    if abs(r - 1) > 1e-6:
        filt = f'asetrate={SR}*{r:.4f},aresample={SR},atempo={speed:.4f}'
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(mp3), '-af', filt, '-ar', str(SR), '-ac', '1', str(wavp)])
    a = read_wav(wavp)
    start, end = cursor, cursor + len(a) / SR
    voice_parts.append((start, a))
    # word timings: distribute across the spoken duration by character weight
    toks = text.split()
    weights = np.array([len(t.strip('.,?!\':')) + 1.4 for t in toks], dtype=float)
    cum = np.concatenate([[0], np.cumsum(weights)]) / weights.sum()
    for k, tok in enumerate(toks):
        words.append({'w': tok, 's': round(start + cum[k] * (end - start), 3),
                      'e': round(start + cum[k + 1] * (end - start), 3)})
    line_meta.append({'shot': shot, 'who': who, 'text': text, 's': start, 'e': end})
    cursor = end + gap * 0.82
    print(f'{idx:02d} {shot:10s} {who:5s} {end-start:5.2f}s  @{start:5.2f}')

TOTAL = cursor + 0.35
voice = np.zeros(int(TOTAL * SR), dtype=np.float32)
for start, a in voice_parts:
    place(voice, start, a)

# ---------------- music: D-minor suspense bed ----------------
music = np.zeros_like(voice)
chords = [(146.83, [146.83, 174.61, 220.00]),   # Dm
          (116.54, [116.54, 146.83, 174.61]),   # Bb
          (174.61, [174.61, 220.00, 261.63]),   # F
          (130.81, [130.81, 164.81, 196.00])]   # C
bar = TOTAL / len(chords)
for ci, (root, notes) in enumerate(chords):
    t0 = ci * bar
    dur = min(bar + 0.3, TOTAL - t0)
    pad = np.zeros(int(dur * SR), dtype=np.float32)
    for f in notes:
        pad += tone(f, dur, 0.16, harmonics=3, detune=0.4) * 0.33
    pad = lowpass(pad, 1400)
    place(music, t0, pad, 0.55)
    # low drone
    place(music, t0, tone(root / 2, dur, 0.22, harmonics=2) * 0.5, 0.7)
    # pulse
    beats = np.arange(0, dur - 0.1, 0.5)
    for b in beats:
        place(music, t0 + b, tone(root, 0.20, 0.10, harmonics=2), 0.45)

# tension rise into the solve, release and warm resolve at the end
solve_s = next(m['s'] for m in line_meta if m['text'].startswith('He raised'))
rise_n = int(4.0 * SR); t = np.arange(rise_n) / SR
rise = np.sin(2 * np.pi * (110 + 90 * t / 4) * t) * (t / 4) ** 1.6 * 0.16
place(music, solve_s - 2.0, rise, 0.8)
end_s = line_meta[-1]['e']
for f, a in [(293.66, 0.20), (349.23, 0.16), (440.0, 0.14)]:
    place(music, end_s, tone(f, 1.6, a, harmonics=3), 0.7)

# ---------------- SFX ----------------
sfx = np.zeros_like(voice)
def at(shot, phrase):
    return next(m['s'] for m in line_meta if m['shot'] == shot and phrase in m['text'])

# door sweep + footsteps on arrival
a = at('arrive', 'For thirty')
place(sfx, a, lowpass(noise(0.7, 0.30), 900) * env(int(0.7 * SR)), 0.55)
for k in range(4):
    place(sfx, a + 0.25 + k * 0.38, lowpass(noise(0.09, 0.5), 320) * env(int(0.09 * SR)), 0.5)

# token chimes
a = at('puzzle', 'On a velvet')
for k, f in enumerate([880, 1174, 1568]):
    place(sfx, a + 0.20 + k * 0.24, tone(f, 0.55, 0.20, harmonics=2), 0.55)

# two failed attempts: heavy clunk + dull thud
a = at('tries', 'The big man')
for w in [w for w in words if w['w'].startswith('Nothing')]:
    place(sfx, w['s'] - 0.05, lowpass(noise(0.20, 0.55), 260) * env(int(0.20 * SR)), 0.75)
    place(sfx, w['s'], tone(98, 0.30, 0.22, harmonics=2), 0.6)
# owner's tell: a soft metallic tick
a = at('notice', 'Every time')
for k in range(3):
    place(sfx, a + 0.9 + k * 1.05, tone(2100, 0.07, 0.10, harmonics=2), 0.5)
a = at('notice', "Not gold")
place(sfx, a - 0.15, tone(1760, 0.11, 0.16, harmonics=2), 0.7)

# mirror shimmer, dial click, vault open, gasp
a = at('solve', 'He raised')
shimmer = np.zeros(int(1.1 * SR), dtype=np.float32)
for f in [1320, 1760, 2640, 3520]:
    shimmer += tone(f, 1.1, 0.07, harmonics=2)
place(sfx, a + 0.15, shimmer, 0.7)
place(sfx, a + 1.55, lowpass(noise(0.06, 0.4), 1100) * env(int(0.06 * SR)), 0.85)
place(sfx, a + 1.75, lowpass(noise(0.9, 0.45), 480) * env(int(0.9 * SR), 0.05, 0.25, 0.6, 0.4), 0.8)
place(sfx, a + 1.78, tone(65, 0.7, 0.30, harmonics=3), 0.9)
place(sfx, a + 2.25, lowpass(noise(0.7, 0.28), 1600) * env(int(0.7 * SR), 0.12, 0.2, 0.7, 0.3), 0.55)

# key chime + badge glints at the twist
a = at('twist', 'Then the kid')
for k, f in enumerate([1318, 1568, 2093]):
    place(sfx, a + 0.7 + k * 0.18, tone(f, 0.8, 0.16, harmonics=3), 0.7)
a = at('twist', "You said")
for k in range(4):
    place(sfx, a + 1.0 + k * 0.75, tone(2400 + k * 160, 0.14, 0.09, harmonics=2), 0.55)

# ---------------- mix ----------------
mix = voice * 1.0 + music * 0.30 + sfx * 0.55
raw = ROOT / 'out' / 'mix_raw.wav'
write_wav(raw, mix)
run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(raw),
     '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), '-ac', '1', str(PUB / 'mix.wav')])

# ---------------- timing contract ----------------
script = ' '.join(f'[{s}] {t}' if i == 0 or LINES[i - 1][0] != s else t
                  for i, (s, who, t, gap) in enumerate(LINES))
(ROOT / 'tools' / 'script.txt').write_text(script + '\n')
(ROOT / 'tools' / 'words.json').write_text(json.dumps(words, indent=0))
run([sys.executable, str(ROOT / 'src/engine/tools/timeline.py'),
     str(ROOT / 'tools/script.txt'), str(ROOT / 'tools/words.json'),
     str(PUB / 'mix.wav'), str(ROOT / 'src/videos/03_casino/timeline.ts')])
(ROOT / 'tools' / 'timings.json').write_text(json.dumps(
    {'total': round(TOTAL, 2), 'lines': line_meta}, indent=2))
print('DONE total', round(TOTAL, 2), 's ->', PUB / 'mix.wav')
