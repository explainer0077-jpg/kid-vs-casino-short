#!/usr/bin/env node
/** Narration dispatcher: Google TTS is the DEFAULT provider; ElevenLabs is opt-in. */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const ROOT = process.cwd();
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const cfgPath = path.resolve(ROOT, arg('config', 'audio.config.json'));
const script = arg('script', 'tools/script.json');
const video = arg('video', path.basename(ROOT));
const force = process.argv.includes('--force');
if (!fs.existsSync(cfgPath)) { console.error(`[build_audio] ERROR: config not found: ${cfgPath}`); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const provider = cfg.provider ?? 'google_tts';
const generator = provider === 'elevenlabs'
  ? 'tools/elevenlabs/generate_narration.mjs'
  : provider === 'google_tts'
    ? 'tools/google_tts/generate_narration.mjs'
    : null;
if (!generator) { console.error(`[build_audio] ERROR: unknown provider "${provider}". Use google_tts or elevenlabs.`); process.exit(1); }
console.log(`[build_audio] provider = ${provider}`);
const steps = [
  ['node', [path.join(ROOT, generator), '--config', cfgPath, '--script', script, '--video', video, ...(force ? ['--force'] : [])]],
  ['node', [path.join(ROOT, 'tools/elevenlabs/mix_audio.mjs'), '--config', cfgPath, '--video', video]],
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
console.log(`[build_audio] ${provider} narration, mix and timeline ready`);
