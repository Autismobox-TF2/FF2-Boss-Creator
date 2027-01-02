#!/usr/bin/env node
// Makes random bosses and checks that their export does what the cards say. Without a browser, in a few seconds.
// - Every connection runs exactly the cards behind it, and nothing else, whatever card it comes from
// - With triggers inside triggers, the export is played like FF2R does, with waits, and compared with what the cards mean
// - Every text that someone can type stays the same, and doesn't touch what comes after it
// - The first two again after opening the exported file
// The bosses are the same every time, so a fault stays until it is fixed. It names the number of the boss.
//
// Usage: node tools/check_export.mjs          with 1000 bosses of each kind
//        node tools/check_export.mjs 20000    with more
import { readFileSync } from 'node:fs';
import { TRIGGERS, eachBlock, emptyBoss, newBlock, newId, readConfig, rowOf, writeConfig } from '../js/boss.js';
import { find, get, parseKV } from '../js/keyvalues.js';
import { findPart, partById, parts, setParts } from '../js/parts.js';

setParts(...['parts', 'block-looks', 'setting-looks', 'conditions', 'releases'].map(n => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), 'utf8'))));
const BOSSES = Number(process.argv[2] ?? 1000), MARK = 'zz_mark'; // a setting that tells every ability apart
const shown = parts.list.filter(p => !p.hidden), actions = shown.filter(p => p.kind === 'action'), passives = shown.filter(p => p.kind === 'passive');
const faults = new Map(), fault = (what, boss, more = '') => { if (!faults.has(what)) faults.set(what, []); faults.get(what).push(`boss ${boss} ${more}`); };
let seed = 1, mark = 0, checked = 0;
const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), upTo = n => Math.floor(random() * n), one = list => list[upTo(list.length)];
const same = (a, b) => [...a].sort().join() === [...b].sort().join();
const make = part => { const b = newBlock(part); b.values[MARK] = `m${++mark}`; return b; };
const sound = () => ({ id: newId(), sound: [`snd/m${++mark}.mp3`] }), heard = path => path.replace(/^snd\/|\.mp3$/g, '');
const script = (trigger, blocks = [], name = '') => ({ id: newId(), trigger, blocks, ...(name && { name }) });
// A chain only runs the chains after it, so that nothing goes round in circles
const makeChains = (count, fill) => { const chains = Array.from({ length: count }, (_, n) => script('chain', [], `C${n}`)); chains.forEach((c, n) => { c.blocks = fill(chains.slice(n + 1)); }); return chains; };
const start = n => { seed = n; mark = 0; const boss = emptyBoss(); boss.props.name = 'Random'; return boss; };
const written = (boss, n) => { try { return writeConfig(boss); } catch (e) { fault(`the export stops with "${e.message}"`, n); return null; } };
// The abilities and the sounds of an export
function opened(text) {
  const root = parseKV(text)[0].c;
  return { abilities: root.filter(n => n.c?.some(x => x.k === 'plugin_name')), sounds: root.filter(n => n.k === 'sound_ability').flatMap(n => n.c) };
}

// ---------- Every connection ----------

const linked = actions.filter(p => p.links.length), RELAY = /^rage_(check|delay)_chain(_\d+)?$/; // the abilities that only start other slots

function someCards(depth, chains) {
  return Array.from({ length: one([0, 1, 1, 1, 2, 2, 3]) }, () => {
    const r = random();
    if (r < 0.2 && chains.length) return { id: newId(), run: one(chains).id };
    if (r < 0.3) return sound();
    return connect(make(random() < 0.5 && depth < 3 ? one(linked) : one(actions)), depth, chains);
  });
}
function connect(b, depth, chains) {
  if (depth > 2) return b;
  const fill = () => someCards(depth + 1, chains);
  for (const k of Object.keys(b.mouths)) b.mouths[k] = fill();
  for (const k of Object.keys(b.rows ?? {})) b.rows[k] = b.rows[k].map(fill);
  for (const i of b.items ?? []) for (const k of Object.keys(i.mouths)) i.mouths[k] = fill();
  return b;
}
function range(low, high) {
  const out = [];
  if (low != null && low !== '') for (let s = +low; s <= +(high || low); s++) out.push(s);
  return out;
}

