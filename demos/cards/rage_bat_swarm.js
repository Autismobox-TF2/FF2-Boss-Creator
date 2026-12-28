// A player turns into a swarm of bats and back again
import { COLORS as C, chance, go, land, part, wave } from '../kit.js';

export default {
  seconds: 5, still: 2.2,
  draw(s, t) {
    const IN = 1, OUT = 3.6, on = t > IN && t < OUT, x = go(t, 1.3, 3.4, 1.3, 3.5), wing = (b, up) => b.shape([[0, 0], [-0.14, -0.1 * up], [-0.24, 0.02], [-0.12, 0.03]], C.dark, 0.012).shape([[0, 0], [0.14, -0.1 * up], [0.24, 0.02], [0.12, 0.03]], C.dark, 0.012).circle(0, 0, 0.05, C.black).circle(-0.018, -0.01, 0.012, C.red).circle(0.018, -0.01, 0.012, C.red);
    if (!on) s.man([x, 1.7], { kind: 'medic', look: 0.6, right: t < IN ? part(t, 0.6, IN) : 0 }, { squash: land(t - OUT) });
    if (on) for (let i = 0; i < 13; i++) { const a = i * 2.4 + t * (2.4 + chance(i)), r = (0.2 + chance(i + 7) * 0.65) * go(t, IN, IN + 0.3); s.thing([x + Math.cos(a) * r, 1.7 + Math.sin(a) * r * 0.6, 0.35 + chance(i + 3) * 0.8 + wave(t + i, 0.7, 0.08)], b => wing(b, wave(t + i * 0.13, 0.22) + 0.4), { shadow: 0.1, size: 1.15 }); }
    s.puff([x, 1.7], t - IN, C.purple, 1.1); s.puff([x, 1.7], t - OUT, C.purple, 1.1);
    s.hurt([3.9, 1.4], { kind: 'heavy', team: 'blu' }, [t - 2.9, t - 3.3]);
  },
};
