// The Tutorial button of a card: a small example that works, and how to make it in a few steps. They are in data/tutorials.json.
import { $, el, fill, icon } from './dom.js';
import { fetchFile } from './get.js';
import { cardName, demoOf } from './demos.js';
import { emptyBoss, eachBlock, newBlock, newId, newItem, targetName } from './boss.js';
import { parts, partOf } from './parts.js';
import { group, settingRow } from './settings.js';
import { OF_SLOT, newSound } from './sounds.js';
import { apply, cardsIn, listOf, partIn, putCard, settingsIn } from './targets.js';
import { partRow, partSettings } from './chooser.js';

let tutorials = {};
export const loadTutorials = () => fetchFile('data/tutorials.json').then(r => r.json()).then(t => { tutorials = t.cards; }).catch(() => { /* the cards work without them */ });
const TRIGGER = /^trigger:/, CHAIN = /^chain:/;
// A card that is another card with other values has its title behind the name of the ability, such as "rage_place:Save a place"
export const nameOf = part => (part.preset ? `${part.name}:${part.short}` : cardName(part));
// Cards that share their clip with another card still have a tutorial of their own
export const tutorialOf = b => { const part = partOf(b), own = part && nameOf(part); return own in tutorials ? own : demoOf(b); };
const extras = part => part?.places.find(p => p.kind === 'addons');
// The tutorial of an add-on is that of its card, with the add-on in it
export function addonTutorial(addon, host, all = tutorials) {
  const part = partOfCard(host), place = extras(part), t = all[host];
  if (!t || !place?.names.includes(addon)) return null;
  const names = settingsIn(place, addon).filter(k => part.settings.some(s => s.name === k && !s.hidden)), boxes = names.filter(k => part.settings.find(s => s.name === k).type !== 'boolean');
  const first = place.needs[addon]; // the add-on that it does nothing without
  return { result: `${parts.targets[addon].about}.`, example: t.example, addon: [host, addon], steps: [
    ...(first ? [{ card: host, target: first, text: `Drop {${first}} on {${host}} first.` }] : []),
    { card: host, target: addon, text: `Drop {${addon}} on {${host}}.` },
    ...(boxes.length ? [{ card: host, settings: names, text: 'Click it to change what it does.' }] : []),
  ] };
}
// The tutorial of a card. b is the block that an add-on is on
export function tutorialFor(card, b) {
  return tutorials[card] ?? (b && card.startsWith('target:') ? addonTutorial(card.slice(7), tutorialOf(b)) : null);
}

// The part of a card, such as "rage_trap:throw" for the one that throws
const partOfCard = card => parts.list.flatMap(p => [p, ...(p.variants ?? []), ...(p.presets ?? [])]).find(p => nameOf(p) === card && !p.twin);

