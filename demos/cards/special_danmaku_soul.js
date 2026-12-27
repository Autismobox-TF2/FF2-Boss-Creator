// During the round the boss keeps changing into another class with other weapons
import { COLORS as C, during, land, mix, part } from '../kit.js';
import { bow, launcher, sword } from '../things.js';

export default {
  seconds: 5, still: 2.6,
  draw(s, t) {
    const NOW = [1.3, 2.7, 4.1], n = NOW.filter(v => t >= v).length, form = [['soldier', launcher], ['demoman', sword], ['sniper', bow], ['soldier', launcher]][n], since = n ? t - NOW[n - 1] : t;
    s.man([1.9, 1.7], { kind: form[0], team: 'blu', look: 0.8, reach: n === 1 ? during(since, 0.45, 0.8, 0.15) * 0.4 + 0.6 : 1, hold: b => b.at(0, 0, form[1], { size: 1.3 }) }, { size: 1.25, squash: n ? -land(since) : 0 });
    NOW.forEach(v => s.puff([1.9, 1.7], t - v + 0.08, C.purple, 1.4));
    s.rocket([2.8, 1.7, 0.6], [5.9, 1.7, 0.6], t, 0.5, 1.2);
    if (n === 1 && since > 0.5 && since < 0.8) s.thing([2.9, 1.8, 0.6], b => { b.c.beginPath(); b.c.arc(-0.3, 0, 0.55, -0.9, 0.9); b.c.lineWidth = 0.07; b.c.strokeStyle = C.white; b.c.stroke(); }, { alpha: 1 - part(since, 0.55, 0.8), front: 1 });
    if (n === 2) { const p = part(since, 0.55, 0.95); if (p > 0 && p < 1) s.thing([mix(2.9, 5.9, p), 1.7, 0.62], b => b.line([[-0.2, 0], [0.2, 0]], 0.03, C.khaki).shape([[0.2, -0.04], [0.3, 0], [0.2, 0.04]], C.metalLight)); }
  },
};