for (let n = 1; n <= BOSSES; n++) {
  const boss = start(n), chains = makeChains(upTo(4), later => someCards(1, later));
  for (const t of Object.keys(TRIGGERS)) if (random() < 0.4 && t !== '0') boss.scripts.push(script(t));
  boss.scripts.push(...chains);
  for (const s of boss.scripts) if (s.trigger !== 'chain') s.blocks = s.trigger === 'always' ? Array.from({ length: upTo(4) }, () => connect(make(one(passives)), 0, chains)) : someCards(0, chains);
  const text = written(boss, n);
  if (text == null) continue;
  const { abilities, sounds } = opened(text), names = abilities.map(a => a.k.toLowerCase()), byMark = new Map(abilities.map(a => [get(a.c, MARK), a]));
  if (new Set(names).size !== names.length) fault('two abilities have the same name', n);
  // What a slot runs in the export, and what the cards say
  const inSlot = (slot, seen = []) => [...sounds.filter(s => s.v === String(slot)).map(s => heard(s.k)), ...abilities.flatMap(a => {
    if (get(a.c, 'slot') !== String(slot)) return [];
    if (RELAY.test(a.k)) return seen.includes(slot) ? ['a circle'] : range(get(a.c, 'low'), get(a.c, 'high')).flatMap(s => inSlot(s, [...seen, slot]));
    return findPart(a.k, get(a.c, 'plugin_name'))?.kind === 'passive' ? [] : [get(a.c, MARK)];
  })];
  const meant = list => list.flatMap(b => (b.run ? meant(boss.scripts.find(s => s.id === b.run).blocks) : b.sound ? b.sound.map(heard) : [b.values[MARK]]));
  const compare = (what, list, got) => { checked++; const want = meant(list); if (!same(want, got)) fault(`${what} runs something else than its cards`, n, `should run [${want}] and runs [${got}]`); };
  const compareLink = (l, nodes, lists) => {
    const low = get(nodes, l.low);
    if (!['row', 'list'].includes(l.type)) { compare(`a connection (${l.type})`, lists, range(low, l.high && get(nodes, l.high)).flatMap(s => inSlot(s))); return; }
    if (low == null && lists.every(x => !x.length)) return;
    const slots = l.type === 'list' ? (low ?? '').split(';').map(Number) : lists.map((_, i) => +low + i);
    lists.forEach((x, i) => compare(`a choice (${l.type})`, x, low == null ? [] : inSlot(slots[i])));
  };
  for (const s of boss.scripts) if (s.trigger in TRIGGERS) compare(`trigger ${s.trigger}`, s.blocks, inSlot(s.trigger));
  eachBlock(boss, b => {
    if (!b.values?.[MARK]) return;
    const a = byMark.get(b.values[MARK]), part = partById(b.part);
    if (!a) { fault(`${part.name} is missing in the export`, n); return; }
    for (const l of part.links) compareLink(l, a.c, ['row', 'list'].includes(l.type) ? rowOf(b, l) : b.mouths[l.key]);
    for (const i of b.items ?? []) for (const l of part.items.links) compareLink(l, find(find(a.c, part.items.key).c, i.key)?.c, i.mouths[l.key]);
  });
  try {
    const marked = list => list.filter(a => get(a.c, MARK)).length, now = marked(abilities), then = marked(opened(writeConfig(readConfig(text, 'random.cfg'))).abilities);
    checked++;
    if (now !== then) fault('another number of abilities after opening the export', n, `${now} became ${then}`);
  } catch (e) { fault(`opening the export stops with "${e.message}"`, n); }
}

// ---------- Triggers inside triggers, played ----------

