// A ball of lightning appears, and strikes everyone close to it
import { COLORS as C, during, go, land, wave } from '../kit.js';

export default {
  seconds: 4.2, still: 1.9,
  draw(s, t) {
    const on = go(t, 0.7, 1) * (1 - go(t, 3.2, 3.5)), at = [2.7, 1.6, 0.7 + wave(t, 1.1, 0.05)];
    const WHO = [[3.8, 0.9, 'soldier'], [4, 2.2, 'medic'], [2.2, 2.6, 'spy']];
    s.boss([0.8, 1.7], { look: 0.8, reach: during(t, 0.45, 1.2, 0.25) }, { squash: land(t - 0.75) * 0.5 });
    WHO.forEach(([x, y, kind], n) => {
      const hits = [1.2, 1.9, 2.6].map(h => h + n * 0.2);
      s.hurt([x, y], { kind }, hits.map(h => t - h));
      for (const h of hits) if (t > h && t < h + 0.18) s.zap(at, [x, y, 0.5], t, n + 1, 0.08, C.iceDark);
    });
    s.thing(at, b => {
      b.circle(0, 0, 0.36, C.iceDark).circle(0, 0, 0.28, C.ice).circle(0, 0, 0.17, C.white);
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + Math.floor(t / 0.08) * 0.9; b.line([[Math.cos(a) * 0.3, Math.sin(a) * 0.3], [Math.cos(a + 0.3) * 0.42, Math.sin(a + 0.3) * 0.42], [Math.cos(a + 0.1) * 0.52, Math.sin(a + 0.1) * 0.52]], 0.03, C.ice); }
    }, { size: on, shadow: 0.3, front: 1 });
  },
};
