// Fire doesn't stick to the boss, but it does to others
import { COLORS as C, during, go, mix, part, wave } from '../kit.js';
import { flamer, guard, leftward } from '../things.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const on = during(t, 0.6, 2.6, 0.2);
    s.boss([1.4, 1.35], { look: 0.8 });
    s.man([1.5, 2.5], { kind: 'soldier', team: 'blu', look: 0.8, arms: go(t, 1.1, 1.3) * (1 - part(t, 3.9, 4)), step: t > 1.1 ? wave(t, 0.25) : 0 });
    if (t > 1.1) s.burn([1.5, 2.5], t, 1);
    [[1.35], [2.5]].forEach(([y], n) => { s.man([4.2, y], { kind: 'pyro', look: -0.8, reach: 0, reachLeft: 0, arms: 0 }); s.thing([3.75, y + 0.05, 0.42], leftward(flamer), {}); if (on > 0) for (let i = 0; i < 6; i++) { const p = (t * 1.8 + i / 6) % 1; s.thing([mix(3.2, n ? 1.8 : 1.95, p), y, 0.45], b => b.circle(0, 0, 0.08 + p * 0.12, i % 2 ? C.fire : C.fireLight), { alpha: on * (1 - p * 0.5), front: 0.2 }); } });
    if (on) s.crumbs([1.85, 1.35, 0.5], (t - 0.8) % 0.4, [C.fire, C.fireLight], { seed: Math.floor(t * 2.5), spread: 0.4 });
    s.sign([1.4, 1.35], guard, t - 1, { long: 1.9, high: 1.6, size: 1.1 });
  },
};
