// Staging: the kid, the owner (shopper2), and eight onlookers. Movement is eased and word-timed.
import {TOTAL, shotAt, W, ease, cl, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {seq, type PersonP, type ActName} from '../../engine/chars/rig';
import type {Expr} from '../../engine/chars/charparts';
export {TOTAL, shotAt};

const KID: V3 = [-0.9, 0, 5.4], OWNER: V3 = [2.3, 0, 3.4];
const CROWD: {who: any; p: V3}[] = [
  {who: 'man', p: [-3.2, 0, -2.5]}, {who: 'woman', p: [3.2, 0, -2.5]},
  {who: 'grandma', p: [-5.2, 0, -3.5]}, {who: 'youngman', p: [5.2, 0, -3.5]},
  {who: 'youngwoman', p: [-1.8, 0, -4.5]}, {who: 'shopper', p: [1.8, 0, -4.5]},
  {who: 'cop', p: [-6.5, 0, -5.0]}, {who: 'magee', p: [6.5, 0, -5.0]},
];

type Beat = [number, ActName, Expr?];
const talking = (lf: number, shot: string, a: string, b: string) => {
  const s = W(shot, a), e = W(shot, b) + 16;
  return lf >= s - 3 && lf <= e + 3;
};
const crowd = (lf: number, expr: Expr, act: ActName = 'idle'): PersonP[] =>
  CROWD.map((c, i) => ({
    who: c.who, p: c.p, bg: true, seed: i * 7 + 3,
    ...seq(lf, [[0, act, expr]]),
  }));

export type Stage = {
  people: PersonP[]; carts: []; extra: string[]; cars: []; meters: [];
  things: {}; clock: number; nStoryCars: number;
};
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [];

  switch (s.name) {
    case 'hook': {
      const u = ease(cl(lf / 150));
      P.push({who: 'kid', p: [-2.4 + u * 0.4, 0, 8.5 - u * 0.4], act: 'idle', expr: 'neutral', gaze: 'cam', seed: 1});
      P.push(...crowd(lf, 'neutral'));
      break;
    }
    case 'arrive': {
      const u = ease(cl(lf / 105));
      const kp: V3 = [-2.8 + 1.9 * u, 0, 9.2 - 3.8 * u];
      P.push({who: 'kid', p: kp, act: 'walk', expr: 'neutral', gaze: 'cam', seed: 1});
      P.push({who: 'shopper2', p: OWNER, act: 'idle', expr: 'smug', gaze: KID, seed: 2});
      P.push(...crowd(lf, 'neutral'));
      break;
    }
    case 'challenge': {
      P.push({who: 'kid', p: KID, ...seq(lf, [
        [0, 'idle', 'neutral'], [W('challenge', 'I') - 5, 'idle', 'worried'],
        [W('challenge', 'watch.'), 'idle', 'neutral'],
      ] as Beat[]), talk: talking(lf, 'challenge', 'I', 'watch.'), gaze: OWNER, seed: 1});
      P.push({who: 'shopper2', p: OWNER, ...seq(lf, [
        [0, 'present', 'fake'], [W('challenge', 'yours.') + 20, 'idle', 'smug'],
      ] as Beat[]), talk: talking(lf, 'challenge', 'A', 'yours.'), gaze: KID, seed: 2});
      P.push(...crowd(lf, lf > W('challenge', 'yours.') ? 'happy' : 'neutral', 'idle'));
      break;
    }
    case 'puzzle': {
      P.push({who: 'kid', p: KID, ...seq(lf, [[0, 'lookSide', 'neutral']] as Beat[]), gaze: [0.4, 1.1, 0.7], seed: 1});
      P.push({who: 'shopper2', p: OWNER, ...seq(lf, [[0, 'idle', 'smug']] as Beat[]), gaze: KID, seed: 2});
      P.push(...crowd(lf, 'neutral'));
      break;
    }
    case 'tries': {
      P.push({who: 'kid', p: KID, ...seq(lf, [[0, 'think', 'worried']] as Beat[]), gaze: [0.4, 1.1, 0.7], seed: 1});
      P.push({who: 'shopper2', p: OWNER, ...seq(lf, [[0, 'idle', 'smug']] as Beat[]), gaze: [0, 1, 0.7], seed: 2});
      P.push({who: 'man', p: CROWD[0].p, ...seq(lf, [[0, 'flex', 'proud'], [W('tries', 'Nothing.') + 12, 'shrug', 'worried']] as Beat[]), gaze: [0, 1, 0.7], seed: 10});
      P.push({who: 'woman', p: CROWD[1].p, ...seq(lf, [[0, 'idle', 'neutral'], [W('tries', 'key.') + 4, 'present', 'worried'], [W('tries', 'key.') + 24, 'shrug', 'sad']] as Beat[]), gaze: [0, 1, 0.7], seed: 11});
      P.push(...CROWD.slice(2).map((c, i) => ({who: c.who, p: c.p, bg: true, seed: i * 7 + 17, ...seq(lf, [[0, 'idle', 'neutral']] as Beat[])} as PersonP)));
      break;
    }
    case 'notice': {
      P.push({who: 'kid', p: KID, ...seq(lf, [
        [0, 'lookSide', 'neutral'], [W('notice', 'straightened'), 'think', 'surprised'],
        [W('notice', 'turn.') + 8, 'eureka', 'happy'], [W('notice', 'Not'), 'present', 'smirk'],
      ] as Beat[]), talk: talking(lf, 'notice', 'Not', 'buy.'), gaze: [0.42, 1.1, 0.7], seed: 1});
      P.push({who: 'shopper2', p: OWNER, ...seq(lf, [[0, 'idle', 'smug'], [W('notice', 'straightened'), 'present', 'fake']] as Beat[]), gaze: [0.42, 1.1, 0.7], seed: 2});
      P.push(...crowd(lf, 'neutral'));
      break;
    }
    case 'solve': {
      P.push({who: 'kid', p: KID, ...seq(lf, [
        [0, 'present', 'smirk'], [W('solve', 'TRUTH.') - 12, 'eureka', 'proud'],
        [W('solve', 'TRUTH.') + 18, 'cheer', 'grin'],
      ] as Beat[]), gaze: 'cam', seed: 1});
      P.push({who: 'shopper2', p: OWNER, ...seq(lf, [[0, 'idle', 'smug'], [W('solve', 'TRUTH.') - 8, 'slump', 'shock']] as Beat[]), gaze: [0, 1, 0.7], seed: 2});
      P.push(...crowd(lf, lf > W('solve', 'TRUTH.') ? 'surprised' : 'neutral', 'idle'));
      break;
    }
    case 'stunned': {
      P.push({who: 'shopper2', p: OWNER, ...seq(lf, [
        [0, 'slump', 'shock'], [W('stunned', 'possible.') + 20, 'cross', 'worried'],
      ] as Beat[]), talk: talking(lf, 'stunned', "That's...", 'possible.'), gaze: KID, seed: 2});
      P.push({who: 'kid', p: KID, ...seq(lf, [[0, 'idle', 'smirk'], [W('stunned', 'No,') - 5, 'idle', 'neutral']] as Beat[]), talk: talking(lf, 'stunned', 'No,', 'visible.'), gaze: OWNER, seed: 1});
      P.push(...crowd(lf, 'shock'));
      break;
    }
    case 'twist': {
      P.push({who: 'kid', p: KID, ...seq(lf, [
        [0, 'present', 'proud'], [W('twist', 'You') - 6, 'point', 'smug'],
        [W('twist', 'staff.') + 16, 'idle', 'proud'], [W('twist', 'So') - 6, 'point', 'grin'],
        [W('twist', 'apply.') + 24, 'wave', 'happy'],
      ] as Beat[]), talk: talking(lf, 'twist', 'You', 'staff.') || talking(lf, 'twist', 'So', 'apply.'), gaze: 'cam', seed: 1});
      P.push({who: 'shopper2', p: OWNER, ...seq(lf, [[0, 'slump', 'shock'], [W('twist', 'staff.') + 30, 'slump', 'rage']] as Beat[]), gaze: KID, seed: 2});
      P.push(...crowd(lf, 'shock'));
      break;
    }
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 20, nStoryCars: 0};
}
