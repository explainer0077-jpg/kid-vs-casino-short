// Reproduces Character's failing line exactly (EXPR[p.expr].e) for the two reported frames.
import * as THREE from 'three';
import {stage} from '../src/videos/03_casino/stage';
import {computePose as poseLite} from '../src/engine/chars/rig';
import {computePose as poseFull} from '../src/engine/chars_full/rig';
import {EXPR} from '../src/engine/chars/charparts';
import {EXPR as EXPRF} from '../src/engine/chars_full/charparts';
import {viewOf} from '../src/engine/camera/camera';
const cam = new THREE.Vector3(0, 2, 8);
for (const f of [513, 855]) {
  const st = stage(f);
  for (const rig of ['lite', 'full'] as const) {
    const pose = rig === 'lite' ? poseLite : poseFull;
    const table = rig === 'lite' ? EXPR : EXPRF;
    for (const c of st.people) {
      const view = viewOf(c, cam, null).view, dir = view === 'side' ? 1 : 1;
      const p = pose(c, f, view, dir, cam);
      const ex = (table as any)[p.expr];
      if (!ex) throw new Error(`${rig} frame ${f} ${c.who}: EXPR[${p.expr}] is undefined`);
      void ex.e; // the exact property read that crashed CI
    }
  }
  console.log(`frame ${f}: ${st.people.length} characters OK in both lite and full rigs (EXPR[p.expr].e readable)`);
}
