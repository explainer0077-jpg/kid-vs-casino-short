// Casino story light: warm, controlled luxury. The whole short plays as one golden interior.
import type {Tod} from '../../engine/look/look';
export const TOD: [number, Tod][] = [[0, 'golden']];
export const INTERIOR = {
  shots: ['hook', 'arrive', 'challenge', 'puzzle', 'tries', 'notice', 'solve', 'stunned', 'twist'],
  centre: [0, 0] as [number, number],
  pool: [0, 1.0, 0.7] as [number, number, number],
  lamp: [0, 4.3, 0.6] as [number, number, number],
  lampPt: [0, 4.1, 0.6] as [number, number, number],
  cool: [-4.5, 3.0, 2.0] as [number, number, number],
  warm: [0, 4.6, 0.6] as [number, number, number],
};
/** no blue night mood — the twist is told by performance and light, not a colour swap */
export const MOOD = (_f: number) => 0;
