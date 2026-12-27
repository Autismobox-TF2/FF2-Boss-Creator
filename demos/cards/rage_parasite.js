// A parasite sits on a player, hurts them, and jumps to the next one who comes close
import { COLORS as C, during, go, land, mix, part, wave } from '../kit.js';

const WHO = [[1.9, 1.3, 'engineer'], [3.1, 2.1, 'soldier'], [4.2, 1.2, 'scout']], JUMPS = [0.9, 2.2, 3.5];
const bug = (b, t) => { for (const x of [-1, 1]) for (const y of [-0.06, 0.02, 0.1]) b.line([[0, y], [x * 0.17, y + wave(t + y * 9, 0.2, 0.03)]], 0.03, '#3d5c1f'); b.oval(0, 0.02, 0.1, 0.14, '#5c8a2e').circle(0, -0.12, 0.07, '#7fb440').circle(-0.03, -0.14, 0.02, C.red).circle(0.03, -0.14, 0.02, C.red); };

export default {
  seconds: 5.4, still: 1.9,
  draw(s, t) {
    s.boss([0.7, 1.9], { look: 0.8, reach: during(t, 0.5, 0.9, 0.2) });
    const on = JUMPS.findLastIndex(j => t >= j), away = go(t, 2, 2.2);
    WHO.forEach(([x, y, kind], n) => s.hurt([x, y], { kind }, [0.4, 0.75, 1.1].map(h => t - JUMPS[n] - h), { tint: [C.heal, on === n ? 0.25 : 0] }));
    const from = on > 0 ? WHO[on - 1] : [0.9, 1.9], p = on < 0 ? 0 : part(t, JUMPS[on], JUMPS[on] + 0.35), to = WHO[Math.max(on, 0)];
    if (on >= 0) s.thing([mix(from[0], to[0], p), mix(from[1], to[1], p), 0.5 + 3 * p * (1 - p)], b => bug(b, t), { front: 0.6, squash: land(t - JUMPS[on] - 0.35), size: 1.3 });
  },
};
