// A limited button gets three uses, and every press takes one
import { COLORS as C, during, land } from '../kit.js';
import { key } from '../things.js';

export default {
  seconds: 5, still: 1.6,
  draw(s, t) {
    const GET = 0.8, USE = [1.9, 2.7, 3.5], left = t < GET ? 0 : 3 - USE.filter(v => t >= v).length, down = Math.max(...USE.map(v => during(t, v - 0.1, v + 0.15, 0.1)));
    s.boss([1.6, 1.7], { look: 0.6, arms: during(t, 0.4, 1.1) + down * 0.7 }, { squash: land(t - GET) + USE.reduce((m, v) => m + land(t - v), 0) });
    USE.forEach(v => s.effect([1.6, 1.7], t - v));
    s.thing([3.7, 2.1, 0.1], b => key(b, down, left ? down > 0.5 ? C.fireLight : C.white : C.metal), { size: 2.4 });
    for (let i = 0; i < 3; i++) s.thing([3.15 + i * 0.55, 2.1, 1], b => b.circle(0, 0, 0.17, C.metalDark).circle(0, 0, 0.12, i < left ? C.fire : C.black), { front: 1, squash: i < left ? land(t - GET - i * 0.08) : land(t - (USE[2 - i] ?? 9)) });
  },
};
