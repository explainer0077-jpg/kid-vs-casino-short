// Solids for the logic/framing checkers. The puzzle props are the camera's subjects, so they
// must not also be registered as occluders (that would flag "prop behind itself"). The camera
// lives inside the lobby, so walls are not boxes either.
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];  // nobody walks through furniture in this story
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