const nests = shown.filter(p => p.nests), plain = actions.filter(p => !p.links.length && !p.items && p.category !== 'flow'), isPassive = b => b.part && partById(b.part).kind === 'passive';

function nested(depth, chains, inside = []) {
  return Array.from({ length: one([1, 1, 2, 3]) }, () => {
    const r = random(), lasts = () => one(['', '', '3', '7']), deeper = depth < 3 && !inside.includes('chain');
    if (deeper && r < 0.3) { const t = one(['-1', '4', '6', '7', '1']); if (!inside.includes(t)) return { id: newId(), on: t, lasts: lasts(), mouths: { '': nested(depth + 1, chains, [...inside, t]) } }; }
    if (deeper && r < 0.55) { const b = make(one(nests)); b.lasts = lasts(); for (const k of Object.keys(b.mouths)) b.mouths[k] = random() < 0.8 ? nested(depth + 1, chains, [...inside, b.part]) : []; return b; }
    if (r < 0.65 && chains.length) return { id: newId(), run: one(chains).id };
    return r < 0.75 ? sound() : make(one(plain));
  });
}
// The export, as FF2R runs it: abilities that check, wait or change a setting, and all others only say that they ran
function play(text, n) {
  const { abilities, sounds } = opened(text), all = abilities.map(a => ({ name: a.k, set: new Map(a.c.filter(x => x.k).map(x => [x.k, x.v])) })), byName = new Map(all.map(a => [a.name, a])), uses = new Map();
  let now = 0, ran = [], timers = [];
  const slots = (a, low = 'low', high = 'high') => range(a.set.get(low) || a.set.get(high), a.set.get(high) || a.set.get(low));
  const run = slot => {
    for (const s of sounds) if (s.v === String(slot)) ran.push(heard(s.k));
    for (const a of all) if (a.set.get('slot') === String(slot) && findPart(a.name, a.set.get('plugin_name'))?.kind !== 'passive') {
      if (a.name.startsWith('rage_check')) { if (+(a.set.get('lives') ?? 0) <= 3) slots(a).forEach(run); } else if (a.name.startsWith('rage_change_setting_while')) {
        const other = byName.get(a.set.get('ability'));
        if (other) other.set.set(a.set.get('setting'), a.set.get('value')); else fault('a trigger inside a trigger names an ability that is not there', n);
      } else if (/^rage_delay_(while|chain)/.test(a.name)) {
        const use = (uses.get(a) ?? 0) + 1; // using it again starts the wait again
        uses.set(a, use);
        timers.push({ at: now + +a.set.get('delay'), run: () => uses.get(a) === use && slots(a).forEach(run) });
      } else ran.push(a.set.get(MARK));
    }
  };
  return {
    wait(seconds) {
      now += seconds;
      for (let due; (due = timers.filter(t => t.at <= now).sort((a, b) => a.at - b.at)[0]);) { timers = timers.filter(t => t !== due); due.run(); }
    },
    trigger(slot) { ran = []; run(slot); return ran; },
    passive(b, key) {
      ran = [];
      const a = all.find(x => x.set.get(MARK) === b.values[MARK]), part = partById(b.part), link = part.links.find(l => l.key === key);
      if (!a) fault(`${part.name} is missing in the export`, n); else if (!(part.name === 'special_button' && a.set.get('limited') === 'true')) slots(a, link.low, link.high).forEach(run);
      return ran;
    },
  };
}

