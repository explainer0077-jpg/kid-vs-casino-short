import {InkPass} from '../src/engine/look/ink';
import {AOPass} from '../src/engine/look/premium';
import {LensBlur} from '../src/engine/look/ink';
const check = (name: string, proto: any) => {
  const t = typeof proto.dispose;
  console.log(`${name}.dispose: ${t}`);
  if (t !== 'function') throw new Error(`${name}.dispose is not a function`);
};
check('InkPass', InkPass.prototype);
check('AOPass', AOPass.prototype);
check('LensBlur', LensBlur.prototype);
