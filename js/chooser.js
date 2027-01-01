// The settings of a target card: who, around which spot, in what area, how many and in what order. js/targets.js says how they are kept.
import { demo } from './demos.js';
import { el, fill } from './dom.js';
import { settingRow } from './settings.js';
import { isAimed, num, say, wordsOf } from './targets.js';
import { hasTf2 } from './tf2.js';

// ---------- Settings ----------

const WHO = [
  ['enemies', 'Enemies'], ['allies', 'Allies', 'Doesn\'t count the boss'], ['enemies, allies', 'Enemies and allies', 'Doesn\'t count the boss'], ['enemies, allies, boss', 'Everyone'], ['allies, boss', 'Allies and the boss'],
  ['aimed', 'The enemy under the crosshair'], ['boss', 'The boss'], ['target', 'The player from the trigger'], ['other bosses', 'Other bosses', 'On both teams'], ['minions', 'Minions', 'On both teams'],
  ['spot', 'Nobody, only the spot itself'], ['random spot', 'Nobody, random spots'],
];
const AROUND = [['boss', 'The boss'], ['look', 'Where the boss looks'], ['aimed enemy', 'The enemy under the crosshair'], ['nearest enemy', 'The nearest enemy'], ['random enemy', 'A random enemy'], ['target', 'The player from the trigger'], ['allies', 'Each ally'], ['enemies', 'Each enemy']];
const AREA = [['all', 'The whole map'], ['circle', 'A circle'], ['ring', 'A ring'], ['cone', 'A cone in front of the boss'], ['line', 'A line in front of the boss']];
const ORDER = [['closest', 'Closest to the spot first'], ['farthest', 'Farthest from the spot first'], ['crosshair', 'Closest to the crosshair first'], ['random', 'At random'], ['lowest health', 'Least health first'], ['highest health', 'Most health first'], ['most damage', 'Most damage to the boss first']];
// These look for players again while they are on, so "keep" does something for them
const REPEATS = ['rage_damage', 'rage_heal', 'rage_taunt', 'special_hud_text', 'special_water'];

const isOn = v => /^(true|1|yes|on)$/i.test(v ?? '');
const some = (part, k) => num(part[k]) > 0, sorted = text => wordsOf(text).sort().join();
export const whoIn = part => (isAimed(part) ? 'aimed' : WHO.find(([v]) => sorted(v) === sorted(part.who ?? 'enemies'))?.[0] ?? part.who);
const areaIn = part => (some(part, 'angle') ? 'cone' : some(part, 'width') ? 'line' : some(part, 'min distance') ? 'ring' : part.distance ? 'circle' : 'all');

// What changes in a part with another choice. Blank takes a setting away
const CHANGES = {
  who(part, v) {
    const { amount, around, distance = part['around distance'] ?? '', 'around distance': reach, count, order, ...rest } = part, keep = amount != null ? { amount } : {}, was = whoIn(part);
    if (v === 'aimed') return { ...keep, who: 'enemies', around: 'aimed enemy', 'around distance': distance, count: '1' };
    if (v === 'boss' || v === 'target') return { ...keep, who: v };
    const { forward, right, up } = rest, moves = { forward, right, up };
    if (v === 'spot') return { ...keep, ...moves, who: v, around: was === 'aimed' ? 'aimed enemy' : around ?? 'look', 'around distance': reach };
    if (v === 'random spot') return { ...keep, ...moves, who: v, around: was === 'aimed' ? 'look' : around ?? 'look', distance: distance || '400.0', count: num(count) > 1 ? count : '3' };
    if (was === 'aimed') return { ...keep, who: v, distance };
    if (was === 'spot' || was === 'random spot') return { ...keep, ...moves, who: v, around, distance: part.distance ?? '400.0' };
    return { ...part, who: v };
  },
  around: (part, v) => ({ ...part, around: v === 'boss' ? '' : v, ...(v === 'boss' && { 'around distance': '' }) }),
  area(part, v) {
    const { distance, angle, width, 'min distance': least, ...rest } = part, far = distance || '400.0';
    if (v === 'all') return rest;
    if (v === 'circle') return { ...rest, distance: far };
    if (v === 'ring') return { ...rest, distance: far, 'min distance': String(Math.round(num(far) / 2)) };
    // Seen from the boss, so that is what the distance is from too
    return { ...rest, around: '', 'around distance': '', distance: num(distance) >= 800 ? distance : '800.0', ...(v === 'cone' ? { angle: angle || '30.0' } : { width: width || '150.0' }) };
  },
};
export const changed = (part, name, v) => (CHANGES[name] ? CHANGES[name](part, v) : { ...part, [name]: v ?? '' });

