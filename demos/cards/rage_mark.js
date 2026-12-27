// Players get marks, and each mark does something else
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 4.6, still: 1.8,
  draw(s, t) {
    const NOW = 1, GO = 2.3, LOT = [[2.5, 1.1, 'soldier', 0], [4, 1.2, 'medic', 1], [2.9, 2.5, 'scout', 1], [4.3, 2.4, 'heavy', 0]];
    s.boss([1, 1.7], { look: 0.8, arms: during(t, 0.5, 1.4) }, { squash: land(t - NOW) });
    LOT.forEach(([x, y, kind, m], n) => {
      const sign = m ? b => b.shape([[0, -0.17], [0.13, 0], [0, 0.17], [-0.13, 0]], C.red, 0.02) : b => b.circle(-0.08, 0.02, 0.09, C.black).circle(0.08, 0.02, 0.09, C.black).shape([[-0.15, -0.01], [0, -0.18], [0.15, -0.01]], C.black, 0.02).line([[0, 0.02], [0, 0.15]], 0.05, C.black);
      if (m) s.man([x, y], { kind, look: -0.8, arms: during(t, GO + 0.2, 3.8) }, { squash: land(t - NOW - 0.1) }); else s.fling([x, y], { kind, look: -0.8 }, t - GO - n * 0.06, n ? 1 : -1);
      if (t > NOW + n * 0.08 && (m || t < GO)) s.thing([x, y, 1.12], b => { b.box(-0.17, -0.23, 0.34, 0.46, C.white, 0.04); sign(b); }, { front: 3, squash: land(t - NOW - n * 0.08) });
      if (!m) s.explosion([x, y, 0.3], t - GO - n * 0.06, 1.3, n); else s.heal([x, y], t - GO, 0.8);
    });
  },
};
