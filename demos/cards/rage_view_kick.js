// The gun of a player jumps up with every shot, and so does the view
import { COLORS as C, mix, part, during } from '../kit.js';
import { minigun } from '../things.js';

export default {
  seconds: 4.2, still: 1.7,
  draw(s, t) {
    const SHOTS = [1.2, 1.7, 2.2, 2.7, 3.2], last = Math.min(...SHOTS.map(h => t - h).filter(v => v >= 0), 9), kick = last < 0.4 ? (1 - part(last, 0, 0.4)) ** 2 : 0;
    s.effect([1.4, 1.7], t - 0.5);
    s.man([1.4, 1.7], { kind: 'heavy', look: 0.8, reach: 1 - kick * 0.4, hold: minigun, aim: -kick * 0.9 }, { turn: -kick * 0.18 });
    for (const [n, h] of SHOTS.entries()) { const p = part(t, h, h + 0.35); if (p > 0 && p < 1) s.thing([mix(2.2, 4.8, p), 1.7, 0.6 + p * (0.4 + (n % 3) * 0.5)], b => b.line([[0, 0], [0.16, -0.03 - (n % 3) * 0.03]], 0.05, C.fireLight)); }
    s.man([4.3, 1.9], { kind: 'soldier', team: 'blu', look: -0.8 });
    s.thing([1.4, 1.7, 1.45 + kick * 0.35], b => { b.c.beginPath(); b.c.arc(0, 0, 0.13, 0, 7); b.c.lineWidth = 0.035; b.c.strokeStyle = C.heal; b.c.stroke(); b.circle(0, 0, 0.03, C.heal); }, { front: 5, alpha: during(t, 0.8, 3.7) });
  },
};
