#!/usr/bin/env node
/** One command: ElevenLabs narration -> timing contract -> mix -> Remotion timeline. */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT = process.cwd();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const cfg = arg('config', 'audio.config.json');
const script = arg('script', 'tools/script.json');
const video = arg('video', path.basename(ROOT));
const steps = [
  ['node', [path.join(HERE, 'generate_narration.mjs'), '--config', cfg, '--script', script, '--video', video, ...(process.argv.includes('--force') ? ['--force'] : [])]],
  ['node', [path.join(HERE, 'mix_audio.mjs'), '--config', cfg, '--video', video]],
];
const timeline = path.join(ROOT, 'src/engine/tools/timeline.py');
if (fs.existsSync(timeline) && fs.existsSync(path.join(ROOT, `src/videos/${video}`))) {
  steps.push(['python3', [timeline, path.join(ROOT, 'tools/script.txt'), path.join(ROOT, 'tools/words.json'),
    path.join(ROOT, 'public', video, 'mix.wav'), path.join(ROOT, `src/videos/${video}/timeline.ts`)]]);
}
for (const [cmd, args] of steps) {
  const r = spawnSync(cmd, args, {stdio: 'inherit'});
  if (r.status !== 0) { console.error(`[build_audio] ${cmd} failed with ${r.status}`); process.exit(r.status ?? 1); }
}
console.log('[build_audio] ElevenLabs narration, mix and timeline ready');
