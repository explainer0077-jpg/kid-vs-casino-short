#!/usr/bin/env node
/** Mix ElevenLabs narration with optional music + SFX beds, normalize, and validate. */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const ROOT = process.cwd();
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const cfgPath = path.resolve(ROOT, arg('config', 'audio.config.json'));
const video = arg('video', path.basename(process.cwd()));
const fail = (m) => { console.error(`[mix] ERROR: ${m}`); process.exit(1); };
const run = (cmd, args) => { const r = spawnSync(cmd, args, {encoding: 'utf8'}); if (r.error || r.status !== 0) fail(`${cmd} failed: ${r.stderr?.trim() || r.error?.message || r.status}`); return r.stdout.trim(); };
const probe = (f) => {
  const out = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_name', '-of', 'json', f]);
  const j = JSON.parse(out); return {dur: Number(j.format?.duration ?? 0), codec: j.streams?.[0]?.codec_name};
};

if (!fs.existsSync(cfgPath)) fail(`audio config not found: ${cfgPath}`);
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const pub = path.resolve(ROOT, 'public', video);
const voice = path.join(pub, 'voice.wav');
const out = path.join(pub, 'mix.wav');
if (!fs.existsSync(voice)) fail(`narration missing: ${voice}. Run generate_narration.mjs first.`);
const vd = probe(voice); if (!(vd.dur > 0.1)) fail('narration duration invalid');

const inputs = ['-i', voice];
const labels = ['[0:a]'];
const filters = [];
const music = cfg.music?.file ? path.resolve(ROOT, cfg.music.file) : null;
if (music) {
  if (!fs.existsSync(music)) fail(`music file missing: ${music}`);
  inputs.push('-stream_loop', '-1', '-i', music);
  filters.push(`[1:a]volume=${cfg.music?.gain ?? 0.16}[m]`); labels.push('[m]');
}
const sfxDir = cfg.sfx?.dir ? path.resolve(ROOT, cfg.sfx.dir) : null;
const sfxFiles = sfxDir && fs.existsSync(sfxDir) ? fs.readdirSync(sfxDir).filter((f) => /\.(wav|mp3|ogg)$/i.test(f)).sort().map((f) => path.join(sfxDir, f)) : [];
sfxFiles.forEach((f, i) => { inputs.push('-stream_loop', '-1', '-i', f); filters.push(`[${i + 2}:a]volume=${cfg.sfx?.gain ?? 0.10}[s${i}]`); labels.push(`[s${i}]`); });

const filter = labels.length > 1
  ? [...filters, `${labels.join('')}amix=inputs=${labels.length}:duration=first:dropout_transition=0[mix]`, '[mix]loudnorm=I=-14:TP=-1.5:LRA=11[out]'].join(';')
  : '[0:a]loudnorm=I=-14:TP=-1.5:LRA=11[out]';
run('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[out]', '-ar', '48000', '-ac', '1', out]);
const md = probe(out);
if (!(md.dur > 0.1) || !md.codec) fail(`final mix is invalid: ${JSON.stringify(md)}`);
if (Math.abs(md.dur - vd.dur) > 0.5) fail(`duration mismatch: voice ${vd.dur}s vs mix ${md.dur}s`);
console.log(`[mix] wrote ${out} (${md.dur.toFixed(2)}s)`);
