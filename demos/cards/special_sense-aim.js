// A Sniper aims at the boss, and becomes the target
import { COLORS as C, during, go, land, mix } from '../kit.js';
import { crosshair, gun } from '../things.js';

export default {
  seconds: 4.6, still: 2.3,
  draw(s, t) {
    const NOW = 1.6, at = [4.3, 1.8], on = t > 0.7 && t < 3.8, end = [mix(2.2, 1.35, go(t, 0.7, NOW)), 1.8, mix(1.5, 0.85, go(t, 0.7, NOW))];
    s.boss([1.2, 1.7], { look: t < NOW + 0.1 ? -0.6 : 0.8, arms: during(t, NOW + 0.1, 2.7) * 0.5 }, { squash: land(t - NOW - 0.1) });
    s.man(at, { kind: 'sniper', look: -0.8, hold: gun, big: 1.3 });
    if (on) { s.beam([3.8, 1.85, 0.42], end, 0.025, C.red, C.red, 0.6); s.thing(end, b => b.circle(0, 0, 0.13, '#ff6a5e55').circle(0, 0, 0.07, C.red), { front: 5 }); }
    s.effect(at, t - NOW - 0.2); s.sign(at, c => crosshair(c, C.red), t - NOW - 0.2, { long: 2, high: 1.3, size: 1.6 });
  },
};
