// The Tutorial button of a card: a small example that works, and how to make it in a few steps. They are in data/tutorials.json.
import { $, el, fill, icon } from './dom.js';
import { fetchFile } from './get.js';
import { cardName } from './demos.js';
import { emptyBoss, eachBlock, newBlock } from './boss.js';
import { parts, partOf } from './parts.js';
import { group, settingRow } from './settings.js';
import { cardsIn } from './targets.js';

let tutorials = {};
export const loadTutorials = () => fetchFile('data/tutorials.json').then(r => r.json()).then(t => { tutorials = t.cards; }).catch(() => { /* the cards work without them */ });
export const hasTutorial = card => card in tutorials;

const TRIGGER = /^trigger:/;
// The part of a card, such as "rage_trap:throw" for the one that throws
const partOfCard = card => parts.list.flatMap(p => [p, ...(p.variants ?? [])]).find(p => cardName(p) === card && !p.twin);

// A card in an example: [card, values, { connection: [cards] }]. Without values it is a new card as it comes out of the list
function makeCard([card, values = {}, mouths = {}]) {
  const part = partOfCard(card);
  if (!part) throw new Error(`There is no card "${card}"`);
  const b = newBlock(part);
  for (const [k, v] of Object.entries(values)) { if (!part.settings.some(s => s.name === k)) throw new Error(`"${card}" has no setting "${k}"`); if (v === null) delete b.values[k]; else b.values[k] = v; }
  for (const [k, list] of Object.entries(mouths)) { if (!b.mouths[k]) throw new Error(`"${card}" has no connection "${k}"`); b.mouths[k] = list.map(makeCard); }
  return b;
}
// The example as a boss: { trigger: [cards] }
export function exampleBoss({ example }) {
  const boss = emptyBoss();
  for (const [trigger, list] of Object.entries(example)) {
    const blocks = list.map(makeCard), script = boss.scripts.find(s => s.trigger === trigger);
    if (script) script.blocks = blocks; else boss.scripts.unshift({ id: `example-${trigger}`, trigger, blocks });
  }
  boss.scripts = boss.scripts.filter(s => s.trigger in example);
  return boss;
}

// What a step is about: { block, target } or { trigger }, and the settings to show
function aboutStep(boss, { card, target }) {
  if (TRIGGER.test(card)) return { trigger: card.replace(TRIGGER, '') };
  let block = null;
  eachBlock(boss, b => { const p = partOf(b); if (!block && p && (cardName(p) === card || p.name === card)) block = b; });
  if (!block) throw new Error(`The example has no "${card}"`);
  if (target && !partOf(block).places.some(p => cardsIn(p, block.values).includes(target))) throw new Error(`"${card}" has no target "${target}" in the example`);
  return { block, target };
}
// "{rage_freeze}" is the name of that card, and "{rage_freeze/duration}" of its setting, so that a text always has the names of now
function readText(text) {
  return text.split(/\{([^}]+)\}/).map((t, n) => {
    if (n % 2 === 0) return t;
    const [card, setting] = t.split('/'), part = partOfCard(card), name = setting ? part?.settings.find(s => s.name === setting)?.label : parts.targets[card]?.title ?? part?.short;
    if (!name) throw new Error(`There is no "${t}"`);
    return { name };
  });
}
// Goes through a tutorial without drawing it, and throws when something in it doesn't exist. For tools/check_tutorials.mjs
export function checkTutorial(t) {
  const boss = exampleBoss(t);
  for (const text of [t.result, ...t.steps.map(s => s.text)]) readText(text);
  for (const s of t.steps) {
    const { block } = aboutStep(boss, s);
    for (const name of s.settings ?? []) if (!partOf(block)?.settings.some(x => x.name === name && !x.hidden)) throw new Error(`"${s.card}" shows no setting "${name}"`);
  }
  return boss;
}

// draw(boss) makes the tree, setting(boss, block, s) gives a setting the choices it has on that boss, and add(boss) puts the cards on the boss.
export function openTutorial(card, title, { draw, setting, add }) {
  const t = tutorials[card], boss = exampleBoss(t), tree = draw(boss), d = $('dialog');
  const words = text => readText(text).map(x => (x.name ? el('b', {}, x.name) : x));
  const steps = t.steps.map((s, n) => {
    const { block, target, trigger } = aboutStep(boss, s), at = trigger != null ? tree.querySelector(`[data-trigger="${trigger}"] > .hat`) : tree.querySelector(`[data-id="${block.id}"]`).querySelector(target ? `.target[data-name="${target}"]` : '.head');
    const numbers = [...at.children].find(x => x.matches('.numbers')) ?? at.appendChild(el('span.numbers'));
    numbers.append(el('b.number', {}, n + 1));
    const rows = block ? group(partOf(block).settings.filter(x => s.settings?.includes(x.name))).map(x => settingRow(block.values, setting(boss, block, x), () => {}, [])) : [];
    return el('li', {}, el('b.number', {}, n + 1), el('div', {}, el('p', {}, words(s.text)), rows.length > 0 && el('div.shown', { inert: true }, rows)));
  });
  d.classList.add('wide', 'tutorial');
  d.addEventListener('close', () => d.classList.remove('wide', 'tutorial'), { once: true });
  fill(d, el('button.x', { title: 'Close', onclick: () => d.close() }, '×'), el('h2', {}, icon('spell-book'), title), el('p', {}, words(t.result)), tree, el('ol', {}, steps),
    el('div.two', {}, el('button', { onclick: () => d.close() }, 'Close'), el('button.main', { onclick: () => { d.close(); add(boss); } }, 'Add this example to my boss')));
  d.showModal();
  // A wide example gets smaller, as long as it can be read. After that it scrolls
  const inner = tree.firstChild, room = tree.clientWidth - 36, wide = inner.scrollWidth;
  if (wide > room) inner.style.zoom = Math.max(0.7, room / (wide + 14));
}
