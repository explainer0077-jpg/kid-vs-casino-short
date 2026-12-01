// Camera: one deliberate take per beat. Slow pushes for suspense, a pull-back for the reveal,
// and a final dolly to the sign. No random shake, no unmotivated zoom.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';

export const PROPS: Props = {
  vault: [[0, 1.0, 0.2], [0.95, 1.0, 0.65]],
  tray: [[0, 1.1, 0.68], [0.8, 0.16, 0.32]],
  mirror: [[0.42, 1.16, 0.68], [0.17, 0.17, 0.12]],
  plaque: [[0, 0.55, 0.57], [0.5, 0.34, 0.05]],
  dial: [[0, 1.38, 0.8], [0.23, 0.23, 0.06]],
  sign: [[0, 4.85, -7.7], [2.6, 0.52, 0.12]],
  clock: [[0, 3.0, -7.8], [0.75, 0.75, 0.12]],
};

export const TAKES: Take[] = [
  {name: 'hook', why: 'open on the impossible machine, then push to the riddle', keys: [
    K(R.hook, 'prop:vault', 'MS', -22, 8, 40, {push: 1.06}),
    K(T('hook', 'unbreakable'), 'prop:plaque', 'CU', -12, 5, 36, {move: 'dolly', dur: 1.1, push: 1.08}),
  ]},
  {name: 'arrive', why: 'wide lobby, then track the kid as the owner notices him', keys: [
    K(R.arrive, ['kid', 'shopper2'], 'WS', 8, 10, 44, {push: 1.04}),
    K(T('arrive', 'owner'), ['kid', 'shopper2'], 'MS', -16, 5, 40, {move: 'arc', dur: 1.4, push: 1.06}),
  ]},
  {name: 'challenge', why: 'the laugh, then the kid’s quiet answer', keys: [
    K(R.challenge, ['kid', 'shopper2'], 'MS', -12, 5, 40),
    K(T('challenge', 'A'), 'shopper2', 'MCU', 18, 4, 36, {push: 1.07}),
    K(T('challenge', 'I'), 'kid', 'MCU', -20, 3, 36, {move: 'pan', dur: 0.6}),
  ]},
  {name: 'puzzle', why: 'the three tokens and the question nobody read properly', keys: [
    K(R.puzzle, 'prop:tray', 'CU', -24, 18, 38, {push: 1.05}),
    K(T('puzzle', 'plaque'), 'prop:plaque', 'CU', -10, 6, 34, {move: 'dolly', dur: 1.0}),
  ]},
  {name: 'tries', why: 'two failures, then the owner’s tiny tell', keys: [
    K(R.tries, ['man', 'woman', 'shopper2'], 'MS', 6, 7, 42),
    K(T('tries', 'Nothing.'), 'prop:vault', 'MS', -18, 6, 38, {push: 1.05}),
    K(T('tries', 'noticed.'), 'shopper2', 'MCU', 22, 4, 36, {move: 'arc', dur: 0.9}),
  ]},
  {name: 'notice', why: 'the mirror, the hand, the realisation', keys: [
    K(R.notice, 'prop:mirror', 'CU', -16, 18, 34, {push: 1.08}),
    K(T('notice', 'straightened'), 'shopper2', 'MCU', 20, 3, 36, {push: 1.04}),
    K(T('notice', 'Not'), 'kid', 'MCU', -18, 4, 36, {move: 'dolly', dur: 1.0, push: 1.06}),
  ]},
  {name: 'solve', why: 'light hits the dial; pull back as the vault opens', keys: [
    K(R.solve, 'kid', 'MCU', -14, 5, 38, {push: 1.05}),
    K(T('solve', 'Chandelier'), 'prop:mirror', 'CU', -20, 20, 32, {push: 1.10}),
    K(T('solve', 'TRUTH.'), 'prop:vault', 'FS', 8, 8, 42, {move: 'pullpush', dur: 1.2, push: 1.12}),
  ]},
  {name: 'stunned', why: 'two reactions in the silence', keys: [
    K(R.stunned, 'shopper2', 'MCU', 20, 4, 36, {push: 1.06}),
    K(T('stunned', 'No,'), 'kid', 'MCU', -18, 3, 36, {push: 1.04}),
  ]},
  {name: 'twist', why: 'the key, the staff, the kid, the new sign', keys: [
    K(R.twist, ['kid', 'shopper2'], 'MS', -8, 6, 40),
    K(T('twist', 'staff.'), ['man', 'woman'], 'MS', 14, 6, 40, {move: 'pan', dur: 0.7}),
    K(T('twist', 'apply.'), 'kid', 'MCU', -16, 4, 36, {push: 1.06}),
    K(T('twist', 'sign.'), 'prop:sign', 'FS', 2, 4, 44, {move: 'dolly', dur: 1.0}),
  ]},
];

export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
