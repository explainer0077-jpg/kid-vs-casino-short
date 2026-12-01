import {stage, shotAt} from '../src/videos/03_casino/stage';
import {EXPR} from '../src/engine/chars/charparts';
const bad: Record<string, number[]> = {};
for (let f = 0; f <= 1701; f++) {
  for (const p of stage(f).people) {
    const e = p.expr ?? 'neutral';
    if (!(EXPR as any)[e]) {
      (bad[`${shotAt(f).name}:${p.who}:${e}`] ??= []).push(f);
    }
    const fe = p.from?.expr;
    if (fe && !(EXPR as any)[fe]) (bad[`${shotAt(f).name}:${p.who}:FROM:${fe}`] ??= []).push(f);
  }
}
for (const [k, frames] of Object.entries(bad)) {
  console.log(k, 'frames', frames.length, 'first', frames[0], 'last', frames[frames.length - 1]);
}
console.log('total bad groups', Object.keys(bad).length);
