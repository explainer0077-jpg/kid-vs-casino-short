#!/usr/bin/env node
/**
 * Google TTS narration generator — the restored DEFAULT provider.
 * Uses the same public Translate TTS endpoint as the original working Shorts, with
 * deterministic pitch/speed per speaker, cache by script+voice settings, ffprobe validation
 * and scene-level timing. No API key is required or used.
 *
 * ElevenLabs remains available as an opt-in provider via tools/elevenlabs/.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';

const ROOT = process.cwd();
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const has = (n) => process.argv.includes(`--${n}`);
const cfgPath = path.resolve(ROOT, arg('config', 'audio.config.json'));
const scriptPath = path.resolve(ROOT, arg('script', 'tools/script.json'));
const outDir = path.resolve(ROOT, arg('out', 'public'));
const video = arg('video', path.basename(ROOT));
const force = has('force');
const fail = (m) => { console.error(`[google_tts] ERROR: ${m}`); process.exit(1); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 20);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (cmd, args) => { const r = spawnSync(cmd, args, {encoding: 'utf8'}); if (r.error || r.status !== 0) fail(`${cmd} failed: ${r.stderr?.trim() || r.error?.message || r.status}`); return r.stdout.trim(); };
const load = (p, label) => { if (!fs.existsSync(p)) fail(`${label} not found: ${p}`); try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { fail(`${label} invalid JSON: ${e.message}`); } };
function validateAudio(file, label) {
  if (!fs.existsSync(file) || fs.statSync(file).size < 1024) fail(`${label} missing or empty: ${file}`);
  const out = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_name,sample_rate,channels', '-of', 'json', file]);
  const j = JSON.parse(out), dur = Number(j.format?.duration ?? 0);
  if (!(dur > 0.1) || !j.streams?.[0]?.codec_name) fail(`${label} invalid audio: ${JSON.stringify(j)}`);
  return dur;
}

async function synthesize(text, speaker, cfg, cacheDir) {
  const pitch = speaker.pitch ?? 1;
  const speed = speaker.speed ?? cfg.google?.speed ?? 1.28;
  const lang = cfg.google?.language ?? 'en';
  const key = sha(JSON.stringify({text, pitch, speed, lang, client: 'tw-ob'}));
  const mp3 = path.join(cacheDir, `${key}.mp3`);
  if (fs.existsSync(mp3)) { try { validateAudio(mp3, 'cached Google TTS audio'); return {file: mp3, key, cached: true}; } catch { /* regenerate */ } }
  fs.mkdirSync(cacheDir, {recursive: true});
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
  const attempts = cfg.google?.maxRetries ?? 4;
  for (let i = 0; i < attempts; i++) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), cfg.google?.timeoutMs ?? 40000);
    let res;
    try { res = await fetch(url, {headers: {'User-Agent': 'Mozilla/5.0'}, signal: ctl.signal}); }
    catch (e) { clearTimeout(t); if (i === attempts - 1) fail(`Google TTS request failed: ${e.message}`); await sleep(1000 * 2 ** i); continue; }
    clearTimeout(t);
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1024) { if (i === attempts - 1) fail('Google TTS returned an empty audio file'); await sleep(1000 * 2 ** i); continue; }
      fs.writeFileSync(mp3, buf); validateAudio(mp3, 'Google TTS audio');
      return {file: mp3, key, cached: false};
    }
    if (res.status >= 500 || res.status === 429) {
      console.error(`[google_tts] transient HTTP ${res.status}; retry ${i + 1}/${attempts}`);
      if (i === attempts - 1) fail(`Google TTS still failing after ${attempts} attempts (HTTP ${res.status})`);
      await sleep(1000 * 2 ** i); continue;
    }
    fail(`Google TTS HTTP ${res.status}`);
  }
  fail('Google TTS generation ended unexpectedly');
}

