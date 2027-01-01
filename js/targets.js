// Target cards and aim cards: who an ability hits, and where. They go inside the card of an ability that accepts them.
// A boss doesn't save these cards. They are another look at the settings of the ability, such as "enemies" "true" or
// "where" "look", so every config that is opened shows its targets as cards too.
//
// A place is where such cards go:
// { key, kind, names: [the cards it accepts], one, none, label, more, old, sets }
// kind "who" has a setting that is true or false for each card, "amount" has a value for each card, such as a speed,
// "where" has one setting with the name of the card, and "map" has a setting with a value for each combination in "sets".
// "rules" has cards for when a spell can be used, which are the bits of one number.
// "addons" has cards for what else an ability can do, or when it may. Each is one setting, which has the value "off" without the card,
// and can have more settings that only matter with it. texts has a text that is different with the card: [setting, without, with].
// needs has the add-on that another one does nothing without.
// one means a single card, and none is what happens without a card. more has other settings that belong to a card.
// old has settings of earlier versions that mean the same as a card: [setting, value, card]. An engine that has only those
// gets them, and "distance" names the ones for the max distance there.

const FIRST = ['boss', 'target', 'enemies', 'allies'], ONE = ['aimed enemy', 'nearest enemy', 'random enemy'];
export const WHO = [...FIRST, ...ONE];
export const LOOK = 'look'; // where the boss looks. This one is a place on the map, and the others are players
const ANYONE = ['enemies', 'allies', ...ONE]; // these have a max distance

const DECIMAL = /^-?\d*\.?\d+$/;
const isOn = v => /^(true|1|yes|on)$/i.test(v ?? '');
const same = (a, b) => a === b || (DECIMAL.test(a ?? '') && DECIMAL.test(b ?? '') && +a === +b);
export const isOneEnemy = name => ONE.includes(name);

// Who a card is for, as FF2R reads it. Most fall back to their usual group when the config chooses nobody.
// The ones for several groups look at each group on its own
export function whoOf(settings, values) {
  const list = WHO.map(n => settings.find(s => s.name === n && s.type === 'boolean' && !s.old)).filter(Boolean), usual = list.filter(s => isOn(s.example));
  const any = list.some(s => isOn(values[s.name]));
  return list.filter(s => (usual.length < 2 && any ? isOn(values[s.name]) : values[s.name] ? isOn(values[s.name]) : usual.includes(s))).map(s => s.name);
}

// Which card the settings of earlier versions mean
const cardOf = (old, values, otherwise) => old?.find(([k, v]) => (v === 'true' ? isOn(values[k]) : v === 'false' ? values[k] != null && !isOn(values[k]) : same(values[k], v)))?.[2] ?? otherwise;

