// Turns the config of a boss for an older Freak Fortress 2 into one for Overtime. Abilities become the abilities of Overtime that do
// the same. One that has none stays as it is: FF2OT still runs it when the server has its old plugin.
//
// Old configs have numbered sections, "ability1", with settings called "arg1". Some have "abilities", "weapons" and "sounds"
// sections with words for the settings, and those are put in the first form before anything else.

import { get, parseKV, writeKV } from '../keyvalues.js';
import { findPart } from '../parts.js';

// ---------- Reading ----------

// Old configs are often in the letters of Windows, Russian ones in those of Windows for Russian
export function readText(bytes) {
  if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) return new TextDecoder(bytes[0] === 0xff ? 'utf-16le' : 'utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { /* another kind of text */ }
  const words = new TextDecoder('latin1').decode(bytes).match(/[\xc0-\xff]{4,}/g);
  return new TextDecoder(words?.length > 2 ? 'windows-1251' : 'windows-1252').decode(bytes);
}

// A forgotten quote made older versions read a part of the file wrong, sometimes all that came after it
const QUOTES = [
  [/^(\s*)"?((?:sound_|weapon|ability)\w*)"?$/, '$1"$2"'],
  [/^(\s*"(?!desc)\w+"\s*"[^"]+)$/i, '$1"'],
  [/^(\s*"\d+)(\s*"[^"]*")$/, '$1"$2'],
  [/^(\s*"\d+"\s*)([^"\s][^"]*")$/, '$1"$2'],
  [/^(\s*"(?:arg)?\d+"\s*)"\s*("[^"]+")$/, '$1$2'],
  [/^(\s*"arg\d+"\s*)([-\d][^"]*"?;?)$/, '$1"$2'],
];
const odd = line => (line.split('"').length - 1) % 2 === 1;
function repair(text) {
  return text.split(/\r?\n/).map(line => {
    const words = /^(\s*"(?:description|desc)\w*"\s*")(.*)("\s*)$/.exec(line);
    if (words && !/^[^"]*"\s*\/\//.test(words[2])) return words[1] + words[2].replace(/(?<!\\)"/g, '\\"') + words[3];
    const plain = line.replace(/(?<!:)\/\/.*/, '').trimEnd();
    if (odd(plain)) for (const [wrong, right] of QUOTES) if (wrong.test(plain)) return plain.replace(wrong, right);
    // Words behind a setting, without the // of a comment
    return line.replace(/^(\s*"\w+"(?:\s*"[^"]*")?)\s+[(\w][^"{}]*$/, '$1');
  }).join('\n');
}
// Goes on where parseKV stops. A missing } ends at the end of the file, and one too many is skipped
function parseLoosely(text) {
  const root = [], stack = [root];
  let key = null;
  for (const [, brace, quoted, bare] of repair(text).matchAll(/\/\/[^\n]*|\/\*[^]*?\*\/|([{}])|"((?:\\"(?=[^\s}])|[^"])*)"|([^\s{}"]+)/g)) {
    const word = quoted ?? bare, now = stack.at(-1);
    if (brace === '{') { const c = []; now.push({ k: key ?? '', c }); stack.push(c); key = null; } else if (brace) { if (stack.length > 1) stack.pop(); key = null; } else if (word === undefined) continue;
    else if (key === null) key = word;
    else { now.push({ k: key, v: word.replace(/\\"/g, '"') }); key = null; }
  }
  return root;
}

// ---------- Values ----------

const low = s => String(s ?? '').toLowerCase().trim();
const number = v => { const m = /^[-+]?(\d+\.?\d*|\.\d+)/.exec(String(v ?? '').trim()); return m ? String(+m[0]) : ''; }; // the game stops reading at a comma too
const round = (v, digits = 2) => String(+(+v).toFixed(digits));
const slashes = p => p.trim().replace(/\\/g, '/').replace(/^\//, '');
const soundPath = p => slashes(p).replace(/^sound\//i, '').replace(/^([*#]*vo\/.*)\.wav$/i, '$1.mp3'); // TF2 has other files for its voice lines now
const picture = p => slashes(p).replace(/^materials\//i, '').replace(/\.vmt$/i, '');
const list = v => String(v ?? '').split(';').map(x => x.trim()).filter(Boolean).map(x => number(x) || x).join(' ; ');
const pairs = v => { const l = list(v).split(' ; '), out = []; for (let n = 0; n + 1 < l.length; n += 2) if (/^\d/.test(l[n])) out.push([l[n], l[n + 1]]); return out; };
const join = l => l.map(p => p.join(' ; ')).join(' ; ');
const conditions = v => join(pairs(v));
const on = v => !['', '0', 'false'].includes(low(v)) && number(v) !== '0';
const isSound = v => /\.(mp3|wav)$/i.test(v);
const nodesOf = values => Object.entries(values).filter(([, v]) => v !== undefined && v !== '' && v !== null).map(([k, v]) => (Array.isArray(v) ? { k, c: v } : { k, v: String(v) }));

const CLASSES = ['scout', 'sniper', 'soldier', 'demoman', 'medic', 'heavy', 'pyro', 'spy', 'engineer']; // in the order of the game
const HEALTH = { scout: 125, sniper: 125, soldier: 200, demoman: 175, medic: 150, heavy: 300, pyro: 175, spy: 125, engineer: 125 };
const className = v => CLASSES[+v - 1] ?? low(v);
const BUTTONS = { 0: '11', 1: '13', 2: '25' }, KEYS = { 0: 'ATTACK', 11: 'ALT-FIRE', 13: 'RELOAD', 25: 'SPECIAL ATTACK' };
// These have no clip, so a clip of 0 would be wrong for them
const NO_CLIP = /sword|katana|bat|fists|knife|wrench|shovel|club|bottle|pda|fireaxe|slap|robot_arm|saw|stickbomb|builder|sapper|sign|flame|minigun|sniperrifle|bow|jar|cleaver|lunchbox|buff|medigun|saxxy/;
const START = 90, END = 91; // what a power does while it is on, and after it

// ---------- Abilities ----------

// The settings of one old ability
class Ability {
  constructor(name, nodes, boss, plugin = '') {
    this.name = name;
    this.plugin = plugin;
    this.boss = boss;
    this.values = {};
    for (const n of nodes) if (!n.c) this.values[low(n.k)] ??= n.v.trim(); // older versions used the first one
    this.asked = new Set(['name', 'plugin_name', 'slot', 'arg0', 'buttonmode', 'life']);
    this.slot = number(this.values.slot) || number(this.values.arg0) || '0';
  }
  text(key, usual = '') {
    const k = typeof key === 'number' ? `arg${key}` : key;
    this.asked.add(k);
    return this.values[k] || usual;
  }
  num(key, usual = '0') { return number(this.text(key)) || usual; }
  is(key) { return on(this.text(key)); }
  path(key) { return slashes(this.text(key)); }
  distance(key) { const d = this.num(key, ''); return +d > 0 ? d : this.boss.distance; }
  sound(key, slot = this.slot, event = 'sound_ability') { if (isSound(this.text(key))) this.boss.sound(event, this.text(key), slot === '0' ? '' : slot); }
  // Words that some plugins took for their settings instead of numbers
  called(names) { names.split(' ').forEach((n, i) => { const k = n.replace(/_/g, ' '); this.asked.add(k).add(n); if (this.values[k] || this.values[n]) this.values[`arg${i + 1}`] ||= this.values[k] || this.values[n]; }); }
  button(usual = '11') { return BUTTONS[number(this.values.buttonmode)] ?? usual; }
}
const part = (name, values, c) => ({ name, c: nodesOf(values), ...c });

function weapon(a, classname, index, attributes, more = {}) {
  const { ammo, clip, show = true, hold = true, ...rest } = more, name = low(classname);
  return part('rage_new_weapon', {
    slot: a.slot, classname: name, index, attributes: list(attributes), ...rest, ammo: +ammo > 0 ? ammo : '', max: +ammo > 0 ? ammo : '', clip: +clip > 0 ? clip : +ammo > 0 && !NO_CLIP.test(name) ? '0' : '',
    override: 'true', 'force switch': String(hold), show: String(show), // without "override", FF2 triples the damage
  });
}
function mobility(a, options, charge, cooldown, delay, rest) {
  return [part('special_mobility', { slot: '1', options, button: a.button(), charge, cooldown, delay, ...rest })];
}
const jump = multiply => ({ upward: +multiply === 1 ? '750 + (n * 3.25)' : `(750 + (n * 3.25)) * ${multiply}`, forward: '1.0 + (n * 0.00275)', emergency: '2000.0' });
const arrive = (stun, particle) => ({ stun, flags: '97', slowdown: '0.0', sound: 'false', particle });
const weighdown = () => [part('special_weighdown', { slot: '2', delay: '3.0', gravity: '6.0', velocity: '1000.0' })];
const forever = (a, ...parts) => { const slot = a.boss.free(); return [part('special_start_always', { low: slot, high: slot }), ...parts.map(([name, values]) => part(name, { slot, ...values }))]; };
const theme = (a, key, slot, duration) => { const path = soundPath(a.text(key)); return path ? [part('rage_music', { slot, path, time: '600.0', duration })] : []; };

// A button that uses rage. Holding it was a charge, the way older versions had it for slots 1 to 3
const press = (name, text, { button, cost = '0', cooldown = '0', hold = '0', slot, ...rest }) =>
  part(`special_button_${name}`, { button, cost, cooldown, hold: +hold > 0 ? hold : '', ...rest, low: slot, high: slot, text: `${text}: ${+hold > 0 ? 'Hold ' : ''}${KEYS[button]}` });
// A rage that gave a few uses of a button. "use" gives the parts of one use, and gets a slot for a miss, which gives the use back
function uses(a, name, text, { button, amount, add }, use) {
  const slot = a.boss.free(), miss = a.boss.free(), ability = `special_button_${name}`;
  return [part(`rage_button_uses_${name}`, { slot: a.slot, ability, uses: amount, add: String(add) }),
    part(ability, { button, limited: 'true', cost: '0', cooldown: '0.5', water: 'true', low: slot, high: slot, text: `${text}: ${KEYS[button]}` }),
    ...use(slot, miss), part(`rage_button_uses_${name}_back`, { slot: miss, ability, uses: '1', add: 'true' })];
}
const WC3 = { 2: '11', 3: '13', 4: '25', 5: '25' };

// A stun with a distance of 0 or less. Newer plugins used the boss's own distance then
const reachesNobody = a => +a.num(2, a.boss.distance) <= 0 && !/^ffbat_|vsh2defaults/.test(a.plugin);
function stun(a) {
  a.called('duration distance flags slowdown sound particle uber friendly basejumper delay max add solo');
  if (reachesNobody(a)) return [];
  const flags = a.text(3), duration = a.num(1, '5'), solo = a.num(13), slow = a.num(4);
  return [part('rage_stun', {
    slot: a.slot, delay: a.num(10, '0.1'), duration, distance: a.distance(2), flags: /^0x/i.test(flags) ? String(parseInt(flags, 16) || 225) : number(flags) || '225', slowdown: slow, sound: isSound(a.text(5)) ? soundPath(a.text(5)) : '',
    particle: a.text(6, 'yikes_fx'), uber: a.text(7) && String(a.is(7)), friendly: a.text(8) && String(a.is(8)), basejumper: a.is(9) ? 'true' : '', add: a.num(12), max: a.num(11, duration), solo: +solo > 0 ? solo : duration,
  })];
}
function stunSentries(a) {
  a.called('duration distance health ammo rocket particle building friendly');
  const duration = a.num(1, '7'), far = a.distance(2), particle = a.text(6, 'yikes_fx');
  if (reachesNobody(a)) return [];
  return [part('rage_stunsg', {
    slot: a.slot, delay: '0.1', duration, distance: +far < 200 ? round(Math.hypot(far, 75), 1) : far, // measured from the eyes now, not from the feet
    health: a.num(3, '1'), ammo: a.num(4, '1'), rocket: a.num(5, '1'), particle: number(particle) ? 'yikes_fx' : particle, building: a.is(7) ? a.num(7) : '1', add: '0', max: duration, solo: duration,
  })];
}
const uber = a => { a.called('duration'); return [part('rage_uber', { slot: a.slot, duration: a.num(1, '5') })]; };
const land = (a, particle) => part('rage_instant_teleport', { slot: a.slot, friendly: 'false', ...arrive('2.0', particle) });

function condition(a, first = 1) {
  const boss = conditions(a.text(first)), enemies = conditions(a.text(first + 1)), distance = a.distance(first + 2);
  a.sound(5);
  return boss || enemies ? [part('rage_condition', { slot: a.slot, boss, enemies, distance: enemies && distance })] : [];
}
function namedCondition(a) {
  const boss = conditions(a.text('selfconds')), enemies = conditions(a.text('enemyconds')), allies = conditions(a.text('allyconds'));
  return [(boss || enemies) && part('rage_condition', { slot: a.slot, boss, enemies, distance: enemies && a.num('enemyrange') }), allies && part('rage_condition', { slot: a.slot, allies, distance: a.num('allyrange') })].filter(Boolean);
}
// Conditions from the start of the round. Without an end they are always on
function fromStart(a) {
  const all = pairs(a.text(1)), enemies = conditions(a.text(2)).replace(/; -1\b/g, '; 9999'), always = all.filter(p => +p[1] < 0).map(p => p[0]).join(' ; '), start = join(all.filter(p => +p[1] >= 0));
  return [...(always || start ? [part('special_condition', { start, always })] : []), ...(enemies ? forever(a, ['rage_condition', { enemies }]) : [])];
}
// A button that keeps conditions on until the rage is gone
function drain(a) {
  // Only there for an old plugin, which asks this one when its power is on
  if (!conditions(a.text(11)) && !list(a.text(11)) && a.boss.has(/^dot_(?!base$)/, n => !ABILITIES[n]) && !a.boss.has(/^dot_(?!base$)/, n => ABILITIES[n])) return null;
  a.called('ragemin ragedrain startragepenalty endragepenalty startsound endsound startparticlename startparticleduration endparticlename endparticleduration condition nooverlay cooldown buttonmode');
  const values = { always: list(a.text(11)), button: { 0: '13', 1: '25', 2: '11' }[a.num(14)] ?? '13', hold: 'false', minimum: a.num(1), cost: a.num(3), drain: round(a.num(2) * 10), cooldown: a.is(13) ? a.num(13) : '' };
  const out = [part('special_condition', values, { power: true })];
  for (const [slot, sound, particle] of [[START, 5, 7], [END, 6, 9]]) {
    a.sound(sound, String(slot));
    if (a.is(particle)) out.push(part('rage_particle', { slot, particle: a.text(particle), duration: '1.5', height: '75.0' }));
  }
  return out;
}
function speed(a) {
  const { boss } = a, out = [], more = (group, value, duration, distance) => { if (+value > 0 && +duration > 0) out.push(part('rage_speed', { slot: a.slot, [group]: value, duration, distance })); };
  const words = Object.keys(a.values).filter(k => /speed|duration|range$/.test(k));
  if (words.length) {
    words.forEach(k => a.asked.add(k));
    const of = (...keys) => number(keys.map(k => a.values[k]).find(Boolean)), far = of('range') || '9999';
    more('boss', of('selfspeed', 'boss_speed', 'boss set speed'), of('duration', 'boss_duration', 'boss duration'));
    more('allies', of('allyspeed', 'ally_speed'), of('duration', 'ally_duration'), of('allyrange') || far);
    more('enemies', of('enemyspeed', 'victim_speed', 'victim set speed'), of('duration', 'victim_duration', 'victim duration'), of('enemyrange', 'victim range') || far);
    return out;
  }
  more('boss', a.num(1), a.num(2, '5'));
  const reach = a.num(3), slower = [a.num(4), a.num(5)];
  if (+reach > 0) more('enemies', ...slower, reach);
  if (isSound(a.text(7))) boss.sound('sound_ability', a.text(7), a.slot === '0' ? '' : a.slot);
  return out;
}
function newWeapon(a) {
  a.called('classname index attributes weapon_slot ammo force_switch clip level quality');
  return a.text(1) ? [weapon(a, a.text(1), a.num(2), a.text(3), { 'weapon slot': a.num(4, ''), ammo: a.num(5), clip: a.num(7), level: a.num(8, ''), quality: a.num(9, ''), hold: a.is(6) })] : [];
}
// One of these at random. Each gets a slot
const oneOf = (a, parts) => {
  if (parts.length < 2) return parts.map(([name, v]) => part(name, { slot: a.slot, ...v }));
  const slots = parts.map(() => a.boss.free());
  return [part('rage_random_slot', { slot: a.slot, low: slots[0], high: slots.at(-1) }), ...parts.map(([name, v], n) => part(name, { slot: slots[n], ...v }))];
};
function randomWeapon(a, slot = a.slot) {
  const lifetime = a.num(3), found = [];
  a.sound(4, slot);
  for (let n = 1; n <= +a.num(2, '1') && n < 50; n++) {
    const at = n * 10;
    if (!a.text(at + 1)) continue;
    const w = weapon(a, a.text(at + 1), a.num(at + 2), a.text(at + 3), { 'weapon slot': a.num(at + 6), ammo: a.num(at + 9), clip: a.num(at + 8), show: a.text(at + 4, '1') !== '0', alpha: ['255', '0'].includes(a.num(at + 5, '255')) ? '' : a.num(at + 5), lifetime: +lifetime > 0 ? lifetime : '' });
    a.asked.add(`arg${at + 7}`);
    found.push(['rage_new_weapon', Object.fromEntries(w.c.filter(x => x.k !== 'slot').map(x => [x.k, x.v]))]);
  }
  a.slot = slot;
  return oneOf(a, found);
}
const buffs = a => {
  const kind = { 0: '16', 1: '16', 2: '26', 3: '29', 4: '16', 5: '16', 6: '26' }, duration = a.num(2, '5');
  return a.num(1) === '-1' ? oneOf(a, ['16', '26', '29'].map(c => ['rage_condition', { boss: `${c} ; ${duration}` }])) : [part('rage_condition', { slot: a.slot, boss: `${kind[a.num(1)] ?? '16'} ; ${duration}` })];
};
const resist = a => {
  const duration = a.num(2, '5'), kinds = { 1: ['58', '67'], 2: ['59', '68'], 3: ['60', '69'] }, ways = { 0: '123', 1: '1', 2: '2', 3: '3', 4: '12', 5: '13', 6: '23' };
  const give = w => ({ boss: [...ways[w]].flatMap(k => kinds[k]).map(c => `${c} ; ${duration}`).join(' ; ') });
  return a.num(1) === '-1' ? oneOf(a, Object.keys(ways).map(w => ['rage_condition', give(w)])) : [part('rage_condition', { slot: a.slot, ...give(ways[a.num(1)] ? a.num(1) : '0') })];
};

// ---------- Minions ----------

const plain = v => !v || !on(v) || /^[\s;]*(255[\s;]*)+$/.test(v);
// A minion is a small boss config of its own. m: { amount, ratio, look, model, cls, health, conditions, scale, weapons, ... }. Without
// weapons (null) they keep their own class and weapons, and anything else is given to them right after
function minions(a, m) {
  const { boss } = a, count = parseInt(m.amount), all = +m.ratio > 0 && +m.ratio !== 1 ? `n * ${m.ratio}` : 'n';
  const amount = count > 0 ? String(count) : count < 0 && !(+m.ratio > 0) ? '99' : all, own = ['2', '3'].includes(m.look);
  const args = { slot: a.slot, amount, 'die on boss death': String(!m.stay), 'move to spawn': m.spawn ? 'true' : '' };
  const model = own ? slashes(boss.options.model ?? '') : slashes(m.model ?? ''), scale = [0, 1].includes(+(number(m.scale) || 1)) ? '' : number(m.scale), given = pairs(m.conditions).filter(p => !(p[0] === '33' && +p[1] > 0 && +p[1] < 100)); // FF2OT protects new minions by itself
  if (!m.weapons) {
    const slot = boss.free(), later = [
      (model || m.look === '1') && ['rage_model', { model: m.look === '1' ? 'robot' : model, duration: '0' }], !plain(m.color) && ['rage_color', { color: list(m.color), duration: '9999' }],
      given.length && ['rage_condition', { allies: join(given) }]].filter(Boolean).map(([name, v]) => part(name, { slot, allies: 'true', ...v }));
    if (scale) later.push(part('rage_scale', { slot, allies: scale, duration: '9999' }));
    return [part('rage_cloneattack', args), ...(later.length ? [part('rage_delay', { slot: a.slot, delay: '0.3', low: slot, high: slot }), ...later] : [])];
  }
  const cls = (own ? '' : className(number(m.cls) === '0' ? '' : m.cls)) || className(boss.options.class) || 'scout', short = cls === 'demoman' ? 'demo' : cls;
  const always = given.filter(p => +p[1] < 0 || +p[1] > 600).map(p => p[0]).join(' ; '), start = join(given.filter(p => +p[1] >= 0 && +p[1] <= 600));
  const add = (name, values) => ({ k: name, c: [...nodesOf(values), { k: 'plugin_name', v: findPart(name)?.plugin ?? '' }] });
  const character = [
    ...nodesOf({ name: `${boss.options.name ?? 'Boss'} Minion`, class: cls, model: m.look === '1' ? `models/bots/${short}/bot_${short}.mdl` : model, health_formula: +m.health > 0 ? m.health : HEALTH[cls] ?? 200, ragedamage: '-1', maxspeed: m.speed ?? '-1', sound_block_vo: m.quiet ? '1' : '', pickups: on(m.pickups) ? m.pickups : '', triple: '0', crits: '1', knockback: '2', healing: '2', fversion: '2' }),
    ...weaponSections(m.weapons),
    ...(scale ? [add('special_scale', { scale })] : []), ...(start || always ? [add('special_condition', { start, always })] : []),
    ...([0, 1].includes(+(number(m.gravity) || 1)) ? [] : [add('special_gravity', { gravity: number(m.gravity) })]), ...(plain(m.color) ? [] : [add('special_color', { color: list(m.color) })]),
    ...(m.particle ? [add('special_start', { delay: '0.2', low: '10', high: '10' }), add('rage_particle', { slot: '10', particle: m.particle, duration: '9999' })] : []),
    ...(m.fly ? [add('special_flight', { button: '1', lift: '1600', duration: '9999', refill: '1', delay: '0', text: 'Hold JUMP to fly' })] : []),
  ];
  return [part('rage_cloneattack', { ...args, character })];
}
const minionWeapon = (name, index, attributes, ammo, clip, show, model) => ({ name: low(name), nodes: nodesOf({ index, attributes: list(attributes), clip: +clip > 0 ? clip : '', ammo: +ammo > 0 ? ammo : '', override: 'true', worldmodel: model && !number(model) ? slashes(model) : '', show: String(!!show) }) });
const walk = v => ({ speed: /^(stand|none)$/.test(low(v)) ? '1' : undefined, fly: low(v) === 'fly' });
function clones(a) {
  const mode = a.num(2);
  return minions(a, {
    amount: '-1', ratio: a.num(5), model: a.path(3) || (a.is(1) ? a.boss.options.model : ''), cls: a.text(4), health: a.num(11), stay: a.values.arg12 === '0',
    weapons: mode === '1' ? [minionWeapon(a.text(6, 'tf_weapon_bottle'), a.num(7, '191'), a.text(8, '68 ; -1'), a.num(9), a.num(10), true)] : mode === '0' ? [] : null,
  });
}
// rage_summon had its settings in other places in plugins with a charge in front, so "from" moves them
function summon(a, from = 0) {
  const t = n => a.text(n + from), v = n => a.num(n + from), mode = v(10);
  return minions(a, {
    amount: v(2), ratio: v(8), look: v(5), model: t(6), cls: t(7), health: number(t(15)), conditions: t(21), scale: t(28), quiet: v(19) === '-1', pickups: v(20), stay: on(t(27)), spawn: v(16) === '0' && t(16), gravity: t(29), color: t(31), ...walk(t(30)),
    weapons: mode === '1' ? (t(11) ? [minionWeapon(t(11), v(12), t(13), v(17), v(18), on(t(33)), t(36))] : []) : mode === '2' ? [] : null,
  });
}
function salmon(a) {
  const mode = a.num(29), weapons = [];
  for (let n = 100; mode === '1' && n < 100 + a.num(100, '1') * 10 && n < 300; n += 10) if (a.text(n + 1)) weapons.push(minionWeapon(a.text(n + 1), a.num(n + 2), a.text(n + 3), a.num(n + 4), a.num(n + 5), a.is(n + 8), a.text(n + 6)));
  return minions(a, {
    amount: a.num(2), ratio: a.num(3), look: a.num(4), model: a.text(5), cls: a.text(6), health: number(a.text(16)), conditions: a.text(15), scale: a.text(11), quiet: a.num(8) === '-1', pickups: a.num(9), stay: a.is(18), spawn: a.values.arg10 === '0', gravity: a.text(12), color: a.text(14), particle: a.text(26), ...walk(a.text(13)),
    weapons: ['1', '2'].includes(mode) ? weapons : null,
  });
}
function charged(a, then) {
  const slot = a.boss.free(), button = press('minions', 'Minions', { button: a.button(), hold: a.num(1), cooldown: a.num(2), slot });
  a.slot = slot;
  return [button, ...then()];
}

// ---------- Saxton Hale and others ----------

const TRIO = { 0: '13', 1: '25', 2: '11' };
const powerButton = (a, name, slot, rest) => press(name, name[0].toUpperCase() + name.slice(1), { button: TRIO[a.num(1)] ?? '13', cost: a.num(3), cooldown: a.num(2), slot, ...rest });
const severalSounds = (a, key, event) => a.text(key).split(';').filter(isSound).forEach(p => a.boss.sound(event, p, ''));
function lunge(a) {
  const slot = a.boss.free(), after = a.boss.free(), fast = a.num(4, '1100'), [up = 45, down = up] = a.text(14, '-45;45').split(';').map(v => Math.abs(number(v)));
  severalSounds(a, 11, 'sound_lunge');
  severalSounds(a, 12, 'sound_touch');
  return [powerButton(a, 'lunge', slot, { water: 'false' }), part('rage_lunge', { slot, speed: fast, duration: '1.0', up, down, conditions: '28 ; 83', low: after, high: after }),
    part('rage_touch_lunge', { slot, duration: '1.0', damage: a.num(5, '100'), type: '1', interval: '5.0', reach: round(Math.max(+a.num(8, '30') + +a.num(10, '60') - 48, 4), 1), push: round(+a.num(7, '200') + +fast, 1), buildings: a.is(6) ? '9999' : '', particle: a.text(13) }),
    part('rage_touch_lunge_end', { slot: after, duration: '0', through: 'false' })];
}
function slam(a) {
  const slot = a.boss.free(), after = a.boss.free(), curve = +a.num(11, '1');
  severalSounds(a, 14, 'sound_slam');
  severalSounds(a, 15, 'sound_strike');
  return [powerButton(a, 'slam', slot, { ground: 'false', water: 'false' }), part('rage_slam', { slot, freeze: a.num(5, '0.1'), upward: '800', delay: a.num(7, '1.1'), gravity: a.num(8, '10'), conditions: '28', low: after, high: after }),
    part('rage_strike_slam', { slot: after, delay: '0', damage: a.num(9, '200'), radius: a.num(10, '1000'), falloff: curve > 0 ? '1' : '0', curve: curve || 1, push: a.num(13, '1000'), buildings: a.num(12, '1'), airborne: 'false', beams: 'false', shake: 'true', particle: 'hammer_impact_button_dust2', particle2: 'hammer_impact_button_ring' })];
}
function berserk(a) {
  const { slot } = a, duration = a.num(1, '8'), flags = parseInt(a.text(19)) || 0;
  return [weapon(a, a.text(6, 'tf_weapon_fists'), a.num(7), a.text(8), { 'weapon slot': a.num(10, '2'), show: a.is(9), lifetime: duration }), ...(+a.num(11) > 0 ? [part('rage_speed', { slot, boss: a.num(11), duration })] : []),
    ...(flags & 1 ? [part('rage_attack', { slot, duration })] : []), ...(flags & 4 ? [part('rage_condition', { slot, boss: `28 ; ${duration}` })] : [])];
}
const aimed = (a, v) => part('rage_danmaku_teleport', { slot: a.slot, ...v });
const strike = (a, v) => part('rage_strike', { slot: a.slot, ...v });
const damage = (a, enemies, distance, rest) => part('rage_damage', { slot: a.slot, enemies, distance, ...rest });
const heldWeapon = (a, slot, n) => { const w = weapon({ slot }, a.text(n), a.num(n + 1), a.text(n + 2), { 'weapon slot': '-2', show: a.is(n + 3) }); return a.text(n) ? [w] : []; };
const model = (a, key) => a.path(key);
const ownModel = a => slashes(a.boss.options.model ?? '');

function command(a) {
  const words = low(a.text(3)), who = a.num(7), duration = a.num(2, '10');
  // Commands need another plugin on the server. These do the same without one
  if (/^sm_(drug|blind)/.test(words)) return [part('rage_dizzy', { slot: a.slot, duration, sway: '20', aim: 'true', fov: '0', flash: 'true', ...(who === '0' ? { enemies: 'true', distance: a.num(1) } : {}) })];
  if (/^sm_(freeze|ice)/.test(words)) return [part('rage_freeze', { slot: a.slot, duration, enemies: 'true', distance: a.num(1) })];
  if (/^sm_(burn|ignite)/.test(words)) return [part('rage_condition', { slot: a.slot, enemies: `22 ; ${duration}`, distance: a.num(1) })];
  if (/^sm_noclip/.test(words)) return [part('rage_noclip', { slot: a.slot, duration })];
  if (/^sm_csay ./.test(words)) return [part('rage_text', { slot: a.slot, text: a.text(3).slice(8), duration: '5', enemies: 'true', boss: 'true' })];
  if (/^sm_slap/.test(words)) return [part('rage_slap', { slot: a.slot, enemies: 'true', distance: a.num(1) })];
  return null;
}
function killIcon(a) {
  const mode = a.num(1), { weapons } = a.boss, what = mode === '3' ? '*' : mode === '1' ? get((weapons.length === 1 ? weapons[0] : weapons[+a.num(2)])?.nodes, 'index') : a.text(2), icon = a.text(mode === '3' ? 2 : 3);
  return what && icon && mode !== '4' ? [part('special_kill_icon', { icons: nodesOf({ [what]: icon }) })] : null;
}
function clipless(a) { return a.text(2) ? [weapon(a, a.text(2), a.num(1), a.text(3), { ammo: a.num(5), 'weapon slot': /^[0-5]$/.test(a.num(6, '')) ? a.num(6) : '', show: a.is(4) })] : []; }
function transform(a) {
  a.slot = '-1';
  return [CLASSES[+a.num(2, '8') - 1] && part('rage_class', { slot: '-1', class: CLASSES[+a.num(2, '8') - 1] }), a.text(1) && part('rage_model', { slot: '-1', model: model(a, 1) }), a.text(3) && weapon(a, a.text(3), a.num(4, '4'), a.text(5), { 'weapon slot': '2' })].filter(Boolean);
}
function frontShield(a) {
  a.asked.add('front');
  const ended = a.boss.free(), shown = model(a, 10);
  severalSounds(a, 4, 'sound_shield_block');
  severalSounds(a, 7, 'sound_shield_break');
  a.sound(8);
  return [part('rage_shield', { slot: a.slot, duration: a.num(2, '10'), angle: Math.max(Math.abs(a.num(5, '-60')), Math.abs(a.num(6, number(a.values.front) || '60'))), health: a.num(3), low: shown && ended }),
    ...(shown ? [part('rage_model', { slot: a.slot, model: shown, duration: '0' }), part('rage_model', { slot: ended, model: ownModel(a), duration: '0' })] : [])];
}
function dodge(a) {
  const scale = +a.num(4, '1'), slow = scale > 0 && scale < 1, duration = +a.num(2, '7.5'), lasts = round(duration * (slow ? scale : 1)), { slot } = a;
  const types = ['bullet', 'blast', 'fire', 'melee'].filter((_, n) => a.num(5 + n) === '1');
  a.sound(9);
  return [types.length && part('rage_shield', { slot, duration: lasts, types: types.join(' ; '), backstab: String(types.includes('melee')) }), slow && part('rage_slow_time', { slot, timescale: scale, duration }), +a.num(3) > 0 && part('rage_speed', { slot, boss: a.num(3), duration: lasts })].filter(Boolean);
}
function tools(a) {
  const tool = a.num(1, '25'), give = (name, index, attributes, slot) => weapon(a, name, index, attributes, { 'weapon slot': slot, show: false, hold: false });
  if (!['25', '26', '28', '737'].includes(tool)) return [give(['735', '736'].includes(tool) ? 'tf_weapon_builder' : 'tf_weapon_sapper', tool === '736' ? '735' : tool, '391 ; 2', '1')];
  return [give('tf_weapon_pda_engineer_build', '25', '292 ; 3 ; 293 ; 59 ; 391 ; 2 ; 495 ; 60', '3'), give('tf_weapon_pda_engineer_destroy', '26', '391 ; 2', '4'), give('tf_weapon_builder', '28', '391 ; 2', '5'),
    ...(a.is(4) ? [part('rage_ammo', { slot: a.slot, metal: a.num(4) })] : []), ...(a.is(5) ? [give('tf_weapon_laser_pointer', '1086', '292 ; 86', '1')] : [])];
}
function several(a) {
  const mode = a.num(1), { slot } = a;
  if (mode === '1') return [...resist({ slot, num: k => (k === 1 ? '0' : a.num(2, '5')) }), land(a), ...(a.is(3) ? [part('rage_cloneattack', { slot, amount: a.num(3, '1'), 'die on boss death': 'true' })] : [])];
  if (mode === '2') {
    a.boss.sound('sound_strike', 'mvm/sentrybuster/mvm_sentrybuster_explode.wav', '');
    return [part('rage_taunt', { slot, boss: 'true', enemies: 'false' }), part('rage_uber', { slot, duration: '2.1' }), strike(a, { delay: '2.1', damage: a.num(3, '2500'), radius: a.num(2, '500'), falloff: '0', push: '0', beams: 'false', particle: 'fluidSmokeExpl_ring_mvm', buildings: '1' })];
  }
  if (mode === '8') { const later = a.boss.free(); return [part('rage_delay_life', { slot: '-1', delay: a.num(2, '60'), add: a.num(3, '60'), restart: 'true', low: later, high: later, text: 'Your lost life comes back in %d' }), part('rage_lives', { slot: later, amount: '1', limit: 'true' })]; }
  return null;
}
function hazard(a) {
  if (!(+a.num(1) > 0)) return [];
  const slot = a.boss.free();
  return [part('special_hazard', { damage: a.num(1), cooldown: '1', block: 'false', low: slot, high: slot }), ...(+a.num(2) > 0 ? [part('rage_condition', { slot, boss: `${a.num(3) === '1' ? 51 : 5} ; ${a.num(2)}` })] : []), ...(a.num(11) === '1' ? [part('rage_instant_teleport', { slot, friendly: 'false', ...arrive(a.num(14)) })] : [])];
}
function lasting(a) {
  const back = a.boss.free(), duration = a.num(4), first = weapon(a, a.text(2, 'tf_weapon_bottle'), a.num(3), a.text(1), { 'weapon slot': '2' });
  return [first, ...(+duration > 0 && a.text(6) ? [part('rage_delay', { slot: a.slot, delay: duration, low: back, high: back }), weapon({ slot: back }, a.text(6), a.num(7), a.text(5), { 'weapon slot': '2' })] : [])];
}
// Newer versions had words for its settings, and the color in one of them
function fogWords(a) {
  const as = { 2: ['color 1 red'], 3: ['color 1 green'], 4: ['color 1 blue'], 8: ['fog start', 'start distance'], 9: ['fog end', 'end distance'], 10: ['fog density', 'density'] }, color = /^(\d+)\D+(\d+)\D+(\d+)/.exec(a.text('color1'));
  for (const [n, names] of Object.entries(as)) for (const k of names) if (a.text(k)) a.values[`arg${n}`] ||= a.values[k];
  if (color) [2, 3, 4].forEach((n, i) => { a.values[`arg${n}`] ||= color[i + 1]; });
}
function fog(a, color, start, end, thick, duration) { fogWords(a); return { color: color.map(n => a.num(n, '255')).join(' ; '), start: a.num(start, '64'), end: a.num(end, '384'), density: a.num(thick, '1'), duration }; }
function stripped(a) {
  const effect = a.num(1), duration = a.num(2, '5'), distance = a.distance(3), enemy = { 0: '22', 1: '25', 2: '41', 3: '30', 4: '27', 5: '24' }[effect], own = { 7: '26', 8: '32' }[effect];
  if (effect === '6') return [part('rage_stun', { slot: a.slot, duration, distance, flags: '2', slowdown: '0' })];
  return enemy ? [part('rage_condition', { slot: a.slot, enemies: `${enemy} ; ${duration}`, distance })] : own ? [part('rage_condition', { slot: a.slot, boss: `${own} ; ${duration}` })] : null;
}
const SCREENS = ['tp_eyefx/tp_eyefx', 'strider_bulge_dudv', 'tp_eyefx/tpeye', 'tp_eyefx/tpeye2', 'tp_eyefx/tpeye3', 'com_shield003a', 'ar2_altfire1', 'screenwarp', 'tvscreen_noise002a'];
const objects = name => a => { a.called('classname model skin amount distance'); return [part(name, { model: model(a, 2), skin: a.num(3), amount: a.num(4, '14'), distance: a.num(5, '30') })]; };
const overlay = a => { a.called('path duration'); a.called('overlay'); return a.text(1) ? [part('rage_overlay', { slot: a.slot, path: picture(a.text(1)), duration: a.num(2, '6'), blind: 'false', muffle: 'false' })] : []; };
const nothing = () => [];
const always = condition => () => [part('special_condition', { always: condition })];

// What each ability becomes. A function gives null when a setting asks for something that has no card. "plugin:ability" goes before
// the name alone, for a name that two plugins use for something else
const ABILITIES = {
  rage_stun: stun, rage_stunsg: stunSentries, dynamic_stunsg: stunSentries, rage_uber: uber,
  special_ams_stun: a => { const s = a.num(1, '5'), g = a.num(3, '7'), far = a.distance(2), sg = a.distance(4); return [...stun(new Ability('', nodesOf({ slot: a.slot, arg1: s, arg2: far }), a.boss)), ...stunSentries(new Ability('', nodesOf({ slot: a.slot, arg1: g, arg2: sg }), a.boss))]; },
  // Overtime does these by itself, or their other sections do the work
  rage_preventtaunt: nothing, blockdropitem: nothing, dynamic_stop_taunt: nothing, bomb_fix: nothing, effect_classreaction: nothing, ability_management_system: nothing, saxton_huds: nothing, saxton_advanced_options: nothing, teleport_activator: nothing, chainlightning_activator: nothing, entangle_activator: nothing, ff2_exploit_fixes: nothing, dynamic_melee_management: a => {
    const [first] = a.boss.weapons, attributes = list(a.text(3));
    if (first && a.text(1) && low(a.text(1)) === first.name && attributes) { const at = first.nodes.find(n => n.k === 'attributes'); if (at) at.v = attributes; else first.nodes.push({ k: 'attributes', v: attributes }); }
    return [];
  },
  special_notripledamage: a => { a.boss.options.triple = '0'; return []; },

  charge_bravejump: a => mobility(a, '1', a.num(1, '1.5'), a.num(2, '5'), a.num(2, '5'), jump(a.num(3, '1'))),
  charge_teleport: a => (a.values.arg0 === '0' ? [land(a, a.text(3))] : mobility(a, '2', a.num(1, '1.5'), a.num(2, '5'), a.num(2, '5'), arrive('2.0', a.text(3)))),
  dynamic_jump: a => { if (a.num(9) === '1') a.values.buttonmode = '1'; return a.is(3) ? [] : mobility(a, '1', a.num(1, '1.5'), a.num(2, '5'), a.num(5, '5'), a.is(7) ? { upward: `(750 + (n * 2.5)) * ${a.num(8, '1')}`, forward: '1.0' } : jump(a.num(8, '1'))); },
  dynamic_teleport: a => { if (a.num(11) === '1') a.values.buttonmode = '1'; return a.is(4) ? [] : mobility(a, '2', a.num(1, '1.5'), a.num(2, '5'), a.num(6, '5'), { ...arrive(a.num(10, '2'), a.text(3)), targets: a.num(12) === '1' ? '1' : '' }); },
  charge_weightdown: weighdown, charge_weightdown_fix: weighdown, dynamic_weighdown: weighdown, weighdown_rework: weighdown,
  rage_instant_teleport: a => [land(a, a.text(1))], rage_ams_dynamic_teleport: a => [land(a)],
  dynamic_point_teleport: a => { a.sound(7, '', 'sound_danmaku_teleport'); return [aimed(a, { slot: '0', charges: a.num(2, '1'), add: String(a.is(9)), button: { 2: '11', 3: '13', 4: '25' }[a.num(1, '3')] ?? '13', distance: a.num(3, '9999'), oldparticle: a.text(5), newparticle: a.text(6), preserve: String(a.is(8)), emptyclip: String(a.is(10)), delay: a.num(11) })]; },
  teleport_config: a => { a.boss.sound('sound_danmaku_teleport', 'war3source/blinkarrival.wav', ''); return [aimed(a, { charges: a.num(2, '1'), add: String(a.is(4)), button: WC3[a.num(1)] ?? '13', distance: a.num(3, '9999'), oldparticle: 'pyro_blast', newparticle: 'pyro_blast', preserve: 'true', emptyclip: 'false', delay: '0' })]; },
  dynamic_glide: a => { if (a.is(1)) return []; a.sound(6, '', 'sound_glide'); return [part('special_glide', { speed: a.num(2, '50'), decay: a.num(3), duration: a.num(5), cooldown: a.num(4), hold: String(a.is(7)) })]; },
  dynamic_parkour: a => [part('special_climb', { button: BUTTONS[a.num(1)] ?? '11', distance: a.num(2, '45'), speed: a.num(5, '400'), look: a.num(10, '25'), turn: a.num(9, '45'), jump: a.num(3, '550'), 'jump angle': round(-a.num(4, '-25'), 1), airblast: a.num(11, '0.75') })],
  dynamic_env_management: hazard, special_bhop: a => [part('special_bhop', { keep: a.num(3, '1'), add: a.num(4) })],
  dot_heffe_jump: a => { a.sound(4, '', 'sound_flap'); return [part('special_flap', { upward: round(750 + 2.5 * a.num(2, '75'), 1), forward: a.num(2, '75'), interval: '0.1', cost: round(a.num(1, '5') / 10) })]; },
  special_democharge: a => [part('special_condition', { always: '17', button: a.button('13'), minimum: '0', drain: '2', 'drain from': '10', 'drain to': '90' })],
  gravity: a => [part('special_gravity', { gravity: a.num(1, '1') })],

  dynamic_speed_management: a => [part('special_speed', { 'full health': a.num(1, '340'), 'no health': a.num(2, '410') })],
  rage_movespeed: speed, speed_rage: a => [part('rage_speed', { slot: a.slot, boss: a.num(1), duration: a.num(2, '5') })],
  ff2_speed_by_views: a => {
    const usual = a.num(5, '340'), { slot } = a, duration = a.num(2, '8');
    a.sound(18);
    return [part('special_speed', { 'full health': usual, 'no health': usual, watched: a.num(4, '340'), watchers: a.num(3, '1'), 'watch angle': a.num(7, '90') }), part('rage_speed', { slot, boss: usual, duration }), ...(a.text(9) ? [part('rage_overlay', { slot, path: picture(a.text(9)), duration })] : [])];
  },

  rage_tfcondition: a => (Object.keys(a.values).some(k => k.endsWith('conds')) ? namedCondition(a) : condition(a)), ams_tfcond: condition, tfconditions: fromStart,
  menu_tfcond: condition, charge_tfcondition: a => { const slot = a.boss.free(), button = press('conditions', 'Power', { button: a.button(), hold: a.num(1), cooldown: a.num(2), cost: a.num(3), slot }); a.slot = slot; return [button, ...condition({ slot, text: k => (k === 5 ? '' : a.text(k + 3)), distance: k => a.num(k + 3, '600'), sound: nothing })]; },
  special_tfcondition: a => [part('special_condition', { always: list(a.text(1)), button: BUTTONS[a.num(4)] ?? '11', minimum: a.num(2), drain: round(a.num(3) * 66.67, 1) })],
  'ff2_darthmule_stripped:rage_condition': stripped, rage_buffs: buffs, rage_vaccinator: resist, critboost: always('34'), giantboss: always('74'), plague_passive: always('110'),
  rage_kritzkrieg: a => [part('rage_condition', { slot: a.slot, boss: `11 ; ${a.num(1, '5')}` })], rage_invisibility_spell: a => [part('rage_condition', { slot: a.slot, boss: `66 ; ${a.num(2, '8')}` })],
  ff2_simple_passives: a => { const c = [[2, '15'], [1, '15'], [3, '22'], [4, '25'], [5, '24'], [5, '27']].filter(([n]) => a.num(n) === '1').map(x => x[1]); return c.length || a.is(6) ? [part('special_immune', { conditions: [...new Set(c)].join(' ; '), outline: a.is(6) ? 'false' : '' })] : []; },

  // A power that stays on until the rage is gone, and what other abilities do with it
  dot_base: drain, dot_weapon_swap: a => [...heldWeapon(a, START, 1), ...heldWeapon(a, END, 5)], rage_manic_mode: a => [...heldWeapon(a, START, 1), ...heldWeapon(a, END, 5), ...(a.text(10) ? [part('rage_model', { slot: START, model: model(a, 10), duration: '0' }), part('rage_model', { slot: END, model: ownModel(a), duration: '0' })] : [])],
  dot_model_swap: a => [part('rage_model', { slot: START, model: model(a, 1), duration: '0' }), part('rage_model', { slot: END, model: ownModel(a), duration: '0' })],
  dot_beam: a => { const color = parseInt(a.text(5, 'FFFFFF'), 16) || 0xffffff; return [part('rage_beam_start', { slot: START, delay: round(a.num(6) / 1000), duration: '9999', damage: a.num(1), 'far damage': a.num(2), buildings: a.num(12), distance: a.num(3, '3000'), width: round(a.num(4, '50') * 2), freeze: 'false', color: `${color >> 16} ; ${(color >> 8) & 255} ; ${color & 255} ; 255` }), part('rage_beam_end', { slot: END, duration: '-1' })]; },
  dot_teleport: a => { a.sound(5, String(START)); return [part('rage_teleport_aim', { slot: START, distance: a.num(1, '5000'), oldparticle: a.text(3, 'ghost_smoke'), newparticle: a.text(4, 'ghost_smoke') })]; },
  dot_sentry_knockback_immunity: () => [part('special_steady', { sentries: 'true', players: 'false' })],

  rage_new_weapon: newWeapon, rage_random_weapon: a => randomWeapon(a), rage_tempmelee: lasting,
  rage_timed_new_weapon: a => [weapon(a, a.text(1), a.num(2), a.text(3), { 'weapon slot': a.num(4), ammo: a.num(5), clip: a.num(6), hold: a.is(7), show: !a.is(9), lifetime: a.num(8, '10') })],
  special_multimelee: a => { a.values = { ...a.values, arg2: a.num(1, '2'), arg3: '0', arg4: '' }; return randomWeapon(a, '4'); },
  special_cbs_multimelee: a => { const own = [1, 2, 3, 4].map(n => number(a.text(String(n)))).filter(Boolean); return [part('special_cbs_multimelee', { ...Object.fromEntries((own.length ? own : ['171', '193', '232']).map((v, n) => [`${n + 1}`, v])) })]; },
  rage_cbs_bowrage: a => [weapon(a, 'tf_weapon_compound_bow', '1005', a.text(1).includes(';') ? a.text(1) : '6 ; 0.5 ; 37 ; 0.0 ; 280 ; 19', { 'weapon slot': '0', clip: '1' }), part('rage_ammo', { slot: a.slot, primary: 'n' })],
  rage_pyrogas: a => [weapon(a, 'tf_weapon_flaregun', '351', '2 ; 3.0 ; 25 ; 0.0 ; 207 ; 2 ; 144 ; 1 ; 99 ; 5 ; 134 ; 1', { 'weapon slot': '1', ammo: a.num(2, '10') })],
  rage_scout: a => [weapon(a, 'tf_weapon_bat_wood', '44', `${a.num(1) === '1' ? '350 ; 1 ; ' : ''}2 ; 3 ; 37 ; 0 ; 38 ; 1 ; 134 ; 17${a.text(4) ? ` ; ${a.text(4)}` : ''}`, { 'weapon slot': '2', ammo: a.num(3), show: a.is(5) })],
  rage_giftwrap: a => [weapon(a, 'tf_weapon_bat_giftwrap', '648', `${a.num(1) === '1' ? '350 ; 1 ; ' : ''}2 ; 3 ; 37 ; 0 ; 38 ; 1 ; 134 ; 17`, { 'weapon slot': '2', ammo: a.num(3, '10') })],
  rage_nurse_bowrage: a => [weapon(a, 'tf_weapon_crossbow', '305', `6 ; 0.5 ; 37 ; 0.0 ; 2 ; 3.0${a.num(1) === '1' ? ' ; 150 ; 1' : ''} ; 134 ; 19`, { 'weapon slot': '0', ammo: a.num(3, '10') })],
  rage_madmilk: a => [weapon(a, 'tf_weapon_jar_milk', a.num(1, '222'), '182 ; 5 ; 175 ; 5 ; 56 ; 1 ; 149 ; 3 ; 354 ; 1 ; 25 ; 0', { ammo: a.num(2, '1'), 'weapon slot': '1' })],
  'm7_customizable:rage_cleaver': a => [weapon(a, 'tf_weapon_cleaver', a.num(1, '812'), '77 ; 0 ; 258 ; 1 ; 37 ; 0 ; 25 ; 0', { ammo: a.num(2, '1'), 'weapon slot': '1' })],
  rage_cliplessweapons: clipless, lifelose_transformation: transform, rage_buildable: tools, ff2_zatoichi_workaround: a => [part('special_damage_limit', { damage: a.num(1, '65'), classname: 'tf_weapon_katana' })],
  replace_projectile: a => {
    a.called('projectile model');
    const all = Object.keys(a.values).filter(k => /^tf_projectile/.test(k)).map(k => [k, model(a, k)]); // newer ones have the projectile itself as a setting
    if (a.text(1) && a.text(2)) all.push([low(a.text(1)), model(a, 2)]);
    return all.map(([k, path]) => part('special_projectile_model', { [k]: nodesOf({ model: path, hitbox: 'false', scale: [0, 1].includes(+a.num(3)) ? '' : a.num(3) }) }));
  },

  rage_cloneattack: clones, rage_summon: a => summon(a), summon_minions: salmon, charge_summon: a => { const go = () => { a.values = Object.fromEntries(Object.entries(a.values).map(([k, v]) => { const n = +/^arg(\d+)$/.exec(k)?.[1]; return n >= 3 ? [`arg${n <= 5 ? n - 2 : n - 3}`, v] : [k, v]; })); return summon(a); }; return charged(a, go); },
  charge_salmon: a => charged(a, () => [part('rage_cloneattack', { slot: a.slot, amount: a.num(4, '1'), 'die on boss death': 'true' })]),
  special_fastzombie: a => { const m = minions(a, { amount: '-1', ratio: a.num(3, '1'), model: a.text(2), cls: a.text(1), conditions: `73 ; ${a.num(8, '2')}`, weapons: a.text(4) ? [minionWeapon(a.text(4), a.num(5, '264'), a.text(6), 0, 0, true)] : [] }); return [...m, part('rage_minions', { slot: '4', amount: '1', killed: 'true', 'die on boss death': 'true', character: get2(m[0].c, 'character') })]; },
  special_revivemarker: a => { a.sound(5, '', 'sound_respawn'); return [part('special_respawn', { lives: a.num(1), delay: a.num(2), place: a.num(4), uber: a.num(6), model: model(a, 3) })]; },
  revive_markers: a => [part('special_revive_markers', { duration: a.num(1, '30'), enemies: String(a.num(2) !== '2'), allies: String(a.num(2) !== '0') })],
  roboticize: a => [part('special_robot', { giant: a.is(1) ? '1' : '0', vip: '0' })], rage_gentlemen: a => [part('rage_switch_team', { slot: a.slot, duration: a.num(1, '6'), enemies: 'true', distance: a.distance(2) })],

  saxton_lunge: lunge, saxton_slam: slam, rage_saxton_berserk: berserk, 'shadow93_bosses:boss_config': several, rage_front_protection: frontShield, rage_dodge_specific_damage: dodge,
  special_resistance: a => [part('rage_shield', { slot: a.slot, duration: a.num(2, '10'), damage: round(Math.max(0, 1 - a.num(1))), backstab: 'true' }), ...(a.text(3) ? [part('rage_particle', { slot: a.slot, particle: a.text(3), duration: a.num(2, '10') })] : [])],
  chainlightning_config: a => { a.boss.sound('sound_chain', 'war3source/lightningbolt.wav', ''); return uses(a, 'lightning', 'Chain lightning', { button: WC3[a.num(1)] ?? '0', amount: a.num(2, '1'), add: a.is(5) }, (slot, miss) => [part('rage_chain', { slot, damage: a.num(4), multiply: '0.66', distance: a.num(3, '9999'), type: '1024', color: '255 ; 100 ; 255 ; 255', miss_low: miss, miss_high: miss })]); },
  entangle_config: a => { a.boss.sound('sound_hold', 'war3source/entanglingrootsdecay1.wav', ''); const held = a.boss.free(); return uses(a, 'entangle', 'Entangle', { button: WC3[a.num(1)] ?? '0', amount: a.num(2, '1'), add: a.is(4) }, (slot, miss) => [part('rage_target_aim', { slot, low: held, high: held, miss_low: miss, miss_high: miss }), part('rage_hold', { slot: held, duration: a.num(3, '5'), boss: 'false', target: 'true', attack: String(!a.is(6)), color: [7, 8, 9, 10].map((n, i) => a.num(n, ['80', '255', '90', '255'][i])).join(' ; ') })]); },
  ability_pull: a => { const slot = a.boss.free(), hit = a.boss.free(), button = a.button(), limited = a.boss.has('ability_pull_charges'); return [part('special_button_pull', { button, cost: '0', cooldown: '0.5', limited: limited ? 'true' : '', low: slot, high: slot, text: `Pull: ${KEYS[button]}` }), part('rage_target_aim', { slot, low: hit, high: hit }), part('rage_pull', { slot: hit, multiply: a.num(1, '1.5'), upward: a.num(2, '300'), beam: a.text(3) })]; },
  ability_pull_charges: a => [part('rage_button_uses_pull', { slot: a.slot, ability: 'special_button_pull', uses: a.num(1, '1'), add: 'false' })],

  rage_matrix_attack: a => [part('rage_matrix_attack', { slot: a.slot, timescale: a.num(2, '0.1'), duration: round((+a.num(1, '1') + 1) / (+a.num(2, '0.1') || 1), 1), initial: '0', delay: '0', speed: '2012', distance: '1800', damage: '900' })], // its clock ran in slow motion too
  rage_explosive_dance: a => { a.sound(1); return [part('rage_explosive_dance', { slot: a.slot, initial: '0.28', delay: '0.13', count: '35', taunt: 'false', amount: '5', damage: '180', distance: '350', magnitude: '280', radius: '200' })]; },
  rage_hellfire: a => { const distance = a.distance(3); a.sound(7); return [damage(a, a.num(2), distance, { type: '8' }), ...(+a.num(5) > 0 ? [part('rage_condition', { slot: a.slot, enemies: `22 ; ${a.num(5)}`, distance })] : [])]; },
  rage_ioncannon: a => { a.boss.sound('sound_strike_warning', 'ambient/energy/weld1.wav', ''); a.boss.sound('sound_strike', 'ambient/explosions/citadel_end_explosion1.wav', ''); return [strike(a, { where: a.is(4) ? 'look' : '', delay: round((a.num(1, '2') * 29 + 50) / 50, 1), damage: a.num(3, '800'), radius: a.num(2, '500'), falloff: '1', push: '3500', color: '0 ; 255 ; 255 ; 255', particle: 'asplode_hoodoo' })]; },
  rage_shockwave: a => [strike(a, { delay: '0', damage: a.num(1), radius: a.num(3, '800'), falloff: '1', push: a.num(4), beams: 'false', buildings: round(a.num(2) / (+a.num(1) || 1)) })],
  rage_explosion: a => { a.sound(3); return [damage(a, a.num(1), a.num(2), { type: '64', repeat: '3', interval: '0.48' }), part('rage_particle', { slot: a.slot, particle: 'ExplosionCore_MidAir', duration: '1' })]; },
  rage_draining_health: a => [damage(a, a.num(3, '50'), a.num(2, '800'), { repeat: Math.max(1, Math.round(a.num(1, '5'))), interval: '1' })],
  rage_therock: a => [part('rage_touch', { slot: a.slot, duration: a.num(1, '20'), damage: '10000', type: '8193', interval: '0.5', front: 'true', through: 'true' }), part('rage_condition', { slot: a.slot, boss: `28 ; ${a.num(1, '20')} ; 32 ; ${a.num(1, '20')}` })],
  rage_bombinomicon: a => [part('rage_lunge', { slot: a.slot, speed: '0', up: '700', duration: '0.5' }), part('rage_bombs', { slot: a.slot, duration: a.num(1, '6'), damage: a.num(2, '55'), minimum: a.num(3, '2'), maximum: a.num(4, '4'), fuse: a.num(5, '') })],
  special_blackholerockets: a => [part('special_black_hole', { classname: 'tf_projectile_rocket', duration: a.num(3, '4'), radius: a.num(2, '200'), damage: a.num(1, '30') })],
  special_haunter: a => [part('rage_noclip', { slot: a.slot, duration: a.num(1, '10'), speed: a.num(2, '2'), acceleration: a.num(3, '10') }), part('rage_stun', { slot: a.slot, duration: a.num(4, '3'), distance: a.num(5, '1000'), flags: '192', slowdown: '0' })],

  rage_delirium: a => { a.called('range duration'); const distance = a.num(1, '600'), duration = a.num(2, '10'); return [part('rage_dizzy', { slot: a.slot, duration, enemies: 'true', distance, sway: '42', aim: 'true', fov: '160', flash: 'true' }), part('rage_overlay', { slot: a.slot, path: 'effects/tp_eyefx/tpeye', duration, distance, blind: 'false', muffle: 'false' })]; },
  rage_scramble: a => [part('rage_scramble', { slot: a.slot, duration: a.num(2, '10'), enemies: 'true', distance: a.num(1, '800') })],
  rage_pedo: a => [part('rage_taunt', { slot: a.slot, 'through uber': String(a.is(1)), enemies: 'true', distance: a.distance(3) })],
  rage_thriller_taunt: a => [part('rage_taunt', { slot: a.slot, 'through uber': String(a.num(2) === '1'), thriller: 'true', repeat: a.num(1), interval: '3', enemies: 'true', distance: a.distance(3) })],
  rage_heal_bosses: a => [part('rage_heal', { slot: a.slot, amount: a.num(2, '0.1'), boss: 'true' })], health_on_kill: a => [part('rage_heal', { slot: '4', amount: a.num(1), boss: 'true' })], rage_on_kill: a => [part('rage_charge', { slot: '4', amount: a.num(1) })],
  ff2_scaled_endgame_rage_gain: a => [part('special_rage_gain', { amount: a.num(2, '2'), players: a.num(1, '5') })], rage_sentry_delevel: a => [part('rage_sentry_level', { slot: a.slot, level: '1', particle: a.text(2) })],
  ff2_class_nerfs: a => [part('special_class_damage', Object.fromEntries(CLASSES.map((c, n) => [c, list(a.text(n + 1))])))], ff2_water_weakness: a => { a.sound(6, '', 'sound_water_weakness'); return [part('special_water_weakness', { damage: a.num(1, '50'), interval: a.num(2, '0.5'), overlay: picture(a.text(3)), 'sound interval': a.num(7, '15') })]; },

  rage_overlay: overlay, overlay_on_kill: a => (a.text(1) ? [part('rage_picture', { slot: '4', target: 'true', killed: 'true', path: picture(a.text(1)), duration: a.num(2, '6') })] : []), ff2_customhud: a => (a.text(1) ? forever(a, ['rage_picture', { path: picture(a.text(1)), duration: '9999', boss: 'true' }]) : []),
  rage_visualeffect: a => [part('rage_overlay', { slot: a.slot, path: `effects/${SCREENS[+a.num(1)] ?? SCREENS[0]}`, duration: a.num(2, '6'), distance: a.num(3, ''), blind: 'false', muffle: 'false' })],
  rage_model: a => { a.called('duration model'); return [part('rage_model', { slot: a.slot, model: model(a, 2), duration: a.num(1, '10') })]; }, life_model: a => [part('rage_model', { slot: '-1', model: model(a, 1), duration: '0' })],
  scalemodel: a => [part('special_scale', { scale: a.num(1, number(a.values.scale) || '1') })], rage_scaleboss: a => [part('rage_scale', { slot: a.slot, boss: a.num(1, '1'), duration: a.num(2, '10') })], rage_scaleplayers: a => [part('rage_scale', { slot: a.slot, enemies: a.num(1, '1'), distance: a.num(3, ''), duration: a.num(2, '10') })],
  rage_outline: a => [part('rage_outline', { slot: a.slot, duration: a.num(1, '5'), enemies: 'true', distance: a.distance(2) })], special_outline: a => forever(a, ['rage_outline', { duration: '9999', enemies: 'true' }]),
  rage_transparency: a => [part('rage_color', { slot: a.slot, color: `255 ; 255 ; 255 ; ${Math.round((100 - a.num(1, '50')) * 2.55)}`, duration: a.num(2, '20') })],
  rage_fog_fx: a => [part('rage_fog', { slot: a.slot, ...fog(a, [2, 3, 4], 8, 9, 10, a.num(11, '5')) })], fog_fx: a => forever(a, ['rage_fog', fog(a, [2, 3, 4], 8, 9, 10, '9999')]),
  rage_abstractspy: a => [part('rage_disguise', { slot: a.slot, boss: 'true', duration: a.num(1), class: 'random' })], projectile_particles: a => [part('special_projectile_effect', { particle: a.text(1), count: a.num(2, '1') })],
  special_dissolve: () => [part('special_dissolve', {})], special_dropprop: a => [part('special_dropprop', { model: model(a, 1), 'remove ragdolls': String(a.is(3)), duration: a.num(2) })], special_noanims: a => [part('special_noanims', { 'custom model animation': 'false', 'custom model rotates': String(a.is(1)) })],
  rage_tradespam: a => [part('rage_tradespam', { slot: a.slot, path: a.text(1) ? picture(a.text(1)) : 'freak_fortress_2/demopan/trade_', duration: '6', blind: '0', muffle: '1', enemies: 'true', count: '12' })],
  spawn_many_objects_on_kill: objects('spawn_many_objects_on_kill'), spawn_many_objects_on_death: objects('spawn_many_objects_on_death'), ff2_changekillicon: killIcon, rage_servercommand: command,

  rage_sound: a => { for (let n = 1; n < 10; n++) a.sound(n); return []; }, intromusic: a => { for (let n = 1; n < 10; n++) a.sound(n, '', 'sound_intromusic'); return []; },
  outtromusic: a => { if (a.is(1)) { const win = a.text(2), all = [win, a.text(3, win), a.text(4, win)]; if (new Set(all).size === 1) a.sound(2, '', 'sound_outtromusic'); else ['win', 'lose', 'stalemate'].forEach((k, n) => { if (isSound(all[n])) a.boss.sound(`sound_outtromusic_${k}`, all[n], ''); }); } return []; },
  special_ragetheme: a => theme(a, 2, a.slot, a.num(1, '10')), special_lifelose_theme: a => theme(a, 1, '-1', '0'), special_lastman_theme: a => { const slot = a.boss.free(), music = theme(a, 2, slot, '0'); return music.length ? [part('special_players_left', { players: Math.max(1, a.num(1, '3') - 2), low: slot, high: slot }), ...music] : []; }, // counted the boss and who just died too
  kill_sound: a => { for (let n = 1; n < 6; n++) a.sound(n, '4'); return []; },
};
ABILITIES.model_projectile_replace = ABILITIES.replace_projectile;

// Abilities of fewer bosses
const bits = (a, key) => parseInt(a.text(key)) || 0; // reads 0x too
const pathsOf = v => v.split(';').map(x => slashes(x)).filter(Boolean).join(' ; ');
const cast = spell => a => [part('rage_spell', { slot: a.slot, spell })];
const later = (a, delay, slot = a.slot) => { const to = a.boss.free(); return [to, part('rage_delay', { slot, delay, low: to, high: to })]; };
const CLASS_ORDER = CLASSES.map((c, n) => [c, (n + 1) * 10]);
Object.assign(ABILITIES, {
  rage_fireball: cast('fireball'), rage_orb: cast('orb'), rage_meteor: cast('meteor'), rage_mono: cast('monoculus'),
  special_spells: a => { const slot = a.boss.free(), kinds = ['fireball', 'bats', 'orb', 'meteor', 'monoculus']; return [press('spell', 'Cast a spell', { button: a.num(1, '1') === '2' ? '25' : '13', cost: a.num(2), cooldown: a.num(3, '10'), water: 'true', slot }), part('rage_spell', { slot, spell: kinds[+a.num(4)] ?? 'random' })]; },
  charge_protectile: a => { // counted in steps of 0.2 seconds
    const slot = a.boss.free(), button = number(a.values.buttonmode) === '2' ? '13' : '11';
    for (const s of a.boss.soundsOf('sound_ability')) if (s.note === (a.values.arg0 || '1')) s.note = slot;
    return [press('projectile', 'Shoot', { button, cost: a.num(8, '10'), hold: round(a.num(1, '5') / 5), cooldown: round(a.num(2, '5') / 5), water: 'true', slot }), part('rage_projectiles', { slot, classname: 'tf_projectile_rocket', speed: a.num(3, '1000'), damage: a.num(6, '40'), model: model(a, 4), particle: a.text(5), crit: '1.0', stun: +a.num(7, '3') > 0.25 ? a.num(7, '3') : '' })];
  },
  rage_wraithfire_eruption: a => {
    const wait = a.num(3, '3'), { slot, boss: { distance } } = a, [end, delay] = later(a, wait);
    return [part('rage_hold', { slot, duration: wait, boss: 'true', target: 'false' }), part('rage_shield', { slot, duration: wait, damage: '0' }), a.is(5) && part('rage_condition', { slot, boss: `5 ; ${wait}` }), a.is(6) && part('rage_stun', { slot, delay: '0', duration: wait, distance, flags: '192', slowdown: '0', particle: 'yikes_fx', add: '0', max: wait, solo: wait }),
      a.text(1).length > 5 && part('rage_prop', { slot, model: model(a, 1), color: '255 ; 255 ; 255 ; 150', duration: wait, boss: 'true', enemies: 'false' }), delay, part('rage_strike', { slot: end, delay: '0', damage: round(distance * a.num(4, '2.5'), 0), radius: distance, falloff: '1', push: '0', beams: 'false', particle: a.text(2) })].filter(Boolean);
  },
  rage_reincarnation: a => {
    const { slot } = a, wait = +a.num(3, '3'), duration = wait + 2;
    a.boss.options.lives = '2';
    return [part('rage_hold', { slot, duration, boss: 'true', target: 'false' }), part('rage_condition', { slot, boss: `51 ; ${duration}` }), a.text(1) && part('rage_model', { slot, model: model(a, 1), animations: 'false', duration }), a.text(6).length > 5 && part('rage_prop', { slot, model: model(a, 6), animation: a.text(7), duration, boss: 'true', enemies: 'false' }),
      a.text(2) && part('rage_particle', { slot, particle: a.text(2), duration, height: '0', boss: 'true' }), part('rage_lives', { slot, amount: '1', maximum: '2', delay: a.num(4, '60'), increase: a.num(5, '60'), text: 'Extra life ready' })].filter(Boolean);
  },
  repair_healing: a => { const duration = a.num(1, '5'), every = a.num(3, '1.5'), own = conditions(a.text(2)), [to, delay] = later(a, every); return [part('rage_hold', { slot: a.slot, duration, boss: 'true', target: 'false' }), ...(own ? [part('rage_condition', { slot: a.slot, boss: own })] : []), delay, part('rage_heal', { slot: to, amount: a.num(4, '700'), boss: 'true', repeat: Math.max(0, Math.ceil(duration / every) - 2), interval: every })]; },
  passive_powerups: a => [part('special_condition', { always: ['90', '91', '92', '93', '94', '95', '96', '97', '103'][a.num(1, '1') - 1] ?? '90' })],
  rage_preventrage: a => [part('rage_charge', { slot: a.slot, amount: '0', block: number(a.values.duration) || a.num(1, '10') })],
  special_introoverlay: a => { a.called('overlay self duration delay'); const slot = a.boss.free(), show = { slot, path: picture(a.text(1)), duration: a.num(3, '3'), blind: 'false', muffle: 'false' }; return [part('special_start', { delay: a.num(4, '3.25'), low: slot, high: slot }), part('rage_picture', { ...show, enemies: 'true', boss: a.is(2) ? 'true' : '' })]; },
  footsteps: a => {
    const kind = a.num(1), name = (n, make) => Array.from({ length: n }, (_, i) => make(String(i + 1))), all = { 1: name(2, n => `player/footsteps/giant${n}.wav`), 2: name(18, n => `mvm/player/footsteps/robostep_${n.padStart(2, '0')}.wav`), 3: name(4, n => `player/footsteps/mud${n}.wav`), '-1': [a.text(3), a.text(4)].filter(Boolean) }[kind];
    all?.forEach(f => a.boss.sound('sound_footstep', f, ''));
    return all?.length ? [part('special_footsteps', { strength: '0', level: kind === '1' && +a.num(2) < 1 ? '150' : Math.max(75, a.num(2)) })] : [];
  },
  foot_quakes: a => [part('special_footsteps', { distance: number(a.values.range) || a.num(1, '500'), strength: '15' })],
  footprints: a => { const [first] = a.boss.weapons, kind = { 2: '8421376', 3: '5322826', 4: '13595446', 5: '8208497', 6: '2', 7: '3100495' }[a.num(1)] ?? '1', at = first?.nodes.find(n => n.k === 'attributes'); if (at) at.v += ` ; 1005 ; ${kind}`; else first?.nodes.push({ k: 'attributes', v: `1005 ; ${kind}` }); return first ? [] : null; },
  hook_ability: a => { const slot = a.boss.free(), lifetime = a.num(3, '5'); return [press('hook', 'Grappling hook', { button: { 1: '25', 2: '13' }[a.num(1)] ?? '11', cooldown: round(+a.num(2, '10') + (a.num(4) & 4 ? +lifetime : 0)), water: 'true', slot }), weapon({ slot }, 'tf_weapon_grapplinghook', '1152', a.text(5), { 'weapon slot': '-1', lifetime })]; },
  rage_s93explosion: a => { const slot = a.slot === '-1' && !(+a.boss.options.lives > 1) ? '0' : a.slot, delay = a.num(3, '2'); a.sound(4, slot); if (a.text(6, '1') === '1') a.boss.sound('sound_strike', 'mvm/sentrybuster/mvm_sentrybuster_explode.wav', ''); return [...(a.text(5, '1') === '1' ? [part('rage_taunt', { slot, boss: 'true', enemies: 'false' }), part('rage_uber', { slot, duration: delay })] : []), part('rage_strike', { slot, delay, damage: a.num(2, '100'), radius: a.num(1, '500'), falloff: '0', push: '0', beams: 'false', particle: 'fluidSmokeExpl_ring_mvm', buildings: '1' })]; },
  special_duckpyro: a => { const { slot } = a, duration = a.num(4, '5'), distance = a.num(2, '1000'); return [damage(a, a.num(3, '10'), distance, { type: '256' }), part('rage_hold', { slot, duration, boss: 'false', target: 'false', enemies: 'true', distance }), part('rage_prop', { slot, model: 'models/workshop/player/items/pyro/eotl_ducky/eotl_bonus_duck.mdl', duration, scale: '4', hide: 'true', enemies: 'true', distance }), part('rage_touch', { slot, duration, damage: '9999' })]; },
  special_trails: a => forever(a, ['rage_particle', { particle: 'utaunt_rainbow_teamcolor_blue', duration: '9999', height: '10' }]),
  pausemerc: a => {
    // The first version of this plugin had no delay, so its settings mean something else. Its range is where the duration is now
    if (+a.num(2) > 300) {
      const far = a.num(2), what = a.num(5);
      return [part('rage_time_stop', { slot: a.slot, duration: a.num(1, '10'), distance: +far < 9000 ? far : '0', enemies: 'true', projectiles: String(what !== '0'), buildings: String(what !== '0'), damage: a.is(7) ? 'later' : 'normal', turn: 'false', 'max damage': a.is(8) ? a.num(8) : '' }),
        ...(a.is(3) && +a.num(4) > 0 ? [part('rage_speed', { slot: a.slot, enemies: a.num(4), distance: far, duration: a.num(1, '10') })] : [])];
    }
    const kind = a.num(4, '4'), wait = a.num(1), far = a.num(3), [slot, ...delay] = +wait > 0 ? later(a, wait) : [a.slot];
    return [...delay, part('rage_time_stop', { slot, duration: a.num(2, '4'), distance: +far < 9000 ? far : '0', enemies: String(kind !== '2'), projectiles: String(kind !== '1'), buildings: String(['1', '4'].includes(kind)), conditions: list(a.text(6)), damage: a.is(7) ? 'later' : 'normal', turn: String(a.is(9)), 'max damage': a.is(8) ? a.num(8) : '' })];
  },
  ff2_airdash_hud: a => {
    const slot = a.boss.free(), from = a.num(10, '1');
    if (from !== '0') for (const s of [...a.boss.soundsOf('sound_ability')]) if (s.note === from) a.boss.sound('sound_ability', s.path, slot);
    return [part('special_button_dash', { button: { 0: '11', 1: '1', 2: '11' }[a.num(15, '3')] ?? '13', cost: a.num(7), cooldown: a.num(8, '0.25'), charges: a.num(1, '3'), recharge: a.num(4, '3'), ground: 'false', air: 'true', low: slot, high: slot, text: 'Dash in midair' }), part('rage_lunge', { slot, speed: a.num(5, '750'), up: '80', down: '80', duration: '0.3' })];
  },
  spidey_sense: a => { const slot = a.boss.free(); return [part('special_sense', { decloak: a.num(1), sentry: a.num(2), uber: a.num(3), banner: a.num(4), aim: a.num(5), cooldown: a.num(11, '5'), low: slot, high: slot }), a.text(7) && part('rage_model', { slot, model: model(a, 7), duration: a.num(6, '5') }), a.text(9) && part('rage_picture', { slot, path: picture(a.text(9)), duration: a.num(10, '1'), boss: 'true' }), a.is(12) && part('rage_outline', { slot, duration: a.num(13, '5'), target: 'true' })].filter(Boolean); },
  rage_fake_dead_ringer: a => [part('rage_feign', { slot: a.slot, duration: a.num(2, '5'), damage: '0.1', delay: a.num(3, '1.5') })],
  rage_steal_next_weapon: a => {
    const found = a.boss.free(), to = {}, out = [], keep = a.num(3), blocked = a.num(5);
    a.sound(4);
    for (const [cls, at] of CLASS_ORDER) if (a.text(at + 1)) {
      const slot = to[cls] = a.boss.free();
      out.push(weapon({ slot }, a.text(at + 1), a.num(at + 2), a.text(at + 3), { 'weapon slot': a.num(at + 6), clip: a.num(at + 7), ammo: a.num(at + 8), show: a.text(at + 4, '1') !== '0', lifetime: +keep > 0 ? keep : '' }));
      if (+blocked > 0) out.push(part('rage_block_weapon', { slot, weapon: a.num(at + 6), duration: blocked, target: 'true' }));
      if (isSound(a.text(at + 9))) { a.sound(at + 9, slot, 'sound_target'); out.push(part('rage_target_sound', { slot })); }
    }
    return [part('rage_next_hit', { slot: a.slot, duration: a.num(2, '10'), low: found, high: found }), part('rage_target_class', { slot: found, ...to }), ...out];
  },
  nightmare_rage: a => { const { slot } = a, duration = a.num(1, '10'); return [part('rage_class', { slot, class: CLASSES[a.num(4, '1') - 1] ?? 'scout', duration, enemies: 'true' }), part('rage_model', { slot, model: model(a, 3), duration, animations: 'true', enemies: 'true' }), ...(a.is(2) ? [part('rage_friendly_fire', { slot, duration })] : [])]; },
  rage_staring_at_sexiness: a => { const duration = a.num(2, '7'), distance = a.num(1, '99999'); return [part('rage_charm', { slot: a.slot, duration, walk: 'true', enemies: 'true', distance }), ...(+a.num(3) > 0 ? [part('rage_speed', { slot: a.slot, enemies: a.num(3), distance, duration })] : [])]; },
  rage_necrozma: a => [part('rage_projectiles', { slot: a.slot, classname: 'tf_projectile_energy_ball', count: a.num(2, '20'), interval: a.num(6, '0.1'), from: 'sky', radius: a.num(4, '450'), height: a.num(5, '350'), speed: a.num(3, '1100'), damage: a.num(7, '50'), freeze: 'true' })],
  'ff2r_laserbeam:rage_laserbeam': a => [part('rage_beam', { slot: a.slot, delay: a.num('delay', '1'), duration: a.num('duration', '5'), interval: '0.1', damage: a.num('max_damage', '10'), buildings: a.num('max_building_damage', '10'), distance: a.num('max_distance', '1500'), width: round(a.num('beam_radius', '4') * 4), freeze: String(a.text('freeze', '1') !== '0'), color: [...'rgb'].map(c => a.num(`beam_color_${c}`, '255')).concat(a.num('beam_alpha', '255')).join(' ; ') })],

  rage_rocket_ring: a => [part('rage_rocket_ring', { slot: a.slot, count: a.num(1, '20'), spin: a.num(2, '70'), damage: a.num(4, '120'), duration: a.num(5, '20'), speed: a.num(8, '200'), 'end speed': a.num(9, '3800'), growth: a.num(10, '1'), tilt: String(a.num(6) === '1'), model: model(a, 7) })],
  rage_rott_static_weapons: a => { a.called('classname index attributes visibility set_ammo use_secondary - - - - melee_classname melee_index melee_attributes melee_visibility'); for (const at of [1, 11]) if (a.text(at)) a.boss.weapons.push({ name: low(a.text(at)), nodes: nodesOf({ index: a.num(at + 1), attributes: list(a.text(at + 2)), show: String(a.is(at + 3)), clip: at === 1 ? a.num(5, '') : '', ammo: at === 1 ? a.num(6, '') : '' }) }); return []; },
  ff2_rope: a => { const up = a.num(1, '500'); a.sound(8, '', 'sound_rope'); return [part('special_rope', { button: '11', cost: a.num(4), cooldown: a.num(3, '1'), duration: a.num(11, '10'), steepest: a.num(5, '-45'), up, down: up, swing: a.num(10, '600'), sway: a.num(13, '0.7'), pull: a.num(9, '1'), fall: a.num(12, '0.65'), model: model(a, 7), material: slashes(a.text(6, 'materials/sprites/laser.vmt')), width: '1', text: 'Rope: ALT-FIRE in midair', 'rope text': 'ALT-FIRE: up   CROUCH: down   JUMP: let go' })]; }, rope_strings: nothing,
  rage_earthquake_machine: a => {
    const f = bits(a, 19), looks = a.boss.old('earthquake_machine_aesthetics'), color = looks ? bits(looks, 13) : 0;
    if (looks) for (const [n, event] of [[1, 'sound_quake'], [2, 'sound_quake_land'], [3, 'sound_ability']]) looks.sound(n, '', event);
    return [part('rage_quake_machine', { slot: a.slot, model: looks && model(looks, 7), duration: a.num(1, '10'), radius: a.num(2, '1000'), height: a.num(3, '80'), damage: a.num(4, '60'), curve: f & 2 ? a.num(15, '1') : '1', interval: a.num(5, '0.5'), buildings: f & 32 ? '0' : a.num(16, '1'), water: String(!(f & 8)), knock: a.num(6, '450'), 'knock up': a.num(7, '300'), 'knock chance': round(a.num(8) / 100), 'knock interval': a.num(9, '1.5'), gravity: a.num(10, '3'), 'hit damage': a.num(11, '100'), 'hit push': a.num(12, '1000'), width: a.num(14, '80'), one: String(!!(f & 1)), shake: String(!(f & 16)), color: color ? `${(color >> 16) & 255} ; ${(color >> 8) & 255} ; ${color & 255} ; 255` : '', particle: looks?.text(16), 'land particle': looks?.text(15) })];
  }, earthquake_machine_aesthetics: nothing,
  special_hijacksg: a => { const slot = a.boss.free(); return [press('hijack', 'Take over sentries', { button: a.num(1, '1') === '2' ? '25' : '13', cost: a.num(2), cooldown: a.num(4), water: 'true', slot }), part('rage_sentry_hijack', { slot, distance: a.num(3, '740'), delay: a.num(5, '4'), duration: a.num(6) })]; },
  rage_sentry_hijack: a => [part('rage_sentry_hijack', { slot: a.slot, distance: a.num(1, '700'), delay: '0', duration: '0' })],
  rage_haywire_sentries: a => [part('rage_haywire', { slot: a.slot, duration: a.num(1, '3'), distance: +a.num(2) >= 9999 ? '' : a.num(2), aim: a.num(6), 'turn interval': a.num(5, '1'), 'rocket interval': a.num(4, '0.5'), 'rocket damage': a.num(10, '100'), 'sentry particle': a.text(8) })],
  rage_meteor_shower: a => {
    const f = bits(a, 9), hit = f & 15 ? a.boss.free() : '', burn = [f & 1 && `22 ; ${a.num(10, '6')}`, f & 2 && `25 ; ${a.num(10, '6')}`].filter(Boolean).join(' ; ');
    return [part('rage_meteors', { slot: a.slot, duration: a.num(1, '10'), rate: a.num(5, '10'), distance: a.num(4, '800'), damage: a.num(3, '50'), speed: round(a.num(2, '1') * 1100, 1), angle: a.num(6, '45'), model: pathsOf(a.text(7)), particle: a.text(8), hit_low: hit, hit_high: hit }), f & 4 && part('rage_freeze', { slot: hit, duration: a.num(10, '7.5'), model: model(a, 11), alpha: Math.round(a.num(12, '1') * 255), health: a.num(15), presses: a.num(16), target: 'true' }), burn && part('rage_condition', { slot: hit, target: burn })].filter(Boolean);
  },
  rage_rott_weapons: a => { // its weapons are in abilities with the same number of settings each
    a.called('count visibility');
    const all = a.boss.olds('rage_rott_weapon_info').filter(w => w.called('type clip classname index attributes duration') || true).filter(w => w.text(3)).slice(0, +a.num(1, '1')), show = a.is(2);
    return all.length ? oneOf(a, all.map(w => ['rage_new_weapon', Object.fromEntries(weapon(w, w.text(3), w.num(4), w.text(5), { 'weapon slot': '0', clip: w.num(2), lifetime: +w.num(6) > 0 ? w.num(6) : '', show }).c.filter(x => x.k !== 'slot').map(x => [x.k, x.v]))])) : null;
  },
  rage_altered_sounds: a => { [[2, 'jump'], [3, 'kill'], [4, 'attack']].forEach(([n, k]) => a.sound(n, '', `sound_action_${k}`)); return a.num(6) === '1' ? [part('special_action_sounds', { start: 'true' })] : [part('special_action_sounds', { start: 'false' }), part('rage_action_sounds', { slot: a.slot, duration: a.num(1, '8') })]; },
  dot_suck_and_chuck: a => { a.sound(9, '', 'sound_swallow'); return [part('rage_swallow', { slot: START, duration: '0', radius: a.num(3, '1000'), pull: a.num(2, '750'), speed: a.num(1, '1500'), reach: a.num(5, '48'), damage: round(a.num(4) * 10, 1), 'max damage': a.num(12, '120'), throw: a.num(8, '900'), safe: bits(a, 19) & 4 ? a.num(11, '5') : '0', overlay: picture(a.text(6)), 'sound interval': a.num(10, '5') }), part('rage_swallow_end', { slot: END, end: 'true' })]; },
  ff2_stop_micromovement: nothing, rage_rott_weapon_info: nothing,
});
const get2 = (nodes, key) => nodes.find(n => n.k === key)?.c ?? [];

// Their first setting says whether the rage or a menu uses them, and these have no menu settings then
const MENU_FIRST = /^rage_(random_weapon|front_protection|fake_dead_ringer|dodge_specific_damage|steal_next_weapon)$/;
const pluginName = v => low(v).replace(/^.*[\\/]/, '').replace(/\.(smx|ff2|sp)$/, '');

// ---------- Configs with words ----------

const WORDS = {
  stun: ['rage_stun', { duration: 1, 'custom flags': 3, particle: 6 }], 'stun sentry gun': ['rage_stunsg', { duration: 1 }], uber: ['rage_uber', { duration: 1 }],
  bravejump: ['charge_bravejump', { charge: 1, cooldown: 2, multiplier: 3 }], teleport: ['charge_teleport', { charge: 1, cooldown: 2, particle: 3 }], weightdown: ['charge_weightdown', {}], 'instant teleport': ['rage_instant_teleport', {}],
  'equip weapon': ['rage_new_weapon', { classname: 1, index: 2, attributes: 3, 'weapon slot': 4, ammo: 5, 'set as active weapon': 6, clip: 7 }], rage_tfcondition: ['rage_tfcondition', { boss_conditions: 1, victim_conditions: 2 }],
  rage_movespeed: ['rage_movespeed', { 'boss set speed': 1, 'boss duration': 2, 'victim range': 3, 'victim set speed': 4, 'victim duration': 5 }], 'slow mo': ['rage_matrix_attack', { duration: 1, timescale: 2 }], 'change model': ['rage_model', { duration: 1, 'rage model': 2 }],
  'replace projectile model': ['replace_projectile', { classname: 1, projectile_model: 2 }], 'explosive dance': ['rage_explosive_dance', { sound: 1 }],
  tradespam: ['rage_tradespam', {}], 'spawn model on kill': ['special_dropprop', { model: 1, duration: 2, 'remove ragdoll': 3 }], 'spawn many objects on kill': ['spawn_many_objects_on_kill', {}], 'spawn many objects on death': ['spawn_many_objects_on_death', {}],
  'spawn clones': ['rage_cloneattack', { 'custom model': 1, 'allow weapons': 2, 'weapon mode': 2, model: 3, class: 4, ratio: 5, classname: 6, index: 7, attributes: 8, ammo: 9, clip: 10, health: 11, 'die on boss death': 12 }],
};
const MOMENTS = {
  begin: 'sound_begin', win: 'sound_win', lose: 'sound_death', death: 'sound_death', spree: 'sound_kspree', kspree: 'sound_kspree', lastman: 'sound_lastman', laseman: 'sound_lastman', 'next life': 'sound_nextlife', nextlife: 'sound_nextlife', 'catch phrase': 'catch_phrase', phrase: 'catch_phrase', kill: 'sound_hit', hit: 'sound_hit',
  stabbed: 'sound_stabbed', backstab: 'sound_stabbed', 'full rage': 'sound_full_rage', 'destroy building': 'sound_kill_buildable', 'first blood': 'sound_first_blood', ability: 'sound_ability', ability_voice: 'sound_ability', bgm: 'sound_bgm',
};
// A digit for every moment, from the last: a lost life, the rage and so on
const DIGITS = ['-1', '', '1', '3', '2', '4', '5', '6', '7'];
function wordSounds(n, out) {
  const add = (k, path, v, c) => out.push({ k, c: [c ? { k: path, c } : { k: path, v }] });
  const music = (path, c) => add('sound_bgm', path, '', nodesOf({ time: number(get(c, 'time')) || '0', name: get(c, 'name') ?? get(c, 'information'), artist: get(c, 'artist') }));
  for (const s of n.c) if (s.c) {
    const kind = low(s.k);
    if (kind in MOMENTS && s.c.every(x => x.c)) for (const { c } of s.c) {
      const path = get(c, 'path', '').trim(), slot = get(c, 'slot', '10');
      if (!path) continue;
      if (kind === 'bgm') music(path, c);
      else if (kind === 'ability') for (const to of /^[01]{1,9}$/.test(slot) ? DIGITS.filter((_, i) => [...slot].reverse()[i] === '1') : [slot]) add(to === '7' ? 'sound_marketed' : 'sound_ability', path, to === '7' ? '' : to);
      else add(MOMENTS[kind], path, '');
    } else {
      if (on(get(s.c, 'download'))) out.push({ k: 'download', c: [{ k: `sound/${s.k}`, v: '' }] });
      if (get(s.c, 'time') !== undefined) music(s.k, s.c);
      const slot = get(s.c, 'slot', '0');
      for (const x of s.c) { const w = low(x.k); if (x.c || !on(x.v)) continue; if (w.startsWith('kill ')) add(`sound_kill_${w.slice(5)}`, s.k, ''); else if (MOMENTS[w]) add(MOMENTS[w], s.k, w === 'ability' && slot !== '0' ? slot : ''); }
    }
  }
}
// Bosses for the plugin that ran these on VSH 2 have such digits as slots. Their plugins or comments give them away
const DIGIT_SLOTS = /vsh2defaults|\bCT_(RAGE|CHARGE|LIFE_LOSS)\b/;
function fromDigits(nodes) {
  const go = n => {
    if (n.c) { if (low(n.k) !== 'sounds') n.c.forEach(go); } else if (low(n.k) === 'slot' && /^[01]{1,9}$/.test(n.v)) { const at = [...n.v].reverse(); n.v = at[1] === '1' || !at.includes('1') ? '0' : DIGITS[at.indexOf('1')]; }
  };
  nodes.forEach(go);
}
function fromWords(nodes, lost) {
  if (!nodes.some(n => n.c && ['weapons', 'abilities', 'sounds', 'downloads'].includes(low(n.k)))) return nodes;
  const out = [];
  let weapons = 0;
  const texts = (kind, c) => c.forEach(x => (x.c ? texts(low(x.k), x.c) : out.push({ k: `${kind}_${x.k}`, v: x.v })));
  for (const n of nodes) {
    const name = low(n.k);
    if (!n.c) out.push(name === 'health' ? { k: n.k, v: n.v.replace(/\{players\}/g, 'n') } : n);
    else if (name === 'info') for (const x of n.c) { if (x.c) texts(low(x.k), x.c); else out.push(x); } else if (name === 'name_lang') texts('name', n.c);
    else if (name === 'description') texts(name, n.c);
    else if (name === 'weapons' || name === 'wearables') {
      for (const w of n.c) if (w.c) out.push({ k: `${name === 'weapons' ? 'weapon' : 'wearable'}${++weapons}`, c: [{ k: 'name', v: get(w.c, 'name') ?? get(w.c, 'classname') ?? (name === 'weapons' ? '' : 'tf_wearable') }, ...(get(w.c, 'index') === undefined && number(w.k) ? [{ k: 'index', v: w.k }] : []), ...w.c.filter(x => !['name', 'classname'].includes(low(x.k)))] });
    } else if (name === 'abilities') for (const p of n.c) {
      if (!p.c) continue;
      if (get(p.c, 'plugin_name') !== undefined) { out.push({ k: get(p.c, 'name') ?? p.k, c: p.c }); continue; }
      for (const x of p.c) if (x.c && low(x.k) !== 'simple hint') {
        const known = WORDS[low(x.k)];
        // It may have the name from other configs, and otherwise it stays as it is
        if (!known) { out.push({ k: x.k, c: [...x.c, { k: 'plugin_name', v: p.k }] }); continue; }
        out.push({ k: known[0], c: [...x.c.filter(s => !s.c).map(s => ({ k: low(s.k) === 'slot' ? 'arg0' : known[1][low(s.k)] ? `arg${known[1][low(s.k)]}` : s.k, v: s.v })), { k: 'plugin_name', v: p.k }] });
      }
    } else if (name === 'sounds') wordSounds(n, out);
    else if (name === 'downloads') for (const d of n.c) {
      if (!d.c) continue;
      const kind = { models: 'mod_download', materials: 'mat_download', any: 'download' }[low(d.k)];
      if (kind) { out.push({ k: kind, c: d.c.filter(x => !x.c).map((x, i) => ({ k: String(i + 1), v: x.v })) }); continue; }
      const is = k => on(get(d.c, k)), type = is('model') ? 'mdl' : is('material') ? 'mat' : '';
      if (is('precache')) out.push({ k: 'precache', c: [{ k: /\.\w+$/.test(d.k) ? d.k : `${d.k}.mdl`, v: 'mdl' }] });
      out.push({ k: 'download', c: [{ k: d.k, v: type }] });
    } else if (!['skill info', 'require'].includes(name)) out.push(n);
  }
  return out;
}

// ---------- The whole boss ----------

// Values that change nothing: normal gravity, and whether the rage or a menu uses an ability
const SAME = { dynamic_weighdown: { arg3: '1' }, rage_random_weapon: { arg1: '1' }, rage_front_protection: { arg1: '1' }, rage_fake_dead_ringer: { arg1: '1' }, rage_dodge_specific_damage: { arg1: '1' }, rage_steal_next_weapon: { arg1: '1' } };

const RENAMED = { 'rage distance': 'ragedist', 'rage damage': 'ragedamage', 'block voice': 'sound_block_vo', block_vo: 'sound_block_vo', speed: 'maxspeed', maxpseed: 'maxspeed', health: 'health_formula', 'health formula': 'health_formula', 'rage max charge': 'ragemax' };
const OPTIONS = ['name', 'class', 'model', 'health_formula', 'lives', 'ragedamage', 'ragemax', 'ragemin', 'ragemode', 'maxspeed', 'sound_block_vo', 'companion', 'blocked', 'command', 'pickups', 'bossteam', 'hidden', 'nofirst', 'group', 'map_only', 'map_exclude', 'triple', 'crits', 'knockback', 'healing', 'fversion'];
const DEFAULTS = { health_formula: '(((760.8 + n) * (n - 1)) ^ 1.0341) + 2046', ragedamage: '1900', maxspeed: '340', triple: '1', crits: '0', knockback: '0', healing: '0' };
const FILES = /^(mod_|mat_)?(download|precache)$/, balanced = f => f.split('(').length === f.split(')').length;
const INSIDE = /^(sound|catch|mod|mat)_|^(download|precache)$|^(ability|weapon)\d+$/; // sections that belong at the top, so a } was forgotten when one is deeper

// Two weapons of the same class can only be told apart with numbers
const weaponSections = all => all.map((w, n) => (all.filter(x => x.name === w.name).length > 1 ? { k: `weapon${n + 1}`, c: [{ k: 'name', v: w.name }, ...w.nodes] } : { k: w.name, c: w.nodes }));

function convert(source) {
  const lost = [], left = [], options = {}, sounds = new Map(), files = { precache: new Map(), download: new Map() }, extras = [], waiting = [], spells = [];
  // New slots skip every number that the config has somewhere: a slot can be in any setting
  const taken = new Set([String(START), String(END)]), look = n => (n.c ? n.c.forEach(look) : taken.add(number(n.v)));
  source.forEach(look);
  let abilities = [], slot = 50;
  const boss = {
    options, weapons: [], free() { while (taken.has(String(slot))) slot++; return String(slot++); }, has: (name, more = () => true) => waiting.some(w => (name.test ? name.test(w.name) : w.name === name) && more(w.name.replace(/_?\d+$/, ''))),
    olds: name => waiting.filter(w => w.name.replace(/_?\d+$/, '') === name).map(w => new Ability(w.name, w.c, boss, w.plugin)), old: name => boss.olds(name)[0], soundsOf: event => sounds.get(event) ?? [],
    sound(event, path, note, nodes) { const l = sounds.get(event) ?? sounds.set(event, []).get(event); l.push({ path: soundPath(path), note, nodes }); },
  };
  const nodes = fromWords(source, lost);
  for (const n of nodes) if (!n.c) { const k = low(n.k); if (/^[\w ]+$/.test(k)) options[RENAMED[k] ?? k] ??= n.v.trim(); }
  boss.distance = number(options.ragedist) || '400';

  const section = n => {
    const name = low(n.k), plugin = get(n.c, 'plugin_name');
    if (!n.c.length || !name) return;
    if (/^ability\d+$/.test(name) || plugin !== undefined) {
      n.c.filter(x => x.c && INSIDE.test(low(x.k))).forEach(section);
      waiting.push({ name: low((name.startsWith('ability') && get(n.c, 'name')) || name), c: n.c.filter(x => !x.c || !INSIDE.test(low(x.k))), plugin: pluginName(plugin) });
    } else if (/^(weapon|wearable)\d*$|^(tf_|saxxy)/.test(name)) {
      const nodes_ = n.c.filter(x => !x.c && low(x.k) !== 'name').map(x => { const k = low(x.k); return { k, v: k === 'attributes' ? withoutSpeed(x.v) : k === 'show' ? String(on(x.v)) : x.v.trim() }; }).filter(x => x.v !== '');
      if (!nodes_.some(x => x.k === 'show')) nodes_.push({ k: 'show', v: 'false' });
      const cls = low(get(n.c, 'name') ?? name).replace('sniperifle', 'sniperrifle');
      if (cls && !/^weapon\d*$/.test(cls)) boss.weapons.push({ name: cls, nodes: nodes_ });
      n.c.filter(x => x.c && INSIDE.test(low(x.k))).forEach(section);
    } else if (/^(sound|catch)_/.test(name)) readSounds(name, n.c);
    else if (FILES.test(name)) readFiles(name, n.c);
    else if (/^(creator|filenet)/.test(name)) extras.push(n);
    // The only weapon of a boss for the plugin that ran these on VSH 2
    else if (name === 'melee' && get(n.c, 'classname')) boss.weapons.push({ name: low(get(n.c, 'classname')), nodes: nodesOf({ index: get(n.c, 'index'), attributes: withoutSpeed(get(n.c, 'attribs')), level: get(n.c, 'level'), quality: get(n.c, 'quality'), worldmodel: slashes(get(n.c, 'model', '')), show: String(!!get(n.c, 'model')) }) });
  };
  const readSounds = (name, c) => {
    const at = (word, i) => c.find(x => !x.c && low(x.k) === `${word}${i}`)?.v.trim() ?? '';
    const event = { sound_kill_demo: 'sound_kill_demoman', sound_kill_engie: 'sound_kill_engineer', sound_kill_engi: 'sound_kill_engineer', sound_gardened: 'sound_marketed' }[name] ?? name, now = /^sound_(menu|tfcondition|ams|movespeed)_/.test(name) ? 'sound_ability' : event;
    for (const x of c) {
      const k = low(x.k);
      if (x.c) { if (INSIDE.test(k)) section(x); else boss.sound(now, x.k, '', x.c); continue; }
      const i = /^(?:path)?(\d+)$/.exec(k)?.[1];
      if (i !== undefined && x.v.trim()) {
        const time = at('time', i), more = nodesOf({ time: number(time) || (event === 'sound_bgm' ? '0' : ''), name: at('name', i), artist: at('artist', i) });
        if (event === 'sound_bgm') boss.sound(event, x.v, '', more);
        else boss.sound(now, x.v, event === 'catch_replace' ? at('vo', i) : event.startsWith('sound_ability') && number(at('slot', i)) !== '0' ? number(at('slot', i)) : '');
      } else if (isSound(k)) boss.sound(now, x.k, x.v.trim());
    }
  };
  const readFiles = (name, c) => {
    const kind = { mod_download: 'mdl', mat_download: 'mat' }[name] ?? '', to = name.endsWith('precache') ? files.precache : files.download;
    for (const x of c) {
      if (x.c) { section(x); continue; }
      const own = !/^\d*$/.test(x.k.trim());
      let path = slashes(own ? x.k : x.v), type = own ? low(x.v) || kind : kind;
      if (!path) continue;
      if (to === files.precache) { to.set(path, /\.mdl$/i.test(path) ? 'mdl' : type); continue; }
      if (type.startsWith('mat') || (/^materials\//i.test(path) && !/\.\w+$/.test(path))) { type = 'mat'; if (!/^materials\//i.test(path)) path = `materials/${path}`; }
      if (isSound(path)) { type = ''; if (!/^sound\//i.test(path)) path = `sound/${path}`; }
      // FF2 adds the endings of a type by itself
      if (type && /\.mdl$/i.test(path)) path = path.slice(0, -4); else if (type && /\.(vtx|vvd|phy|vmt|vtf)$/i.test(path)) type = '';
      to.set(path, type);
    }
  };
  nodes.forEach(n => n.c && section(n));

  const menu = waiting.find(w => w.name === 'special_menu_manager' && /^(ffbat_menu|$)/.test(w.plugin)); // some configs leave its plugin out
  if (menu) abilities.push(...spellMenu(menu, waiting, boss, sounds));
  for (const { name, c, plugin, slot: forced } of waiting) {
    if (menu && name === 'special_menu_manager') continue;
    const base = name.replace(/_?\d+$/, ''), a = new Ability(name, c, boss, plugin), now = findPart(name, plugin);
    if (forced) a.slot = forced;
    if (now && /^ff2r_/.test(plugin)) { abilities.push({ name, c: c.filter(x => low(x.k) !== 'name').map(x => (forced && x.k === 'slot' ? { k: 'slot', v: forced } : x)), plugin }); continue; }
    const make = ABILITIES[`${plugin}:${base}`] ?? ABILITIES[name] ?? (/^rage_condition/.test(name) ? null : ABILITIES[base]), first = MENU_FIRST.test(base) && !on(a.values.arg1);
    // Old menus had the name, price and wait of a spell in the settings of its ability
    if (make && !first && !menu && (a.values.arg1003 || a.values.arg1005)) {
      const own = boss.free();
      spells.push([+a.num(1006), nodesOf({ name: a.text(1003, name), desc: a.text(1004), delay: a.num(1001), cooldown: a.num(1002), cost: a.num(1005), flags: '2', cast_low: own })]);
      a.slot = own;
    }
    const parts = make?.(a);
    if (parts) {
      abilities.push(...parts);
      const more = Object.entries(a.values).filter(([k, v]) => !a.asked.has(k) && !/^arg100\d$/.test(k) && on(v) && SAME[base]?.[k] !== number(v));
      if (more.length) left.push([name, more]);
    } else {
      lost.push([name, plugin]);
      // FF2OT gives an old plugin its settings by number, so those stay
      if (plugin) abilities.push({ name, c: [{ k: 'slot', v: a.slot }, ...c.filter(x => !['name', 'plugin_name', 'slot'].includes(low(x.k)) && (x.c || x.v !== ''))], plugin, old: true });
    }
  }
  // Slot -2 was a rage for twice the price
  if (abilities.some(p => get(p.c, 'slot') === '-2') && !spells.length) {
    const own = { 0: boss.free(), '-2': boss.free() };
    for (const p of abilities) for (const x of p.c) if (x.k === 'slot' && x.v in own) x.v = own[x.v];
    for (const s of sounds.get('sound_ability') ?? []) if ((s.note || '0') in own) s.note = own[s.note || '0'];
    options.ragemax = '200';
    ['100', '200'].forEach((cost, n) => spells.push([n, nodesOf({ name: n ? 'Strong rage' : 'Rage', desc: `${cost}% rage`, delay: '0', cooldown: '0', cost, flags: '2', cast_low: n ? own['-2'] : own[0] })]));
  }
  if (spells.length) abilities.push(part('rage_ability_management', { slot: '0', altfire: 'false', reload: 'true', special: 'false', cycler: 'true', spells: spells.sort((x, y) => x[0] - y[0]).map(([, c], n) => ({ k: String(n), c })) }));
  abilities = together(abilities, lost, sounds);

  // ---------- Writing ----------

  if (on(options.no_speed_management)) options.maxspeed = '-1';
  for (const k of ['health_formula', 'ragedamage']) if (options[k] && !balanced(options[k])) delete options[k]; // older versions used their default for those too
  for (const [k, v] of Object.entries(DEFAULTS)) options[k] ||= v;
  options.class = className(options.class);
  options.model = options.model && slashes(options.model).replace(/^(?!(models|maps)\/)/i, 'models/');
  options.fversion = '2';
  if (options.description) options.description_en ??= options.description;
  const words = Object.keys(options).filter(k => /^(name|description)_\w+$/.test(k)), names = new Map();
  const out = [...nodesOf(Object.fromEntries([...OPTIONS, ...words].map(k => [k, options[k]]))), ...extras, ...weaponSections(boss.weapons)];
  for (const p of abilities) {
    const count = (names.get(p.name) ?? 0) + 1;
    names.set(p.name, count);
    out.push({ k: count > 1 ? `${p.name}_${count}` : p.name, c: [...p.c, { k: 'plugin_name', v: p.plugin ?? findPart(p.name)?.plugin ?? '' }].filter(x => low(x.k) !== 'plugin_name' || x.k === 'plugin_name') });
  }
  for (const [event, all] of sounds) {
    const twice = event === 'catch_replace' || new Set(all.map(s => low(s.path))).size < all.length;
    out.push({ k: event, c: all.flatMap((s, n) => (s.nodes?.length ? [{ k: s.path, c: s.nodes }] : twice ? [{ k: String(n + 1), v: s.path }, ...(s.note ? [{ k: `${event === 'catch_replace' ? 'vo' : 'slot'}${n + 1}`, v: s.note }] : [])] : [{ k: s.path, v: s.note }])) });
  }
  for (const [k, all] of Object.entries(files)) if (all.size) out.push({ k, c: [...all].map(([path, v]) => ({ k: path, v })) });
  return { root: { k: 'character', c: out }, lost, left };
}
// Older versions set the speed of a boss all the time, so attributes for speed on its weapons did nothing. Now they would
function withoutSpeed(v) { const l = list(v).split(' ; '), out = []; for (let n = 0; n < l.length; n += 2) if (!['54', '107'].includes(l[n])) out.push(...l.slice(n, n + 2)); return out.join(' ; '); }

// Abilities that work together in one block now
function together(abilities, lost, sounds) {
  const once = new Map(), mobile = abilities.filter(p => p.name === 'special_mobility' && !p.plugin), value = (p, k) => get(p.c, k);
  const out = abilities.filter(p => {
    if (p.name === 'special_weighdown') { if (once.has(p.name)) return false; once.set(p.name, p); }
    if (p.plugin || !['special_projectile_model', 'special_kill_icon'].includes(p.name)) return true;
    const had = once.get(p.name);
    if (!had) { once.set(p.name, p); return true; }
    const to = p.name === 'special_kill_icon' ? get2(had.c, 'icons') : had.c, from = p.name === 'special_kill_icon' ? get2(p.c, 'icons') : p.c;
    to.push(...from.filter(x => !to.some(y => y.k === x.k)));
    return false;
  });
  // A jump and a teleport on the same button: a full charge teleports, and a short one jumps
  const jumps = mobile.find(p => value(p, 'options') === '1'), goes = mobile.find(p => value(p, 'options') === '2');
  for (const p of mobile) if (p !== jumps && p !== goes) out.splice(out.indexOf(p), 1);
  if (jumps && goes && value(jumps, 'button') === value(goes, 'button')) {
    out.splice(out.indexOf(goes), 1);
    jumps.c.find(x => x.k === 'options').v = '3';
    for (const x of goes.c) { const own = jumps.c.find(y => y.k === x.k); if (!own) jumps.c.push(x); else if (['cooldown', 'delay'].includes(x.k)) own.v = String(Math.max(own.v, x.v)); }
  }
  const has = s => out.some(p => value(p, 'slot') === String(s)) || !!sounds.get('sound_ability')?.some(x => x.note === String(s)), powers = out.filter(p => p.power);
  if (!powers.length && (has(START) || has(END))) lost.push(['dot_base', '']);
  for (const p of powers) for (const [k, s] of [['low', START], ['end_low', END]]) if (has(s) || p.c.some(x => x.k === k)) p.c.push({ k, v: String(s) });
  return out;
}

// A menu that called abilities by their name. Each spell gets a slot, with a copy of what it called
function spellMenu({ c }, waiting, boss, sounds) {
  const a = new Ability('', c, boss), manas = [], spells = [], letters = [...'abcdefgh'], used = new Set(), copies = [], ownRage = !a.is('rage');
  const EARN = { rolling: 'roll', ontick: 'time', onkill: 'kill', onbossdeath: 'death', onhurt: 'hurt', ondamage: 'hit', onairblast: 'blast' };
  for (let n = 1; n < 9; n++) if (+a.num(`max${n}`)) manas.push([n, nodesOf({ name: a.text(`mana${n}`, `Mana ${n}`), start: a.num(`start${n}`), maximum: +a.num(`max${n}`) > 0 ? a.num(`max${n}`) : '0', ...Object.fromEntries(Object.entries(EARN).map(([k, old]) => [k, a.is(old + n) ? a.num(old + n) : ''])) })]);
  for (let n = 1; n < 33; n++) {
    const name = a.text(`name${n}`), slot = boss.free();
    if (!name) continue;
    for (const l of letters) {
      const want = low(a.text(`ability${n}${l}`)), plugin = pluginName(a.text(`plugin${n}${l}`)), found = want && waiting.find(w => !w.slot && w.name === want && (!plugin || w.plugin === plugin));
      if (found) { used.add(found); copies.push({ ...found, slot }); }
    }
    for (const s of sounds.get('sound_ability') ?? []) if (s.menu === String(n)) s.note = slot;
    const cost = manas.map(([m], i) => ({ k: String(40 + m), v: a.num(`cost${n}${letters[i]}`) })).filter(x => +x.v);
    spells.push({ k: String(n), c: nodesOf({ name, delay: a.num(`initial${n}`), cooldown: a.num(`cooldown${n}`), 'global cooldown': a.num(`global${n}`), low: slot, high: slot, flags: String(parseInt(a.text(`spell${n}`)) || 0), cost: cost.length ? cost : '' }) });
  }
  // What the menu uses only happens there, unless the rage or a lost life starts it too
  const slotOf = w => number(get(w.c, 'slot') ?? get(w.c, 'arg0')) || '0';
  const stays = w => (!used.has(w) || (slotOf(w) === '0' && ownRage) || (slotOf(w) === '-1' && +boss.options.lives > 1)) && !(!ownRage && slotOf(w) === '0' && w.name.startsWith('rage_') && !used.has(w));
  waiting.splice(0, waiting.length, ...waiting.filter(stays), ...copies);
  if (!ownRage) boss.options.ragedamage = '99999'; // hides the meter
  return [part('special_spell_menu', { slot: '0', tickrate: a.num('tick', '0.1'), weapon: a.num('weapon', '-1'), limit: +a.num('random') > 0 ? a.num('random') : '-1', refresh: String(parseInt(a.text('refresh')) || 0), jarate: a.num('jarate', '10'), manas: manas.map(([m, x]) => ({ k: String(40 + m), c: x })), spells })];
}

// The names that have a function, for tools/check_known.mjs
export const oldAbilities = () => Object.keys(ABILITIES);
// Gives null for a config that is made for Overtime already. lost has [ability, plugin] of what has no card, and left has
// [ability, [[setting, value]]] of what a card can't do
export function fromOld(text) {
  // With a forgotten quote, a setting goes on over the next lines
  const wrong = n => n.k.includes('\n') || (n.c ? n.c.some(wrong) : n.v.includes('\n') && !/^desc/i.test(n.k));
  let whole = true, all;
  try { all = parseKV(text); whole = !all.some(wrong); } catch { whole = false; }
  if (!whole) all = parseLoosely(text);
  const tidy = n => { n.k = n.k.trim(); n.c?.forEach(tidy); };
  all.forEach(tidy);
  if (DIGIT_SLOTS.test(text)) fromDigits(all);
  const [first, ...rest] = all.filter(n => n.c);
  if (!first) return null;
  // With a } too many, older versions never read what came after it
  const nodes = [...first.c, ...rest.flatMap(n => (INSIDE.test(low(n.k)) || get(n.c, 'plugin_name') !== undefined ? [n] : []))];
  if (!nodes.some(n => /^(name|class|model|health_formula|info|abilities|fversion|ability\d+)$/i.test(n.k))) return null;
  const old = nodes.some(n => /^ability\d+$/i.test(n.k)) || get(nodes, 'fversion') !== '2';
  if (!old) return whole ? null : { text: writeKV([{ ...first, c: nodes }]), lost: [], left: [], old };
  const { root, lost, left } = convert(nodes);
  return { text: writeKV([root]), lost, left, old };
}
// What the person loses, in one sentence, such as: dynamic_jump (arg6 and 2 texts)
export function leftText(left) {
  const isText = v => /[^\W\d_]{2,}[^;]*\s/.test(v) && !isSound(v), said = new Map();
  for (const [name, settings] of left) {
    const texts = settings.filter(([, v]) => isText(v)).length, keys = settings.filter(([, v]) => !isText(v)).map(([k]) => k);
    said.set(name, [keys.join(', '), texts && `${texts} ${texts === 1 ? 'text' : 'texts'}`].filter(Boolean).join(' and '));
  }
  return said.size ? `These settings of the old boss have no place here, so they are gone: ${[...said].map(([name, what]) => `${name} (${what})`).join(', ')}.` : '';
}
