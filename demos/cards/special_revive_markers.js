// A Medic heals the marker of a dead player, who comes back
import { COLORS as C, during, go, land, mix, part, wave } from '../kit.js';
import { leftward, marker, medigun } from '../things.js';

export default {
  seconds: 5, still: 2.8,
  draw(s, t) {
    const HIT = 0.9, BACK = 3.5, at = [2.7, 1.7], on = t > 2 && t < BACK, x = mix(4.8, 4, go(t, 1.3, 1.9));
    s.boss([mix(1.4, 0.5, go(t, 1.2, 1.9)), 1.7], { look: t < 1.2 ? 0.8 : -0.6, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12), step: t > 1.2 && t < 1.9 ? wave(t, 0.35) : 0 });
    if (t < BACK) s.fling(at, { kind: 'heavy', look: -0.8 }, t - HIT);
    if (t > HIT + 0.3 && t < BACK) s.thing(at, marker, { shadow: 0.24, size: 1.4, squash: land(t - HIT - 0.35) });
    s.man([x, 1.7], { kind: 'medic', look: -0.8, step: t > 1.3 && t < 1.9 ? wave(t, 0.3) : 0 }); s.thing([x - 0.35, 1.75, 0.42], leftward(medigun), { front: 0.1 });
    if (on) { s.beam([x - 0.7, 1.75, 0.42], [2.8, 1.75, 0.4], 0.1 + wave(t, 0.3, 0.02), C.red, '#f0a8a0'); s.bar(at, part(t, 2, BACK), C.heal, 0.95, 1, 0.8); }
    if (t >= BACK) s.man(at, { kind: 'heavy', look: 0.8, arms: during(t, BACK, 4.4) }, { squash: -land(t - BACK) });
    s.puff(at, t - BACK + 0.06, C.white); s.heal(at, t - BACK, 0.5);
  },
};
