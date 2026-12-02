#!/usr/bin/env bash
# Validate a rendered shard before it is uploaded. Usage: check_shards.sh FILE FIRST LAST
set -euo pipefail
F="${1:?shard file required}"; FIRST="${2:?first frame required}"; LAST="${3:?last frame required}"
if [ ! -s "$F" ]; then echo "ERROR: shard is missing or empty: $F" >&2; exit 1; fi
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames -show_entries format=duration -of json "$F" > /tmp/shard_probe.json
python3 - <<'PY'
import json
j = json.load(open('/tmp/shard_probe.json'))
s = j['streams'][0]
d = float(j['format']['duration'])
assert int(s['width']) == 1080 and int(s['height']) == 1920, f"wrong dimensions: {s['width']}x{s['height']}"
num, den = [int(x) for x in s['r_frame_rate'].split('/')]
assert abs(num/den - 30) < 0.01, f"wrong fps: {s['r_frame_rate']}"
assert d > 0.1, f"shard duration invalid: {d}"
print(f"shard OK: {s.get('nb_frames','?')} frames, {d:.2f}s, 1080x1920@30")
PY
EXPECTED=$(( LAST - FIRST + 1 ))
ACTUAL=$(ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 "$F")
if [ "$ACTUAL" -lt "$EXPECTED" ]; then echo "ERROR: shard has $ACTUAL frames, expected at least $EXPECTED" >&2; exit 1; fi