const pick = (name, label, all, now, more = {}) => ({ name, label, type: 'choice', example: '', hint: '', options: [...(all.some(([v]) => v === now) || now == null ? [] : [[now, now]]), ...all].map(([value, text]) => ({ value, text })), ...more });
const box = (name, label, unit = '', more = {}) => ({ name, label, unit, type: 'number', hint: '', example: '', blank: 'Not set', ...more });
// The boxes of a card: the main ones, and those that are folded in. trigger is who the trigger is about, and amount the setting for what they get
export function partSettings(place, part, { name = '', trigger = '', amount } = {}) {
  const who = whoIn(part), around = part.around?.toLowerCase() || 'boss', area = areaIn(part), spot = who === 'spot', spots = who === 'random spot', alone = ['aimed', 'boss', 'target', 'spot'].includes(who);
  const named = all => all.map(([v, t, hint]) => [v, v === 'target' && trigger ? trigger : t, hint]), all = named(WHO), places = place.kind === 'where';
  const can = v => (v === 'aimed' ? place.names.includes('aimed enemy') : wordsOf(v).every(w => (['spot', 'random spot'].includes(w) ? places : ['enemies', 'other bosses', 'minions'].includes(w) || place.names.includes(w))));
  const shown = new Set(), main = [], more = [], put = (list, s) => { if (!shown.has(s.name)) { shown.add(s.name); list.push(s); } };
  if (amount) put(main, { ...amount, name: 'amount', hidden: false, label: amount.label.replace(/ (of|for) (the )?(boss|target|enemies|allies)$| to (the )?(boss|target|enemies|allies)$/, '').replace(/^Conditions and durations$/, 'Conditions') });
  put(main, pick('who', places ? 'Who or where' : 'Who', all.filter(([v]) => can(v) || v === who), who, { hint: WHO.find(([v]) => v === who)?.[2] ?? '' }));
  const middle = pick('around', spot ? 'Spot' : 'Around', named(AROUND), around), reach = box('around distance', who === 'aimed' ? 'Max distance from the boss' : around === 'look' ? 'Max distance of the spot from the boss' : 'Max distance between the boss and that player', 'units', { blank: 'No max range' });
  const far = box('distance', 'Max distance', 'units', { blank: 'No max range' }), least = box('min distance', 'Min distance', 'units', { blank: 'None' });
  const count = box('count', 'How many', '', { type: 'text', blank: spots ? '1' : 'All of them', hint: spots ? '' : 'A number, or a part such as 50%' });
  const order = pick('order', place.single ? 'Which one' : 'Who goes first', ORDER, part.order?.toLowerCase() || 'closest');
  const angle = box('angle', 'How far off the crosshair they can be', 'degrees', { blank: 'No limit' }), width = box('width', 'Width of the line', 'units', { blank: 'No limit' });
  const see = { name: 'visible', label: 'Only who the boss can see', type: 'boolean', example: 'false', hint: '' };
  if (who === 'aimed') put(main, reach);
  if (!alone || spot) put(main, middle);
  if (!alone && !spots) {
    put(main, pick('area', 'Area', AREA, area));
    if (area !== 'all') put(main, far);
    if (area === 'ring') put(main, least);
    if (area === 'cone') put(main, angle);
    if (area === 'line') put(main, width);
  }
  if (spots) put(main, far);
  if (spots || !alone && !place.single) put(main, count);
  if (!alone && !spots && (place.single || num(part.count) > 0 || some(part, 'skip'))) put(main, order);
  if (!alone && !spots) put(main, see);
  // Nothing of a card is out of sight, also when its config has something unusual
  const set = k => part[k] != null && part[k] !== '', moves = [box('forward', 'Move the spot forward', 'units', { hint: 'Below 0 is backward' }), box('right', 'Move the spot to the right', 'units', { hint: 'Below 0 is to the left' }), box('up', 'Move the spot up', 'units', { hint: 'Below 0 is down' })];
  const full = !alone && !spots;
  for (const [s, when] of [[middle, false], [reach, around !== 'boss'], ...moves.map(s => [s, !alone || spot]), [far, false], [least, full || spots], [{ ...box('height', 'Max height difference with the spot', 'units', { blank: 'No limit' }) }, full], [angle, full], [width, full], [see, false], [count, false], [order, false], [box('skip', 'Players to skip', '', { blank: 'None', hint: 'With 1, it starts at the second one' }), full], [{ name: 'keep', label: 'Keep the same players while it lasts', type: 'boolean', example: 'false', hint: '' }, full && REPEATS.includes(name)]])
    if (when || (set(s.name) && !(who === 'aimed' && ['around', 'count'].includes(s.name)))) put(spot && moves.includes(s) ? main : more, s);
  return [main, more];
}
// The value that a box shows
export const shownPart = part => ({ ...part, who: whoIn(part), around: part.around?.toLowerCase() || 'boss', area: areaIn(part), order: part.order?.toLowerCase() || 'closest' });
// One box. part() gives the part as it is now, because typing doesn't draw the boxes again. change(part, again, merge) gets the new one,
// and again draws the boxes anew
export const partRow = (part, s, change, files = []) => settingRow(shownPart(part()), s, (edits, again, merge) => change(Object.entries(edits).reduce((p, [k, v]) => changed(p, k, v), part()), again || ['who', 'around', 'area', 'order'].includes(s.name), merge), files);

