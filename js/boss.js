// The boss being edited, and how it turns into a config file and back.
//
// boss = {
//   file, props: { name, class, ... }, weapons: [{ name, nodes }],
//   scripts: [{ id, trigger, name?, blocks }],
//   sounds: [{ event, path, note?, nodes?, num?, key?, more? }], downloads: [nodes], extras: [nodes]
// }
// trigger is an ability slot number ("0" is the rage), "always" for parts that are always on, or "chain".
// block = { id, part, name, values, mouths: { key: [blocks] }, rows: { key: [[blocks]] }, items: [{ values, mouths }], sounds? }
// The keys come from the connections of the part, see linksOf in parts.js. A row has one list for each option.
// A chain can have a slot of its own (slot), when something refers to it by number.
// Three blocks are not abilities: { sound: [paths] }, { run: script id } and { on: trigger, lasts, mouths }.
// The last one is a trigger inside another one. It works from then on, for "lasts" seconds or the rest of the round.
// A passive block inside another one is that too, with "lasts" of its own.

import { parseKV, writeKV, find, get } from './keyvalues.js';
import { OLD, findPart, partById, partOf, parts, linksOf, linked } from './parts.js';
import { ALWAYS, shownValue, titleBits } from './settings.js';
import { evaluate } from './formula.js';
import { usualAmmo } from './ammo.js';
import { OF_SLOT, VALUES, mend, momentOf, valueOf } from './sounds.js';
import { apply, cardsIn, coveredBy, faultOf, firstPart, hasSection, listOf, onlyAddons, onlyTarget, partIn, partsIn, putCard, say, takeCard } from './targets.js';

export const TRIGGERS = {
  '0': 'When the boss uses their rage',
  '-1': 'When the boss loses a life',
  '4': 'When the boss kills someone',
  '5': 'When the boss dies',
  '6': 'When the boss is backstabbed',
  '7': 'When the boss is market gardened',
  '1': 'Five times a second, slot 1',
  '2': 'Five times a second, slot 2',
  '3': 'Five times a second, slot 3',
};
export const PROPS = ['name', 'class', 'model', 'health_formula', 'lives', 'ragedamage', 'ragefromdamage', 'ragemax', 'maxspeed', 'sound_block_vo', 'fversion', 'triple', 'crits', 'knockback', 'healing'];
const FIRST_FREE_SLOT = 10;
const MOST_BONES = 128, MOST_VERTICES = 65536; // MAXSTUDIOBONES and MAXSTUDIOVERTS in studio.h of the Source SDK

let ids = 0;
export const newId = () => `b${Date.now().toString(36)}${(ids++).toString(36)}`;
const isOn = v => /^(true|1|yes|on)$/i.test(v ?? '');
const set = (nodes, k, v) => { const n = nodes.find(x => x.k === k); if (n) n.v = v; else nodes.push({ k, v }); };
const isNumber = s => /^-?\d+$/.test(String(s ?? '').trim());

// What FF2R takes a section for, by its name (GetSectionType in core/stocks.sp)
function sectionType(name) {
  if (/^(sound_|catch_)/.test(name)) return 'sound';
  if (name === 'download') return 'download';
  if (/^(precache|mod_download|mod_precache|mat_download|creator)$/.test(name) || /^(filenet|map_)/.test(name)) return 'extra';
  if (/^(weapon|wearable|tf_|tf2c_)/.test(name) || name === 'saxxy') return 'weapon';
  return 'ability';
}

export function emptyBoss() {
  return {
    file: '', props: { name: '', class: 'heavy', model: '', health_formula: '(((760.8 + n) * (n - 1)) ^ 1.0341) + 2046', ragedamage: '1900', maxspeed: '340', sound_block_vo: '1', fversion: '2', triple: '1', crits: '0', knockback: '0', healing: '0', description_en: '' },
    weapons: [newWeapon('tf_weapon_fists', '5')],
    scripts: [{ id: newId(), trigger: '0', blocks: [] }, { id: newId(), trigger: 'always', blocks: [] }],
    sounds: [], downloads: [], extras: [],
  };
}

export function newBlock(part) {
  const b = { id: newId(), part: part.id, name: part.name, values: {}, mouths: {} };
  const skip = linked(part.links);
  for (const s of part.settings) {
    if (s.off) { b.values[s.name] = s.off; continue; }
    if (s.type === 'section' || s.old || skip.has(s.name) || (s.type === 'slot' && part.kind === 'action')) continue;
    // Only the players that it is for
    if (s.type === 'boolean' && (s.start ?? s.example) === 'false' && part.places.some(p => p.kind === 'who' && p.names.includes(s.name)) && !(s.example === 'true')) continue;
    const v = s.start ?? s.example;
    if (v != null && (v !== '' || s.clear)) b.values[s.name] = String(v);
  }
  // A new card does one thing. What else it can do are cards of their own
  for (const p of part.places) if (p.kind === 'addons') apply(b.values, onlyAddons(p, p.filled));
  addLinks(b, part);
  if (part.items) b.items = [newItem(part, 0)];
  return b;
}
function addLinks(b, part) {
  for (const l of part.links) {
    if (l.type === 'row' || l.type === 'list') (b.rows ??= {})[l.key] ??= [[], []];
    else b.mouths[l.key] ??= [];
  }
}

// ---------- Damage of a weapon ----------