// A card in an example: [card, values, { connection: [cards] }]. Without values it is a new card as it comes out of the list.
// A connection with options has a list of cards for each of them, and "spells" has [values, { connection: [cards] }] for each spell.
// ["sound", path] plays a sound, and ["chain", name] runs a chain
function makeCard([card, values = {}, mouths = {}], chains, boss) {
  if (card === 'sound') return { id: newId(), sound: [values] };
  if (card === 'chain') { if (!chains.has(values)) throw new Error(`The example has no chain "${values}"`); return { id: newId(), run: chains.get(values) }; }
  const part = partOfCard(card), make = list => list.map(c => makeCard(c, chains, boss));
  if (!part) throw new Error(`There is no card "${card}"`);
  const b = newBlock(part);
  const put = (to, settings, from) => { for (const [k, v] of Object.entries(from)) { if (k !== 'name' && !settings.some(s => s.name === k)) throw new Error(`"${card}" has no setting "${k}"`); if (v === null) delete to[k]; else to[k] = k === 'targets' ? v.map((part, n) => ({ k: String(n + 1), c: Object.entries(part).map(([k, v]) => ({ k, v })) })) : structuredClone(v); } };
  const connect = (to, from) => { for (const [k, list] of Object.entries(from)) { if (!to[k]) throw new Error(`"${card}" has no connection "${k}"`); to[k] = make(list); } };
  const { spells, sounds, ...rest } = mouths, rows = Object.entries(rest).filter(([k]) => b.rows?.[k]);
  put(b.values, part.settings, values);
  for (const [k, options] of rows) { b.rows[k] = options.map(make); delete rest[k]; }
  connect(b.mouths, rest);
  if (sounds && !Array.isArray(sounds)) for (const [event, paths] of Object.entries(sounds)) boss.sounds.push(...paths.map(path => newSound(event, path))); // sounds of the whole boss
  else if (sounds) b.sounds = sounds.map(path => newSound(part.sounds.map(s => s.name).find(n => OF_SLOT.has(n)), path));
  if (spells) b.items = spells.map(([own, then], n) => { const i = newItem(part, n); put(i.values, part.items.settings, own); connect(i.mouths, then); return i; });
  return b;
}
// The example as a boss: { trigger: [cards] }. "chain:Name" is a chain
export function exampleBoss({ example, addon }) {
  const boss = emptyBoss(), chains = new Map(Object.keys(example).filter(k => CHAIN.test(k)).map(k => [k.replace(CHAIN, ''), newId()])), kept = new Set();
  for (const [trigger, list] of Object.entries(example)) {
    const blocks = list.map(c => makeCard(c, chains, boss)), name = CHAIN.test(trigger) && trigger.replace(CHAIN, '');
    boss.scripts = boss.scripts.filter(s => name || s.trigger !== trigger);
    const script = name ? { id: chains.get(name), trigger: 'chain', name, blocks } : { id: `example-${trigger}`, trigger, blocks };
    boss.scripts.push(script);
    kept.add(script);
  }
  boss.scripts = boss.scripts.filter(s => kept.has(s));
  if (addon) { const b = findCard(boss, addon[0]), place = extras(partOf(b)); for (const n of [place.needs[addon[1]], addon[1]]) if (n && !cardsIn(place, b.values).includes(n)) apply(b.values, putCard(place, b.values, n)); }
  return boss;
}

function findCard(boss, card) {
  let block = null;
  eachBlock(boss, b => { const p = partOf(b); if (!block && (card === 'sound' ? b.sound : card === 'chain' ? b.run : p && (nameOf(p) === card || p.name === card))) block = b; });
  if (!block) throw new Error(`The example has no "${card}"`);
  return block;
}
// What a step is about: { block, target } or { trigger }. Settings of an add-on are about that add-on
function aboutStep(boss, { card, target, settings = [], spell }) {
  if (TRIGGER.test(card)) return { trigger: card.replace(TRIGGER, '') };
  const block = findCard(boss, card), part = partOf(block), has = (part, values) => part?.places.some(p => cardsIn(p, values).includes(target)), place = spell == null && extras(part);
  if (target && !has(part, block.values) && !block.items?.some(i => has(part.items, i.values))) throw new Error(`"${card}" has no target "${target}" in the example`);
  if (!target && place && settings.some(k => place.owns.includes(k))) {
    target = cardsIn(place, block.values).find(n => settings.every(k => settingsIn(place, n).includes(k)));
    if (!target) throw new Error(`"${card}" shows ${settings.map(k => `"${k}"`).join(', ')} in one step, but the example has no add-on with exactly those`);
  }
  return { block, target };
}
// "{rage_freeze}" is the name of that card, and "{rage_freeze/duration}" of its setting, so that a text always has the names of now
function readText(text) {
  return text.split(/\{([^}]+)\}/).map((t, n) => {
    if (n % 2 === 0) return t;
    const [card, setting] = t.split('/'), part = partOfCard(card), name = setting ? part?.settings.find(s => s.name === setting)?.label : parts.targets[card]?.title ?? part?.short ?? { sound: 'Play a sound', chain: 'Run a chain' }[card];
    if (!name) throw new Error(`There is no "${t}"`);
    return { name };
  });
}
// The card of the "targets" section that a step is about, with its boxes
function partOfStep(block, target) {
  const place = target && listOf(partOf(block)), part = place && partIn(place, block.values, target);
  return part && target[0] === '#' ? { part, all: partSettings(place, part, { name: partOf(block).name }).flat() } : null;
}
// The settings of a card, or of a spell in it
const settingsOf = (block, spell) => (spell != null ? partOf(block)?.items.settings : partOf(block)?.settings) ?? [];
// Goes through a tutorial without drawing it, and throws when something in it doesn't exist. For tools/check_tutorials.mjs
export function checkTutorial(t) {
  const boss = exampleBoss(t);
  for (const text of [t.result, ...t.steps.map(s => s.text)]) readText(text);
  for (const s of t.steps) {
    const { block, target } = aboutStep(boss, s), own = partOfStep(block, target);
    for (const name of s.settings ?? []) if (own ? !own.all.some(x => x.name === name) : !settingsOf(block, s.spell).some(x => x.name === name && !x.hidden)) throw new Error(`"${s.card}" shows no setting "${name}"`);
  }
  return boss;
}

