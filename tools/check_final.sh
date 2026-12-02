#!/usr/bin/env bash
# Validate the final assembled MP4. Usage: check_final.sh FILE EXPECTED_DURATION_SECONDS
set -euo pipefail
F="${1:?final mp4 required}"; EXPECT="${2:?expected duration required}"
if [ ! -s "$F" ]; then echo "ERROR: final MP4 is missing or empty: $F" >&2; exit 1; fi
ffprobe -v error -show_entries stream=index,codec_type,codec_name,width,height,r_frame_rate -show_entries format=duration -of json "$F" > /tmp/final_probe.json
python3 - "$EXPECT" <<'PY'
import json, sys
expect = float(sys.argv[1]); j = json.load(open('/tmp/final_probe.json'))
v = next((s for s in j['streams'] if s['codec_type'] == 'video'), None)
a = next((s for s in j['streams'] if s['codec_type'] == 'audio'), None)
assert v, 'final MP4 has no video stream'
assert a, 'final MP4 has NO AUDIO STREAM — mux failed'
assert int(v['width']) == 1080 and int(v['height']) == 1920, f"wrong dimensions {v['width']}x{v['height']}"
num, den = [int(x) for x in v['r_frame_rate'].split('/')]
assert abs(num/den - 30) < 0.01, f"wrong fps {v['r_frame_rate']}"
d = float(j['format']['duration'])
assert abs(d - expect) < 1.0, f"duration mismatch: {d:.2f}s vs expected {expect:.2f}s"
print(f"final MP4 OK: {d:.2f}s, 1080x1920@30, video={v['codec_name']}, audio={a['codec_name']}")
PY
