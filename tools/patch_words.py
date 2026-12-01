#!/usr/bin/env python3
"""Restore the two 'Nothing.' word timings accidentally removed by an earlier SFX pass."""
import json, sys, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
p = ROOT / 'tools' / 'words.json'
W = json.load(open(p))
if any(w['w'].startswith('Nothing') for w in W):
    print('already present'); sys.exit(0)
def insert(word, s, e):
    i = next(k for k, w in enumerate(W) if w['s'] > s)
    W.insert(i, {'w': word, 's': s, 'e': e})
# the gaps left by the deleted words
insert('Nothing.', 23.378, 23.882)
insert('Nothing.', 25.383, 25.887)
json.dump(W, open(p, 'w'), indent=0)
subprocess.run([sys.executable, str(ROOT / 'src/engine/tools/timeline.py'),
                str(ROOT / 'tools/script.txt'), str(p),
                str(ROOT / 'public/casino/mix.wav'),
                str(ROOT / 'src/videos/03_casino/timeline.ts')], check=True)
print('patched', len(W), 'words')
