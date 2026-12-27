// The boss shoots a slow ball that goes through enemies, and then appears where the ball is
import { during, land, mix, part, wave } from '../kit.js';
import { gift } from '../things.js';

export default {
  seconds: 4.4, still: 1.6,
  draw(s, t) {
    const fly = part(t, 0.7, 2.6), x = mix(1.3, 4.1, fly), there = t >= 2.65;
    s.boss(there ? [4.1, 1.7] : [0.8, 1.7], { look: there ? -0.8 : 0.8, reach: there ? 0 : during(t, 0.5, 0.9, 0.2) }, { squash: there ? -land(t - 2.65) : 0 });
    s.puff([0.8, 1.7], t - 2.6); s.puff([4.1, 1.7], t - 2.6);
    s.hurt([2.6, 1.7], { kind: 'pyro' }, t - 1.55);
    if (t > 0.7 && !there) s.thing([x, 1.7, 0.45 + wave(t, 0.7, 0.05)], gift, { shadow: 0.2, turn: wave(t, 0.7, 0.25), front: 0.2 });
  },
};
