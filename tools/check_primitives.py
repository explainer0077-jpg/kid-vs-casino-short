#!/usr/bin/env python3
"""Static check: R3F applyProps writes `dispose={null}` onto the primitive object itself,
overwriting its dispose method. Never pass it on a primitive we dispose manually."""
import re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
bad = []
for f in (ROOT / 'src').rglob('*.tsx'):
    for i, line in enumerate(f.read_text(errors='replace').splitlines(), 1):
        code = line.split('//', 1)[0]
        if '<primitive' in code and re.search(r'dispose\s*=\s*\{\s*null\s*\}', code):
            bad.append(f'{f.relative_to(ROOT)}:{i}: {line.strip()}')
print('\n'.join(bad) if bad else 'NO primitive dispose={null} props (safe manual cleanup)')
sys.exit(1 if bad else 0)