for (let n = 1; n <= BOSSES; n++) {
  const boss = start(n), chains = makeChains(upTo(3), later => nested(2, later, ['chain'])), cards = [], until = new Map();
  boss.scripts.find(s => s.trigger === '0').blocks = nested(0, chains);
  boss.scripts.push(script('4', random() < 0.5 ? nested(0, chains, ['4']) : []), ...chains);
  const text = written(boss, n);
  if (text == null) continue;
  let again;
  try { again = writeConfig(readConfig(text, 'random.cfg')); } catch (e) { fault(`opening the export stops with "${e.message}"`, n); continue; }
  // What the cards mean: a trigger inside another one works from then on, for as long as it lasts
  let now = 0;
  const run = list => list.flatMap(b => {
    if (b.run) return run(boss.scripts.find(s => s.id === b.run).blocks);
    if (b.sound) return b.sound.map(heard);
    if (b.on == null && !isPassive(b)) return [b.values[MARK]];
    until.set(b, b.lasts ? now + +b.lasts : Infinity);
    return [];
  });
  const works = b => (until.get(b) ?? -1) > now, games = [play(text, n), play(again, n)], log = [];
  eachBlock(boss, b => cards.push(b));
  const waiting = cards.filter(isPassive);
  seed = n * 7 + 3;
  for (let turn = 0; turn < 25; turn++) {
    const r = random();
    let want, got, what;
    if (r < 0.25) { const seconds = one([1, 2, 4]); now += seconds; games.forEach(g => g.wait(seconds)); log.push(`wait ${seconds}`); continue; }
    if (r < 0.65 || !waiting.length) {
      const t = one(['0', '0', '4', '-1', '6', '7', '1']), inside = cards.filter(b => b.on === t && works(b));
      what = `trigger ${t}`;
      want = [...run(boss.scripts.find(s => s.trigger === t)?.blocks ?? []), ...inside.flatMap(b => run(b.mouths['']))];
      got = games.map(g => g.trigger(t));
    } else {
      const b = one(waiting), key = one(Object.keys(b.mouths));
      what = partById(b.part).name;
      want = works(b) ? run(b.mouths[key]) : [];
      got = games.map(g => g.passive(b, key));
    }
    checked++;
    log.push(what);
    const wrong = got.findIndex(g => !same(want, g));
    if (wrong < 0) continue;
    fault(`${what} runs something else than its cards${wrong ? ' after opening the export' : ''}`, n, `after ${log.join(', ')}: should run [${want}] and runs [${got[wrong]}]`);
    break;
  }
}

// ---------- Texts ----------

// FF2R reads two backslashes as one, and so does this. It can't read one at the end, because SourceMod then misses the end of the text.
// Everything else has to come out as it was typed
for (const typed of ['C:\\hale\\', 'two \\\\', 'three \\\\\\', 'he says \\"boo\\"', '"', 'a "b" c', 'a // b', 'a /* b */ c', '{x}', '} {', '[$WIN32]', ' spaces ', '\\n two \\n lines', '100%', 'Ünï ☃', '¯\\_(ツ)_/¯']) {
  const boss = start(1), b = make(one(actions)), plain = v => v?.replace(/\\\\/g, '\\').replace(/\\+$/, '');
  for (const k of ['name', 'description_en', 'model']) boss.props[k] = typed;
  b.values[MARK] = typed;
  boss.scripts.find(s => s.trigger === '0').blocks = [b];
  const text = written(boss, 1);
  if (text == null) continue;
  if (/\\"$/m.test(text)) fault('SourceMod misses the end of a text', typed);
  for (const [when, file] of [['in the export', () => text], ['after opening the export', () => writeConfig(readConfig(text, 'random.cfg'))]]) {
    checked++;
    try {
      const nodes = parseKV(file())[0].c, got = [...['name', 'description_en', 'model'].map(k => get(nodes, k)), get(find(nodes, partById(b.part).name)?.c, MARK), ...(find(nodes, 'fversion') ? [] : ['nothing after it'])];
      if (got.some(v => plain(v) !== plain(typed))) fault(`a text changes ${when}`, typed, `became ${JSON.stringify(got)}`);
    } catch (e) { fault(`a text breaks the boss ${when}`, typed, e.message.replace(/\s+/g, ' ')); }
  }
}

console.log(`${BOSSES * 2} random bosses, ${checked} checks.`);
for (const [what, list] of faults) console.error(`${what}, ${list.length} times:\n  ${list.slice(0, 3).join('\n  ').slice(0, 1200)}`);
if (faults.size) process.exitCode = 1;
