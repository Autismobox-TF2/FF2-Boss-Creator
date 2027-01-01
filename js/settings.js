// The settings of a card: what they are called, in what unit they are, and the boxes to fill them in.
// The names come from the descriptions in the engine's list, with data/setting-looks.json for those that need more.

import { usualAmmo } from './ammo.js';
import { el, fill } from './dom.js';
import { parseKV, writeKV } from './keyvalues.js';
import { attributeEditor, attributeText, manyPicker, modelGroups, pairs, particleGroups, picker, weaponName } from './lists.js';
import { WHO, hasSection, isOneEnemy, isPart, listOf, partsIn, say, whoOf } from './targets.js';
import { hasTf2, loadWeapons } from './tf2.js';

export const BUTTONS = { M2: 'alt-fire', 'Alt-fire': 'alt-fire', Reload: 'reload', M3: 'special attack', 'Special attack': 'special attack', Jump: 'jump', Attack: 'attack', None: 'none' };
const CLASSES = [['scout', 'Scout'], ['soldier', 'Soldier'], ['pyro', 'Pyro'], ['demoman', 'Demoman'], ['heavy', 'Heavy'], ['engineer', 'Engineer'], ['medic', 'Medic'], ['sniper', 'Sniper'], ['spy', 'Spy']];
let conditions = {};
export function setConditions(list) { conditions = list; }

const capital = t => t && t[0].toUpperCase() + t.slice(1);
const DECIMAL = /^-?\d*\.?\d+$/;

// ---------- Names and units ----------

// Values in brackets, such as "Gravity (1.0=Normal)", are a note about the number. Only a full list of them is a choice
function inlineNotes(text) {
  const notes = [];
  const rest = text.replace(/ ?\(([^()]*\d ?= ?[^()]*)\)/g, (_all, inside) => { for (const x of inside.split(/, (?=-?\d)/)) { const m = /^(-?[\d.]+) ?= ?(.*)$/.exec(x.trim()); if (m) notes.push([m[1], m[2]]); } return ''; });
  return { rest, notes };
}
const bits = o => o.length > 1 && o.every(([v]) => +v > 0 && (+v & (+v - 1)) === 0);

function unitOf(s, name, text) {
  if (!['number', 'formula'].includes(s.type)) return '';
  const all = `${name} ${text}`.toLowerCase(), first = text.toLowerCase().split('.')[0];
  if (/\b(in percent|percent)\b/.test(all)) return '%';
  if (/multiplier|chance|part of|fraction|times|amount|number|scale|gravity|transparency/.test(first)) return '';
  if (/\bduration\b|how long|respawn time|flight time/.test(first)) return 'seconds';
  if (/degrees|\bangle\b/.test(all)) return /per second/.test(first) ? 'degrees per second' : 'degrees';
  if (/speed|velocity/.test(first)) return +s.example >= 30 || +s.example === 0 ? 'units per second' : '';
  if (/^(max |min(imum)? |shortest |longest |initial |extra |total |attack |hold )?(duration|delay|cooldown|time|lifetime)\b|\b(duration|cooldown|delay|lifetime)$|^(time|delay|cooldown|duration) |\btime (to|between|before|until|without)\b/.test(first)) return 'seconds';
  if (/distance|radius|\breach\b|range|\bwidth\b|\bheight\b|length/.test(first) && !/ position/.test(first)) return 'units';
  return '';
}

