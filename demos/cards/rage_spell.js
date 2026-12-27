// The boss casts a Halloween spell, here a fireball
import { COLORS as C, during, flame, land, mix, part } from '../kit.js';

export default {
  seconds: 3.6, still: 1.4,
  draw(s, t) {
    const p = part(t, 0.9, 1.6), x = mix(1.7, 4, p);
    s.boss([0.8, 1.7], { look: 0.8, reach: during(t, 0.6, 1.2, 0.2), left: during(t, 0.3, 1.1) }, { squash: land(t - 0.9) * 0.5 });
    if (t > 0.45 && t < 0.9) s.thing([1.35, 1.7, 0.9], b => b.circle(0, 0, 0.2 * part(t, 0.45, 0.9), C.purple).circle(0, 0, 0.1 * part(t, 0.45, 0.9), C.white), { front: 1 });
    if (p > 0 && p < 1) { s.thing([x, 1.7, 0.7], b => { b.circle(0, 0, 0.2, C.fire).circle(0.03, 0, 0.12, C.fireLight); b.at(-0.12, 0, c => flame(c, t), { turn: -1.57, size: 1.5 }); }, { front: 1, shadow: 0.16 }); }
    s.explosion([4, 1.7, 0.4], t - 1.6, 1.5, 2);
    s.hurt([4.1, 1.7], { kind: 'soldier' }, [1.62, 2.1, 2.6].map(h => t - h));
    if (t > 1.65) s.burn([4.1, 1.7], t, 1 - part(t, 2.8, 3));
  },
};
