// A crocodile comes out of the ground and snaps at everyone there
import { COLORS as C, during, go, land, part } from '../kit.js';

export default {
  seconds: 4, still: 1.75,
  draw(s, t) {
    const UP = 1.5, SNAP = 1.75, z = go(t, UP, SNAP) - go(t, 2.5, 2.8), open = t < SNAP ? 1 : 1 - part(t, SNAP, SNAP + 0.08), jaw = (b, way) => b.shape([[0, 0], [-0.75, way * (0.12 + open * 0.5)], [-0.8, way * (0.02 + open * 0.45)], [0, way * -0.05]], '#5c7a3a', 0.05).shape([-0.62, -0.46, -0.3].flatMap(x => [[x - 0.05, way * open * -x * 0.55], [x, way * (open * -x * 0.55 - 0.1)], [x + 0.05, way * open * -x * 0.55]]), C.white);
    s.spotOn([2.7, 1.8], 0.95 * during(t, 0.7, 2.9, 0.25), C.dark, 0.85);
    s.man([2.7 - 1.9 * go(t, 0.6, 1.4), 1.8 + 0.4 * go(t, 0.6, 1.4)], { kind: 'soldier', look: -0.8 });
    if (z > 0) s.thing([2.7, 1.8, -0.35 + z * 0.35], b => b.at(0, 0, c => { c.box(-0.28, -0.75, 0.56, 0.75, '#5c7a3a', 0.12).box(-0.16, -0.7, 0.32, 0.7, '#a9b06a', 0.08).at(0.15, -0.75, h => { jaw(h, -1); jaw(h, 1); h.circle(0.02, -0.16, 0.08, C.fireLight).circle(0.01, -0.16, 0.035, C.black); }, { turn: 0.5 }); }, { high: z, wide: 1.25 }), { front: 0.5, squash: land(t - SNAP) });
    s.fling([2.3, 1.6], { kind: 'heavy', team: 'blu', look: 0.5 }, t - SNAP, -1); s.fling([3.3, 1.5], { kind: 'scout', team: 'blu', look: -0.5 }, t - SNAP);
    s.crumbs([2.7, 1.8], t - UP, [C.groundDark, C.earth], { spread: 1, size: 0.07 });
  },
};
