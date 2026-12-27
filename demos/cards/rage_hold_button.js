// Holding the button longer starts something stronger
import { COLORS as C, during, go, land, part } from '../kit.js';
import { bolt, mouse } from '../things.js';

export default {
  seconds: 5.4, still: 3.8,
  draw(s, t) {
    const A = [0.6, 0.9], B = [2.2, 3.7], held = t < 1.6 ? part(t, ...A) * 0.3 * (1 - part(t, 1.1, 1.3)) : part(t, ...B) * (1 - part(t, 4, 4.2)), down = Math.max(during(t, A[0] - 0.05, A[1], 0.08), during(t, B[0] - 0.05, B[1], 0.08));
    s.boss([1.5, 1.7], { look: 0.5, crouch: held * 0.7, arms: during(t, 0.9, 1.3) * 0.6 + during(t, 3.7, 4.7) }, { squash: land(t - 0.9) * 0.5 + land(t - 3.7) });
    s.thing([3.7, 2.1, 0.1], b => mouse(b, -1, down > 0.5), { size: 2.6 }); s.bar([3.7, 2.1], held, held >= 1 ? C.fireLight : C.fire, 1.05, 1, 1.4);
    s.sign([1.5, 1.7], bolt, t - 0.9, { long: 0.8, size: 1.2 });
    s.effect([1.5, 1.7], t - 3.7); s.explosion([1.5, 1.9, 0.4], t - 3.7, 2.2); s.ring([1.5, 1.7], go(t, 3.7, 4.2) * 2.2, C.fire, t > 3.7 ? 1 - part(t, 3.9, 4.3) : 0, 0.12);
  },
};
