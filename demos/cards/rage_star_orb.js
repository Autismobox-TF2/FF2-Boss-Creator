// A slow orb flies by and shoots stars at the enemies
import { COLORS as C, during, go, land, mix, part, star } from '../kit.js';

export default {
  seconds: 5, still: 2.6,
  draw(s, t) {
    const UP = 0.9, END = 4.2, orb = v => [1.4 + part(v, UP, END) * 2.2, 0.9, 1], E = [[2.4, 2.4, 'heavy'], [4.2, 1.9, 'scout']];
    s.man([0.8, 1.7], { kind: 'medic', look: 0.8, right: during(t, 0.4, 1.3, 0.2) }, { squash: land(t - UP) * 0.5 });
    if (t > UP && t < END) s.thing(orb(t), b => { b.circle(0, 0, 0.27, C.purple).circle(0, 0, 0.19, '#c9a2ee'); for (let i = 0; i < 5; i++) b.at(Math.cos(i * 1.26 + t * 2) * 0.12, Math.sin(i * 1.26 + t * 2) * 0.12, c => star(c, 0.04, C.white)); }, { front: 2, size: go(t, UP, UP + 0.2, 0.2, 1), squash: land(t - UP - 0.1), shadow: 0.2 });
    s.puff(orb(END), t - END, C.purple, 0.6);
    const hits = [[], []];
    for (let i = 0; i < 9; i++) { const h = 1.5 + i * 0.27, p = part(t, h, h + 0.45), n = i % 2, from = orb(h), to = [E[n][0], E[n][1], 0.5]; hits[n].push(t - h - 0.45); if (p > 0 && p < 1) s.thing([mix(from[0], to[0], p), mix(from[1], to[1], p), mix(from[2], to[2], p) + p * (1 - p) * 1.4], b => star(b, 0.09, C.fireLight), { front: 3, turn: t * 9 }); }
    E.forEach(([x, y, kind], n) => s.hurt([x, y], { kind, team: 'blu' }, hits[n]));
  },
};
