#!/usr/bin/env node
// Checks the target cards: what a config can say goes to cards and back without a change. Without a browser, in a few seconds.
// - A card from the older settings, such as "enemies" "true", still writes those after its settings were looked at
// - A "targets" section comes out of the export as it went in, also with settings that this site doesn't know
// - Every card in the list can go on an ability, and can be taken out again
import { readFileSync } from 'node:fs';
import { readConfig, writeConfig } from '../js/boss.js';
import { changed, partSettings, pickOnMap } from '../js/chooser.js';
import { parts, setParts } from '../js/parts.js';
import { accepts, apply, cardsIn, changePart, coveredBy, dropPart, isAimed, listOf, nameOfPart, partsIn, putPart, say } from '../js/targets.js';
import { parseKV } from '../js/keyvalues.js';

const json = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
setParts(...['parts', 'block-looks', 'setting-looks', 'conditions', 'releases'].map(json));
const wrong = [], abilities = parts.list.flatMap(p => p.variants ?? [p]).map(p => [p, listOf(p)]).filter(x => x[1]), sorted = l => [...l].sort().join();
let tried = 0;

// ---------- The older settings ----------

for (const [p, place] of abilities) {
  const { names } = place, far = place.kind === 'where' ? 'where distance' : 'distance', more = place.more?.['*'] ?? [], sets = names.map(n => [n]);
  if (!place.one) for (const a of names) for (const b of names) if (a < b) sets.push([a, b]);
  for (const set of sets) for (const distance of more.includes(far) ? ['', '400'] : ['']) for (const angle of more.includes('angle') ? ['', '30'] : ['']) {
    const values = { ...(distance && { [far]: distance }), ...(angle && { angle }) };
    if (place.kind === 'where') values.where = set[0]; else for (const n of names) if (set.includes(n)) values[n] = place.kind === 'amount' ? '5' : 'true'; else if (place.kind === 'who') values[n] = 'false';
    for (const { name, part } of partsIn(place, values)) {
      const next = { ...values };
      apply(next, changePart(place, values, name, part));
      tried++;
      if (next.targets || sorted(cardsIn(place, next)) !== sorted(set) || (set.some(n => !['boss', 'target', 'look'].includes(n)) && (next[far] ?? '') !== distance)) wrong.push(`${p.name}: ${set} became ${JSON.stringify(next)}`);
    }
    for (const t of Object.values(parts.targets).filter(t => t.part && accepts(place, t.name, t.part))) {
      const next = { ...values }, { edits, part } = putPart(place, values, t.name, t.part, true);
      apply(next, edits);
      const name = nameOfPart(place, next, part);
      tried++;
      if (!name) { wrong.push(`${p.name}: "${t.title}" is gone after adding it`); continue; }
      if (place.single || set.includes(name)) continue;
      const back = { ...next };
      apply(back, dropPart(place, next, name));
      if (sorted(cardsIn(place, back)) !== sorted(set)) wrong.push(`${p.name}: ${set} became ${cardsIn(place, back)} after adding and removing "${t.title}"`);
    }
  }
}

// ---------- Targets that add nobody ----------

const near = { who: 'enemies', around: 'look', distance: '400' };
for (const [all, covers] of [[{}, true], [{ around: 'look' }, true], [{ around: 'aimed enemy' }, false], [{ around: 'aimed enemy', 'around distance': '900' }, false], [{ around: 'target' }, false]]) {
  const [p, place] = abilities.find(x => x[0].name === 'rage_freeze'), part = { who: 'enemies', ...all }, values = {};
  for (const x of [part, near]) apply(values, putPart(place, values, '', x, true).edits);
  tried++;
  if (!!coveredBy(place, values) !== covers) wrong.push(`${p.name}: "${say(part)}" ${covers ? 'has' : "doesn't always have"} everyone, but the warning is ${covers ? 'missing' : 'there'}`);
  if (!covers && say(part) === say({ who: 'enemies' })) wrong.push(`"${say(part)}" doesn't say that it needs somebody: ${JSON.stringify(part)}`);
}

