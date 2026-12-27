// The boss flies up, drops from the sky as a bomb that can be steered, and is back after it explodes
import { COLORS as C, during, ease, go, land, mix, part } from '../kit.js';
import { bomb } from '../things.js';

export default {
  unit: 70, seconds: 5, still: 2.1,
  draw(s, t) {
    const HIT = 2.6, up = part(t, 0.7, 1.1), p = part(t, 1.4, HIT), x = mix(2, 3.8, ease(p)), at = [3.8, 1.7];
    if (t < 1.1) s.boss([1, 1.7, up * up * 3.4], { arms: up, crouch: during(t, 0.4, 0.65, 0.2) * (up ? 0 : 1) }, { squash: up ? -0.2 : 0 });
    s.crumbs([1, 1.8], t - 0.7, [C.groundLight, C.groundDark], { spread: 0.7, size: 0.05 });
    s.ring([x, 1.7], 0.5 - p * 0.2, C.red, t > 1.4 && t < HIT ? 1 : 0, 0.06);
    if (t > 1.4 && t < HIT) s.thing([x, 1.7, 3.6 * (1 - p)], bomb, { size: 2, shadow: 0.3, turn: Math.cos(p * 3.14) * 0.35, front: 0.5 });
    s.explosion([...at, 0.2], t - HIT, 2.4, 2);
    s.fling([4.2, 1.4], { kind: 'soldier', look: -0.8, arms: go(t, 1.8, 2.1) }, t - HIT); s.fling([3.4, 2.2], { kind: 'pyro', look: 0.8, arms: go(t, 1.9, 2.2) }, t - HIT, -1);
    s.puff([1, 1.7], t - 3.4); if (t > 3.45) s.boss([1, 1.7], { look: 0.8 }, { squash: -land(t - 3.45) });
  },
};