// The places of a part. looks is what data/block-looks.json has for it under "places"
export function placesOf(settings, looks = {}) {
  const shown = settings.filter(s => !s.hidden && !s.old), named = names => names.map(n => shown.find(s => s.name === n)).filter(Boolean), out = [];
  for (const [key, own] of Object.entries(looks)) {
    const setting = own?.sets && shown.find(s => s.name === key);
    if (setting) out.push({ key, kind: 'map', setting, names: [...new Set(Object.keys(own.sets).flatMap(k => k.split(', ')).filter(Boolean))], owns: [key], ...own });
  }
  // An engine without "where" has other settings for the same, which only know some of the cards
  const own = looks.where ?? {}, was = own.old?.map(([k]) => settings.find(s => s.name === k));
  if (settings.some(s => s.name === 'where') || !was?.every(s => s && !s.hidden && !s.old)) {
    const setting = shown.find(s => s.name === 'where');
    if (setting) out.push({ key: 'where', kind: 'where', setting, names: [LOOK, ...WHO], one: true, label: 'At', ...own, more: { '*': ['where distance'] }, owns: ['where', 'where distance'] });
  } else {
    const usual = cardOf(own.old, Object.fromEntries(was.map(s => [s.name, s.example])), LOOK), far = own.distance ?? [];
    out.push({ key: 'where', kind: 'where', setting: { example: usual }, one: true, label: 'At', ...own, names: [LOOK, ...WHO].filter(n => n === usual || own.old.some(o => o[2] === n)), more: { '*': far }, before: true, owns: [...new Set(was.map(s => s.name)), ...far] });
  }
  const section = settings.find(s => s.type === 'targets');
  const taken = out.flatMap(p => p.owns), groups = named(WHO).filter(s => !taken.includes(s.name));
  const yes = groups.filter(s => s.type === 'boolean'), distance = named(['distance']).map(s => s.name);
  if (groups.length > 1) {
    // Before the place, as on the card
    out.splice(out.at(-1)?.kind === 'where' ? -1 : out.length, 0, { key: 'who', kind: yes.length === groups.length ? 'who' : 'amount', settings: groups, names: groups.map(s => s.name), more: { '*': distance }, ...looks.who });
  }
  // The engine's list says for which of them the section is, when an ability has both
  const chosen = section && ((/place/.test(section.description) && out.find(p => p.key === 'where')) || out.find(p => p.key === 'who'));
  if (chosen) Object.assign(chosen, { list: true, single: !!chosen.single || (chosen.key === 'who' && !!chosen.one) });
  // Not the settings that this card doesn't have, or that an older engine doesn't know
  const extra = Object.entries(looks.addons ?? {}).filter(([, [k]]) => shown.some(s => s.name === k)).map(([name, [key, off, on, ...more]]) => [name, { key, off, on, more: more.filter(k => shown.some(s => s.name === k)), setting: shown.find(s => s.name === key) }]);
  if (extra.length) out.push({ key: 'addons', kind: 'addons', addons: Object.fromEntries(extra), settings: shown, names: extra.map(([n]) => n), none: 'Nothing else', filled: looks.filled, needs: looks.needs ?? {}, texts: looks.texts ?? {}, more: {}, owns: extra.flatMap(([, a]) => [a.key, ...a.more]) });
  for (const p of out) p.owns ??= [...p.names, ...Object.values(p.more).flat()];
  if (chosen) chosen.owns = [...chosen.owns, 'targets'];
  return out;
}

// The places of a spell in a list. rules has the number of each card, below 0 for a card that is there while its bit is off
export function rulesOf(settings, rules = {}) {
  const setting = settings.find(s => s.name === 'flags'), names = Object.keys(rules).filter(n => setting?.options?.some(o => +o.value === Math.abs(rules[n])));
  return names.length ? [{ key: 'flags', kind: 'rules', setting, names, rules, owns: ['flags'] }] : [];
}
// FF2R reads the number at the start, so "0x0003" is 0
const bitsIn = v => parseInt(v, 10) || 0;

// A config without the line gets what FF2R uses then
const hasAddon = ({ key, off, setting }, values) => { const v = values[key] ?? setting.unset ?? setting.example ?? ''; return setting.type === 'boolean' ? isOn(v) !== isOn(off) : Array.isArray(v) || !same(String(v), off); };
// Blank has to be written when FF2R has something else for a line that isn't there
const without = ({ off, setting }) => (off === '' && !setting.example ? null : off);
// The values of a new card with only these add-ons
export const onlyAddons = (place, names = []) => Object.assign({}, ...place.names.map(n => { const a = place.addons[n]; return { [a.key]: names.includes(n) ? a.on ?? a.setting.start ?? a.setting.example : without(a) }; }));
// The cards that people can add. The others are for what only old bosses use
export const offered = place => (place.kind === 'addons' ? place.names.filter(n => !place.addons[n].setting.rare) : place.names);

// The names of the cards that are in a place
export function cardsIn(place, values) {
  const own = nodesOf(place, values);
  if (own.length) return own.map((_, n) => `#${n + 1}`);
  if (place.kind === 'who') return whoOf(place.settings, values);
  if (place.kind === 'amount') return place.names.filter(n => values[n] != null && values[n] !== '');
  if (place.kind === 'map') {
    const v = values[place.key] ?? place.setting.example;
    return (Object.entries(place.sets).find(([, x]) => same(x, v))?.[0] ?? '').split(', ').filter(Boolean);
  }
  if (place.kind === 'addons') return place.names.filter(n => hasAddon(place.addons[n], values));
  if (place.kind === 'rules') return place.names.filter(n => (place.rules[n] > 0) === !!(bitsIn(values.flags) & Math.abs(place.rules[n])));
  const now = values.where || cardOf(place.old, values, place.setting.example);
  return now ? [now] : [];
}