// draw(boss) makes the tree, setting(boss, block, s) gives a setting the choices it has on that boss, and adder(boss) gives the button that puts the
// cards on the boss: its text and what it does, or the cards that the boss can't have more of.
export function openTutorial(t, title, { draw, setting, adder }) {
  const boss = exampleBoss(t), tree = draw(boss), d = $('dialog'), add = adder(boss);
  // The card for the target has the name that it has in the example, such as "The Spy"
  const words = (text, target) => readText(target ? text.split('{target}').join(`\u0000`) : text).flatMap(x => (x.name ? el('b', {}, x.name) : x.split('\u0000').flatMap((t, n) => (n ? [el('b', {}, target), t] : t))));
  const steps = t.steps.map((s, n) => {
    const { block, target, trigger } = aboutStep(boss, s), at = trigger != null ? tree.querySelector(`[data-trigger="${trigger}"] > .hat`) : tree.querySelector(`[data-id="${block.id}"]`).querySelector(target ? `.target[data-name="${target}"]` : '.head');
    const numbers = [...at.children].find(x => x.matches('.numbers')) ?? at.appendChild(el('span.numbers'));
    numbers.append(el('b.number', {}, n + 1));
    const own = block && partOfStep(block, target);
    const rows = own ? own.all.filter(x => s.settings?.includes(x.name)).map(x => partRow(() => own.part, x, () => {})) : block ? group(settingsOf(block, s.spell).filter(x => s.settings?.includes(x.name))).map(x => (s.spell != null ? settingRow(block.items[s.spell].values, x, () => {}, []) : settingRow(block.values, setting(boss, block, x), () => {}, []))) : [];
    return el('li', {}, el('b.number', {}, n + 1), el('div', {}, el('p', {}, words(s.text, target === 'target' && targetName(boss, block))), rows.length > 0 && el('div.shown', { inert: true }, rows)));
  });
  d.classList.add('wide', 'tutorial');
  d.addEventListener('close', () => d.classList.remove('wide', 'tutorial'), { once: true });
  fill(d, el('button.x', { title: 'Close', onclick: () => d.close() }, '×'), el('h2', {}, icon('spell-book'), title), el('p', {}, words(t.result)), tree, el('ol', {}, steps),
    el('div.two', {}, el('button', { onclick: () => d.close() }, 'Close'), add.run && el('button.main', { onclick: () => { d.close(); add.run(); } }, add.text)),
    add.full && el('p.hint', {}, `This example can't go on the boss, because it can't have more of "${add.full.join('" and "')}"`));
  d.showModal();
  // A wide example gets smaller, as long as it can be read. After that it scrolls
  const inner = tree.firstChild, room = tree.clientWidth - 36, wide = inner.scrollWidth;
  if (wide > room) inner.style.zoom = Math.max(0.7, room / (wide + 14));
}
