// Turns the engine's list of parts (data/parts.json) into blocks for the editor.
// parts.json is made by the engine repository. Do not edit it here.

import { iconOf } from './dom.js';
import { fetchFile } from './get.js';
import { group, prepareSetting, setConditions, shortTitle, unused } from './settings.js';
import { accepts, cardsIn, isOneEnemy, placesOf, rulesOf } from './targets.js';

export const parts = { list: [], categories: {}, targets: {}, from: {} };
let looks, details = {};

// FF2R ignores an ability that no plugin knows. This one says in the config that nothing is what should happen
const NOTHING = { name: 'rage_nothing', plugin: 'ff2r_trigger_abilities', kind: 'action', description: 'Nothing happens', settings: [] };

export async function loadParts() {
  const json = url => fetchFile(url).then(r => (r.ok ? r.json() : Promise.reject(new Error(url))));
  const [look, about, conditions, releases] = await Promise.all(['block-looks', 'setting-looks', 'conditions', 'releases'].map(n => json(`data/${n}.json`)));
  // The list of the FF2 release that is out now. The engine's main can have abilities that no server has yet
  setParts(await json('data/parts.json'), look, about, conditions, releases);
}

export function setParts(data, look, about = {}, conditions = {}, releases = {}) {
  parts.releases = releases;
  looks = look;
  details = about.settings ?? {};
  setConditions(conditions);
  // The choices of another setting, such as the projectiles
  for (const all of Object.values(details)) for (const s of Object.values(all)) if (typeof s.o === 'string') { const [name, from] = s.o.split('/'); s.o = details[name][from].o; }
  parts.categories = { ...looks.categories, other: 'Other' };
  const cards = (list, category) => Object.entries(list).map(([name, [title, icon, about]]) => [name, { name, title, icon, about: about ?? '', popup: about || looks.popup?.[`target:${name}`], category }]);
  parts.from = looks.from ?? {};
  parts.targets = Object.fromEntries([...cards(looks.targets, 'aim'), ...cards(looks.ready ?? {}, 'aim').map(([name, card]) => [name, { ...card, part: looks.ready[name][3] }]), ...cards(looks.addons ?? {}, 'addon'), ...cards(looks.rules, 'mana')]);
  parts.list = [...data.parts, NOTHING].map(prepare);
  // Not the cards that nothing accepts in this version of the engine
  const known = new Set(parts.list.flatMap(p => [...p.places, ...(p.items?.places ?? [])].flatMap(x => x.names)));
  const places = parts.list.flatMap(p => p.places), fits = ({ name, part }) => (part ? places.some(p => accepts(p, name, part)) : known.has(name));
  for (const name of Object.keys(parts.targets)) if (!fits(parts.targets[name])) delete parts.targets[name];
  Object.assign(iconOf, looks.icons);
}

// Settings that hold ability slots are connections to other blocks. This finds them:
// { key, low, high } names the settings. "low" and "high" are one connection, and "hit_low" and "hit_high" another.
// type "range" runs every slot from low to high, "one" is a single slot, "row" has one slot for each option,
// side by side, and "list" is a text such as "10 ; 11 ; 12".
// special comes from "links" in block-looks.json, for parts where the names alone don't tell.
export function linksOf(settings, special = {}) {
  const has = name => settings.some(s => s.name === name), out = [];
  for (const s of settings) {
    const own = special[s.name], prefix = /(^|[ _])low$/.test(s.name) && s.name.slice(0, -3);
    if (own) out.push({ key: s.name === 'low' ? '' : s.name, low: s.name, ...own });
    else if (prefix !== false && (s.type === 'slot to activate' || /slot/i.test(s.description ?? ''))) {
      const high = has(prefix + 'high') ? prefix + 'high' : undefined;
      // An example of -1 means that it is not used, and not the slot for losing a life
      out.push({ key: prefix, low: s.name, high, type: high ? 'range' : 'one', off: s.example === '-1' });
    }
  }
  return out;
}
export const linked = links => new Set(links.flatMap(l => [l.low, l.high]).filter(Boolean));

