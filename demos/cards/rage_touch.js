// The boss runs through the players, and everyone it touches gets hurt
import { COLORS as C, ease, go, mix, part, wave } from '../kit.js';

export default {
  seconds: 3.8, still: 1.6,
  draw(s, t) {
    const p = part(t, 0.6, 2.4), x = mix(0.4, 4.6, ease(p)), run = p > 0 && p < 1;
    s.boss([x, 1.7], { look: 0.8, step: run ? wave(t, 0.3) : 0, arms: run ? 0.25 : 0 }, { outline: run ? C.red : null, front: 0.1 });
    [[1.7, 1.6, 'soldier'], [2.6, 1.9, 'medic'], [3.5, 1.6, 'spy']].forEach(([px, y, kind], n) => s.hurt([px, y + (n % 2 ? 0.35 : -0.35) * go(x, px - 0.35, px)], { kind }, x > px - 0.3 ? t - [1.2, 1.5, 1.8][n] : -1));
  },
};
