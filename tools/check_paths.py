#!/usr/bin/env python3
"""Audit every relative import and staticFile() path for case-sensitive existence (Linux CI)."""
import re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
errors, checked = [], 0

def exists(p: Path) -> bool:
    if p.exists(): return True
    for ext in ('.ts', '.tsx', '.js', '.jsx', '.json'):
        if p.with_suffix(ext).exists(): return True
    return (p / 'index.ts').exists() or (p / 'index.tsx').exists()

for f in SRC.rglob('*'):
    if f.suffix not in ('.ts', '.tsx'): continue
    text = f.read_text(errors='replace')
    for m in re.finditer(r"(?:from\s+|import\s*\(|require\s*\(\s*)['\"](\.[^'\"]+)['\"]", text):
        rel = m.group(1); checked += 1
        target = (f.parent / rel).resolve()
        if not exists(target):
            errors.append(f'{f.relative_to(ROOT)}: import {rel} -> MISSING {target.relative_to(ROOT) if ROOT in target.parents else target}')
    for m in re.finditer(r"staticFile\(\s*['\"]([^'\"]+)['\"]\s*\)", text):
        rel = m.group(1); checked += 1
        target = ROOT / 'public' / rel
        if not target.exists():
            errors.append(f'{f.relative_to(ROOT)}: staticFile {rel} -> MISSING public/{rel}')

# explicit audio path exported from the story
setf = ROOT / 'src/videos/03_casino/set.tsx'
for m in re.finditer(r"voice:\s*['\"]([^'\"]+)['\"]", setf.read_text()):
    target = ROOT / 'public' / m.group(1); checked += 1
    if not target.exists(): errors.append(f'set.tsx: voice {m.group(1)} -> MISSING')

# case-collision check: two files differing only by case in the same directory
for d in SRC.rglob('*'):
    if not d.is_dir(): continue
    names = {}
    for c in d.iterdir():
        k = c.name.lower()
        if k in names and names[k] != c.name:
            errors.append(f'case collision in {d.relative_to(ROOT)}: {names[k]} vs {c.name}')
        names[k] = c.name

print(f'checked {checked} paths')
print('\n'.join(errors) if errors else 'ALL PATHS OK (case-sensitive)')
sys.exit(1 if errors else 0)
