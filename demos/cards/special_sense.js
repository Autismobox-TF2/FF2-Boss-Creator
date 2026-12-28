// Three things that enemies do near the boss: a Spy who decloaks, an Engineer who builds a Sentry gun, and a Sniper who aims at the boss
import { COLORS as C, during, go, land, sentry, wave } from '../kit.js';
import { crosshair, gun, wrench } from '../things.js';

export default {
  seconds: 7.6, still: 4.1, unit: 70,
  draw(s, t) {
    const AT = [1.3, 3.7, 5.9], B = [1.3, 1.8], enemies = [[2.7, 2.65], [3.2, 1], [4.75, 2.5]], now = AT.findLastIndex(v => t >= v);
    s.boss(B, { look: now === 1 ? 0.3 : 0.8, arms: AT.reduce((m, v) => m + during(t, v + 0.1, v + 0.8, 0.15), 0) * 0.5 }, { squash: AT.reduce((m, v) => m + land(t - v - 0.1), 0) });
    AT.forEach(v => s.effect(B, t - v - 0.1));
    const seen = go(t, AT[0] - 0.7, AT[0]), done = v => t > v && t < v + 1.3;
    s.man(enemies[0], { kind: 'spy', look: -0.8 }, { alpha: 0.12 + 0.88 * seen, tint: [C.red, (1 - seen) * 0.7] });
    const build = go(t, AT[1] - 0.6, AT[1]);
    s.man([enemies[1][0] + 0.75, enemies[1][1]], { kind: 'engineer', look: -0.8, hold: wrench, aim: t > AT[1] - 0.8 && t < AT[1] ? -0.6 + wave(t, 0.25, 0.5) : undefined });
    if (build > 0) s.thing(enemies[1], b => sentry(b, { aim: 2.6 }), { shadow: 0.34, size: 0.95 * build, squash: land(t - AT[1]) });
    const aims = t > AT[2] - 0.7 && t < AT[2] + 1.2;
    s.man(enemies[2], { kind: 'sniper', look: -0.8, hold: gun });
    if (aims) { s.beam([4.25, 2.5, 0.42], [1.5, 1.85, 0.75], 0.03, C.red, C.red, 0.7); s.thing([1.45, 1.85, 0.75], b => b.circle(0, 0, 0.06, C.red), { front: 4 }); }
    // The one who did it becomes the target
    [[...enemies[0], 0.45], [...enemies[1], 0.45], [...enemies[2], 0.45]].forEach((at, i) => { if (done(AT[i])) s.thing(at, b => crosshair(b, C.red), { front: 4, size: 1.8, squash: land(t - AT[i]) }); });
  },
};
