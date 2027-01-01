#!/usr/bin/env node
// Checks the tutorials of the cards: everything in them exists, and every example is a boss without warnings. See docs/tutorials.md
import { readFileSync } from 'node:fs';
import { partOf, parts, setParts } from '../js/parts.js';
import { check, eachBlock } from '../js/boss.js';
import { offered } from '../js/targets.js';
import { addonTutorial, checkTutorial, nameOf } from '../js/tutorial.js';

const json = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
setParts(json('data/parts.json'), ...['block-looks', 'setting-looks', 'conditions', 'releases'].map(n => json(`data/${n}.json`)));
const { cards } = json('data/tutorials.json'), problems = [];
// Every card that the site offers. Old ones that are hidden don't need one
const abilities = parts.list.filter(p => !p.hidden).flatMap(p => [...(p.variants ?? [p]), ...p.presets.filter(x => x.is)]).filter(p => !p.twin);
const all = [...abilities.map(nameOf), ...Object.values(parts.targets).filter(t => t.category !== 'addon').map(t => `target:${t.name}`), ...['0', '-1', '4', '5', '6', '7'].map(t => `trigger:${t}`), 'sound', 'chain'];
// An add-on shows the example of the card that it is on, unless it has a tutorial of its own
const addons = abilities.flatMap(p => p.places.filter(x => x.kind === 'addons').flatMap(offered).filter(n => !(`target:${n}` in cards)).map(n => [`"${n}" on ${nameOf(p)}`, addonTutorial(n, nameOf(p), cards)])).filter(x => x[1]);
for (const [card, t] of [...Object.entries(cards), ...addons]) {
  if (!t.addon && !all.includes(card) && !parts.targets[card.replace('target:', '')]) problems.push(`${card}: there is no such card`);
  try {
    const boss = checkTutorial(t), wrong = check(boss, [], () => true).filter(c => c.at.blocks?.length);
    // Most abilities end at once with a duration of 0. The others say what it does
    eachBlock(boss, b => { const s = partOf(b)?.settings.find(x => x.name === 'duration'); if (s && !s.hidden && b.values.duration != null && +b.values.duration === 0 && !/\b0\b/.test(s.description)) problems.push(`${card}: "${b.name}" has a duration of 0, and nothing says that it lasts then`); });
    problems.push(...wrong.filter(c => !/the boss starts with one life/.test(c.text)).map(c => `${card}: the example gives a warning: ${c.text}`)); // an example can't change the lives
  } catch (e) { problems.push(`${card}: ${e.message}`); }
}
const left = all.filter(c => !(c in cards));
problems.push(...left.map(c => `${c}: has no tutorial yet`));
console.log(`${Object.keys(cards).length} tutorials, and ${addons.length} for add-ons.`);
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