// The settings of a card, besides whom or where it is for
export function settingsIn(place, name) {
  if (isPart(name)) return [];
  if (place.kind === 'addons') return [place.addons[name].key, ...place.addons[name].more];
  const own = place.more?.[name] ?? (ANYONE.includes(name) ? place.more?.['*'] : null) ?? [];
  return place.kind === 'amount' ? [name, ...own] : own;
}

// What changes in the values of the ability when a place gets these cards. null takes a value away.
// The answer is null when the place can't have exactly these
function become(place, values, names) {
  if (place.kind === 'who') return Object.fromEntries(place.settings.filter(s => names.includes(s.name) || values[s.name] != null || isOn(s.example)).map(s => [s.name, String(names.includes(s.name))]));
  if (place.kind === 'amount') return Object.fromEntries(place.settings.map(s => [s.name, !names.includes(s.name) ? null : values[s.name] || s.start || s.example || place.settings.find(x => x.name !== 'boss' && x.example)?.example || '1']));
  if (place.kind === 'where') {
    const empty = Object.fromEntries((place.old ?? []).map(([k]) => [k, null]));
    if (!place.before) return { where: names[0] ?? null, ...empty };
    const [k, v] = place.old.find(([, , card]) => card === names[0]) ?? [];
    return { ...empty, ...(k && { [k]: v }) };
  }
  if (place.kind === 'addons') {
    const now = cardsIn(place, values), out = {}, keep = new Set(names.flatMap(n => settingsIn(place, n)));
    for (const n of place.names) {
      const a = place.addons[n], usual = k => { const s = place.settings.find(x => x.name === k); return s.start ?? (s.example || undefined); };
      if (now.includes(n) && !names.includes(n)) { out[a.key] = without(a); for (const k of a.more) if (!keep.has(k)) out[k] = null; }
      if (!now.includes(n) && names.includes(n)) { out[a.key] = a.on ?? usual(a.key) ?? ''; for (const k of a.more) if (values[k] == null && usual(k) != null) out[k] = usual(k); }
    }
    // A text that names the button of an add-on, as long as nobody has changed it
    for (const [n, [key, less, full]] of Object.entries(place.texts)) {
      if (now.includes(n) !== names.includes(n) && (values[key] ?? full) === (now.includes(n) ? full : less)) out[key] = now.includes(n) ? less : full;
    }
    return out;
  }
  // Bits without a card stay as they are
  if (place.kind === 'rules') return { flags: String(place.names.reduce((v, n) => ((place.rules[n] > 0) === names.includes(n) ? v | Math.abs(place.rules[n]) : v & ~Math.abs(place.rules[n])), bitsIn(values.flags))) };
  const set = place.sets[place.names.filter(n => names.includes(n)).join(', ')];
  return set == null ? null : { [place.key]: set };
}

// Puts a card in a place, or takes it out. The answer has the new values, and is null when that can't be done
export function putCard(place, values, name) {
  if (!place.names.includes(name)) return null;
  const now = cardsIn(place, values).filter(n => n !== name);
  // Aiming at allies alone isn't possible everywhere, so the smallest combination that has the card does
  return become(place, values, place.one ? [name] : [...now, name]) ?? (place.kind === 'map' ? { [place.key]: Object.entries(place.sets).find(([k]) => k.split(', ').includes(name))[1] } : null);
}
// Puts another card where one was, with the same amount
export function swapCard(place, values, name, other) {
  const now = cardsIn(place, values);
  if (!place.names.includes(other) || now.includes(other)) return null;
  const edits = become(place, place.kind === 'amount' ? { ...values, [other]: values[name] } : values, now.map(n => (n === name ? other : n)));
  return edits && place.kind === 'where' && !place.before && place.setting.example === other ? { ...edits, where: other } : edits;
}
export function takeCard(place, values, name) {
  // An ability always happens somewhere. Without a card that is the usual place
  if (place.kind === 'where' && (!cardsIn(place, values).includes(name) || name === place.setting.example)) return null;
  return become(place, values, cardsIn(place, values).filter(n => n !== name));
}