// Turns a setting from the engine's list into what the page shows: label, hint, blank (what an empty box means), unit, type and options
export function prepareSetting(s, own, titleOf) {
  const over = typeof own === 'string' ? { t: own } : own ?? {}, out = { ...s };
  const { rest, notes } = inlineNotes(over.t ?? s.description ?? '');
  let text = rest.trim(), hints = [];
  const listed = /^\s*(?:\d+|-\d+)$/.test(String(s.options?.[0]?.value ?? '')) && !inlineNotes(s.description ?? '').notes.length ? s.options.map(o => [String(o.value), o.text]) : inlineNotes(s.description ?? '').notes;
  if (over.o) out.options = [...(over.any ? [['', over.any]] : []), ...over.o].map(([value, t]) => ({ value, text: t }));
  else if (listed.length) out.options = listed.map(([value, t]) => ({ value: DECIMAL.test(value) ? String(+value) : value, text: t }));
  if (over.y) out.type = over.y;
  else if (over.o) out.type = s.type === 'flags' && bits(over.o) ? 'flags' : 'choice';
  else if (['choice', 'flags'].includes(s.type)) {
    const whole = listed.length > 1 && listed.every(([v]) => /^-?\d+$/.test(v));
    if (!whole) { out.type = 'number'; hints.push(...notes.map(([v, t]) => `${v} means ${t[0].toLowerCase()}${t.slice(1)}`)); } else out.type = s.type === 'flags' && bits(listed) ? 'flags' : 'choice';
  }
  if (!['choice', 'flags', 'suggest', 'class', 'model', 'item', 'checks'].includes(out.type)) delete out.options;
  if (out.type === 'text' && /colou?r/i.test(s.name) && !/colors/.test(s.name)) out.type = 'color';
  if (/^(target )?(condition|without)$|^while$/.test(s.name)) out.type = 'condition';
  if (out.type === 'text' && /^(end )?sounds?$/.test(s.name)) out.type = 'sound';
  if (out.type === 'text' && /particles?2?$/.test(s.name)) out.type = 'particle';
  if (out.type === 'text' && /(^| )model$|^worldmodel$/.test(s.name)) out.type = 'model';
  // Which part of the list comes first
  const about = s.description ?? '';
  if (out.type === 'particle') out.kind = over.k ?? (/explosion|landing|hit\b|arrival|position|stun|hurt|shuffled|above/i.test(about) ? 'Explosions and flashes' : /trail|rocket|meteor|projectile/i.test(`${s.name} ${about}`) ? 'Trails' : 'Around a player');
  if (out.type === 'model') out.kind = over.k ?? (s.name === 'worldmodel' ? 'Weapons' : /arms/i.test(about) ? 'Arms' : /rocket|projectile|meteor|jar|hook/i.test(about) ? 'Projectiles' : 'Things');

  text = text.replace(/^(red ?[;,] ?green ?(?:[;,]|and) ?blue(?:(?: ?[;,]| and) ?alpha)?)(?= of|[.]|$)/i, 'Color');
  // "X if left blank" goes in the empty box
  text = text.replace(/(?:^|(?<=[.] ))([^.]*?) if left blank\b[^.]*(?:\.|$)/g, (_all, blank) => { out.blank = blank.replace(/^Uses (the )?/, '').trim(); return ''; }).trim();
  // Names of other settings and abilities become what the page calls them
  const named = t => t.replace(/"([\w ]+)"/g, (all, name) => titleOf(name) ?? all);
  if (out.blank) out.blank = capital(named(out.blank));
  if (!out.blank && s.name === 'distance' && !s.example) out.blank = 'No max range';
  text = named(text).replace(/ ?Can use "text_en"[^.]*\.?| ?Can use "\w+_en"[^.]*\.?/g, '').replace(/ ?\((?:Can be a formula|\w+ supported)\)/g, '').replace(/ Formulas supported\.?/, '').replace(/ if false\b/g, ' if off').replace(/, in degrees/g, '').replace(/ in (?:degrees|percent)\b/g, '');
  const range = /\(0(?:\.0)? ?(?:-|to) ?(\d+)(?:\.0)?\)/.exec(text);
  if (range) { text = text.replace(range[0], '').replace(/ +\./, '.'); hints.push(`0 to ${range[1]}`); }
  const [, first, more] = /^(.*?)(?:\.\s+(.*))?$/s.exec(text.replace(/\.$/, ''));
  out.label = capital(first.replace(/^If (to )?(?=\w)/, '').replace(/^they /, 'They ').replace(/\s+/g, ' ').trim()) || capital(s.name.replace(/_/g, ' '));
  // What 0 means for a duration, for the title
  out.zero = over.z ?? (s.name === 'duration' ? /\b0 (?:lasts |= ?)(.*?)(?:\.|$)/.exec(over.t ?? s.description ?? '')?.[1] : undefined);
  if (more) hints.unshift(more.replace(/\.$/, ''));
  out.hint = hints.join('. ');
  out.unit = over.u ?? unitOf(out, s.name, over.t ?? s.description ?? '');
  if (over.n !== undefined) out.start = over.n;
  // FF2R only leaves these out when they are there and blank. Without the line in the config it uses its own
  if (/^No /.test(out.blank ?? '') && s.example && ['text', 'particle', 'model', 'sound'].includes(out.type)) out.clear = true;
  // Something that another card does better now. A boss that uses it still shows it
  if (over.old) out.rare = true;
  // On in the game when a config leaves it out. A new boss turns it off
  if (over.off) out.off = over.off;
  if (over.with) out.with = over.with;
  if (over.top) out.top = true;
  if (over.d != null) out.unset = over.d; // what FF2 uses when a config leaves it out
  if (over.many) out.many = over.many;
  if (over.length) out.length = over.length;
  if (over.song) out.song = over.song;
  if (over.from) out.from = over.from;
  if (over.least) out.least = over.least;
  if (over.each) out.each = over.each;
  if (over.usual) out.usual = over.usual;
  out.hidden = !!over.hide || ['slot', 'targets'].includes(s.type); // "targets" gets a card of its own
  if (s.settings) out.settings = s.settings;
  return out;
}

