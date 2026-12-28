// Lightning strikes a player, who then gets shocked over and over
import { COLORS as C, during, part } from '../kit.js';

export default {
  unit: 66, seconds: 4.4, still: 1,
  draw(s, t) {
    const NOW = 0.9, SHOCKS = [2, 3.1], on = SHOCKS.find(h => t > h && t < h + 0.45);
    s.hurt([2.5, 1.7], { kind: 'heavy', look: 0 }, [t - NOW, ...SHOCKS.map(h => t - h)], { tint: [C.ice, on ? 0.35 : 0] });
    s.cover(C.white, during(t, NOW, NOW + 0.05, 0.06) * 0.35);
    if (t > NOW && t < NOW + 0.35) { s.zap([2.2, 1.7, 3.2], [2.5, 1.7, 0.8], t, 1, 0.16, C.fireLight); s.zap([2.9, 1.6, 3.2], [2.5, 1.7, 0.6], t, 2, 0.1, C.fireLight); s.ring([2.5, 1.7], (t - NOW) * 3, C.fireLight, 1 - part(t, NOW, NOW + 0.35), 0.08); }
    if (on) for (const i of [0, 1, 2]) s.zap([2.5 + Math.cos(i * 2.1) * 0.4, 1.8, 0.2 + i * 0.25], [2.5 - Math.cos(i * 2.1) * 0.4, 1.8, 0.45 + i * 0.25], t, i + 5, 0.06, C.iceDark);
    s.bar([2.5, 1.7], 1 - (t > NOW ? 0.25 : 0) - SHOCKS.filter(h => t > h + 0.2).length * 0.15, C.heal, 1.35);
  },
};