// ---------- Who it picks ----------

// The players of the picture that shows who a card picks. Seen from above: x is away from the camera, and y to the right.
// class, x, y, team, health, damage to the boss
export const PLAYERS = [
  ['scout', -60, -250, 'enemies', 125, 210], ['soldier', 210, -260, 'enemies', 90, 640], ['pyro', 330, -60, 'enemies', 150, 30], ['heavy', 470, -190, 'enemies', 300, 820], ['scout', 590, -350, 'enemies', 60, 950], ['soldier', 600, 250, 'enemies', 125, 400],
  ['pyro', -330, 130, 'enemies', 175, 150], ['soldier', 120, 250, 'enemies', 40, 720], ['scout', -250, -130, 'enemies', 125, 500], ['scout', -120, 330, 'allies', 100, 0, 'minions'], ['scout', 230, 90, 'allies', 100, 0, 'minions'], ['heavy', 60, -420, 'allies', 900, 0, 'other bosses'],
].map(([name, x, y, team, health, damage, kind]) => ({ name, x, y, team, health, damage, kind }));
export const BOSS = { name: 'boss', x: -120, y: 0, team: 'boss', health: 4200, damage: 0 }, WALL = [440, 110, 480, 326];
const TARGET = PLAYERS[7];
const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Everyone looks at the boss, who looks at the spot under the crosshair
export const facing = p => Math.atan2(BOSS.y - p.y, BOSS.x - p.x);
const hidden = p => Array.from({ length: 61 }, (_, i) => [BOSS.x + ((p.x - BOSS.x) * i) / 60, BOSS.y + ((p.y - BOSS.y) * i) / 60]).some(([x, y]) => x > WALL[0] && x < WALL[2] && y > WALL[1] && y < WALL[3]);

// Who a part picks in the picture, by the rules of docs/targets.md of the engine: { spots, hit, places }. roll gives a number from 0 to 1 for each name
export function pickOnMap(part, look, roll, single = false) {
  const aim = Math.atan2(look.y - BOSS.y, look.x - BOSS.x), off = p => { const d = Math.atan2(p.y - BOSS.y, p.x - BOSS.x) - aim; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); }, beside = p => Math.sin(off(p)) * away(p, BOSS);
  const enemies = PLAYERS.filter(p => p.team === 'enemies'), allies = PLAYERS.filter(p => p.team === 'allies'), around = part.around?.toLowerCase() || 'boss', reach = part['around distance'] ? num(part['around distance']) : Infinity;
  const near = enemies.filter(p => away(p, BOSS) <= reach), close = [...near].sort((a, b) => away(a, BOSS) - away(b, BOSS));
  let spots = { boss: [BOSS], target: [TARGET].filter(p => away(p, BOSS) <= reach), enemies: near, allies: allies.filter(p => away(p, BOSS) <= reach), 'nearest enemy': close.slice(0, 1), 'random enemy': near.length ? [near[Math.floor(roll('around') * near.length)]] : [], 'aimed enemy': close.filter(p => off(p) < 1.5 && beside(p) < 50 && !hidden(p)).slice(0, 1) }[around] ?? [look];
  if (around === 'look' && away(look, BOSS) > reach) spots = [{ x: BOSS.x + Math.cos(aim) * reach, y: BOSS.y + Math.sin(aim) * reach }];
  const f = num(part.forward), r = num(part.right);
  if (f || r) spots = spots.map(p => { const a = p === BOSS || around === 'look' ? aim : facing(p); return { x: p.x + Math.cos(a) * f - Math.sin(a) * r, y: p.y + Math.sin(a) * f + Math.cos(a) * r }; });
  const who = wordsOf(part.who ?? 'enemies'), least = num(part['min distance']), most = part.distance ? num(part.distance) : Infinity, count = num(part.count), places = [];
  if (who.includes('spot')) places.push(...spots);
  if (who.includes('random spot') && spots.length) for (let n = 0; n < Math.min(count || 1, 30); n++) { const p = spots[Math.floor(roll(`spot${n}`) * spots.length)], d = Number.isFinite(most) && most > least ? Math.sqrt(least ** 2 + roll(`far${n}`) * (most ** 2 - least ** 2)) : 0, a = roll(`turn${n}`) * 2 * Math.PI; places.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }); }
  const fits = p => who.some(w => (w === 'target' ? p === TARGET : w === 'boss' ? p === BOSS : p.team === w || p.kind === w)), dist = p => Math.min(...spots.map(s => away(p, s)));
  const inside = p => spots.some(s => away(p, s) <= most && away(p, s) >= least) && (p === BOSS || ((!some(part, 'angle') || off(p) < (num(part.angle) * Math.PI) / 180) && (!some(part, 'width') || (off(p) < 1.5 && beside(p) <= num(part.width) / 2)) && (!isOn(part.visible) || !hidden(p))));
  const key = { farthest: p => -dist(p), crosshair: p => (p === BOSS ? 9 : off(p)), random: p => roll(p.name + p.x), 'lowest health': p => p.health, 'highest health': p => -p.health, 'most damage': p => -p.damage }[part.order?.toLowerCase()] ?? dist;
  const found = spots.length ? [BOSS, ...PLAYERS].filter(p => fits(p) && inside(p)).sort((a, b) => key(a) - key(b)) : [];
  const limit = single ? 1 : count <= 0 ? Infinity : /%/.test(part.count) ? Math.ceil((found.length * count) / 100) : Math.floor(count);
  return { spots, places, hit: found.slice(Math.max(0, num(part.skip))).slice(0, limit), aim };
}

