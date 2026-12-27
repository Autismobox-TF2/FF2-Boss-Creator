// The boss is always light: it jumps high and comes down slowly
import { hop, land, wave } from '../kit.js';

export default {
  unit: 64, seconds: 4, still: 1.6,
  draw(s, t) {
    const LOW = [0.5, 1.1], HIGH = [0.5, 3];
    s.man([3.9, 1.7, hop(t, 0.5, 0.95, 0.35) + hop(t, 1.3, 1.75, 0.35) + hop(t, 2.1, 2.55, 0.35)], { kind: 'soldier', look: -0.5 }, { squash: [0.95, 1.75, 2.55].reduce((m, h) => m + land(t - h) * 0.6, 0) });
    s.boss([1.6, 1.7, hop(t, ...HIGH, 1.4)], { look: 0.5, arms: hop(t, ...HIGH, 0.6) }, { squash: land(t - 3), turn: hop(t, ...HIGH, 1) * wave(t, 2, 0.1) });
  },
};
