# The Kid Who Outsmarted a Casino

A 56.7 s vertical (1080×1920, 30 fps) cinematic short built with the existing Remotion +
Three.js studio. Flat 2D stick figures in a detailed 3D luxury casino, Full premium light.

## Story (fictional intelligence puzzle — no gambling instruction, no underage gambling)

A twelve-year-old cracks a casino's "unbreakable" lobby puzzle without placing a bet. Three
tokens sit on a tray — **Gold, Key, Mirror** — and the plaque asks *"What does this house fear
most?"* Everyone grabs gold or key. The kid notices the owner quietly straightening the mirror
every time somebody gets close. He lifts the mirror: chandelier light hits the brass dial and
reveals the hidden word **TRUTH**. The vault opens; the crowd goes silent.

**Twist:** the "crowd" are not gamblers — they are former winners who were hired instead of
paid. "Nobody beats this house" is literally true: they don't win, they get jobs. The kid came
to apply, takes the job, and changes the sign to **ASK BETTER QUESTIONS**.

## Files

| Path | What |
|---|---|
| `src/videos/03_casino/` | The short: `timeline.ts` (generated), `stage.ts`, `takes.ts`, `set.tsx`, `look.ts`, `solids.ts` |
| `src/engine/kits/casino/casino.tsx` | New luxury casino set: marble, columns, chandelier, vault, tokens, clock, sign |
| `tools/build_audio.py` | Narration + character voices (Google public TTS), score + SFX (numpy), mix to −14 LUFS |
| `public/casino/mix.wav` | The final mixed audio track (speech + music + effects) |
| `.github/workflows/render-casino.yml` | Parallel-shard render, lossless concat, audio mux |

## Build locally

```bash
npm install                 # npm cache is fixed at /root/my-npm-cache
npm run gates               # must print GATES: PASS
npm run preview:full        # 540×960 Full preview (with audio)
VIDEO=03_casino REMOTION_LOOK=full npx remotion render src/index.ts Video out/final.mp4 --codec h264
```

Light tier: `REMOTION_LOOK=full` (the chosen tier) or unset for Lite. Story selection is
`VIDEO=03_casino`. `render.command` is the original interactive helper.

## Audio

There was no TTS API key in the environment. Narration and dialogue were generated through
Google's public Translate TTS endpoint (no credentials), pitch-shifted per character, then
mixed with a procedurally composed D-minor suspense score and SFX. The single `mix.wav` is the
audio source; the GitHub workflow muxes it onto the concatenated video so the final MP4 has a
real audio track. Dialogue is audible, not just subtitled; word-synced captions are a bonus.

## Narration system (permanent upgrade)

This repository now carries the reusable professional narration pipeline:

- `tools/script.json` — scene-level script (`scenes[].lines[]` with speaker, text, pause, style).
- `audio.config.json` — ElevenLabs provider, default voice, per-speaker voice IDs, model, voice settings and delivery styles. No key is stored here.
- `tools/elevenlabs/generate_narration.mjs` — official ElevenLabs TTS, caching by hash of script+voice+settings, retry/backoff on 429/5xx, hard failure on missing key/API error, ffprobe validation, word/scene timing output.
- `tools/elevenlabs/mix_audio.mjs` — mixes narration with optional music/SFX beds, loudnorm to −14 LUFS, validates duration and audio stream.
- `tools/elevenlabs/build_audio.mjs` — one command: narration → mix → Remotion `timeline.ts`.

Run `npm run narrate` (or `npm run narrate:force` to ignore cache). `ELEVENLABS_API_KEY` must be set locally or supplied by the GitHub repository secret. There is deliberately **no fallback provider**.

The committed `public/casino/mix.wav` was produced by the legacy Google-TTS builder (`tools/build_audio.py`) before this upgrade; it is retained untouched so the existing video is unchanged. Regenerating with ElevenLabs is opt-in via the workflow input `regenerate_narration`.

## GitHub Actions

Push to GitHub, then run **Actions → Render Casino Short → Run workflow** and choose
`Lite`, `Full` or `Both`. Ten shards render in parallel; the assemble job produces
`casino-full-1080x1920` (and/or `casino-lite-1080x1920`) with audio. Rendering is not started
automatically.