export function apply(values, edits) { for (const [k, v] of Object.entries(edits)) if (v == null) delete values[k]; else values[k] = v; }

// ---------- The "targets" section ----------
//
// Newer versions of the engine can also choose around another spot, a number of players, in an order and so on, see docs/targets.md
// of the engine. Such a place has "list". The section has a numbered part for each card, and the settings above don't count with it.
// Cards that the settings above can say too are still written that way, so bosses only get the section when they need it.
// The name of a card in the section is "#" and its number, and a part is an object with its settings.

const PART = /^#\d+$/;
export const isPart = name => PART.test(name ?? '');
const PLACES = ['spot', 'random spot']; // no players, so only for what happens somewhere
export const wordsOf = text => String(text ?? '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
export const num = v => parseFloat(v) || 0;
export const listOf = part => part?.places.find(p => p.list);

// The engine stops at the first number that isn't there
function nodesOf(place, values) {
  const out = [];
  if (!place?.list || !Array.isArray(values?.targets)) return out;
  for (let node; (node = values.targets.find(x => x.c && x.k === String(out.length + 1)));) out.push(node);
  return out;
}
export const hasSection = (place, values) => nodesOf(place, values).length > 0;

// A card of the settings above as a part of the section that does the same
function partOfCard(place, values, name) {
  const part = { who: 'enemies' }, more = place.more?.['*'] ?? [], any = ANYONE.includes(name);
  const limit = !any ? '' : place.kind !== 'where' ? (more.includes('distance') ? values.distance : '') : values['where distance'] || (values.where ? '' : place.old && values.distance);
  if (place.kind === 'amount') part.amount = values[name];
  if (name === LOOK) Object.assign(part, { who: 'spot', around: 'look' });
  else if (['boss', 'target', 'allies'].includes(name)) part.who = name;
  else if (name === 'aimed enemy') Object.assign(part, { around: name, 'around distance': limit, ...(!place.single && { count: '1' }) });
  else if (name === 'nearest enemy' && !place.single) part.count = '1';
  else if (name === 'random enemy') Object.assign(part, { order: 'random', ...(!place.single && { count: '1' }) });
  // These take one of the group at random
  if (place.single && ['enemies', 'allies'].includes(name)) part.order = 'random';
  if (any && name !== 'aimed enemy') {
    part.distance = place.endless && num(limit) === 0 ? '' : limit;
    if (more.includes('angle') && num(values.angle) > 0) Object.assign(part, { angle: values.angle, visible: 'true' });
  }
  if (name === 'enemies' && !place.single && values.share && num(values.share) < 1) Object.assign(part, { count: `${+(num(values.share) * 100).toFixed(2)}%`, order: 'random' });
  return tidy(part);
}
// Without the settings that do nothing
const tidy = part => Object.fromEntries(Object.entries(part).filter(([, v]) => v != null && v !== ''));
// Two parts that do the same give the same text
function meaning(place, part) {
  const p = { ...tidy(part) }, zero = ['min distance', 'height', 'angle', 'width', 'skip', 'forward', 'right', 'up'];
  p.who = wordsOf(p.who ?? 'enemies').sort().join();
  for (const k of ['around', 'order']) if (p[k]) p[k] = p[k].toLowerCase();
  for (const k of zero) if (num(p[k]) === 0 || (num(p[k]) < 0 && zero.indexOf(k) < 5)) delete p[k];
  if (place.single || num(p.count) <= 0) delete p.count;
  for (const k of ['visible', 'keep']) if (!isOn(p[k])) delete p[k];
  if ((p.around ?? 'boss') === 'boss') { delete p.around; delete p['around distance']; }
  if (p.order === 'closest' || !(p.count || p.skip || place.single)) delete p.order;
  return JSON.stringify(Object.entries(p).map(([k, v]) => [k, DECIMAL.test(v) ? +v : v]).sort(([a], [b]) => (a < b ? -1 : 1)));
}
export const sameCard = (place, a, b) => meaning(place, a) === meaning(place, b);

// Every card of a place as a part: [{ name, part, node }]
export function partsIn(place, values) {
  const nodes = nodesOf(place, values);
  if (nodes.length) return nodes.map((node, n) => ({ name: `#${n + 1}`, node, part: Object.fromEntries(node.c.filter(x => !x.c && x.k != null).map(x => [x.k, x.v])) }));
  return cardsIn(place, values).map(name => ({ name, part: partOfCard(place, values, name) }));
}
export const partIn = (place, values, name) => partsIn(place, values).find(p => p.name === name)?.part;
// The name of the card that does this, after a change
export const nameOfPart = (place, values, part) => partsIn(place, values).findLast(p => sameCard(place, p.part, part))?.name;

// The settings above for these parts, or null when they can't say the same
function asCards(place, values, parts) {
  if (!parts.length) return { ...become(place, values, []), ...(place.kind === 'where' && { where: null, 'where distance': null }) };
  if (place.one && parts.length > 1) return null;
  const more = place.more?.['*'] ?? [], far = place.kind === 'where' ? 'where distance' : 'distance', names = [], now = cardsIn(place, values);
  const next = { ...values }, shared = {};
  for (const { part } of parts) {
    if (place.kind === 'amount' && !part.amount) return null;
    const limit = part['around distance'] ?? part.distance ?? '', angle = part.angle ?? '';
    const name = [...now, ...place.names].find(n => {
      const own = { where: n, [n]: part.amount, [far]: limit, angle, share: values.share };
      return !isPart(n) && !names.includes(n) && sameCard(place, partOfCard(place, own, n), part);
    });
    if (!name) return null;
    if (ANYONE.includes(name)) {
      if ((limit !== '' && !more.includes(far)) || (shared.set && (!same(shared.limit, limit) || (name !== 'aimed enemy' && shared.angle != null && !same(shared.angle, angle))))) return null;
      Object.assign(shared, { set: true, limit, ...(name !== 'aimed enemy' && { angle }) });
    }
    names.push(name);
    if (place.kind === 'amount') next[name] = part.amount ?? '';
  }
  const edits = become(place, next, names);
  if (shared.set && more.includes(far)) edits[far] = shared.limit === '' ? null : shared.limit;
  if (shared.angle != null && more.includes('angle')) edits.angle = shared.angle === '' ? null : shared.angle;
  return edits;
}
// What changes in the values when a place gets these parts
function write(place, values, parts) {
  const edits = asCards(place, values, parts);
  if (edits) return { ...edits, targets: null };
  const toNode = ({ part, node }, n) => {
    const left = { ...tidy(part) }, c = (node?.c ?? []).filter(x => x.c || x.k == null || left[x.k] != null).map(x => { if (x.c || x.k == null) return x; const v = left[x.k]; delete left[x.k]; return { ...x, v }; });
    return { ...node, k: String(n + 1), c: [...c, ...Object.entries(left).map(([k, v]) => ({ k, v }))] };
  };
  const gone = [...place.owns, ...(place.old ?? []).map(([k]) => k), ...(place.names.includes('enemies') && values.share != null ? ['share'] : [])];
  return { ...Object.fromEntries(gone.map(k => [k, null])), targets: parts.map(toNode) };
}

// If a card can go in a place. part is there for cards of the section
export const accepts = (place, name, part) => (part ? !!place.list && wordsOf(part.who ?? 'enemies').every(w => (PLACES.includes(w) ? place.kind === 'where' : ['enemies', 'other bosses', 'minions'].includes(w) || place.names.includes(w))) : place.names.includes(name));
const usualAmount = (place, name) => { const s = place.settings.find(x => x.name === name), other = place.settings.find(x => x.name === 'enemies' && x.example) ?? place.settings.find(x => x.example); return s?.start || s?.example || other?.example || '1'; };
const amountFor = (place, part) => (place.kind === 'amount' && !part.amount ? { ...part, amount: usualAmount(place, place.names.find(n => n === part.who) ?? 'enemies') } : part);
// Adds a card, or puts it where the only one was. add is for a place that has room for more
export function putPart(place, values, name, part, add = false) {
  const now = partsIn(place, values), own = amountFor(place, part ?? partOfCard(place, { ...values, where: 'x', share: '' }, name));
  const { amount, ...bare } = own, hit = now.find(p => sameCard(place, { ...p.part, amount: '' }, bare));
  if (hit) return { edits: {}, part: hit.part };
  const over = place.single || (place.kind === 'where' && now.length < 2 && !add);
  return { edits: write(place, values, over ? [{ part: own }] : [...now, { part: own }]), part: own };
}
// Gives a card other settings, or puts another card in its place
export const changePart = (place, values, name, part) => write(place, values, partsIn(place, values).map(p => (p.name === name ? { ...p, part } : p)));
export function swapPart(place, values, name, other, part) {
  const was = partIn(place, values, name), now = { ...(part ?? partOfCard(place, place.kind === 'where' ? { where: 'x', 'where distance': was.distance ?? was['around distance'] } : { distance: was.distance ?? was['around distance'] }, other)), ...(place.kind === 'amount' && { amount: was.amount }) };
  return { edits: write(place, values, partsIn(place, values).map(p => (p.name === name ? { part: now } : p))), part: now };
}
export const dropPart = (place, values, name) => write(place, values, partsIn(place, values).filter(p => p.name !== name));
// FF2 uses the first part that a player fits in, so this is for amounts that belong to fewer players
export const firstPart = (place, values, name) => { const all = partsIn(place, values); return write(place, values, [...all.filter(p => p.name === name), ...all.filter(p => p.name !== name)]); };

// If a place is only about the player that another card picks
export const onlyTarget = (place, values) => { const all = partsIn(place, values).map(p => p.part); return all.length > 0 && all.every(p => p.who === 'target' || (p.around === 'target' && !['boss', 'target'].includes(p.who))); };

// Why a part finds nobody, or has nothing to give
export function faultOf(place, part) {
  const who = wordsOf(part.who ?? 'enemies'), wrong = who.find(w => !WHO_WORDS.includes(w));
  if (wrong) return `has "${wrong}" as its target, which FF2 doesn't know`;
  if (place.kind !== 'where' && who.every(w => PLACES.includes(w))) return 'is for players, but its target is only a spot';
  if (place.kind === 'amount' && !part.amount) return 'has a target that gets nothing';
  if (part.distance && num(part['min distance']) > num(part.distance)) return 'has a target with a min distance above the max distance, so it finds nobody';
  return '';
}
// If the spot is always there. A player can be missing, such as the one under the crosshair
const fixed = part => ['', 'boss', 'look'].includes(part.around?.toLowerCase() ?? '');
// A card for everyone, and one that picks some of the same players: the second adds nobody. Returns the names of both
export function coveredBy(place, values) {
  const all = partsIn(place, values).map(p => ({ ...p, who: wordsOf(p.part.who ?? 'enemies') })), amounts = place.kind === 'amount';
  if (place.single || (amounts && !hasSection(place, values))) return null;
  const everyone = part => fixed(part) && ['distance', 'min distance', 'height', 'angle', 'width', 'count', 'skip'].every(k => !num(part[k])) && !isOn(part.visible);
  for (const [n, a] of all.entries()) {
    const less = everyone(a.part) && all.find((b, i) => b !== a && (!amounts || i > n) && b.who.every(w => a.who.includes(w) && !PLACES.includes(w)));
    if (less) return { all: a.name, less: less.name };
  }
  return null;
}
const WHO_WORDS = ['enemies', 'allies', 'boss', 'target', 'other bosses', 'minions', ...PLACES];

// ---------- Parts in words ----------

const SPOTS = { boss: 'the boss', look: 'where the boss looks', target: 'the player from the trigger', enemies: 'an enemy', allies: 'an ally', 'aimed enemy': 'the enemy under the crosshair', 'nearest enemy': 'the nearest enemy', 'random enemy': 'a random enemy' };
const NOUNS = { enemies: ['enemy', 'enemies'], allies: ['ally', 'allies'], boss: ['the boss', 'the boss'], 'other bosses': ['other boss', 'other bosses'], minions: ['minion', 'minions'] };
const list = (words, and) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ${and} ${words.at(-1)}`);
const plain = v => String(v).replace(/^(-?\d+)\.0+$/, '$1');
export const isAimed = part => wordsOf(part.who ?? 'enemies').join() === 'enemies' && part.around === 'aimed enemy' && num(part.count) === 1 && !['distance', 'min distance', 'order', 'skip', 'forward', 'right', 'up'].some(k => part[k]);

// "The closest enemy within 400 units of where the boss looks". target is who the trigger is about
export function say(part, { single = false, target = '' } = {}) {
  const lower = t => t[0].toLowerCase() + t.slice(1), trigger = target ? lower(target) : SPOTS.target, on = k => num(part[k]) > 0, up = t => t[0].toUpperCase() + t.slice(1);
  const who = wordsOf(part.who ?? 'enemies'), moves = [['forward', 'in front of', 'behind'], ['right', 'to the right of', 'to the left of'], ['up', 'above', 'below']].filter(([k]) => num(part[k])).map(([k, more, less]) => `${plain(Math.abs(num(part[k])))} units ${num(part[k]) > 0 ? more : less}`);
  const around = part.around?.toLowerCase() || 'boss', middle = around === 'target' ? trigger : SPOTS[around] ?? around, at = moves.length ? `the spot ${list(moves, 'and')} ${middle}` : middle;
  const reach = around !== 'boss' && part['around distance'] ? `, up to ${plain(part['around distance'])} units away` : '', far = plain(part.distance ?? ''), least = on('min distance') && plain(part['min distance']);
  if (who.join() === 'spot') return up(at + reach);
  const one = single || num(part.count) === 1, some = num(part.count) > 0, order = part.order?.toLowerCase() || 'closest';
  if (who.join() === 'random spot') return `${num(part.count) > 1 ? `${plain(part.count)} random spots` : 'A random spot'}${part.distance ? ` within ${far} units of` : ' at'} ${at}${reach}`;
  // What is in front of the boss says so once
  const ahead = around === 'boss' && !moves.length && far && !least && on('angle') !== on('width');
  // Nobody is chosen when the spot is somebody who isn't there, so the text says it also without a distance
  const depends = !fixed(part) && !(who.join() === 'target' && around === 'target');
  const limits = [
    ahead ? (on('angle') ? ` up to ${far} units in front of the boss` : ` in a line of ${far} units in front of the boss`) : least && far ? ` between ${least} and ${far} units from ${at}` : far ? ` within ${far} units of ${at}` : least ? ` at least ${least} units from ${at}` : depends ? ` around ${at}${reach ? '' : ', at any distance'}` : '', reach,
    !ahead && on('angle') ? ', in front of the boss' : '', !ahead && on('width') ? ', in a line in front of the boss' : '', on('height') ? `, at most ${plain(part.height)} units higher or lower` : '', isOn(part.visible) ? ', in view of the boss' : '', on('skip') ? `, after skipping ${plain(part.skip)}` : '',
  ];
  if (isAimed(part)) return `${up(SPOTS['aimed enemy'])}${part['around distance'] ? `, within ${plain(part['around distance'])} units` : ''}${limits.slice(2).join('')}`;
  const alone = who.length === 1 && { boss: 'the boss', target: trigger }[who[0]];
  if (alone) return up(alone) + (limits[0] ? `, if${limits[0]}` : '') + limits.slice(2).join('');
  const nouns = who.map(w => (w === 'target' ? trigger : NOUNS[w]?.[one ? 0 : 1] ?? w)), group = list(nouns, one ? 'or' : 'and');
  let text = `all ${group}`;
  if (one || some) {
    const amount = one ? '' : /%/.test(part.count) ? plain(part.count) : `${plain(Math.floor(num(part.count)))} `, half = /%/.test(part.count ?? '') && !one ? `${amount} of the ` : amount;
    const near = !part.distance && !least && around !== 'boss' || moves.length && !part.distance ? { closest: `closest to ${at}`, farthest: `farthest from ${at}` }[order] : '';
    text = near ? `the ${half}${group} ${near}` : {
      random: one ? `a random ${group}` : half === amount ? `${amount}random ${group}` : `${half}${group}, at random`, closest: `the closest ${half}${group}`, farthest: `the farthest ${half}${group}`,
      crosshair: `the ${half}${group} closest to the crosshair`, 'lowest health': `the ${half}${group} with the least health`, 'highest health': `the ${half}${group} with the most health`, 'most damage': `the ${half}${group} who did the most damage`,
    }[order] ?? `the ${half}${group}`;
    if (near) return up(text + limits.slice(1).join(''));
  }
  return up(text + limits.join(''));
}
