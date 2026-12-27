// More and more pictures cover the screen, faster and faster
import { COLORS as C, chance, during, go, land } from '../kit.js';
import { painting } from '../things.js';

export default {
  seconds: 5, still: 3,
  draw(s, t) {
    const AT = [1, 1.6, 2.1, 2.5, 2.85, 3.1, 3.3, 3.45, 3.6, 3.75, 3.9], gone = go(t, 4.4, 4.6), SPOTS = [[130, 90], [340, 150], [240, 60], [90, 190], [390, 70], [230, 180], [60, 60], [420, 200], [160, 130], [320, 90], [240, 128]];
    s.boss([1.2, 1.7], { look: 0.8, arms: during(t, 0.5, 1.2) }, { squash: land(t - 0.95) * 0.6 });
    s.man([3.4, 1.5], { kind: 'heavy', look: -0.6, arms: go(t, 1.6, 2) * 0.8 });
    s.screen(b => { b.c.globalAlpha = 1 - gone; AT.forEach((v, n) => { const p = t - v; if (p > 0) b.at(SPOTS[n][0], SPOTS[n][1], c => painting(c, [C.blu, C.red, C.heal, C.purple][n % 4]), { size: (n === 10 ? 330 : 170) * go(p, 0, 0.12, 0.5, 1) * (1 + land(p - 0.08)), turn: (chance(n) - 0.5) * 0.4 }); }); });
  },
};