// Attributes 2 and 1 of TF2, "damage bonus" and "damage penalty". Both are a multiplier. A list of attributes has their numbers, a
// section their names. FF2 gives a weapon 3.1 times the damage by itself, unless "override" is on (TF2Items_CreateFromStruct in
// tf2items.sp). A list comes on top of that, so "2 ; 2" is 6.2 times the damage. A name in a section replaces it. Measured in the game
const DAMAGE = [/^[12]$/, /^damage (bonus|penalty)$/i], BY_FF2 = 3.1;
export const hasDamage = w => /^(tf_weapon_|saxxy)/.test(w.name);
const overrides = w => isOn(get(w.nodes, 'override', ''));
export const usualDamage = w => (overrides(w) ? '1' : String(BY_FF2));
const pairs = text => { const l = text.split(';').map(t => t.trim()), out = []; for (let n = 0; n < l.length; n += 2) if (l[n]) out.push({ k: l[n], v: l[n + 1] ?? '' }); return out; };
const isDamage = a => n => n.v != null && DAMAGE[a?.c ? 1 : 0].test(n.k);
// The multiplier in the game, as text, because it can be a formula. Empty when the config names none
export function damageOf(w) {
  const a = find(w.nodes, 'attributes'), found = (a?.c ?? pairs(a?.v ?? '')).filter(isDamage(a)).map(n => n.v);
  if (!found.length) return '';
  if (!a.c && !overrides(w)) found.unshift(String(BY_FF2));
  if (found.length === 1) return found[0];
  return found.every(v => v && !isNaN(v)) ? String(+found.reduce((x, v) => x * v, 1).toFixed(4)) : found.map(v => `(${v})`).join(' * ');
}
export function setDamage(w, damage) {
  const v = damage.replace(/[;"{}]/g, '').trim(), a = find(w.nodes, 'attributes'), list = a?.c ?? pairs(a?.v ?? ''), is = isDamage(a), first = list.find(is), own = find(w.nodes, 'override');
  let left = list.filter(n => !is(n) || (v && n === first));
  if (v) { if (first) first.v = v; else left.unshift({ k: a?.c ? 'damage bonus' : '2', v }); }
  if (a?.c) { a.c = left; return; }
  // Without FF2's own 3.1. The other thing that FF2 adds, no fall damage, stays. "added" remembers what was there, for when the box is empty again
  if (v && !overrides(w)) {
    w.added = { override: own?.v ?? null, fall: !left.some(n => n.k === '275') };
    if (own) own.v = 'true'; else w.nodes.push({ k: 'override', v: 'true' });
    if (w.added.fall) left.push({ k: '275', v: '1' });
  } else if (!v && w.added) {
    if (overrides(w)) {
      if (w.added.override == null) w.nodes = w.nodes.filter(n => n !== own); else own.v = w.added.override;
      if (w.added.fall) left = left.filter(n => n.k !== '275' || n.v !== '1');
    }
    delete w.added;
  }
  if (left.length) set(w.nodes, 'attributes', left.map(n => `${n.k} ; ${n.v}`).join(' ; ')); else w.nodes = w.nodes.filter(n => n !== a);
}
// Someone who writes "2 ; 3.1" in a list mostly means 3.1 times the damage
const doubled = w => hasDamage(w) && !overrides(w) && pairs(find(w.nodes, 'attributes')?.v ?? '').some(n => n.k === '2' && +n.v > 1);
export const newWeapon = (name, index) => ({ name, nodes: [{ k: 'index', v: index }, { k: 'show', v: 'true' }, { k: 'override', v: 'true' }, { k: 'attributes', v: '2 ; 3.1 ; 275 ; 1' }] });

// How many options a row has, when another setting of the block says so
export function rowCount(b, link) {
  const v = link.count && b.values[link.count];
  if (typeof v !== 'string' || !v.trim()) return undefined;
  return Math.min(isNumber(v) ? Math.max(+v, 1) : v.split(';').length, 24);
}
export function rowOf(b, link) {
  const row = b.rows[link.key], count = rowCount(b, link);
  while (row.length < count) row.push([]);
  return count ? row.slice(0, count) : row;
}
export const rowName = (b, link, n) => (typeof b.values[link.names] === 'string' && b.values[link.names].split(';')[n]?.trim()) || `${partById(b.part)?.word ?? 'option'} ${n + 1}`;
// The name of an option as people type it, and all of them again with other names. Empty names at the end are left out
export const rowNames = (b, link, count) => { const all = String(b.values[link.names] ?? '').split(';').map(x => x.trim()); return Array.from({ length: count }, (_, n) => all[n] ?? ''); };

// Puts the sounds that an ability asks for by its slot in the block of that ability. slots has the slot of each block. A sound
// without a slot that no block asks for is one that this site wrote wrong before, so the first block that can play it gets it
function settleSounds(boss, slots = new Map()) {
  if (!boss.sounds?.some(s => OF_SLOT.has(s.event))) return;
  const blocks = [];
  eachBlock(boss, b => partById(b.part)?.sounds?.forEach(x => OF_SLOT.has(x.name) && blocks.push([b, x.name])));
  boss.sounds = boss.sounds.filter(s => {
    if (!OF_SLOT.has(s.event)) return true;
    const mine = blocks.filter(x => x[1] === s.event), slot = valueOf(s) || '0', here = mine.filter(([b]) => slots.get(b.id) === slot), to = here.length ? here : slot === '0' ? mine.slice(0, 1) : [];
    for (const [b] of to) (b.sounds ??= []).push(structuredClone(s)); // abilities in one slot share their sounds
    return !to.length;
  });
}
// A boss that was saved with an earlier list of parts
export function upgrade(boss) {
  if (boss.file === 'saxton-hale') boss.file = 'saxtonhale'; // his name in the engine
  eachBlock(boss, b => {
    if (b.branches) { b.rows = { '': b.branches }; delete b.branches; }
    const part = b.part && partById(b.part);
    if (part) { b.part = part.id; addLinks(b, part); }
  });
  boss.sounds?.forEach(mend);
  settleSounds(boss);
  const taken = new Set();
  eachBlock(boss, b => { if (b.part) b.name = freeName(b.name || partById(b.part).name, taken); });
  return boss;
}
export function newItem(part, n) {
  const item = { key: String(n), values: {}, mouths: {} };
  for (const l of part.items.links) item.mouths[l.key] = [];
  for (const s of part.items.settings) if (!['slot to activate', 'section'].includes(s.type) && (s.start ?? s.example) != null) item.values[s.name] = String(s.start ?? s.example);
  item.values.name = `Spell ${n + 1}`;
  return item;
}

// Every list of blocks below a block
export const lists = b => [...Object.values(b.mouths ?? {}), ...Object.values(b.rows ?? {}).flat(), ...(b.items ?? []).flatMap(i => Object.values(i.mouths))];
export function eachBlock(boss, fn) {
  const walk = (list, script) => list.forEach(b => { fn(b, script); lists(b).forEach(l => walk(l, script)); });
  boss.scripts.forEach(s => walk(s.blocks, s));
}

// ---------- Config to boss ----------

// FF2R reads a sound in two ways: "a.wav" "note", or "1" "a.wav" with the note in "slot1", "vo1" or "time1". The second way
// can have the same file more than once, and other rows, such as "name1" and "1_overlay". Those are kept in more
const NOTES = { sound_ability: ['slot'], sound_bgm: ['time'] };
function readSounds({ k: event, c }) {
  const numbered = new Set(c.filter(r => !r.c && /^\d+$/.test(r.k) && /\.(wav|mp3)$/i.test(r.v)).map(r => r.k));
  const of = r => /^([a-z]+)(\d+)$/i.exec(r.k)?.[2] ?? /^(\d+)[a-z_]+$/i.exec(r.k)?.[1], out = [];
  for (const r of c) {
    if (/^(slot|vo)\d+$/i.test(r.k) && !numbered.has(of(r))) continue; // for a sound that is not there
    if (r.c) out.push({ event, path: r.k, nodes: r.c });
    else if (numbered.has(r.k)) {
      const mine = c.filter(x => !x.c && x !== r && of(x) === r.k), key = (NOTES[event] ?? ['slot', 'vo']).find(k => find(mine, k + r.k)), more = mine.filter(x => x.k.toLowerCase() !== key + r.k);
      out.push({ event, path: r.v, note: key ? get(mine, key + r.k) : '', num: r.k, ...(key ? { key } : {}), ...(more.length ? { more } : {}) });
    } else if (!numbered.has(of(r))) out.push({ event, path: r.k, note: r.v });
  }
  return out.map(mend);
}
// With a note that is longer than the file name, FF2R takes the note for the file. A number in front avoids that
function writeSounds(event, list) {
  const taken = new Set(list.map(s => s.num).filter(Boolean)), used = new Set(), once = new Set(), key = NOTES[event]?.[0] ?? 'vo';
  return list.flatMap(s => {
    if (OF_SLOT.has(event) && s.nodes && once.has(s.path.toLowerCase())) s = { event, path: s.path, note: valueOf(s) }; // two sections can't have the same name
    once.add(s.nodes ? s.path.toLowerCase() : '');
    if (s.nodes?.length) return { k: s.path, c: s.nodes };
    const note = s.note ?? '', path = s.path.toLowerCase(), again = once.has(path);
    once.add(path);
    if (!s.num && !again && (note.length < path.length || !/\.(wav|mp3)$/.test(path)) && !(event === 'catch_replace' && note)) return { k: s.path, v: note };
    let num = s.num;
    if (!num || used.has(num)) for (num = 1; taken.has(String(num)); num++);
    num = String(num);
    taken.add(num);
    used.add(num);
    return [{ k: num, v: s.path }, ...(note ? [{ k: (s.key ?? key) + num, v: note }] : []), ...(s.more ?? [])];
  });
}

export function readConfig(text, file = '') {
  const root = parseKV(text).find(n => n.c);
  if (!root) throw new Error('There is no boss in this file');
  newPlugins(root);
  openGates(root);
  if (root.c.some(n => /^ability\d+$/i.test(n.k)) || get(root.c, 'fversion') !== '2')
    throw new Error('This is not the config of a boss');

  const boss = { file: file.replace(/^.*\//, '').replace(/(\.cfg)?(\.txt)?$/i, ''), props: {}, weapons: [], scripts: [], sounds: [], downloads: [], extras: [] };
  const slotOfBlock = new Map(), bySlot = new Map(), always = [], starts = [], slotSounds = new Map(), refs = new Map();

  const refer = (nodes, links) => links.forEach(l => slots(nodes, l).forEach(s => refs.set(s, (refs.get(s) ?? 0) + 1)));
  // Parts that are not in the list still have "low" and "high" most of the time
  const guess = nodes => linksOf(nodes.filter(x => !x.c).map(x => ({ name: x.k, type: /(^|_)(low|high)$/.test(x.k) ? 'slot to activate' : '' })));
  let pinned = new Set(), pinAll = false;
  for (const n of root.c) {
    if (!n.c) { boss.props[n.k] = n.v; continue; }
    if (n.gate) {
      const part = n.gate.node && findPart(n.gate.node.k, get(n.gate.node.c, 'plugin_name'));
      refer(n.gate.node?.c ?? n.c, part ? part.links : [ANY]);
      bySlot.set(n.gate.slot, [...(bySlot.get(n.gate.slot) ?? []), [n, part]]);
      continue;
    }
    const type = sectionType(n.k);
    if (type === 'weapon') boss.weapons.push({ name: n.k, nodes: n.c });
    else if (type === 'download') boss.downloads.push(...n.c);
    else if (type === 'extra') boss.extras.push(n);
    else if (type === 'sound') for (const s of readSounds(n)) {
      if (n.k === 'sound_ability' && !s.nodes && !s.more && (!s.note || isNumber(s.note)) && !['1', '2', '3'].includes(s.note)) {
        const slot = s.note || '0';
        slotSounds.set(slot, [...(slotSounds.get(slot) ?? []), s.path]);
      } else boss.sounds.push(s);
    } else {
      const part = findPart(n.k, get(n.c, 'plugin_name'));
      refer(n.c, part ? part.links : guess(n.c));
      if (part?.items) (find(n.c, part.items.key)?.c ?? []).forEach(i => refer(i.c ?? [], part.items.links));
      // Slot numbers in other places can't follow along, so those slots keep their number
      if (part?.name === 'rage_change_setting' && /(^|[ _])(low|high|slots?)$/.test(get(n.c, 'setting', ''))) pinAll = true;
      for (const m of find(n.c, 'manas')?.c ?? []) if (m.c && isNumber(get(m.c, 'full'))) pinned.add(get(m.c, 'full'));
      const slot = get(n.c, 'slot') ?? '0';
      if (part && ON_START.test(n.k) && n.c.every(c => !c.k || ['low', 'high', 'plugin_name'].includes(c.k))) starts.push(n);
      else if (part?.kind === 'passive') always.push([n, part]);
      else bySlot.set(slot, [...(bySlot.get(slot) ?? []), [n, part]]);
    }
  }
  for (const s of slotSounds.keys()) if (!bySlot.has(s)) bySlot.set(s, []);

  // A slot used from one place goes inside that block. A slot used from more places becomes a chain with a name
  const scriptOf = new Map();
  // writeConfig puts the names of chains in comments
  const names = new Map([...(text.split('// Ability slots made by the boss creator')[1]?.matchAll(/^\s*\/\/ (\d+): (.+?)\s*$/gm) ?? [])].map(m => [m[1], m[2]]));
  const keep = slot => pinAll || pinned.has(slot);
  const script = (slot, trigger) => {
    const s = { id: newId(), trigger, blocks: [] };
    if (trigger === 'chain') s.name = names.get(slot) ?? `Chain ${slot}`;
    if (trigger === 'chain' && keep(slot)) s.slot = +slot;
    scriptOf.set(slot, s);
    boss.scripts.push(s);
    s.blocks = content(slot);
    return s;
  };
  const content = slot => [
    ...(slotSounds.has(slot) ? [{ id: newId(), sound: slotSounds.get(slot) }] : []),
    // The writer below makes these to run a chain. They become a "Run" block again
    ...(bySlot.get(slot) ?? []).flatMap(([n, part]) => (n.gate ? [{ ...(part ? block(n.gate.node, part) : { id: newId(), on: n.gate.on, mouths: { '': slots(n.c, ANY).flatMap(connect) } }), lasts: n.gate.lasts }] : (/^rage_(check|delay)_chain(_\d+)?$/.test(n.k) && part ? slots(n.c, part.links[0]).flatMap(connect) : [block(n, part)]))),
  ];
  const connect = slot => {
    if (!bySlot.has(slot)) return [];
    if (!scriptOf.has(slot) && refs.get(slot) === 1 && !(slot in TRIGGERS) && !keep(slot)) { scriptOf.set(slot, null); return content(slot); }
    const s = scriptOf.get(slot) ?? script(slot, slot in TRIGGERS ? slot : 'chain');
    return [{ id: newId(), run: s.id }];
  };
  const block = (n, part) => {
    const b = { id: newId(), part: part?.id ?? null, name: n.k, values: {}, mouths: {}, ...bareLinks(part, part?.links ?? [], n.c) };
    slotOfBlock.set(b.id, get(n.c, 'slot') || '0');
    const hidden = new Set(['plugin_name']);
    if (part?.kind !== 'passive') hidden.add('slot');
    if (!part) b.plugin = get(n.c, 'plugin_name', '');
    const links = part ? part.links : guess(n.c);
    linked(links).forEach(k => hidden.add(k));
    for (const l of links) {
      if (l.type === 'row' || l.type === 'list') (b.rows ??= {})[l.key] = slots(n.c, l).map(connect);
      else b.mouths[l.key] = slots(n.c, l).flatMap(connect);
    }
    if (!part) b.links = links;
    if (part?.items) {
      hidden.add(part.items.key);
      b.items = (find(n.c, part.items.key)?.c ?? []).filter(i => i.c).map(i => {
        const item = { key: i.k, values: {}, mouths: {}, ...bareLinks(part, part.items.links, i.c) }, own = linked(part.items.links);
        for (const l of part.items.links) item.mouths[l.key] = slots(i.c, l).flatMap(connect);
        for (const x of i.c) if (!own.has(x.k)) item.values[x.k] = x.c ?? x.v;
        return item;
      });
    }
    for (const x of n.c) if (!hidden.has(x.k)) b.values[x.k] = x.c ?? x.v;
    return b;
  };

  for (const slot of Object.keys(TRIGGERS)) if (bySlot.has(slot) && !scriptOf.has(slot)) script(slot, slot);
  if (always.length || starts.length) {
    const s = { id: newId(), trigger: 'always', blocks: [] };
    boss.scripts.push(s);
    s.blocks = [...always.map(([n, part]) => block(n, part)), ...starts.flatMap(n => slots(n.c, ANY).flatMap(connect))];
  }
  for (const slot of bySlot.keys()) if (!scriptOf.has(slot)) script(slot, 'chain');
  for (const t of ['always', '0']) if (!boss.scripts.some(s => s.trigger === t)) boss.scripts.push({ id: newId(), trigger: t, blocks: [] });
  settleSounds(boss, slotOfBlock);
  const rank = s => (s.trigger === '0' ? 0 : s.trigger === 'chain' ? 2 : s.trigger === 'always' ? 3 : 1);
  boss.scripts.sort((a, b) => rank(a) - rank(b));
  return boss;
}

// ---------- Always on ----------
//
// Abilities with a duration can be always on too. FF2R starts them with "special_start_always" when the boss gets into the round,
// and their duration is longer than any round

const ON_START = /^special_start_always(_\d+)?$/i;
export const startsWithRound = b => !!(b.sound || b.run || b.on != null || partById(b.part)?.kind === 'action');
// What changes for a card that gets under "Always on" (into), or comes from there
export function settleAlways(b, into, from = false) {
  const part = b.values && partOf(b), of = n => part?.settings.find(s => s.name === n);
  if (part?.kind !== 'action') return;
  const usual = n => of(n).start ?? of(n).example, near = part.places.some(p => ['who', 'amount'].includes(p.kind) && p.more?.['*']?.includes('distance'));
  if (!into) {
    if (b.values.duration === ALWAYS) b.values.duration = usual('duration');
    if (from && near && b.values.distance == null && usual('distance')) b.values.distance = usual('distance');
    return;
  }
  if (of('duration')?.type === 'number' && !of('duration').hidden) b.values.duration = ALWAYS;
  if (near) delete b.values.distance; // Nobody is near yet when the round starts
}

// ---------- Triggers inside other triggers ----------
//
// FF2R has no such thing, so the config gets a gate: "rage_check_while_1" stands between the trigger and what it does,
// and only lets it through with 99 lives left, so never. "rage_change_setting_while_1" runs when the outer trigger does,
// and takes that rule away. With a time limit, "rage_delay_while_1" puts it back.
// "special_button" has a switch of its own for this, which also hides its text.

const ANY = { key: '', low: 'low', high: 'high', type: 'range' };
const SHUT = '99';

// Finds the gates in a config, and puts one node with { gate: { slot, on or node, lasts } } in their place
function openGates(root) {
  const gates = new Map(), of = n => { const m = n.c && /^rage_(check|change_setting|delay)_while_(\d+)(_off)?(?:_\d+)?$/.exec(n.k); return m && { kind: m[1], id: m[2], off: m[3] }; };
  for (const n of root.c) { const g = of(n); if (g) { if (!gates.has(g.id)) gates.set(g.id, { all: [], check: [], change_setting: [], delay: [] }); const x = gates.get(g.id); x.all.push(n); if (!g.off) x[g.kind].push(n); } }
  for (const { all, check, change_setting: [open], delay: [delay] } of gates.values()) {
    if (!open) continue;
    const gate = { slot: get(open.c, 'slot', '0'), lasts: delay ? get(delay.c, 'delay', '') : '' }, through = new Map(check.map(n => [get(n.c, 'slot'), n])), node = { k: 'gate', c: [], gate };
    if (!check.length) gate.node = root.c.find(n => n.c && n.k === get(open.c, 'ability'));
    else if (check.length === 1 && get(check[0].c, 'slot') in TRIGGERS) { gate.on = get(check[0].c, 'slot'); node.c = check[0].c; }
    else gate.node = root.c.find(n => n.c && !all.includes(n) && findPart(n.k, get(n.c, 'plugin_name'))?.links.some(l => through.has(get(n.c, l.low))));
    if (!gate.on && !gate.node) continue;
    if (gate.node) {
      const part = findPart(gate.node.k, get(gate.node.c, 'plugin_name'));
      if (!part) continue;
      for (const l of part.links) {
        const to = through.get(get(gate.node.c, l.low));
        if (to) gate.node.c = gate.node.c.flatMap(x => (x.k === l.low ? ['low', 'high'].filter(k => find(to.c, k)).map(k => ({ k: k === 'low' ? l.low : l.high, v: get(to.c, k) })) : [x]));
      }
      if (!check.length) gate.node.c = gate.node.c.filter(x => x.k !== 'limited');
    }
    root.c = root.c.flatMap(n => (n === open ? [node] : all.includes(n) || n === gate.node ? [] : [n]));
  }
}

// Puts abilities in the plugins where they are now, also those of a boss inside another boss
function newPlugins(section) {
  for (const n of section.c) if (n.c) {
    const plugin = n.c.find(x => x.k === 'plugin_name');
    if (plugin) plugin.v = findPart(n.k, plugin.v)?.plugin ?? plugin.v;
    newPlugins(n);
  }
}

function slots(nodes, link) {
  let low = get(nodes, link.low, ''), high = link.high ? get(nodes, link.high, '') : '';
  if (link.type === 'list') return low.split(';').map(s => s.trim()).filter(isNumber);
  if (link.off && +low < 0) return [];
  if (link.type === 'row' && !link.high && isNumber(low)) {
    const count = rowCount({ values: Object.fromEntries(nodes.map(n => [n.k, n.v])) }, link) ?? 1;
    return Array.from({ length: count }, (_, n) => String(+low + n));
  }
  if (!isNumber(low)) low = high;
  if (!isNumber(high)) high = low;
  if (!isNumber(low)) return [];
  const out = [];
  for (let s = +low; s <= +high && out.length < 100; s++) out.push(String(s));
  return out;
}

// ---------- Boss to config ----------

// FF2R starts slot 0 (the whole rage), 10 or 20 when these have no slot to start. So with nothing connected they get a slot
// without abilities. A config that leaves the slot out on purpose keeps it that way ("bare")
const NEVER_BARE = new Set(['rage_sequence:slots', 'rage_choice:', 'rage_dice:', 'rage_random_slot:', 'rage_hold_button:', 'rage_power:', 'special_power:', 'special_interval:', 'special_menu_manager:', 'special_spell_menu:', 'rage_ability_management:cast_']);
const neverBare = (part, link) => NEVER_BARE.has(`${part?.name}:${link.key}`);
const bareLinks = (part, links, nodes) => { const l = links.filter(x => neverBare(part, x) && !find(nodes, x.low) && !find(nodes, x.high ?? '')).map(x => x.key); return l.length ? { bare: l } : {}; };

const linksOfBlock = b => partById(b.part)?.links ?? b.links ?? Object.keys(b.mouths ?? {}).map(m => ({ key: m, low: m + 'low', high: m + 'high', type: 'range' }));

// Two cards that are halves of one ability. Next to each other they become one in the config
const HALVES = { special_damage_multi: ['players', 'buildings'] };
// Abilities that work a few times on a boss, each with a button of its own, and how often.
const SEVERAL = { special_mobility: 2 }, buttonOf = b => b.values.button ?? partById(b.part).settings.find(s => s.name === 'button').example;
export const mostOf = part => (part?.single ? undefined : SEVERAL[part?.name]);
const MOST_BUTTONS = 4; // MAX_BUTTONS in ff2r_trigger_abilities.sp
// Every card has the name of its own that it gets in the config, because other cards can be about it by that name
function freeName(name, taken) {
  let n = name;
  for (let i = 2; taken.has(n.toLowerCase()); i++) n = `${name}_${i}`;
  taken.add(n.toLowerCase());
  return n;
}
export function cardByName(boss, name) {
  const want = String(name ?? '').toLowerCase().split(' ')[0];
  let hit;
  eachBlock(boss, b => { if (b.part && want && (b.name || partById(b.part).name).toLowerCase() === want) hit ??= b; });
  return hit;
}
const buttonCards = boss => { const out = []; eachBlock(boss, b => { if (partById(b.part)?.name === 'special_button') out.push(b); }); return out; };
// A new or copied card, before it goes on the boss. It gets a name and a button of its own, and so do the cards in it
export function freshCard(boss, b) {
  const taken = new Set(), all = [], renamed = new Map(), look = x => { all.push(x); lists(x).flat().forEach(look); };
  eachBlock(boss, x => { if (x.part) taken.add((x.name || partById(x.part).name).toLowerCase()); });
  look(b);
  for (const x of all) if (x.part) { const old = x.name || partById(x.part).name; x.name = freeName(old, taken); renamed.set(old.toLowerCase(), x.name); }
  // A copied card is about the copy of the other one
  for (const x of all) if (x.values?.ability) x.values.ability = renamed.get(x.values.ability.toLowerCase()) ?? x.values.ability;
  if (partById(b.part)?.name === 'rage_button_uses' && !cardByName(boss, b.values.ability)) b.values.ability = buttonCards(boss).find(x => isOn(x.values.limited))?.name ?? b.values.ability;
  return freeButton(boss, b);
}
// A new card, and the cards in it, get a button that no other card of the ability uses
function freeButton(boss, b) {
  lists(b).flat().forEach(x => freeButton(boss, x));
  const part = partById(b.part), taken = [];
  if (!mostOf(part)) return b;
  eachBlock(boss, x => { if (x.part === b.part) taken.push(buttonOf(x)); });
  const free = part.settings.find(s => s.name === 'button').options.map(o => String(o.value)).find(v => !taken.includes(v));
  if (taken.includes(buttonOf(b)) && free) b.values.button = free;
  return b;
}
function joined(list) {
  const out = [];
  for (const b of list) {
    const part = b.values && partOf(b), at = part?.value && HALVES[part.name] ? out.findIndex(x => x.part === b.part && partOf(x).value && partOf(x).value !== part.value) : -1;
    if (at < 0) out.push(b);
    else out[at] = { ...out[at], values: { ...out[at].values, [part.value]: b.values[part.value] } };
  }
  return out;
}

// Without rage from damage, only these abilities fill the rage meter
const FILLS_RAGE = ['rage_charge', 'special_rage_regen', 'special_rage_gain', 'special_minion_master', 'special_danmaku_soul'];
function neverRages(boss) {
  const p = boss.props;
  if (isOn(p.ragefromdamage || '1') || !boss.scripts.find(s => s.trigger === '0')?.blocks.length) return false;
  // Up to 1, the rage is always ready. An unknown ability could fill it too
  if (p.ragedamage && +p.ragedamage <= 1) return false;
  let fills = false;
  eachBlock(boss, (b, script) => {
    const name = partById(b.part)?.name;
    if (b.part == null && b.name || FILLS_RAGE.includes(name) && (name !== 'rage_charge' || script.trigger !== '0')) fills = true;
  });
  return !fills;
}

// The oldest release of FF2: Overtime that has every ability and setting that the boss uses. undefined when 1.3.717 has them.
// A setting at its usual value doesn't count, because an older release does the same without it
export function neededRelease(boss) {
  const blocks = [];
  eachBlock(boss, b => { const part = b.part && partById(b.part); if (part) blocks.push([b, part]); });
  const same = (a, b) => a.toLowerCase() === b.toLowerCase() || (a.trim() !== '' && b.trim() !== '' && +a === +b);
  const uses = ([b, part], setting) => {
    const [name, value] = setting.split('='), link = part.links.find(l => l.low === name || l.high === name), now = b.values?.[name];
    if (link && b.mouths?.[link.key]?.length) return true;
    if (value != null) return now != null && same(String(now), value);
    if (now == null || now === '' || Array.isArray(now)) return !!now?.length;
    const s = part.settings.find(x => x.name === name), usual = (s?.default ?? s?.example ?? '').replace(/"/g, '');
    return s?.type === 'boolean' ? isOn(now) !== isOn(usual) : !same(String(now), usual);
  };
  const needs = r => r.boss?.some(s => { const [name, value] = s.split('='); return !!boss.props[name] && isOn(boss.props[name]) === isOn(value); }) || blocks.some(x => r.abilities?.includes(x[1].name) || r.settings?.[x[1].name]?.some(s => uses(x, s))) || r.twice?.some(n => blocks.filter(x => x[1].name === n).length > 1);
  return Object.entries(parts.releases ?? {}).filter(([version, r]) => version !== 'about' && needs(r)).map(([version]) => version).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);
}

export function writeConfig(boss, files = []) {
  const taken = new Set(), abilities = [], sounds = [], names = new Set(), summary = [];
  eachBlock(boss, b => { if (isNumber(b.values?.slot)) taken.add(+b.values.slot); });
  for (const s of boss.scripts) if (s.slot != null) taken.add(s.slot);
  let last = FIRST_FREE_SLOT - 1, whiles = 0;
  const free = (count = 1) => {
    let s = last + 1;
    for (let n = 0; n < count; n++) if (taken.has(s + n)) { s += n + 1; n = -1; }
    last = s + count - 1;
    return s;
  };

  // A list with blocks of its own and one chain needs two slots side by side, because a block can only
  // activate a row of slots. The first two such lists get the slots next to the chain
  const runs = list => list.filter(b => b.run);
  const own = list => list.filter(b => !b.run);
  const neighbours = new Map();
  const visit = list => list.forEach(b => {
    const inner = lists(b), row = new Set(Object.values(b.rows ?? {}).flat());
    for (const l of inner) {
      const r = runs(l);
      if (row.has(l) || linksOfBlock(b).some(x => x.type === 'one' && b.mouths[x.key] === l)) continue;
      if (r.length === 1 && own(l).length) neighbours.set(r[0].run, [...(neighbours.get(r[0].run) ?? []), l]);
    }
    inner.forEach(visit);
  });
  boss.scripts.forEach(s => visit(s.blocks));

  const slotOf = new Map(), listSlot = new Map();
  for (const s of boss.scripts) if (s.trigger !== 'chain' && s.trigger !== 'always') slotOf.set(s.id, +s.trigger);
  for (const s of boss.scripts) if (s.slot != null) slotOf.set(s.id, s.slot);
  for (const s of boss.scripts) if (s.trigger === 'chain' && s.slot == null) {
    const near = (neighbours.get(s.id) ?? []).slice(0, 2);
    const at = free(near.length + 1) + (near.length ? 1 : 0);
    slotOf.set(s.id, at);
    if (near[0]) listSlot.set(near[0], at - 1);
    if (near[1]) listSlot.set(near[1], at + 1);
  }

  const unique = name => {
    let n = name;
    for (let i = 2; names.has(n.toLowerCase()); i++) n = `${name}_${i}`;
    names.add(n.toLowerCase());
    return n;
  };
  const toNode = (k, v) => (Array.isArray(v) ? { k, c: v } : { k, v });
  // "rage_check" with nothing to check runs the other slot at once. An older list of parts only has "rage_delay"
  const relayPart = findPart('rage_check') ?? findPart('rage_delay');
  const relay = (slot, target) => abilities.push({
    slot, node: { k: unique(`${relayPart.name}_chain`), c: [{ k: 'slot', v: String(slot) }, ...(relayPart.name === 'rage_delay' ? [{ k: 'delay', v: '0.0' }] : []), { k: 'low', v: String(target) }, { blank: true }, { k: 'plugin_name', v: relayPart.plugin }] },
  });
  const inOrder = list => list.every((s, n) => !n || s === list[n - 1] + 1);

  // Writes a list of blocks and returns the first and last slot that run it
  function connect(list, label, one = false) {
    const mine = own(list), chains = runs(list).filter(r => slotOf.has(r.run));
    if (!mine.length && !chains.length) return null;
    const at = chains.map(r => slotOf.get(r.run));
    if (!mine.length && (at.length === 1 || (!one && inOrder(at)))) return [at[0], at.at(-1)];
    const near = listSlot.has(list), slot = near ? listSlot.get(list) : free();
    summary.push([slot, label]);
    emit(mine, slot);
    chains.forEach((r, n) => { if (!near || n) relay(slot, slotOf.get(r.run)); });
    return near ? [slot, slotOf.get(chains[0].run)].sort((a, b) => a - b) : [slot, slot];
  }
  const nothing = () => { const s = free(); summary.push([s, 'nothing']); return s; };
  const needsSlot = (part, link, bare) => neverBare(part, link) && !bare?.includes(link.key);
  const range = (link, r) => (!r ? [] : r[0] === r[1] ? [{ k: link.low, v: String(r[0]) }] : [{ k: link.low, v: String(r[0]) }, { k: link.high, v: String(r[1]) }]);

  // One slot for each option. An empty option keeps its place, and nothing happens for it
  function connectRow(b, link, title) {
    const row = rowOf(b, link), label = n => `${title}: ${rowName(b, link, n)}`;
    if (!row.some(l => l.length)) {
      if (!needsSlot(partById(b.part), link, b.bare)) return [];
      if (!row.length) return [{ k: link.low, v: String(nothing()) }];
    }
    if (link.type === 'list') return [{ k: link.low, v: row.map((l, n) => (connect(l, label(n), true) ?? [nothing()])[0]).join(' ; ') }];
    const chains = row.map(l => (l.length === 1 && l[0].run ? slotOf.get(l[0].run) : undefined));
    let first = chains[0];
    if (chains.includes(undefined) || !inOrder(chains)) {
      first = free(row.length);
      row.forEach((l, n) => { summary.push([first + n, l.length ? label(n) : `${label(n)}, nothing`]); emit(l, first + n); });
    }
    return [{ k: link.low, v: String(first) }, ...(link.high ? [{ k: link.high, v: String(first + row.length - 1) }] : [])];
  }

  // Lets a trigger inside another one work from "slot" on. ability is what has to change, setting the rule that stops it
  function open(slot, id, abilitiesToOpen, setting, [on, off], lasts) {
    const { plugin } = findPart('rage_change_setting'), put = (at, name, value) => abilitiesToOpen.forEach(ability => abilities.push({
      slot: at, node: { k: unique(name), c: [{ k: 'slot', v: String(at) }, { k: 'ability', v: ability }, { k: 'setting', v: setting }, { k: 'value', v: value }, { blank: true }, { k: 'plugin_name', v: plugin }] },
    }));
    put(slot, `rage_change_setting_while_${id}`, on);
    if (!(parseFloat(lasts) > 0)) return;
    const end = free(), delay = findPart('rage_delay');
    summary.push([end, 'the end of a trigger inside another one']);
    abilities.push({ slot, node: { k: unique(`rage_delay_while_${id}`), c: [{ k: 'slot', v: String(slot) }, { k: 'delay', v: String(lasts) }, { k: 'low', v: String(end) }, { blank: true }, { k: 'plugin_name', v: delay.plugin }] } });
    put(end, `rage_change_setting_while_${id}_off`, off);
  }
  function gate(id, slot, r) {
    const k = unique(`rage_check_while_${id}`), { plugin } = findPart('rage_check');
    abilities.push({ slot, node: { k, c: [{ k: 'slot', v: String(slot) }, { k: 'lives', v: SHUT }, ...range(ANY, r), { blank: true }, { k: 'plugin_name', v: plugin }] } });
    return k;
  }

  function emit(list, slot, always = false) {
    const heard = new Map(); // the sounds of this slot that belong to its abilities, by section
    for (const b of joined(list)) {
      const asks = partById(b.part)?.sounds?.find(x => OF_SLOT.has(x.name))?.name, mine = (b.sounds ?? []).filter(s => s.path), same = JSON.stringify(mine.map(s => [s.path, s.nodes?.filter(x => x.k !== 'key')]));
      if (asks && heard.has(asks) && heard.get(asks) !== same) {
        // Two of these in one slot would play each other's sounds, so this one gets a slot of its own
        const own = free();
        summary.push([own, describe(b, boss)]);
        relay(slot, own);
        emit([b], own);
        continue;
      }
      if (b.sound) { b.sound.filter(Boolean).forEach(path => sounds.push({ event: 'sound_ability', path, note: String(slot) })); continue; }
      if (b.run) { if (slotOf.has(b.run)) relay(slot, slotOf.get(b.run)); continue; }
      if (b.on != null) {
        const r = connect(b.mouths[''], describe(b, boss));
        if (r) { const id = ++whiles; open(slot, id, [gate(id, +b.on, r)], 'lives', ['0', SHUT], b.lasts); }
        continue;
      }
      const part = partById(b.part), c = [], node = { k: unique(b.name || part?.name), c };
      const title = describe(b, boss), inside = part?.kind === 'passive' && !always, id = inside && ++whiles, shut = [];
      const button = inside && part.name === 'special_button' && !isOn(b.values.limited);
      abilities.push({ slot: inside ? 0 : slot, node });
      if (!heard.has(asks)) for (const s of mine) sounds.push(s.nodes ? { ...s, nodes: [{ k: 'key', v: String(slot) }, ...s.nodes.filter(x => x.k !== 'key')] } : { ...s, note: String(slot) });
      if (asks) heard.set(asks, same);
      if (part?.kind !== 'passive') c.push({ k: 'slot', v: String(slot) });
      for (const [k, v] of Object.entries(b.values)) c.push(toNode(k, v));
      for (const l of linksOfBlock(b)) {
        if (l.type === 'row' || l.type === 'list') { if (b.rows?.[l.key]) c.push(...connectRow(b, l, title)); }
        else if (b.mouths[l.key]) {
          const r = connect(b.mouths[l.key], `${title}${l.key ? ` (${l.key.replace(/_/g, ' ').trim()})` : ''}`, l.type === 'one' && !inside) ?? (needsSlot(part, l, b.bare) ? Array(2).fill(nothing()) : null);
          if (!r || !inside || button) { c.push(...range(l, r)); continue; }
          const between = free();
          summary.push([between, `${title}, only once it is turned on`]);
          shut.push(gate(id, between, r));
          c.push({ k: l.low, v: String(between) });
        }
      }
      if (button) { set(c, 'limited', 'true'); open(slot, id, [node.k], 'limited', ['false', 'true'], b.lasts); } else if (shut.length) open(slot, id, shut, 'lives', ['0', SHUT], b.lasts);
      if (b.items) c.push({
        k: part.items.key,
        c: b.items.map((item, n) => ({
          k: item.key ?? String(n),
          c: [...Object.entries(item.values).map(([k, v]) => toNode(k, v)),
            ...part.items.links.flatMap(l => range(l, connect(item.mouths[l.key] ?? [], `${item.values.name ?? title}${l.key === 'nocast_' ? " can't be used" : ''}`) ?? (needsSlot(part, l, item.bare) ? Array(2).fill(nothing()) : null)))],
        })),
      });
      c.push({ blank: true }, { k: 'plugin_name', v: part?.plugin ?? b.plugin ?? '' });
    }
  }
  for (const s of boss.scripts) {
    if (s.trigger === 'chain') summary.push([slotOf.get(s.id), s.name || 'Chain']);
    if (s.trigger === 'always' && s.blocks.some(startsWithRound)) {
      emit(s.blocks.filter(b => !startsWithRound(b)), 0, true);
      const r = connect(s.blocks.filter(startsWithRound), 'Always on');
      if (r) abilities.push({ slot: 0, node: { k: unique('special_start_always'), c: [...range(ANY, r), { blank: true }, { k: 'plugin_name', v: findPart('special_start').plugin }] } });
      continue;
    }
    emit(s.blocks, s.trigger === 'always' ? 0 : slotOf.get(s.id), s.trigger === 'always');
  }

  const out = [], p = { ...boss.props, fversion: '2' }, release = neededRelease(boss);
  if (release) out.push({ comment: `Needs FF2: Overtime ${release} or newer` });
  for (const k of PROPS) if (p[k] != null && p[k] !== '') out.push({ k, v: p[k] });
  for (const [k, v] of Object.entries(p)) if (!PROPS.includes(k) && v !== '') out.push({ k, v });
  for (const w of boss.weapons) out.push({ blank: true }, { k: w.name, c: w.nodes });
  if (summary.length) {
    out.push({ blank: true }, { comment: 'Ability slots made by the boss creator' });
    summary.sort((a, b) => a[0] - b[0]).forEach(([s, text]) => out.push({ comment: `${s}: ${text}` }));
  }
  for (const a of abilities) out.push({ blank: true }, a.node);
  const events = new Map();
  for (const s of [...sounds, ...boss.sounds]) if (s.path) events.set(s.event, [...(events.get(s.event) ?? []), s]);
  for (const [event, c] of events) out.push({ blank: true }, { k: event, c: writeSounds(event, c) });
  for (const n of boss.extras) out.push({ blank: true }, n);
  const downloads = downloadList(boss, files);
  if (downloads.length) out.push({ blank: true }, { k: 'download', c: downloads });
  return writeKV([{ k: 'character', c: out }]);
}

// Keeps what the config already had and adds the files that were dropped in
export function downloadList(boss, files) {
  const list = new Map();
  for (const n of boss.downloads) if (n.v || n.c || !list.has(n.k.toLowerCase())) list.set(n.k.toLowerCase(), n);
  const have = new Set(files.map(f => f.toLowerCase()));
  for (const f of files) {
    const [, base, ext] = /^(.*?)((?:\.dx90)?\.\w+)$/.exec(f) ?? [];
    if (!base || !/^(models|materials|sound)\//i.test(f)) continue;
    const pair = { '.vtf': '.vmt', '.vmt': '.vtf' }[ext.toLowerCase()];
    if (/^models\//i.test(f)) {
      if (ext.toLowerCase() === '.mdl') list.set(base.toLowerCase(), { k: base, v: 'mdl' });
    } else if (pair && have.has((base + pair).toLowerCase())) list.set(base.toLowerCase(), { k: base, v: 'mat' });
    else if (!list.has(base.toLowerCase())) list.set(f.toLowerCase(), { k: f, v: '' });
  }
  return [...list.values()];
}

export const slug = boss => (boss.file || boss.props.name || 'boss').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'boss';

// ---------- Checks ----------

// Cards that only do something to the target, which another card has to pick first
const onTarget = b => (partById(b.part)?.kind === 'passive' ? [] : partOf(b)?.places ?? []).filter(p => (p.list ? onlyTarget(p, b.values) : cardsIn(p, b.values).join() === 'target'));
export const needsTarget = b => onTarget(b).length > 0;
// Where nothing picks a target, a new card goes to all enemies, or to the one under the crosshair when it only takes one
export function withoutTarget(b) {
  for (const p of onTarget(b)) {
    if (hasSection(p, b.values)) continue;
    const other = ['enemies', 'aimed enemy'].find(n => p.names.includes(n) && !(p.one && n === 'enemies'));
    if (other) { apply(b.values, putCard(p, b.values, other)); if (!p.one) apply(b.values, takeCard(p, b.values, 'target') ?? {}); }
  }
}
// Settings that an ability doesn't have, such as a typing mistake. Some abilities take more names than the list has:
// names of projectiles, numbered ones and other languages
const strangeSettings = (part, values) => (part ? Object.keys(values).filter(k => !['override', 'preserve', 'weapons_rage'].includes(k) && !/^tf_|^(\w+ )?\d+$|_[a-z]{2,3}$/i.test(k) && !part.settings.some(s => s.name.toLowerCase() === k.toLowerCase())) : []);

// What only shows in the text of a config, because a boss that is open has no slot numbers: slots that are started and have nothing in them
export function emptySlots(text) {
  const root = parseKV(text).find(n => n.c), full = new Set(), out = [];
  const abilities = root.c.filter(n => n.c && sectionType(n.k) === 'ability');
  for (const n of abilities) full.add(get(n.c, 'slot') || '0');
  for (const n of root.c) if (n.k === 'sound_ability' && n.c) for (const s of readSounds(n)) if (!s.nodes) full.add(s.note || '0');
  for (const n of abilities) for (const l of findPart(n.k, get(n.c, 'plugin_name'))?.links ?? []) {
    if (['row', 'list'].includes(l.type)) continue; // an empty option is fine there
    const low = get(n.c, l.low) || (l.high && get(n.c, l.high)), high = (l.high && get(n.c, l.high)) || low;
    if (!isNumber(low) || !isNumber(high) || (l.off && +low < 0)) continue;
    const empty = [];
    for (let s = +low; s <= +high && s < +low + 100; s++) if (!full.has(String(s))) empty.push(s);
    if (empty.length) out.push(`"${n.k}" activates slot ${empty.join(', ')}, but nothing has that slot.`);
  }
  return out;
}

// What some abilities can't do without. They do nothing until it is there
const flat = (values, names, none) => names.every(n => !values[n] || +values[n] === none);
const noList = (what, ...names) => v => !Object.entries(v).some(([k, x]) => Array.isArray(x) && x.length && (!names.length || names.includes(k))) && `changes nothing without ${what}`;
const hasPart = (boss, ...names) => { let any = false; eachBlock(boss, b => { if (names.includes(partById(b.part)?.name)) any = true; }); return any; };
// What the "Solve" button of a warning does: it adds a card or moves one, and never changes the settings of a card that is there.
// It returns the card to show
function addTo(boss, trigger, name, values = {}, own) {
  const b = newBlock(findPart(name));
  Object.assign(b.values, values);
  if (own) b.name = own;
  freshCard(boss, b);
  boss.scripts.find(s => s.trigger === trigger).blocks.push(b);
  return b;
}
const needsCard = (boss, names, values) => !hasPart(boss, ...names) && { text: `needs the card "${findPart(names[0]).short}"`, solve: () => addTo(boss, 'always', names[0], values) };
const needsMenu = (_v, boss) => needsCard(boss, ['special_spell_menu', 'special_menu_manager']);
const forOne = formula => { try { return evaluate(formula, 1); } catch { return NaN; } };
// A key that no card uses yet: reload, special attack or alt-fire
function freeKey(boss) {
  const taken = new Set();
  eachBlock(boss, b => { for (const s of partById(b.part)?.settings ?? []) if (/button$/.test(s.name)) taken.add(String(b.values[s.name] ?? s.example)); });
  return ['13', '25', '11'].find(k => !taken.has(k)) ?? '13';
}
const labelOf = (b, name) => partOf(b).settings.find(s => s.name === name)?.label ?? name;
const buttonName = b => `the ${shownValue({ button: buttonOf(b) }, partById(b.part).settings.find(s => s.name === 'button'))} button`;
// The cards that another card can be about, with what they are called: [name in the config, title]
export function cardChoices(boss, only) {
  const out = [], seen = new Map();
  eachBlock(boss, b => {
    if (!b.part || (only && partById(b.part).name !== only)) return;
    const first = lists(b).flat()[0], name = only ? `${buttonName(b).replace('the ', '').replace(/^./, c => c.toUpperCase())}, ${first ? `starts "${first.part ? partOf(first).short : describe(first, boss)}"` : 'starts nothing yet'}` : partOf(b).short, n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    out.push([b.name || partById(b.part).name, n > 1 ? `${name} (${n})` : name]);
  });
  return out;
}
// Ways to change a setting that only work with a number
export const SUMS = ['add', 'multiply'];
// What the title of a card says for settings that are about another card
export function namesFor(boss, b) {
  const name = b.values && partById(b.part)?.name, to = ['rage_button_uses', 'rage_change_setting'].includes(name) && cardByName(boss, b.values.ability);
  if (name === 'rage_button_uses') return { ability: to ? buttonName(to) : 'a button' };
  const part = to ? partOf(to) : name === 'rage_change_setting' && b.values.ability && findPart(b.values.ability), s = part && part.settings.find(x => x.name === b.values.setting);
  return part ? { ability: `"${part.short}"`, ...(s && { setting: `"${s.label}"`, ...(!SUMS.includes(b.values.change) && { value: shownValue({ [s.name]: b.values.value }, s) }) }) } : {};
}
const NEEDS = {
  // For anyone but the boss's team, the boss is the only enemy
  rage_give_weapon: v => /\bn\b/.test(v.ammo ?? '') && +usualAmmo(v.classname, v.index) > 1 && ['target', 'enemies', 'aimed enemy', 'nearest enemy', 'random enemy'].some(k => isOn(v[k])) && forOne(v.ammo) <= 1 && 'gives only 1 ammo, because n is the number of enemies of the player who gets it',
  rage_mana: (v, boss) => needsMenu(v, boss) || (flat(v, ['multiply'], 1) && flat(v, ['add'], 0) && 'changes nothing yet'),
  rage_menu_mode: needsMenu,
  special_projectile_model: noList('a projectile'),
  rage_lives: (v, boss) => !(parseFloat(v.maximum) > 0) && isOn(v.limit ?? 'true') && !(parseFloat(boss.props.lives) > 1) && 'does nothing, because the boss starts with one life. Give the boss more lives in the Boss screen',
  rage_target_sound: (_v, _boss, b) => !b.sounds?.some(s => s.path) && 'has no sound',
  special_condition: (v, boss, b) => !v.always && !v.start && !Object.values(b.mouths ?? {}).some(m => m.length) && 'needs a condition',
  special_kill_icon: noList('an icon', 'icons'),
  special_danmaku_changes: noList('a weapon'),
  rage_class_damage: v => flat(v, ['scout', 'soldier', 'pyro', 'demoman', 'heavy', 'engineer', 'medic', 'sniper', 'spy'], 1) && 'changes nothing while everything is 1',
  rage_quake_machine: v => !v.model && 'needs a model',
  rage_command: v => (v.command ? `runs "${v.command}" on your server. Only use this boss if you trust who made it` : 'needs a command'),
  rage_change_setting: (v, boss, b) => {
    if (!v.ability) return 'needs a card to change';
    const to = cardByName(boss, v.ability), place = to && listOf(partOf(to));
    if (place && v.setting !== 'targets' && place.owns.includes(v.setting) && hasSection(place, to.values)) return `changes "${v.setting}" of "${partOf(to).short}", which does nothing with the targets that it has now`;
    // FF2 doesn't know what the other ability uses when a setting isn't there
    if (to) return SUMS.includes(v.change) && v.setting && !/^\s*-?\d*\.?\d+\s*$/.test(to.values[v.setting] ?? '') && { text: `can only change a plain number. Put one in "${labelOf(to, v.setting)}" of "${partOf(to).short}"`, blocks: [to.id, b.id] };
    const part = findPart(v.ability), own = part?.kind === 'passive' && v.ability.toLowerCase().startsWith(part.name) && !/ /.test(v.ability);
    return { text: `changes "${own ? part.short : v.ability}", but the boss doesn't have that card`, solve: own && (() => addTo(boss, 'always', part.name, {}, v.ability)) };
  },
  rage_button_uses: (v, boss, b) => {
    const button = cardByName(boss, v.ability);
    if (button && partById(button.part).name === 'special_button') return !isOn(button.values.limited) && { text: `adds uses to ${buttonName(button)}, but that button also works without them. Put "${parts.targets['limited uses'].title}" in its card`, blocks: [button.id, b.id] };
    const name = v.ability || 'special_button_uses', can = /^special_button/i.test(name) && !button && buttonCards(boss).length < MOST_BUTTONS;
    return { text: 'has no button to add uses to', solve: can && (() => { v.ability = name; return addTo(boss, 'always', 'special_button', { limited: 'true', cost: '0.0', cooldown: '1.0', button: freeKey(boss) }, name); }) };
  },
  special_button: (v, boss, b) => {
    if (!isOn(v.limited)) return false;
    let given = false;
    eachBlock(boss, x => { const n = partById(x.part)?.name; if ((n === 'rage_button_uses' || (n === 'rage_change_setting' && x.values.setting === 'limited')) && cardByName(boss, x.values.ability) === b) given = true; });
    return !given && { text: 'only works a number of times, but no card gives it uses. So it never works', solve: () => addTo(boss, '0', 'rage_button_uses', { ability: b.name }) };
  },
  rage_power: (_v, boss) => needsCard(boss, ['special_power']),
  rage_action_sounds: (_v, boss) => needsCard(boss, ['special_action_sounds'], { start: 'false' }),
  // FF2 reads past the end of its list then
  rage_random_slot: (v, _boss, b) => { const most = b.rows?.['']?.length; return most && !isOn(v.repeat) && +v.count > 1 && +v.count > most && `picks ${v.count}, but has only ${most === 1 ? '1 choice' : `${most} choices`}. Add choices, or let it pick the same one twice`; },
};
// If a target has been picked by the time this block runs. When that can't be known, the answer is yes
export function hasTarget(boss, block) {
  const picks = b => { const p = b.part && partById(b.part); return p ? /targets? |becomes the target/i.test(p.description) || !['when', 'flow'].includes(p.category) || (p.name === 'rage_dice' && ['target', 'enemies', 'allies', 'boss', 'aimed enemy', 'nearest enemy', 'random enemy'].some(k => isOn(b.values?.[k]))) : b.on != null && !['0', '-1'].includes(b.on); };
  const look = (list, had) => {
    for (const b of list) {
      if (b === block) return had;
      for (const l of lists(b)) { const hit = look(l, had || picks(b)); if (hit !== undefined) return hit; }
      if (b.run || /^rage_target_(aim|near)$/.test(partById(b.part)?.name)) had = true;
    }
  };
  for (const s of boss.scripts) { const hit = look(s.blocks, !['0', '-1', 'always'].includes(s.trigger)); if (hit !== undefined) return hit; }
  return true;
}

// A wait behind "For each target" starts once for every player. FF2 restarts a wait that runs already,
// unless it says not to, so then only the last player gets what comes after it
export function sharedWaits(boss) {
  const found = new Set(), chains = new Map(boss.scripts.map(s => [s.id, s.blocks])), seen = new Set();
  const look = (list, each) => {
    for (const b of list) {
      const name = b.part && partById(b.part)?.name;
      if (each && name === 'rage_delay' && !(b.values.restart && !isOn(b.values.restart))) found.add(b);
      if (b.run && each && !seen.has(b.run)) { seen.add(b.run); look(chains.get(b.run) ?? [], true); }
      lists(b).forEach(l => look(l, each || name === 'rage_target_each'));
    }
  };
  boss.scripts.forEach(s => look(s.blocks, false));
  return [...found];
}

// What the card for the target is called here: who the trigger or card around it is about
export function targetName(boss, block, seen = []) {
  // The connection of a card can say it too, such as "hit_" for a rocket that hits someone
  const inside = (b, part, key) => (b.on != null ? parts.from[b.on] : part && (parts.from[`${part.name}:${key}`] ?? parts.from[`*:${key}`] ?? parts.from[`${part.name}:${part.value}`] ?? parts.from[part.name]));
  const look = (list, name) => {
    for (const b of list) {
      if (b === block) return name ?? '';
      const part = b.part && partOf(b), all = [...Object.entries(b.mouths ?? {}), ...Object.entries(b.rows ?? {}).flatMap(([k, r]) => r.map(l => [k, l])), ...(b.items ?? []).flatMap(i => Object.entries(i.mouths))];
      // Who rolls the dice is the target, when it isn't only for the boss
      const rolls = part?.name === 'rage_dice' && part.places.some(p => cardsIn(p, b.values).length) && 'The player who rolled';
      for (const [k, l] of all) { const hit = look(l, rolls || (inside(b, part, k) ?? name)); if (hit != null) return hit; }
    }
  };
  for (const s of boss.scripts) {
    // A chain is about the same player as the places that run it, when they agree
    const from = () => { const names = new Set(); eachBlock(boss, b => { if (b.run === s.id) names.add(targetName(boss, b, [...seen, s.id])); }); return names.size === 1 ? [...names][0] : ''; };
    const hit = look(s.blocks, s.trigger === 'chain' ? '' : parts.from[s.trigger]);
    if (hit != null) return hit || (s.trigger !== 'chain' || seen.includes(s.id) ? '' : from());
  }
  return '';
}

// Puts the cards that need a target inside "For the enemy under the crosshair". Cards that are always on can't get one that way
function pickTarget(boss, ids) {
  const always = new Set(), runs = [];
  eachBlock(boss, (b, script) => { if (script.trigger === 'always') always.add(b.id); });
  const look = list => { for (let n = 0; n < list.length; n++) { const from = n; while (ids.includes(list[n]?.id) && !always.has(list[n].id)) n++; if (n > from) runs.push([list, from, n - from]); if (list[n]) lists(list[n]).forEach(look); } };
  boss.scripts.forEach(s => look(s.blocks));
  return runs.length > 0 && (() => {
    let first;
    for (const [list, at, count] of runs.reverse()) {
      const b = freshCard(boss, newBlock(findPart('rage_target_aim')));
      b.mouths[Object.keys(b.mouths)[0]] = list.splice(at, count, b);
      first = b;
    }
    return first;
  });
}
// Gives every card that has no target one: every enemy, or a single one where that is all it takes
function giveTargets(boss, ids) {
  let first;
  eachBlock(boss, b => {
    if (!ids.includes(b.id)) return;
    for (const p of partOf(b).places) if (p.kind !== 'where' && !p.none && !cardsIn(p, b.values).length) apply(b.values, putCard(p, b.values, ['enemies', 'aimed enemy'].find(n => p.names.includes(n)) ?? p.names[0]) ?? {});
    first ??= b;
  });
  return first;
}

// known(path) says whether a file comes with the game. counts has the bones and vertices of models: Map(path -> { bones, vertices }).
// at says what to point at: { ids } on the page, { blocks }, { sounds } or { files }
export function check(boss, files, known = () => false, counts = new Map()) {
  const out = [], bad = (text, tab, at) => out.push({ level: 'bad', text, tab, at }), warn = (text, tab, at, solve) => out.push({ level: 'warn', text, tab, at, ...(solve && { solve }) });
  const have = new Set(files.map(f => f.toLowerCase())), p = boss.props, gone = f => !have.has(f.toLowerCase()) && !known(f);
  if (!p.name) bad('The boss has no name.', 'boss', { ids: ['f-name'] });
  if (p.companion) warn(`The companion "${p.companion}" is a separate boss. Install it on the server too, or this boss plays alone.`, 'boss', { ids: ['f-companion'] });
  if (isOn(p.blocked)) warn('Players only see this boss as the companion or minion of another boss. Install that boss on the server too.', 'boss', {});
  if (p.model && gone(p.model)) warn('The model is not among your files.', 'boss', { ids: ['f-model'] });
  if (!boss.weapons.length) bad('The boss has no weapon.', 'boss', { ids: ['add-weapon'] });
  boss.weapons.forEach((w, n) => { const m = get(w.nodes, 'worldmodel'); if (m && gone(m)) warn(`The model of weapon ${n + 1} is not among your files.`, 'boss', { ids: [`w${n}-worldmodel`] }); });
  boss.weapons.forEach((w, n) => { if (doubled(w)) warn(`Weapon ${n + 1} does ${damageOf(w)} times the damage. FF2 already gives it ${BY_FF2} times, and the attributes come on top.`, 'boss', { ids: [`w${n}-damage`] }); });
  if (!Object.entries(p).some(([k, v]) => k.startsWith('description') && v)) warn('The boss has no description.', 'boss', { ids: ['f-description_en'] });
  if (!boss.scripts.find(s => s.trigger === '0')?.blocks.length) warn('Nothing happens when the boss uses their rage.', 'abilities', { script: '0' });
  if (neverRages(boss)) warn('Nothing fills the rage meter. Add an ability that does, or turn on "Gain rage from taking damage".', 'boss', { ids: ['f-ragefromdamage'] });
  const run = new Set(), once = new Map(), inBlocks = new Map(), late = [], lost = [], nobody = [];
  eachBlock(boss, (b, script) => {
    const here = { blocks: [b.id] };
    if (b.run) run.add(b.run);
    if (b.sound && !b.sound.some(Boolean)) warn('A "Play a sound" block has no sound.', 'abilities', here);
    for (const s of [...b.sound ?? [], ...b.sounds?.map(x => x.path) ?? []]) if (s && gone(soundFile(s))) inBlocks.set(s, [...(inBlocks.get(s) ?? []), b.id]);
    if (b.part === undefined || b.sound || b.run) return;
    const part = partOf(b);
    if (needsTarget(b) && !hasTarget(boss, b)) lost.push(b.id);
    if (part?.places.some(p => p.kind !== 'where' && !p.none && !cardsIn(p, b.values).length)) nobody.push(b.id);
    const list = listOf(part), faults = list && hasSection(list, b.values) ? partsIn(list, b.values).map(x => faultOf(list, x.part)).filter(Boolean) : [];
    for (const fault of new Set(faults)) warn(`"${title(part)}" ${fault}.`, 'abilities', here);
    const both = list && coveredBy(list, b.values), words = n => say(partIn(list, b.values, n), { target: targetName(boss, b) });
    if (both && list.kind === 'amount') warn(`"${words(both.less)}" on "${title(part)}" does nothing, because "${words(both.all)}" comes first.`, 'abilities', here, () => { apply(b.values, firstPart(list, b.values, both.less)); return b; });
    else if (both) warn(`"${words(both.less)}" on "${title(part)}" adds nobody, because "${words(both.all)}" is on it too. Remove one of them.`, 'abilities', here);
    // These do nothing by themselves
    if (part?.places.some(p => p.filled && !cardsIn(p, b.values).length) && part.name !== 'rage_mark' && !b.values.model) warn(`"${title(part)}" does nothing yet. Put an add-on in it.`, 'abilities', here);
    for (const p of part?.places.filter(x => x.kind === 'addons') ?? []) for (const n of cardsIn(p, b.values)) {
      const other = p.needs[n];
      if (other && !cardsIn(p, b.values).includes(other)) warn(`"${parts.targets[n].title}" on "${title(part)}" does nothing without "${parts.targets[other].title}".`, 'abilities', here, () => { apply(b.values, putCard(p, b.values, other)); return b; });
    }
    const need = part && NEEDS[part.name]?.(b.values, boss, b);
    if (need) warn(`"${title(part)}" ${need.text ?? need}.`, 'abilities', need.blocks ? { blocks: need.blocks } : here, need.solve);
    if (!part) {
      const known = findPart(b.name);
      warn(known && b.plugin && !OLD.test(b.plugin) ? `"${b.name}" is not in ${b.plugin}. It belongs to ${known.plugin}.` : b.plugin ? `"${b.name}" has no card here. It is exported unchanged, and only works with ${b.plugin} on the server.` : `"${b.name}" is an unknown ability. It is exported unchanged.`, 'abilities', here);
    }
    for (const k of strangeSettings(part, b.values)) warn(`"${title(part)}" has no setting called "${k}".`, 'abilities', here);
    if (part?.name === 'rage_delay' && script.trigger === '5') late.push(b.id);
    const all = partById(b.part);
    if (all?.single) once.set(all, [...(once.get(all) ?? []), b.id]);
    for (const l of part?.links ?? []) if (b.rows?.[l.key]) {
      const row = rowOf(b, l), empty = row.filter(x => !x.length).length;
      if (empty && empty < row.length && l.type !== 'list') warn(`${title(part)}: ${empty === 1 ? 'one option does' : `${empty} options do`} nothing.`, 'abilities', here);
    }
    for (const s of part?.settings ?? []) {
      const v = b.values[s.name];
      if (s.type === 'number' && !s.options && typeof v === 'string' && v && !/^-?\d*\.?\d+$/.test(v.trim())) bad(`${title(part)}: "${s.label}" should be a number.`, 'abilities', here);
    }
  });
  for (const [part, blocks] of once) if (blocks.length > 1) bad(`"${title(part)}" is there ${blocks.length} times. It only works once.`, 'abilities', { blocks });
  for (const [name, most] of Object.entries(SEVERAL)) if (mostOf(findPart(name))) {
    const cards = [], buttons = new Map();
    eachBlock(boss, b => { if (partById(b.part)?.name === name) { cards.push(b.id); buttons.set(buttonOf(b), [...(buttons.get(buttonOf(b)) ?? []), b.id]); } });
    if (cards.length > most) bad(`${cards.length} cards are a super jump or a teleport with a button. Only ${most} work.`, 'abilities', { blocks: cards });
    for (const blocks of buttons.values()) if (blocks.length > 1) warn(`${blocks.length} cards use the same button, so it does both at once.`, 'abilities', { blocks });
  }
  if (lost.length) warn(`${lost.length === 1 ? 'One card affects' : `${lost.length} cards affect`} a target, but no target has been chosen.`, 'abilities', { blocks: lost }, pickTarget(boss, lost));
  if (nobody.length) warn(`${nobody.length === 1 ? 'One card has' : `${nobody.length} cards have`} no target, so nothing happens. Put a target card in it.`, 'abilities', { blocks: nobody }, () => giveTargets(boss, nobody));
  // FF2 doesn't start this for the last life
  const perLife = boss.scripts.find(s => s.trigger === '-1' && s.blocks.length);
  if (perLife && !(parseFloat(p.lives) > 1)) {
    let more = false;
    eachBlock(boss, b => { const v = partById(b.part)?.name === 'rage_lives' && b.values; if (v && (parseFloat(v.maximum) > 0 || !isOn(v.limit ?? 'true'))) more = true; });
    if (!more) warn(`The boss has one life, so "${TRIGGERS['-1']}" never starts. Give the boss more lives in the Boss screen.`, 'abilities', { script: '-1' });
  }
  const buttons = buttonCards(boss).map(b => b.id);
  if (buttons.length > MOST_BUTTONS) bad(`${buttons.length} cards start with a button. Only ${MOST_BUTTONS} work.`, 'abilities', { blocks: buttons });
  const shared = sharedWaits(boss);
  if (shared.length) warn('"Wait" inside "For each target" restarts for every player, so only the last one gets what comes after it.', 'abilities', { blocks: shared.map(b => b.id) }, () => { shared.forEach(b => { b.values.restart = 'false'; }); return shared[0]; });
  if (late.length) warn('"Wait" does not work after the boss dies.', 'abilities', { blocks: late });
  for (const s of boss.scripts) if (s.trigger === 'chain' && !run.has(s.id)) warn(`The chain "${s.name}" is never used.`, 'abilities', { script: s.id });
  const several = (list, tab, at) => list.length && warn(`${list.length === 1 ? 'One sound is' : `${list.length} sounds are`} not among your files.`, tab, at);
  const never = boss.sounds.filter(s => s.event === 'catch_replace' && !s.nodes && !s.num && !s.note).map(s => s.path);
  if (never.length) warn(`${never.length === 1 ? 'One sound replaces' : `${never.length} sounds replace`} a voice line, but no line is chosen. ${never.length === 1 ? 'It never plays.' : 'They never play.'}`, 'sounds', { sounds: never });
  const unasked = boss.sounds.filter(s => s.path && !s.num && (OF_SLOT.has(s.event) || (VALUES[momentOf(s.event)] && valueOf(s) === '' && VALUES[momentOf(s.event)].options[0][0] !== ''))).map(s => s.path);
  if (unasked.length) warn(`${unasked.length === 1 ? 'One sound never plays' : `${unasked.length} sounds never play`}, because nothing in the boss asks for ${unasked.length === 1 ? 'it' : 'them'}.`, 'sounds', { sounds: unasked });
  if (boss.sounds.some(s => s.path && s.event.startsWith('sound_outtromusic')) && !boss.sounds.some(s => s.path && ['sound_bgm', 'sound_intromusic'].includes(s.event))) warn('Music after the round only plays when there was music during it.', 'sounds', { sounds: boss.sounds.filter(s => s.event.startsWith('sound_outtromusic')).map(s => s.path) });
  const missing = [...new Set(boss.sounds.map(s => s.path).filter(s => s && gone(soundFile(s))))];
  several(missing, 'sounds', { sounds: missing });
  several([...inBlocks.keys()], 'abilities', { blocks: [...inBlocks.values()].flat() });
  const upper = files.filter(f => /[A-Z ]/.test(f));
  if (upper.length) warn(`${upper.length} file ${upper.length === 1 ? 'name has' : 'names have'} capital letters or spaces. Linux servers often can't find those.`, 'files', { files: upper });
  for (const f of files) if (/\.mdl$/i.test(f)) for (const e of ['.vvd', '.dx90.vtx']) if (!have.has(f.slice(0, -4).toLowerCase() + e)) bad(`${f.replace(/^.*\//, '')} needs its ${e} file.`, 'files', { files: [f] });
  for (const [f, { bones, vertices }] of counts) {
    const name = f.replace(/^.*\//, '');
    if (bones > MOST_BONES) bad(`${name} has ${bones} bones. TF2 allows ${MOST_BONES} at most.`, 'files', { files: [f] });
    if (vertices > MOST_VERTICES) bad(`${name} has ${vertices.toLocaleString('en')} vertices. TF2 allows ${MOST_VERTICES.toLocaleString('en')} at most.`, 'files', { files: [f] });
  }
  return out;
}
export function describe(b, boss) {
  if (b.sound) return 'Play a sound';
  if (b.run) return `Run ${boss.scripts.find(s => s.id === b.run)?.name ?? 'another list'}`;
  const part = b.on == null && partOf(b), text = b.on != null ? TRIGGERS[b.on] : part ? titleBits(part, b.values, false, '', namesFor(boss, b)).map(t => t.value ?? t).join('').replace(/\s+/g, ' ').trim() : b.name;
  return b.lasts ? `${text}, for ${b.lasts} seconds` : text;
}
export const title = part => part.short;
export const soundFile = s => 'sound/' + s.replace(/^[#)*!@<>^~]+/, '');
export function allSounds(boss) {
  const all = boss.sounds.map(s => s.path);
  eachBlock(boss, b => all.push(...b.sound ?? [], ...b.sounds?.map(s => s.path) ?? []));
  return [...new Set(all.filter(Boolean))];
}