let look = { x: 340, y: -150 }; // where the boss looks. It stays there for the next card
let view; // one picture for all cards, so that it only loads once
// The picture of a card. show(part) draws it again, and people can drag the spot where the boss looks. model() is the model of the boss,
// and instead(part) the card whose clip is there when the browser can't show 3D
export function targetPicture(first, { single = false, trigger = '', model = () => '', instead = () => '' } = {}) {
  const node = el('div.demo.target-view', { role: 'img' }, el('p', {}, 'Map loading...'));
  let part = first, rolls = new Map(), made = null, clip = null, timer;
  const roll = k => { if (!rolls.has(k)) rolls.set(k, Math.random()); return rolls.get(k); };
  function draw() {
    node.ariaLabel = say(part, { single, target: trigger });
    if (clip != null && clip !== instead(part)) { clip = instead(part); fill(node, demo(clip)); }
    if (!made) return;
    const found = pickOnMap(part, look, roll, single), whole = ['aimed', 'boss', 'target', 'spot'].includes(whoIn(part)), most = part.distance ? num(part.distance) : Infinity;
    if (!node.contains(made.canvas)) fill(node, made.canvas);
    made.wear(model());
    made.show({ ...found, look, most: whole ? Infinity : most, least: whole ? 0 : num(part['min distance']), angle: whole ? 0 : num(part.angle), width: whole ? 0 : num(part.width) });
  }
  const start = async () => {
    view ??= import('./targetview.js').then(m => m.createTargetView()).catch(e => { console.warn(e); view = undefined; return null; });
    made = await view;
    if (!made) { clearInterval(timer); node.className = clip = ''; }
    draw();
  };
  if (hasTf2()) start(); else node.hidden = true;
  node.addEventListener('pointerdown', e => {
    if (e.button || !made) return;
    e.preventDefault();
    const move = e => { const p = made.spotAt(e.clientX, e.clientY); if (p) { look = { x: Math.max(-400, Math.min(900, p.x)), y: Math.max(-500, Math.min(500, p.y)) }; draw(); } };
    node.setPointerCapture(e.pointerId);
    node.addEventListener('pointermove', move);
    node.addEventListener('lostpointercapture', () => node.removeEventListener('pointermove', move), { once: true });
    move(e);
  });
  // What is at random is someone else each time
  let seen = false;
  timer = setInterval(() => { if (!node.isConnected) { if (seen) clearInterval(timer); return; } seen = true; if (/random/.test(`${part.who} ${part.around} ${part.order}`) && !matchMedia('(prefers-reduced-motion: reduce)').matches) { rolls = new Map(); draw(); } }, 1500);
  draw();
  return { node, show(now) { part = now; draw(); } };
}
