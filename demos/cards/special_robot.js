// The boss makes robot sounds, and seems to be a machine
import { COLORS as C, land, mix, part } from '../kit.js';
import { note } from '../things.js';

export default {
  seconds: 4, still: 1.8,
  draw(s, t) {
    const stomp = Math.floor(t / 0.5), p = t / 0.5 % 1, x = mix(1, 4, part(t, 0.3, 3.6));
    s.boss([x, 1.7], { look: 0.8, step: stomp % 2 ? 1 - p : p - 1, arms: 0.15 }, { tint: [C.metalLight, 0.6], squash: land(p * 0.5) * 0.5 });
    s.thing([x + 0.06, 1.7, 1.07], b => { b.circle(-0.06, 0, 0.05, C.iceDark).circle(0.06, 0, 0.05, C.iceDark); }, { front: 1 });
    for (const i of [0, 1]) { const at = (stomp - i) * 0.5, q = (t - at) / 0.9; if (at > 0.2 && q < 1) s.thing([mix(1, 4, part(at, 0.3, 3.6)) + (i ? -0.5 : 0.5), 1.7, 1.4 + q * 0.4], b => note(b, C.iceDark), { size: 1.2, alpha: 1 - q, front: 2, squash: land(t - at) }); }
    s.crumbs([x, 1.8], p * 0.5, [C.groundLight, C.groundDark], { spread: 0.5, seed: stomp, count: 6 });
  },
};
