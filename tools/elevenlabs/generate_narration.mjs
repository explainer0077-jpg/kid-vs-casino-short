#!/usr/bin/env node
/**
 * ElevenLabs narration generator — the DEFAULT narration engine for the studio.
 * Reads a scene-level script.json + audio.config.json, synthesizes each line with the
 * official ElevenLabs TTS API, caches by a hash of (text + voice + settings), validates
 * every generated file, and emits the timing contract the Remotion story already uses.
 *
 * No fallback provider: missing credentials or API failure is a hard error.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT = process.cwd();
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
};
const has = (name) => process.argv.includes(`--${name}`);

const configPath = path.resolve(ROOT, arg('config', 'audio.config.json'));
const scriptPath = path.resolve(ROOT, arg('script', 'tools/script.json'));
const outDir = path.resolve(ROOT, arg('out', 'public'));
const video = arg('video', path.basename(path.dirname(scriptPath)));
const force = has('force');

const fail = (msg) => { console.error(`[elevenlabs] ERROR: ${msg}`); process.exit(1); };
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, {encoding: 'utf8'});
  if (r.error || r.status !== 0) fail(`${cmd} ${args.join(' ')} failed: ${r.stderr?.trim() || r.error?.message || r.status}`);
  return r.stdout.trim();
};
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 20);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadJson(p, label) {
  if (!fs.existsSync(p)) fail(`${label} not found: ${p}`);
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { fail(`${label} is not valid JSON: ${e.message}`); }
}

function validateAudio(file, label) {
  if (!fs.existsSync(file) || fs.statSync(file).size < 1024) fail(`${label} is missing or empty: ${file}`);
  const out = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_name,sample_rate,channels', '-of', 'json', file]);
  let info;
  try { info = JSON.parse(out); } catch { fail(`${label} could not be probed: ${file}`); }
  const dur = Number(info.format?.duration ?? 0), stream = info.streams?.[0] ?? {};
  if (!(dur > 0.1)) fail(`${label} has invalid duration ${dur}s: ${file}`);
  if (!stream.codec_name) fail(`${label} has no decodable audio stream: ${file}`);
  return {duration: dur, codec: stream.codec_name, sampleRate: Number(stream.sample_rate ?? 0)};
}

async function synthesize(text, voice, config, cacheDir) {
  const key = sha(JSON.stringify({
    text, voiceId: voice.voiceId, modelId: voice.modelId, settings: voice.settings,
    delivery: voice.delivery ?? 'natural', outputFormat: config.outputFormat ?? 'mp3_44100_128',
  }));
  const cached = path.join(cacheDir, `${key}.mp3`);
  if (fs.existsSync(cached)) { try { validateAudio(cached, 'cached ElevenLabs audio'); return {file: cached, key, cached: true}; } catch { /* regenerate corrupt cache */ } }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) fail('ELEVENLABS_API_KEY is not set. Set the GitHub repository secret or export it locally. No fallback narration is used.');
  fs.mkdirSync(cacheDir, {recursive: true});
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice.voiceId)}?output_format=${encodeURIComponent(config.outputFormat ?? 'mp3_44100_128')}`;
  const body = JSON.stringify({
    text,
    model_id: voice.modelId ?? config.modelId ?? 'eleven_multilingual_v2',
    voice_settings: voice.settings ?? config.settings ?? {},
  });
  const attempts = config.maxRetries ?? 4;
  for (let i = 0; i < attempts; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.requestTimeoutMs ?? 60000);
    let res;
    try {
      res = await fetch(url, {method: 'POST', headers: {'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg'}, body, signal: controller.signal});
    } catch (e) {
      clearTimeout(timer);
      if (i === attempts - 1) fail(`ElevenLabs request failed: ${e.message}`);
      await sleep(1000 * 2 ** i); continue;
    }
    clearTimeout(timer);
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(cached, buf);
      validateAudio(cached, 'ElevenLabs audio');
      return {file: cached, key, cached: false};
    }
    const detail = (await res.text().catch(() => '')).slice(0, 300);
    if (res.status === 401 || res.status === 403) fail(`ElevenLabs authentication failed (${res.status}). Check ELEVENLABS_API_KEY. ${detail}`);
    if (res.status === 429 || res.status >= 500) {
      console.error(`[elevenlabs] transient HTTP ${res.status}; retry ${i + 1}/${attempts}`);
      if (i === attempts - 1) fail(`ElevenLabs still failing after ${attempts} attempts (HTTP ${res.status}). ${detail}`);
      await sleep(1000 * 2 ** i); continue;
    }
    fail(`ElevenLabs HTTP ${res.status}: ${detail}`);
  }
  fail('ElevenLabs generation ended unexpectedly');
}

function flatScript(scenes) {
  return scenes.map((s) => `[${s.id}] ${s.lines.map((l) => l.text).join(' ')}`).join(' ') + '\n';
}

async function main() {
  const config = loadJson(configPath, 'audio config');
  const script = loadJson(scriptPath, 'script');
  if (config.provider !== 'elevenlabs') fail(`audio.config.json provider must be "elevenlabs" (got ${JSON.stringify(config.provider)}). No fallback provider is supported.`);
  if (!Array.isArray(script.scenes) || !script.scenes.length) fail('script.json has no scenes');

  const cacheDir = path.resolve(ROOT, config.cacheDir ?? '.cache/elevenlabs');
  const manifestPath = path.join(cacheDir, 'manifest.json');
  const scriptHash = sha(JSON.stringify({script, config}));
  const voiceFile = path.join(outDir, video, 'voice.wav');
  if (!force && fs.existsSync(manifestPath) && fs.existsSync(voiceFile)) {
    const m = loadJson(manifestPath, 'cache manifest');
    if (m.scriptHash === scriptHash) { console.log(`[elevenlabs] narration unchanged (${scriptHash}); skipping generation`); process.exit(0); }
  }
  fs.mkdirSync(path.join(outDir, video), {recursive: true});

  const lines = [];
  for (const scene of script.scenes) for (const l of scene.lines) lines.push({...l, scene: scene.id});
  if (!lines.length) fail('script.json has no narration lines');

  const pieces = [];
  let cursor = 0;
  for (const line of lines) {
    const voiceId = line.voice ?? line.speaker ?? config.defaultVoice;
    const voice = config.voices?.[voiceId];
    if (!voice?.voiceId) fail(`No voiceId configured for speaker "${voiceId}" in ${configPath}`);
    const style = line.style ?? voice.delivery ?? 'natural';
    const generated = await synthesize(line.text, {...voice, settings: {...(voice.settings ?? {}), ...(line.settings ?? {})}, delivery: style}, config, cacheDir);
    const wav = path.join(cacheDir, `${generated.key}.wav`);
    if (!fs.existsSync(wav)) {
      run('ffmpeg', ['-y', '-loglevel', 'error', '-i', generated.file, '-ar', '48000', '-ac', '1', wav]);
      validateAudio(wav, 'converted narration');
    }
    const dur = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]));
    pieces.push({file: wav, start: cursor, duration: dur, scene: line.scene});
    cursor += dur + (line.pause ?? 0.35);
    console.log(`[elevenlabs] ${generated.cached ? 'cache ' : 'gen   '} ${line.scene.padEnd(10)} ${voiceId.padEnd(10)} ${dur.toFixed(2)}s`);
  }

  // concatenate narration + gaps losslessly, then normalize once
  const list = path.join(cacheDir, 'concat.txt');
  const rows = [];
  pieces.forEach((p, i) => {
    rows.push(`file '${p.file}'`);
    const gap = (lines[i].pause ?? 0.35);
    if (gap > 0) {
      const sil = path.join(cacheDir, `gap-${i}.wav`);
      run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `anullsrc=r=48000:cl=mono`, '-t', String(gap), sil]);
      rows.push(`file '${sil}'`);
    }
  });
  fs.writeFileSync(list, rows.join('\n') + '\n');
  const raw = path.join(cacheDir, 'voice_raw.wav');
  run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-ar', '48000', '-ac', '1', raw]);
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', voiceFile]);
  validateAudio(voiceFile, 'final narration');

  // timing contract compatible with engine/tools/timeline.py
  const allWords = [];
  const lineMeta = [];
  pieces.forEach((p, i) => {
    const line = lines[i];
    const toks = line.text.split(/\s+/).filter(Boolean);
    const weights = toks.map((t) => t.replace(/[^A-Za-z0-9']/g, '').length + 1.4);
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    toks.forEach((t, k) => {
      const s = p.start + (acc / total) * p.duration;
      acc += weights[k];
      const e = p.start + (acc / total) * p.duration;
      allWords.push({w: t, s: +s.toFixed(3), e: +e.toFixed(3)});
    });
    lineMeta.push({scene: line.scene, speaker: line.speaker, text: line.text, s: +p.start.toFixed(3), e: +(p.start + p.duration).toFixed(3), style: line.style ?? config.voices?.[line.voice ?? line.speaker ?? config.defaultVoice]?.delivery ?? 'natural'});
  });
  const toolsDir = path.dirname(scriptPath);
  fs.writeFileSync(path.join(toolsDir, 'script.txt'), flatScript(script.scenes));
  fs.writeFileSync(path.join(toolsDir, 'words.json'), JSON.stringify(allWords, null, 0));
  fs.writeFileSync(path.join(outDir, video, 'audio_timings.json'), JSON.stringify({video, total: +(cursor + 0.4).toFixed(3), lines: lineMeta}, null, 2));
  fs.writeFileSync(manifestPath, JSON.stringify({scriptHash, generatedAt: new Date().toISOString(), voice: config.defaultVoice}));
  console.log(`[elevenlabs] wrote ${voiceFile} and timing contract (${allWords.length} words)`);
}

main().catch((e) => fail(e?.stack ?? String(e)));