// "targets" has its own count, so "share" does nothing with it
// If a setting is in the way. Some only still work for older bosses, and show when a boss uses them. Some only work with one of the target cards
export const unused = (s, values, targets = []) => (s.off ? values[s.name] === s.off : s.old ? values[s.name] == null : s.rare || (s.with && !targets.includes(s.with) && !(s.name !== 'share' && targets.some(isPart))) ? values[s.name] == null || same(values[s.name], String(s.start ?? s.example ?? '')) : false);

// The parts of a color become one box
export function group(settings) {
  const out = [], has = n => settings.find(s => s.name === n);
  const rgb = ['red', 'green', 'blue'].every(has);
  for (const s of settings) {
    if (rgb && ['red', 'green', 'blue', 'alpha'].includes(s.name)) { if (s.name === 'red') out.push({ ...s, type: 'color', members: ['red', 'green', 'blue', 'alpha'].map(has).filter(Boolean) }); continue; }
    if (s.type === 'weapon' && hasTf2()) { out.push({ ...s, members: [has('classname'), s] }); continue; }
    if (s.name === 'classname' && hasTf2() && settings.some(x => x.type === 'weapon')) continue; // it is in the box of the weapon
    out.push(s);
  }
  return out.sort((a, b) => !!b.top - !!a.top);
}

// ---------- Boxes ----------

const same = (a, b) => a === b || (DECIMAL.test(a ?? '') && DECIMAL.test(b ?? '') && +a === +b);
// The buttons with the key that they are on in TF2, unless someone changed it
const KEYS = { 'alt-fire': 'right mouse button', reload: 'R', 'special attack': 'middle mouse button', jump: 'space', attack: 'left mouse button' };
const optionText = o => { const name = BUTTONS[o.text]; return name ? `${capital(name)}${KEYS[name] ? ` (${KEYS[name]})` : ''}` : o.text; };
const UNIT_HELP = { units: 'A Soldier is 82 units tall', 'units per second': 'A Scout runs 400 units per second, a Heavy 230' };

export function shownValue(values, s) {
  const v = values[s.name] ?? s.unset;
  if (Array.isArray(v)) return 'a list';
  const o = s.options?.find(x => same(String(x.value), v ?? ''));
  if (o) return BUTTONS[o.text] ?? o.text;
  if (s.type === 'attributes') return pairs(v).map(p => attributeText(...p) || `attribute ${p[0]}`).join(' and ') || 'no';
  if (s.type === 'weapon') return weaponName(v) ?? (v ? `item ${v}` : '…');
  if (s.type === 'item') return weaponName(v) ?? v ?? '…';
  if (s.type === 'class') return CLASSES.find(c => c[0] === v)?.[1] ?? v ?? '…';
  if (s.type === 'conditions' || s.type === 'conditionlist') return v ? conditionNames(v, s.type === 'conditions') : 'nothing';
  if (s.type === 'model' && v) return v.replace(/^.*\/|\.mdl$/g, '');
  return (v || '…').replace(/^(-?\d+)\.0+$/, '$1');
}
const conditionNames = (v, pairs) => v.split(';').map(x => x.trim()).filter((x, n) => x && (!pairs || n % 2 === 0)).map(x => conditions[x] ?? x).join(', ');

// ---------- Titles ----------

const join = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
const FOUR = ['boss', 'target', 'enemies', 'allies'];
const NAMES = { boss: 'the boss', target: 'the player from the trigger', enemies: 'enemies', allies: 'allies', 'aimed enemy': 'the enemy under the crosshair', 'nearest enemy': 'the nearest enemy', 'random enemy': 'a random enemy' };

