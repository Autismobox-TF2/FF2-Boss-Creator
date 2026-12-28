// A rocket falls down long before it reaches the enemy
import { land, mix } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 3.8, still: 1.6,
  draw(s, t) {
    const SHOTS = [0.9, 2];
    s.effect([0.9, 1.7], t - 0.4);
    s.man([0.9, 1.7], { kind: 'soldier', look: 0.8, reach: 1, hold: launcher, aim: -0.35 }, { squash: SHOTS.reduce((sum, h) => sum + land(t - h) * 0.4, 0) });
    for (const [n, h] of SHOTS.entries()) { s.flight(p => [mix(1.5, 2.9, p), 1.7, 0.6 + p * 0.9 - p * p * 1.45], t, h, h + 0.7); s.explosion([2.9, 1.75, 0.05], t - h - 0.7, 0.9, n + 1); }
    s.man([4.3, 1.7], { kind: 'heavy', team: 'blu', look: -0.8 });
  },
};
