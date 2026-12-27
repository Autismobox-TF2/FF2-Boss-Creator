// A loudspeaker comments on what happens
import { COLORS as C, during, land, part, wave } from '../kit.js';

export default {
  seconds: 4.4, still: 1.9,
  draw(s, t) {
    const TALK = [1.2, 3], on = Math.max(...TALK.map(v => during(t, v, v + 1, 0.12))), HIT = 2.8;
    s.thing([4.2, 1], b => { b.line([[0, 0], [0, -1.35]], 0.1, C.metalDark).oval(0, 0.02, 0.22, 0.1, C.metalDark); b.at(0, -1.4, c => c.shape([[0.2, -0.12], [-0.25, -0.3], [-0.25, 0.3], [0.2, 0.12]], C.metalLight, 0.03).oval(-0.27, 0, 0.09, 0.31, C.metalDark).box(0.18, -0.14, 0.16, 0.28, C.metal, 0.03), { turn: on * wave(t, 0.12, 0.05), size: 1 + on * 0.08 }); }, { shadow: 0.25 });
    for (const v of TALK) for (const i of [0, 1, 2]) { const p = part(t, v + i * 0.25, v + 0.6 + i * 0.25); if (p > 0 && p < 1) s.thing([3.75 - p * 1.1, 1, 1.4], b => { b.c.beginPath(); b.c.arc(0.3, 0, 0.3 + p * 0.35, 2.5, 3.8); b.c.lineWidth = 0.06; b.c.strokeStyle = C.white; b.c.stroke(); }, { alpha: 1 - p, front: 2 }); }
    s.puff([1, 1.8], t - 0.85, C.ice); if (t > 0.9) s.boss([1, 1.8], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12) }, { squash: -land(t - 0.9) });
    s.fling([2.4, 1.85], { kind: 'scout', look: -0.8 }, t - HIT);
  },
};