const lower = t => t && t[0].toLowerCase() + t.slice(1);

// The duration of a card under "Always on"
export const ALWAYS = '9999';

// The title of a card in pieces: text, and { value } for what the settings fill in.
// Next to its target cards (cards), a title doesn't say who it is for
// names has what to say for some settings instead of their value
export function titleBits(part, values, cards = false, target = '', names = {}) {
  const inCards = name => cards && part.places.some(p => p.owns.includes(name));
  // An empty distance has no limit, so it isn't mentioned
  // The attributes and the weapon are only for the card. Comments in the config don't have them
  const title = (cards ? part.title.replace('{who}', 'players').replace(/: \{each\}/, '') : part.title.replace(/: \{(?:attributes|index)\}/, '')).replace(/,? (?:up to|within) \{([^}]+)\}(?: units away| units)?/g, (all, name) => (values[name] && !inCards(name) ? all : ''));
  const zero = same(values.duration, '0') && part.settings.find(s => s.name === 'duration')?.zero;
  const lasts = values.duration === ALWAYS ? 'for the whole round' : zero && zero.replace(/^the rest/, 'for the rest').replace(/^Until/, 'until');
  // A cooldown of 0 is no cooldown
  const ready = values.cooldown == null || same(values.cooldown, '0') ? t => t.replace(/, \{cooldown\} second cooldown/, '') : t => t;
  const all = same(values.count, '0') && part.name === 'rage_repeat' ? title.replace(' {count} times,', '') : title; // no end
  return ready(lasts ? title.replace(/,? (?:for|during the next|after) \{duration\} seconds/, ` ${lasts}`) : all).split(/(\{[^}]+\})/).filter(Boolean).map(t => {
    if (t[0] !== '{') return t;
    const name = t.slice(1, -1), has = n => part.settings.find(s => s.name === n);
    const list = ['who', 'each'].includes(name) && listOf(part);
    if (list && hasSection(list, values)) return { value: join(partsIn(list, values).map(({ part: p }) => `${lower(say(p, { single: list.single, target }))}${p.amount ? ` ${shownValue({ [list.names[0]]: p.amount }, has(list.names[0]))}` : ''}`)) };
    if (name === 'who') { const on = whoOf(part.settings, values); return { value: FOUR.every(n => on.includes(n)) ? 'everyone' : join(on.map(n => (n === 'target' && lower(target)) || NAMES[n])) || 'nobody' }; }
    if (name === 'each') return { value: join(WHO.filter(n => has(n) && values[n] && values[n] !== '0').map(n => `${n === 'target' && target ? lower(target) : isOneEnemy(n) ? NAMES[n] : n} ${shownValue(values, has(n))}`)) || 'nobody' };
    return has(name) ? { value: names[name] ?? shownValue(values, has(name)) } : '';
  });
}
// The title without the values in it: "Freeze {who} for {duration} seconds" is "Freeze players"
export const shortTitle = title => title.replace(', {cooldown} second cooldown', '').replace('{who}', 'players').replace(/[,:]? ?(for|every|up to|after|to|within|with|by|of|under)? (exactly )?\{[^}]+\}( seconds| units away| units| lives| health| damage|%| times)?/g, '').replace(/\s+/g, ' ').replace(/[,: ]+$/, '').trim() || title.replace(/[{}]/g, '');

function conditionPicker(value, put, empty) {
  const known = Object.entries(conditions);
  return el('select', { onchange: e => put(e.target.value) }, el('option', { value: '' }, empty), value && !conditions[value] && el('option', { value, selected: true }, `Condition ${value}`), known.map(([n, t]) => el('option', { value: n, selected: n === value }, t)).sort((a, b) => a.textContent.localeCompare(b.textContent)));
}
// "33 ; 5.0 ; 28 ; 5.0", or without the seconds "33 ; 28"
function conditionEditor(value, put, timed) {
  const box = el('div.rows'), read = () => { const p = String(value ?? '').split(';').map(x => x.trim()).filter(Boolean), out = []; for (let n = 0; n < p.length; n += timed ? 2 : 1) out.push([p[n], p[n + 1] ?? '5']); return out; };
  const rows = read(), save = () => put(rows.map(r => (timed ? r.join(' ; ') : r[0])).join(' ; '));
  const draw = () => fill(box, rows.map((r, n) => el('div.row', {}, conditionPicker(r[0], v => { r[0] = v; if (!v) rows.splice(n, 1); save(); draw(); }, 'Remove'),
    timed && unitBox(el('input', { value: r[1], inputMode: 'decimal', ariaLabel: 'Seconds', oninput: e => { r[1] = e.target.value; save(); } }), 'seconds'),
    el('button.x', { type: 'button', title: 'Remove', onclick: () => { rows.splice(n, 1); save(); draw(); } }, '×'))),
  conditionPicker('', v => { if (v) { rows.push([v, '5.0']); save(); draw(); } }, rows.length ? 'Add another condition' : 'Add a condition'));
  draw();
  return box;
}