function prepare(p) {
  const [category, title, icon] = looks.parts[p.name] ?? [looks.plugins[p.plugin] ?? 'other', p.name.replace(/^(rage|special)_/, '').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())];
  // The engine's list has no example for these, and without one it can't tell what kind of value they are
  p.settings.filter(s => isOneEnemy(s.name) && s.type === 'text').forEach(s => { s.type = p.settings.find(x => ['enemies', 'target'].includes(x.name))?.type ?? s.type; });
  const links = linksOf(p.settings, p.pick ? { low: { type: 'row', high: 'high' } } : looks.links[p.name]);
  const part = { ...p, id: `${p.plugin}/${p.name}`, category, title, icon: icon ?? category, links, twin: looks.hidden.includes(`${p.plugin}/${p.name}`) };
  part.hidden = part.twin || looks.retired.includes(p.name); // not in the list of cards
  part.short = looks.short[p.name] ?? shortTitle(title);
  part.sort = looks.sort?.[p.name];
  part.moreSounds = looks.sounds?.[p.name]; // sections that the engine's list doesn't name
  part.word = looks.rows?.[p.name]; // what an option is called
  // What a description calls "cooldown" is called what its own box says
  const named = (list, own) => name => { const s = list.find(x => x.name === name), other = looks.parts[name]; return s ? `"${prepareSetting(s, own?.[name], () => undefined).label}"` : other && `"${looks.short[name] ?? shortTitle(other[1])}"`; };
  const all = (list, own) => list.map(s => prepareSetting(s, own?.[s.name], named(list, own)));
  part.settings = all(p.settings, { ...details['*'], ...details[p.name] }); // * is for every ability
  // Slots are how it works in the config, and nothing to know here
  const about = looks.about_card ?? {};
  const says = p.description.split(/\. (?=[A-Z])/).filter(t => !/slot|Use other names|Overridden/i.test(t));
  // One short sentence only says what the title says already
  part.about = (about[p.name] ?? (says.length > 1 || category === 'when' || says[0]?.split(' ').length > 6 ? says.join('. ') : '')).replace(/"([\w ]+)"/g, (all, n) => named(p.settings, details[p.name])(n) ?? all);
  // The pop-up of a card always says something
  part.popup = looks.popup?.[p.name] ?? (part.about || says.join('. '));
  // A section holding numbered sections with connections of their own is a list, such as spells
  for (const s of p.settings) {
    const item = s.type === 'section' && s.settings?.find(x => x.name === '0' && x.type === 'section');
    const inner = item && linksOf(item.settings ?? []);
    if (!inner?.length) continue;
    const settings = all(item.settings, details[p.name]);
    part.items = { key: s.name, settings, links: inner, places: rulesOf(settings, Object.fromEntries(Object.entries(looks.rules).map(([name, [, , , bit]]) => [name, bit]))) };
  }
  // A trigger can go inside another one, unless it needs the whole round or has a row of slots
  part.nests = p.kind === 'passive' && category === 'when' && !looks.alone.includes(p.name) && !part.items && links.every(l => ['range', 'one'].includes(l.type));
  const spots = { ...looks.places[p.name], addons: looks.extras?.[p.name], needs: looks.needs?.[p.name], filled: looks.filled?.[p.name], texts: looks.texts?.[p.name] };
  part.places = placesOf(part.settings, spots);
  part.main = looks.main?.[p.name];
  // One ability can be several cards. "is" has the settings that make it that card, with ! for any other value
  const split = looks.variants[p.name];
  // What makes one of these cards isn't an add-on of it
  const makes = new Set(Object.values(split ?? {}).flatMap(v => Object.keys(v.is))), rest = spots.addons && Object.fromEntries(Object.entries(spots.addons).filter(([, [k]]) => !makes.has(k)));
  if (split) part.variants = Object.entries(split).map(([value, { title: t, icon: sign, hide = [], is, start = {} }]) => {
    const settings = part.settings.map(s => ({ ...s, start: start[s.name] ?? (is[s.name]?.[0] === '!' ? undefined : is[s.name]) ?? s.start, hidden: s.hidden || hide.includes(s.name) || (s.name in is && is[s.name][0] !== '!') }));
    return { ...part, main: looks.main?.[`${p.name}:${value}`] ?? part.main, about: about[`${p.name}:${value}`] ?? part.about, popup: looks.popup?.[`${p.name}:${value}`] ?? (about[`${p.name}:${value}`] || part.popup), title: t, short: looks.short[`${p.name}:${value}`] ?? shortTitle(t), icon: sign, value, is, settings, unlinked: links.filter(l => hide.includes(l.low)).map(l => l.key), places: placesOf(settings, { ...spots, addons: rest }) };
  });
  // The same ability with other values to start with. With "is", a block with those values has that name too
  const presets = looks.presets?.[p.name] ?? [];
  part.presets = presets.map(({ title: t, short, icon: sign, start = {}, is, popup, category: c = category, hide = [], split: only }) => {
    const settings = part.settings.map(s => ({ ...s, start: start[s.name] ?? s.start, hidden: s.hidden || hide.includes(s.name) || (only && s.name in is) }));
    return { ...part, title: t, short: short ?? shortTitle(t), icon: sign ?? part.icon, popup, about: popup, category: c, is, preset: true, settings, main: only ? undefined : part.main, places: placesOf(settings, spots) };
  });
  // The first card has no box for what makes the other ones
  const apart = new Set(presets.filter(x => x.split).flatMap(x => [...Object.keys(x.is), ...(x.own ?? [])]));
  if (apart.size) { part.settings = part.settings.map(s => (apart.has(s.name) ? { ...s, hidden: true } : s)); part.places = placesOf(part.settings, spots); }
  return part;
}

