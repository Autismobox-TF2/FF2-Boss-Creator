// A line of pumpkins grows in front of a player, and they explode one by one
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 4.6, still: 2,
  draw(s, t) {
    const N = [0, 1, 2, 3, 4], UP = n => 0.9 + n * 0.2, BOOM = n => 2.3 + n * 0.2, pumpkin = b => b.oval(-0.13, -0.17, 0.12, 0.17, C.fire).oval(0.13, -0.17, 0.12, 0.17, C.fire).oval(0, -0.17, 0.13, 0.18, '#f59a4a').line([[0, -0.34], [0.04, -0.43]], 0.06, C.healDark).shape([[-0.12, -0.2], [-0.04, -0.2], [-0.08, -0.27]], C.black).shape([[0.12, -0.2], [0.04, -0.2], [0.08, -0.27]], C.black).line([[-0.1, -0.1], [-0.03, -0.07], [0.03, -0.1], [0.1, -0.07]], 0.03, C.black);
    s.man([0.6, 1.7], { kind: 'demoman', look: 0.8, right: during(t, 0.5, 1.8, 0.2) }, { squash: land(t - 0.8) * 0.5 });
    for (const n of N) { const at = [1.4 + n * 0.62, 1.7]; if (t > UP(n) && t < BOOM(n)) s.thing(at, pumpkin, { shadow: 0.22, squash: land(t - UP(n)), size: 1.1 }); s.crumbs(at, t - UP(n), [C.groundDark, C.earth], { seed: n }); s.explosion([...at, 0.2], t - BOOM(n), 1, n + 1); }
    s.hurt([3.7, 1.2], { kind: 'heavy', team: 'blu' }, [t - BOOM(3), t - BOOM(4)]);
  },
};