const hex = n => Math.max(0, Math.min(255, Math.round(+n || 0))).toString(16).padStart(2, '0');
// parts is [red, green, blue, alpha], alpha is left out when the ability has none
function colorEditor(parts, put, blank) {
  const now = parts ?? ['255', '255', '255', '255'], hasAlpha = now.length > 3;
  const send = c => { now.splice(0, 3, ...[1, 3, 5].map(n => String(parseInt(c.slice(n, n + 2), 16)))); put(now); };
  const pick = el('input', { type: 'color', value: `#${now.slice(0, 3).map(hex).join('')}`, ariaLabel: 'Color', oninput: e => send(e.target.value) });
  const alpha = hasAlpha && el('input', { type: 'range', min: 0, max: 100, value: Math.round(now[3] / 2.55), ariaLabel: 'How solid', title: 'How solid it is', oninput: e => { now[3] = String(Math.round(e.target.value * 2.55)); percent.textContent = `${e.target.value}%`; put(now); } });
  const percent = hasAlpha && el('span', {}, `${Math.round(now[3] / 2.55)}%`);
  if (parts) return el('div.row.color', {}, pick, alpha, percent, blank && el('button.x', { type: 'button', title: blank, onclick: () => put(null, true) }, '×'));
  return el('div.row.color', {}, el('button', { type: 'button', onclick: () => put(now, true) }, 'Choose a color'), blank);
}
const unitBox = (input, unit) => (unit ? el('span.unit', { title: UNIT_HELP[unit] }, input, el('span', {}, unit)) : input);

