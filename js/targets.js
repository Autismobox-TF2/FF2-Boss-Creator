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
  const taken = out.flatMap(p => p.owns), groups = named(WHO).filter(s => !taken.includes(s.name));
  const yes = groups.filter(s => s.type === 'boolean'), distance = named(['distance']).map(s => s.name);
  if (groups.length > 1) {
    // Before the place, as on the card
    out.splice(out.at(-1)?.kind === 'where' ? -1 : out.length, 0, { key: 'who', kind: yes.length === groups.length ? 'who' : 'amount', settings: groups, names: groups.map(s => s.name), more: { '*': distance }, ...looks.who });
  }
  // Not the settings that this card doesn't have, or that an older engine doesn't know
  const extra = Object.entries(looks.addons ?? {}).filter(([, [k]]) => shown.some(s => s.name === k)).map(([name, [key, off, on, ...more]]) => [name, { key, off, on, more: more.filter(k => shown.some(s => s.name === k)), setting: shown.find(s => s.name === key) }]);
  if (extra.length) out.push({ key: 'addons', kind: 'addons', addons: Object.fromEntries(extra), settings: shown, names: extra.map(([n]) => n), none: 'Nothing else', filled: looks.filled, needs: looks.needs ?? {}, texts: looks.texts ?? {}, more: {}, owns: extra.flatMap(([, a]) => [a.key, ...a.more]) });
  for (const p of out) p.owns ??= [...p.names, ...Object.values(p.more).flat()];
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