// The settings of a card that have a box: not its connections, its target cards, and what does nothing with these values
export function shownSettings(part, values, hidden = new Set()) {
  const skip = new Set([...linked(part.links), part.items?.key, ...part.places.flatMap(p => p.owns), ...hidden]), targets = part.places.flatMap(p => cardsIn(p, values));
  return group(part.settings.filter(s => !skip.has(s.name) && !s.hidden && !unused(s, values, targets)));
}
// The settings that are on the card, and the ones that are folded in below it. "main" in block-looks.json has the first ones, in
// their order. Without it, only a short list fits, and nothing is folded in
export const MOST_SHOWN = 7;
export function splitSettings(part, all) {
  const first = part?.main ?? [], of = s => { const n = first.indexOf(s.name); return n < 0 ? first.length : n; };
  const top = all.filter(s => first.includes(s.name) || part?.title.includes(`{${s.name}}`)).sort((a, b) => of(a) - of(b)), rest = all.filter(s => !top.includes(s));
  const room = part?.main ? 0 : rest.length > MOST_SHOWN ? Math.max(0, 5 - top.length) : rest.length, extra = rest.slice(room);
  return extra.length < 2 ? [[...top, ...rest], []] : [[...top, ...rest.slice(0, room)], extra];
}

// The card of a block. A boss can use an ability in a way that none of its cards do. Then the block has all settings of the ability
const number = v => (/^-?\d*\.?\d+$/.test(v) ? String(+v) : v);
export function partOf(b) {
  const part = partById(b.part);
  const usual = name => { const s = part.settings.find(x => x.name === name); return s?.unset ?? s?.start ?? s?.example ?? ''; };
  const has = (name, want) => { const now = number(b.values?.[name] ?? usual(name)); return want[0] === '!' ? now !== want.slice(1) : want === '<0' ? +now < 0 : now === want; };
  const fits = v => v.is && Object.entries(v.is).every(([name, want]) => has(name, want));
  return part?.variants?.find(fits) ?? part?.presets?.find(fits) ?? part;
}

export const mouthLabel = (part, key) => looks.mouths[`${part.name}:${key}`] ?? looks.mouths[key] ?? (key.replace(/_/g, ' ').trim() || 'then');

// Abilities that were in these plugins are now in plugins named after what they do
export const OLD = /^ff2r_(basic|extra|spell|special|epic|gray|danmaku)_abilities$/;

// Abilities can carry a suffix, such as rage_stun_2, so the longest name that fits wins
export function findPart(name, plugin) {
  name = name.toLowerCase();
  const fits = parts.list
    .filter(p => name.startsWith(p.name.toLowerCase()))
    .sort((a, b) => b.name.length - a.name.length);
  return fits.find(p => !plugin || p.plugin === plugin) ?? (OLD.test(plugin) ? fits.find(p => !p.twin) : undefined);
}
export function partById(id) {
  const [plugin, name] = (id ?? '').split('/');
  return parts.list.find(p => p.id === id) ?? (OLD.test(plugin) ? parts.list.find(p => p.name === name) : undefined);
}
