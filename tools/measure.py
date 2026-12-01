#!/usr/bin/env python3
"""Measure a render with numbers, not opinions (skill 08 method).
usage: python3 tools/measure.py <video.mp4> [sample_fps=2]
"""
import subprocess, sys
import numpy as np
src = sys.argv[1]; fps = float(sys.argv[2]) if len(sys.argv) > 2 else 2
W = 180
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'fps={fps},scale={W}:-2',
                      '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
info = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src]).decode().split(',')
H = int(round(int(info[1]) * W / int(info[0]) / 2) * 2)
br, sat, sh, edge = [], [], [], []
while True:
    b = p.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    im = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) / 255
    lum = 0.2126 * im[:, :, 0] + 0.7152 * im[:, :, 1] + 0.0722 * im[:, :, 2]
    mx, mn = im.max(axis=2), im.min(axis=2)
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    br.append(lum.mean() * 100); sat.append(s.mean() * 100)
    sh.append(float((lum < 0.28).mean()) * 100)
    gx = np.abs(np.diff(lum, axis=1)).mean(); gy = np.abs(np.diff(lum, axis=0)).mean()
    edge.append((gx + gy) / 2 * 100)
f = lambda a: (round(float(np.mean(a)), 1), round(float(np.percentile(a, 10)), 1), round(float(np.percentile(a, 90)), 1))
print(f'{src}  n={len(br)} frames sampled at {fps}/s')
print(f'brightness /100   mean,p10,p90 = {f(br)}')
print(f'shadow area %     mean,p10,p90 = {f(sh)}')
print(f'saturation %      mean,p10,p90 = {f(sat)}')
print(f'edge energy /100  mean,p10,p90 = {f(edge)}   (proxy for line weight/contrast)')