function sectionEditor(value, put) {
  const t = el('textarea', { rows: 6, spellcheck: false, value: Array.isArray(value) ? writeKV(value) : value ?? '', placeholder: '"name"  "value"' }), error = el('span.error');
  t.onchange = () => {
    const text = t.value.trim();
    try { put(text && /["{]/.test(text) ? parseKV(text) : text); error.textContent = ''; } catch (e) { error.textContent = e.message; }
  };
  return [t, error];
}

// The weapons of TF2 by name. Choosing one fills in the weapon class and the item number
// The clip, ammo and slot of the last weapon don't fit another one. Without a clip and slot, FF2R takes those of the weapon
const FOR_THE_BOW = '2 ; 3.0 ; 6 ; 0.5 ; 37 ; 0.0'; // the engine's example. 37 takes away all ammo of a primary weapon
const otherWeapon = (values, s, x) => ({
  classname: x.class, [s.name]: String(x.index), clip: null, ammo: usualAmmo(x.class, x.index) ?? null, max: null, maxammo: null,
  ...(values['weapon slot'] !== '-2' && { 'weapon slot': null }),
  ...(values.attributes === FOR_THE_BOW && { attributes: '2 ; 3.0 ; 6 ; 0.5' }),
});
// Every kind of weapon, by the weapons that are one
const classGroups = () => loadWeapons().then(list => {
  const of = new Map();
  for (const w of list) of.set(w.class, [...(of.get(w.class) ?? []), w.name]);
  return [['Weapons', [...of].map(([c, n]) => [c, n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} more` : n.join(', ')]).sort((a, b) => a[1].localeCompare(b[1]))]];
});
// "5.0 ; 10.0" as two boxes
function pairEditor(value, put, unit) {
  const now = String(value ?? '').split(';').map(x => x.trim());
  const box = (n, name) => unitBox(el('input', { value: now[n] ?? '', placeholder: name, ariaLabel: name, title: name, inputMode: 'decimal', oninput: e => { now[n] = e.target.value.replace(/;/g, '').trim(); put(now[0] || now[1] ? [now[0] || now[1], now[1] || now[0]].join(' ; ') : ''); } }), n && unit);
  return el('div.row.span', {}, box(0, 'Lowest'), 'to', box(1, 'Highest'));
}
// "0 ; 2" as a switch for each choice
function checksEditor(value, put, options, least = 0) {
  const on = new Set(String(value ?? '').split(/[;,\s]+/).filter(Boolean).map(x => x.toLowerCase())), known = options.map(o => String(o.value));
  return options.map(o => el('label.switch', {}, el('input', { type: 'checkbox', role: 'switch', checked: on.has(String(o.value)), onchange: e => { if (!e.target.checked && on.size <= least) { e.target.checked = true; return; } on[e.target.checked ? 'add' : 'delete'](String(o.value)); put([...known.filter(k => on.has(k)), ...[...on].filter(k => !known.includes(k))].join(' ; ')); } }), el('span', {}, o.text)));
}
const SLOT_NAMES = [['primary', 'Primary'], ['secondary', 'Secondary'], ['melee', 'Melee']];
const weaponGroups = () => loadWeapons().then(list => {
  const row = w => [String(w.index), w.name], by = f => list.filter(f).map(row).sort((a, b) => a[1].localeCompare(b[1]));
  return [...SLOT_NAMES.map(([slot, name]) => [name, by(w => w.slot === slot)]), ['Other', by(w => !SLOT_NAMES.some(([slot]) => w.slot === slot))]];
});
// Below it are the two things in the config that make a weapon, for one that isn't in the list
function weaponEditor(values, s, put) {
  const pick = picker({ value: values[s.name], groups: weaponGroups(), none: 'Choose a weapon', clear: false, own: 'Search, or type an item number', label: s.label,
    put: async v => { const x = (await loadWeapons()).find(i => String(i.index) === v); put(x ? otherWeapon(values, s, x) : { [s.name]: v }, true); } });
  const text = (name, label, hint) => el('label', { title: name }, el('span', {}, label), el('input', { value: values[name] ?? '', spellcheck: false, oninput: e => put({ [name]: e.target.value.trim() || null }, false, name) }), el('span.hint', {}, hint));
  const own = el('details.own', {}, el('summary', {}, 'Another weapon'), text('classname', 'Weapon class', 'How it works, such as tf_weapon_rocketlauncher'), text(s.name, 'Item number', 'Which weapon it is. Gives it the looks and the stats'));
  loadWeapons().then(list => { const x = list.find(i => String(i.index) === values[s.name]); own.open = !x || x.class !== values.classname; });
  return [pick, own];
}

// Icons of the kill feed by the name that TF2 has for them
const KILL_ICONS = { fists: 'Fists', bat: 'Bat', shovel: 'Shovel', fireaxe: 'Fire Axe', bottle: 'Bottle', wrench: 'Wrench', bonesaw: 'Bonesaw', club: 'Kukri', knife: 'Knife', sandman: 'Sandman', holymackerel: 'Holy Mackerel', unarmed_combat: 'Unarmed Combat', fryingpan: 'Frying Pan', saxxy: 'Saxxy', pickaxe: 'Equalizer', market_gardener: 'Market Gardener', demokatana: 'Half-Zatoichi', mantreads: 'Mantreads', axtinguisher: 'Axtinguisher', sledgehammer: 'Homewrecker', powerjack: 'Powerjack', back_scratcher: 'Back Scratcher', annihilator: 'Neon Annihilator', hot_hand: 'Hot Hand', sword: 'Eyelander', battleaxe: "Scotsman's Skullcutter", headtaker: "Horseless Headless Horsemann's Headtaker", nessieclub: "Nessie's Nine Iron", gloves: 'Killing Gloves of Boxing', warrior_spirit: 'Warrior\'s Spirit', steel_fists: 'Fists of Steel', robot_arm: 'Gunslinger', southern_hospitality: 'Southern Hospitality', ubersaw: 'Ubersaw', amputator: 'Amputator', tribalkukri: "Tribalman's Shiv", bushwacka: 'Bushwacka', shahanshah: 'Shahanshah', flying_guillotine: 'Flying Guillotine', saw_kill: 'Saw blade', eyeball_rocket: 'Monoculus rocket', taunt_scout: 'Home run taunt', showdown: 'Showdown taunt', tf_projectile_rocket: 'Rocket', obj_sentrygun: 'Sentry gun', world: 'Skull' };
// Rows of a weapon and the icon that its kills get. "*" is every weapon
function killIconEditor(value, save) {
  const rows = (Array.isArray(value) ? value : []).map(n => [n.k, n.v]), box = el('div.rows'), put = again => save(rows.map(([k, v]) => ({ k, v })), again);
  const weapon = r => {
    const pick = el('select', { ariaLabel: 'Weapon', onchange: e => { r[0] = e.target.value; put(); } }, el('option', { value: '*', selected: r[0] === '*' }, 'Every weapon'), r[0] !== '*' && el('option', { value: r[0], selected: true }, KILL_ICONS[r[0]] ?? `Item ${r[0]}`));
    loadWeapons().then(list => pick.append(...list.filter(w => String(w.index) !== r[0]).map(w => el('option', { value: w.index }, w.name)).sort((a, b) => a.textContent.localeCompare(b.textContent)), ...list.filter(w => String(w.index) === r[0]).map(w => { pick.selectedOptions[0].textContent = w.name; return null; }).filter(Boolean)));
    return pick;
  };
  const icons = r => el('select', { ariaLabel: 'Icon', onchange: e => { r[1] = e.target.value; put(); } }, !KILL_ICONS[r[1]] && el('option', { value: r[1], selected: true }, r[1] || 'Choose an icon'), Object.entries(KILL_ICONS).map(([k, t]) => el('option', { value: k, selected: k === r[1] }, t)).sort((a, b) => a.textContent.localeCompare(b.textContent)));
  const draw = () => fill(box, rows.map((r, n) => el('div.row', {}, weapon(r), icons(r), el('button.x', { type: 'button', title: 'Remove', onclick: () => { rows.splice(n, 1); put(); draw(); } }, '×'))),
    el('button', { type: 'button', onclick: () => { rows.push([rows.some(r => r[0] === '*') ? '5' : '*', 'fists']); put(); draw(); } }, rows.length ? 'Add another weapon' : 'Add an icon'));
  draw();
  return box;
}

// One setting. s.also gets a new value and gives the edits that go with it. change(edits, again, merge) gets the new values, null to remove one. again draws the settings anew
export function settingRow(values, s, change, files, soundInput, lengthReset) {
  const v = values[s.name], put = (x, merge) => change({ [s.name]: x === '' && !s.clear ? null : x, ...s.also?.(x) }, !!s.also, merge && s.name);
  const names = (s.members ?? [s]).filter(Boolean).map(m => m.name).join(', '), hint = s.hint && el('span.hint', {}, s.hint);
  const box = (...inside) => el('label', { title: names }, el('span', {}, s.label), ...inside, hint), set = (...inside) => el('fieldset', { title: names }, el('legend', {}, s.label), ...inside, hint);
  if (s.type === 'killicons' && hasTf2()) return set(killIconEditor(v, (x, again) => change({ [s.name]: x.length ? x : null }, again)));
  if (s.type === 'section' || Array.isArray(v)) return box(sectionEditor(v, x => put(x)));
  if (s.type === 'boolean') return el('label.switch', { title: names }, el('input', { type: 'checkbox', role: 'switch', checked: /^(true|1|yes|on)$/i.test(v ?? s.default?.replace(/"/g, '') ?? s.example ?? ''), onchange: e => put(String(e.target.checked)) }), el('span', {}, s.label, hint));
  if (s.type === 'color') {
    const parts = s.members ? s.members.map(m => values[m.name] ?? '255') : v ? v.split(';').map(x => x.trim()) : null;
    return set(colorEditor(parts, (now, again) => change(s.members ? Object.fromEntries(s.members.map((m, n) => [m.name, now[n]])) : { [s.name]: now && now.join(' ; ') }, again, s.name), s.blank ?? (s.members || s.example ? '' : 'None')));
  }
  // A long list that is the usual one is one line, until someone wants to change it
  if (s.usual && same(v ?? '', s.example)) return set(el('div.row', {}, el('span', {}, s.usual), el('button', { type: 'button', onclick: e => e.target.closest('.row').replaceWith(conditionEditor(v, x => put(x), s.type === 'conditions')) }, 'Change')));
  if (s.type === 'conditions' || s.type === 'conditionlist') return set(conditionEditor(v, x => put(x), s.type === 'conditions'));
  if (s.type === 'pair') return set(pairEditor(v, x => put(x, true), s.unit));
  if (s.type === 'checks') return set(checksEditor(v, x => put(x), s.options, s.least));
  if (s.type === 'condition') return box(conditionPicker(v ?? '', x => put(x), s.blank ?? 'Not needed'));
  if (s.type === 'weapon' && hasTf2()) return set(weaponEditor(values, s, change));
  if (hasTf2()) {
    if (s.type === 'attributes') return set(attributeEditor(v, x => put(x, true)));
    const list = s.type === 'particle' ? particleGroups(s.kind) : s.type === 'model' ? modelGroups(s.kind, files, (s.options ?? []).map(o => [o.value, o.text])) : s.type === 'item' ? weaponGroups().then(g => [['', (s.options ?? []).map(o => [String(o.value), o.text])], ...g.map(([name, rows]) => [name, rows.filter(([n]) => +n >= (s.from ?? 0))])]) : s.type === 'weaponclass' ? classGroups() : null;
    if (list && s.many) return set(manyPicker(v, x => put(x, true), { groups: list, label: s.label }, s.many, s.each && { word: s.each[1], amount: s.each[0], count: () => +values[s.each[0]] || 0 }));
    if (list) return set(picker({ value: v, groups: list, none: s.blank ?? 'None', label: s.label, put: x => put(x ?? '') }));
  }
  if (s.type === 'choice' || s.type === 'class') {
    const options = s.type === 'class' ? [...CLASSES.map(([value, text]) => ({ value, text })), ...(s.options ?? [])] : s.options, found = options.some(o => same(String(o.value), v ?? ''));
    return box(el('select', { onchange: e => put(e.target.value) }, !found && el('option', { value: v ?? '' }, v ? v : s.blank ?? 'Not set'), options.map(o => el('option', { value: o.value, selected: same(String(o.value), v ?? '') }, optionText(o)))));
  }
  if (s.type === 'flags') { const on = +(v ?? 0); return set(s.options.map(o => el('label.switch', {}, el('input', { type: 'checkbox', checked: on & o.value, onchange: e => change({ [s.name]: String(e.target.checked ? on | o.value : on & ~o.value) }, true) }), el('span', {}, o.text)))); }
  // An empty box means no sound, also when the ability has a usual one. For the ability that is not the same as a missing one
  if (s.type === 'sound' && soundInput) {
    const save = x => put(x, true);
    // The length of a song goes in its own setting, or FF2 starts it over too soon or too late
    const length = s.length && ((path, seconds) => seconds().then(t => { if (t && values[s.name] === path) change({ [s.length]: t }, true); }));
    if (s.name !== 'sounds') return set(soundInput(v, save, length || undefined, s.blank));
    const list = (v ?? '').split(';').map(x => x.trim()), rows = el('div.rows');
    const store = () => save(list.filter(Boolean).join(' ; '));
    const draw = () => fill(rows, list.map((x, n) => soundInput(x, now => { list[n] = now; store(); }, undefined, s.blank)), el('button', { type: 'button', onclick: () => { list.push(''); draw(); } }, 'Add another sound'));
    draw();
    return set(rows);
  }
  const input = el('input', { value: v ?? '', placeholder: s.blank ?? (s.example ? `Usually ${s.example}` : 'Not set'), spellcheck: false, inputMode: s.type === 'number' ? 'decimal' : 'text', oninput: e => { put(e.target.value, true); document.querySelectorAll(`[data-amount="${s.name}"]`).forEach(x => x.again()); } });
  const options = s.type === 'suggest' ? s.options.map(o => [o.value, o.text]) : s.type === 'model' ? files.filter(f => /\.mdl$/i.test(f)).map(f => [f]) : [];
  if (s.song && lengthReset) return box(el('span.unit', {}, input, el('span', {}, s.unit), lengthReset(() => values[s.song], t => change({ [s.name]: t }, true))));
  if (!options.length) return box(unitBox(input, s.unit));
  const list = el('datalist', { id: `list-${Math.random().toString(36).slice(2)}` }, options.map(([value, text]) => el('option', { value }, text ?? '')));
  input.setAttribute('list', list.id);
  return box(input, list);
}
