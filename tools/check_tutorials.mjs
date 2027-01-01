#!/usr/bin/env node
// Checks the tutorials of the cards: everything in them exists, and every example is a boss without warnings. See docs/tutorials.md
// --list prints the cards without one
import { readFileSync } from 'node:fs';
import { setParts } from '../js/parts.js';
import { check } from '../js/boss.js';
import { checkTutorial } from '../js/tutorial.js';

const json = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
setParts(json('data/parts.json'), ...['block-looks', 'setting-looks', 'conditions', 'releases'].map(n => json(`data/${n}.json`)));
const { cards } = json('data/tutorials.json'), all = Object.keys(json('demos/index.json')), problems = [];
for (const [card, t] of Object.entries(cards)) {
  if (!all.includes(card)) problems.push(`${card}: there is no such card`);
  try {
    const wrong = check(checkTutorial(t), []).filter(c => c.at.blocks?.length);
    problems.push(...wrong.map(c => `${card}: the example gives a warning: ${c.text}`));
  } catch (e) { problems.push(`${card}: ${e.message}`); }
}
const left = all.filter(c => !(c in cards));
console.log(`${Object.keys(cards).length} tutorials, ${left.length} cards without one.`);
if (process.argv.includes('--list')) console.log(left.join('\n'));
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