// ---------- The section ----------

let seed = 1;
const random = n => { seed = (seed * 48271) % 2147483647; return seed % n; }, one = list => list[random(list.length)];
const WHO = ['enemies', 'allies', 'boss', 'target', 'other bosses', 'minions', 'spot', 'random spot'], AROUND = ['boss', 'look', 'target', 'enemies', 'allies', 'aimed enemy', 'nearest enemy', 'random enemy'], ORDER = ['closest', 'farthest', 'crosshair', 'random', 'lowest health', 'highest health', 'most damage'];
const VALUES = { who: () => [...new Set([one(WHO), one(WHO)])].join(', '), around: () => one(AROUND), 'around distance': () => '900', forward: () => '-200', right: () => '50.0', up: () => '20', distance: () => String(random(1500)), 'min distance': () => '100', height: () => '80', angle: () => '30', width: () => '150', visible: () => one(['true', 'false']), count: () => one(['1', '2', '50%']), order: () => one(ORDER), skip: () => '1', keep: () => 'true', amount: () => '5', 'something new': () => 'yes' };
const CHOICES = { who: [...WHO, 'aimed', 'enemies, allies'], around: AROUND, area: ['all', 'circle', 'ring', 'cone', 'line'] };
const sectionIn = text => JSON.stringify(parseKV(text)[0].c.find(n => n.c?.some(x => x.k === 'targets' && x.c))?.c.find(x => x.k === 'targets'));
for (let n = 0; n < 4000; n++) {
  const [p, place] = one(abilities), all = Array.from({ length: 1 + random(3) }, () => Object.fromEntries(Object.entries(VALUES).filter(() => random(3) === 0).map(([k, v]) => [k, v()])));
  const lines = all.map((part, i) => `"${i + 1}" { ${Object.entries(part).map(([k, v]) => `"${k}" "${v}"`).join(' ')} }`).join('\n'), text = `"character" { "name" "Test" "fversion" "2" "${p.name}" { "slot" "0" "targets" { ${lines} } "plugin_name" "${p.plugin}" } }`;
  try {
    const boss = readConfig(text), out = writeConfig(boss), { values } = boss.scripts.flatMap(s => s.blocks).find(b => b.part === p.id);
    tried++;
    if (sectionIn(out) !== sectionIn(text)) wrong.push(`${p.name}: the export changed ${lines}`);
    if (cardsIn(place, values).length !== all.length) wrong.push(`${p.name}: not every part is a card: ${lines}`);
    for (const { name, part } of partsIn(place, values)) {
      if (/undefined|NaN|null/.test(say(part))) wrong.push(`"${say(part)}" for ${JSON.stringify(part)}`);
      const boxes = partSettings(place, part, { name: p.name }).flat().map(s => s.name);
      for (const k of Object.keys(part)) if (!boxes.includes(k) && !['amount', 'something new'].includes(k) && !(['around', 'count'].includes(k) && isAimed(part)) && !(k === 'visible' && part[k] === 'false')) wrong.push(`${p.name}: no box for "${k}" of ${JSON.stringify(part)}`);
      pickOnMap(part, { x: 400, y: -200 }, () => 0.5, place.single);
      // Settings that nobody touched stay, also the ones without a box
      const k = one(Object.keys(CHOICES)), now = changed(part, k, one(CHOICES[k])), next = { ...values };
      apply(next, changePart(place, values, name, now));
      if (!nameOfPart(place, next, now)) wrong.push(`${p.name}: a card is gone after another "${k}": ${JSON.stringify(part)}`);
      if (/undefined|NaN|null/.test(say(now))) wrong.push(`"${say(now)}" for ${JSON.stringify(now)}`);
    }
  } catch (e) { wrong.push(`${p.name}: ${e.stack.split('\n').slice(0, 3).join(' ')}: ${lines}`); }
}

console.log(`${abilities.length} abilities with target cards, ${tried} tries.`);
if (wrong.length) { console.error([...new Set(wrong)].slice(0, 40).join('\n')); console.error(`${wrong.length} problems`); process.exitCode = 1; }