function flatScript(scenes) {
  return scenes.map((s) => `[${s.id}] ${s.lines.map((l) => l.text).join(' ')}`).join(' ') + '\n';
}
function wordList(lines, pieces) {
  const out = [];
  pieces.forEach((p, i) => {
    const toks = lines[i].text.split(/\s+/).filter(Boolean);
    const w = toks.map((t) => t.replace(/[^A-Za-z0-9']/g, '').length + 1.4);
    const total = w.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    toks.forEach((t, k) => {
      const s = p.start + (acc / total) * p.duration; acc += w[k];
      out.push({w: t, s: +s.toFixed(3), e: +(p.start + (acc / total) * p.duration).toFixed(3)});
    });
  });
  return out;
}

async function main() {
  const cfg = load(cfgPath, 'audio config'), script = load(scriptPath, 'script');
  if (!Array.isArray(script.scenes) || !script.scenes.length) fail('script.json has no scenes');
  const cacheDir = path.resolve(ROOT, cfg.cacheDir ?? '.cache/google_tts');
  const manifestPath = path.join(cacheDir, 'manifest.json');
  const hash = sha(JSON.stringify({script, provider: 'google_tts', google: cfg.google, voices: cfg.voices}));
  const voiceFile = path.join(outDir, video, 'voice.wav');
  if (!force && fs.existsSync(manifestPath) && fs.existsSync(voiceFile)) {
    const m = load(manifestPath, 'cache manifest');
    if (m.scriptHash === hash) { console.log(`[google_tts] narration unchanged (${hash}); skipping generation`); process.exit(0); }
  }
  fs.mkdirSync(path.join(outDir, video), {recursive: true});
  const lines = [];
  for (const s of script.scenes) for (const l of s.lines) lines.push({...l, scene: s.id});
  if (!lines.length) fail('script.json has no narration lines');

  const pieces = []; let cursor = 0;
  for (const line of lines) {
    const name = line.voice ?? line.speaker ?? cfg.defaultVoice;
    const voice = cfg.voices?.[name] ?? {};
    const gen = await synthesize(line.text, voice, cfg, cacheDir);
    const wav = path.join(cacheDir, `${gen.key}.wav`);
    if (!fs.existsSync(wav)) {
      const pitch = voice.pitch ?? 1, speed = voice.speed ?? cfg.google?.speed ?? 1.28;
      const filter = Math.abs(pitch - 1) > 1e-6
        ? `asetrate=48000*${pitch},aresample=48000,atempo=${(speed / pitch).toFixed(4)}`
        : `atempo=${speed.toFixed(4)}`;
      run('ffmpeg', ['-y', '-loglevel', 'error', '-i', gen.file, '-af', filter, '-ar', '48000', '-ac', '1', wav]);
      validateAudio(wav, 'converted Google TTS audio');
    }
    const dur = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]));
    pieces.push({file: wav, start: cursor, duration: dur});
    cursor += dur + (line.pause ?? 0.35);
    console.log(`[google_tts] ${gen.cached ? 'cache ' : 'gen   '} ${line.scene.padEnd(10)} ${name.padEnd(10)} ${dur.toFixed(2)}s`);
  }

  const list = path.join(cacheDir, 'concat.txt'), rows = [];
  pieces.forEach((p, i) => {
    rows.push(`file '${p.file}'`);
    const gap = lines[i].pause ?? 0.35;
    if (gap > 0) {
      const sil = path.join(cacheDir, `gap-${i}.wav`);
      run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(gap), sil]);
      rows.push(`file '${sil}'`);
    }
  });
  fs.writeFileSync(list, rows.join('\n') + '\n');
  const raw = path.join(cacheDir, 'voice_raw.wav');
  run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-ar', '48000', '-ac', '1', raw]);
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', voiceFile]);
  validateAudio(voiceFile, 'final narration');

  const toolsDir = path.dirname(scriptPath);
  fs.writeFileSync(path.join(toolsDir, 'script.txt'), flatScript(script.scenes));
  fs.writeFileSync(path.join(toolsDir, 'words.json'), JSON.stringify(wordList(lines, pieces), null, 0));
  fs.writeFileSync(path.join(outDir, video, 'audio_timings.json'), JSON.stringify({
    video, total: +(cursor + 0.4).toFixed(3), provider: 'google_tts',
    lines: pieces.map((p, i) => ({scene: lines[i].scene, speaker: lines[i].speaker, text: lines[i].text,
      s: +p.start.toFixed(3), e: +(p.start + p.duration).toFixed(3), style: lines[i].style ?? 'natural'})),
  }, null, 2));
  fs.writeFileSync(manifestPath, JSON.stringify({scriptHash: hash, generatedAt: new Date().toISOString(), provider: 'google_tts'}));
  console.log(`[google_tts] wrote ${voiceFile} with scene timing contract`);
}
main().catch((e) => fail(e?.stack ?? String(e)));
