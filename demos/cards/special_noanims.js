// A custom model glides around without moving its arms and legs
import { wave } from '../kit.js';
import { buster } from '../things.js';

export default {
  seconds: 4, still: 1.8,
  draw(s, t) {
    const p = t / 4, x = 2.5 + Math.sin(p * 6.283) * 1.5, left = Math.cos(p * 6.283) < 0;
    s.boss([x, 1.2], { look: left ? -0.8 : 0.8, step: wave(t, 0.4), arms: 0.1 });
    s.thing([5 - x, 2.4], b => { buster(b); }, { shadow: 0.36, size: 0.95 });
  },
};
