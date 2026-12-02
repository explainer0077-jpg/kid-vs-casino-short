#!/usr/bin/env bash
# Verify the ElevenLabs QC sample downloaded from the narration-only workflow.
set -euo pipefail
F="${1:?mix.wav path required}"
echo "--- ffprobe ---"
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,sample_rate,channels -of json "$F"
echo "--- loudness / peak ---"
ffmpeg -hide_banner -nostats -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -E 'Integrated loudness|I:|Peak:' | tail -6
echo "--- objective quality ---"
python3 - "$F" <<'PY'
import subprocess, sys, numpy as np
f = sys.argv[1]
raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], timeout=120)
a = np.frombuffer(raw, dtype=np.float32)
dur = len(a) / 48000
rms = float(np.sqrt(np.mean(a*a))) if len(a) else 0
peak = float(np.max(np.abs(a))) if len(a) else 0
silence = float(np.mean(np.abs(a) < 1e-4)) if len(a) else 1
print(f'duration={dur:.2f}s rms={rms:.4f} peak={peak:.4f} near_silence={silence*100:.1f}%')
assert 1.0 < dur < 30, 'duration outside expected short-sample range'
assert peak > 0.05, 'audio is essentially silent'
assert peak <= 0.999, 'audio is clipped'
assert silence < 0.35, 'too much silence'
print('QUALITY_ASSERTIONS_PASS')
PY
