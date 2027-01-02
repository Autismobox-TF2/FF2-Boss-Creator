#!/usr/bin/env node
// Presses "Add this example to my boss" in the tutorial of every card, as a visitor does, and fails when the example isn't on the boss
// afterwards, gives an error or a warning, or opens differently after the export. Runs on GitHub for every pull request. See docs/tutorials.md
//
// Usage: node tools/check_examples.mjs                       with Chromium and Firefox
//        node tools/check_examples.mjs --browser firefox     with one of them
//        node tools/check_examples.mjs rage_freeze sound     only these cards
// Needs Playwright: npm install playwright, then npx playwright install chromium firefox
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { extname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { partOf, parts, setParts } from '../js/parts.js';
import { eachBlock, emptyBoss, freshCard, newBlock, newId, readConfig, writeConfig } from '../js/boss.js';
import { exampleBoss, nameOf } from '../js/tutorial.js';

const playwright = createRequire(import.meta.url)('playwright'), HERE = fileURLToPath(new URL('../', import.meta.url)), PAGES = Math.max(1, Math.min(4, availableParallelism() - 1));
const PATIENCE = 30000; // A computer without a graphics card draws the 3D slowly
const json = n => JSON.parse(readFileSync(join(HERE, `data/${n}.json`), 'utf8'));
setParts(...['parts', 'block-looks', 'setting-looks', 'conditions', 'releases'].map(json));
const args = process.argv.slice(2), at = args.indexOf('--browser'), browsers = at < 0 ? ['chromium', 'firefox'] : args.splice(at, 2)[1].split(','), { cards } = json('tutorials'), problems = [];
for (const c of args) if (!(c in cards)) throw new Error(`"${c}" has no tutorial`);
const names = args.length ? args : Object.keys(cards);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = createServer((request, response) => {
  const path = posix.normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)), file = join(HERE, path.endsWith('/') ? `${path}index.html` : path);
  if (!file.startsWith(HERE) || !existsSync(file) || !statSync(file).isFile()) { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
});
await new Promise(done => { server.listen(0, '127.0.0.1', done); });

const offered = parts.list.filter(p => !p.hidden).flatMap(p => [...(p.variants ?? [p]), ...p.presets]), EMPTY = writeConfig(emptyBoss());
// What is on a boss, without the names and keys that a card gets so that it differs from the cards that were there
const inside = boss => {
  const all = [];
  eachBlock(boss, b => { const { name, button, ability, ...values } = b.values ?? {}; all.push(JSON.stringify([partOf(b) ? nameOf(partOf(b)) : b.sound ?? (b.run ? 'chain' : b.on), Object.entries(values).sort(), b.items?.map(i => Object.entries(i.values).sort())])); });
  return all.sort();
};

async function tryCard(page, card) {
  const config = () => page.evaluate(() => globalThis.bossCreator.config()), open = text => page.evaluate(t => globalThis.bossCreator.open(t), text);
  const example = writeConfig(exampleBoss(cards[card])), [kind, value] = card.split(/:(.*)/), part = offered.find(p => nameOf(p) === card), click = (what, where = page) => where.locator(what).first().click({ timeout: PATIENCE });
  // First the card itself: out of the list, or for the ones that go in another card, on a boss that has it
  if (kind === 'target' || kind === 'chain') {
    await open(example);
    await click(kind === 'target' ? parts.targets[value]?.part ? '#canvas .target[data-name^="#"]' : `#canvas .target[data-name="${value}"]` : '#canvas .block.chain .head');
  } else if (kind === 'trigger') {
    const boss = emptyBoss();
    boss.scripts.find(s => s.trigger === '0').blocks.push({ id: newId(), on: value, mouths: { '': [freshCard(boss, newBlock(offered.find(p => p.name === 'rage_freeze')))] } });
    await open(writeConfig(boss));
    await click('#canvas .block .head');
  } else {
    await open(EMPTY);
    const name = part?.short ?? 'Play a sound';
    await page.fill('#find', name);
    await page.locator('#palette .piece').filter({ has: page.getByText(name, { exact: true }) }).first().click({ timeout: PATIENCE });
    await page.fill('#find', '');
  }
  const before = readConfig(await config());
  await click('#inspector button.tutorial');
  const replaces = /^Replace/.test(await page.locator('#dialog button.main').first().textContent({ timeout: PATIENCE }));
  await click('#dialog button.main');
  const text = await config(), boss = readConfig(text);
  await open(text);
  if (await config() !== text) throw new Error('the boss is different after it is exported and opened again');
  // Without the cards that were there first, it has to be the example
  if (!replaces) for (const s of boss.scripts) {
    const n = before.scripts.findIndex(x => x.trigger === s.trigger && x.name === s.name);
    if (n >= 0) s.blocks.splice(0, before.scripts.splice(n, 1)[0].blocks.length);
  }
  const has = inside(boss), wanted = inside(readConfig(example)), other = [...has.filter(x => !wanted.includes(x)).map(x => `has ${x}`), ...wanted.filter(x => !has.includes(x)).map(x => `misses ${x}`)];
  if (other.length || has.length !== wanted.length) throw new Error(`the boss isn't the example: ${other.join(', ') || `${has.length} cards instead of ${wanted.length}`}`);
  for (const s of readConfig(example).sounds) if (!boss.sounds.some(x => x.event === s.event && x.path === s.path)) throw new Error(`the boss misses the sound ${s.path} of ${s.event}`);
  await open(writeConfig(boss));
  const warnings = (await page.evaluate(() => globalThis.bossCreator.warnings())).filter(w => !usual.includes(w) && !/^The boss has one life|the boss starts with one life/.test(w)); // the tutorial says to give more
  if (warnings.length) throw new Error(`warning: ${warnings.join(', ')}`);
}

// The preview would only slow this down
const WITHOUT_3D = { chromium: { args: ['--disable-3d-apis'] }, firefox: { firefoxUserPrefs: { 'webgl.disabled': true } } };
let usual = []; // the warnings of a boss without anything
await Promise.all(browsers.map(async name => {
  const browser = await playwright[name].launch(WITHOUT_3D[name]), left = [...names];
  await Promise.all(Array.from({ length: PAGES }, async () => {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
    let errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/WebGL/i.test(m.text())) errors.push(m.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => globalThis.bossCreator, null, { timeout: PATIENCE, polling: 100 });
    if (await page.isVisible('#hello-close')) await page.click('#hello-close');
    await page.click('[data-tab="abilities"]');
    usual = await page.evaluate(t => { globalThis.bossCreator.open(t); return globalThis.bossCreator.warnings(); }, EMPTY);
    for (let card = left.shift(); card; card = left.shift()) {
      for (let attempt = 0; attempt < 2; attempt++) { // A click can get lost on a slow computer. What is really broken goes wrong twice
        errors = [];
        try { await tryCard(page, card); break; } catch (e) { errors.push(e.message.split('\n')[0]); await page.evaluate(() => document.querySelector('dialog[open]')?.close()); }
      }
      problems.push(...errors.map(e => `${name}, ${card}: ${e}`));
    }
  }));
  await browser.close();
  console.log(`${names.length} examples added in ${name}`);
}));
server.close();
if (problems.length) { console.error(`\n${problems.join('\n')}`); process.exitCode = 1; } else console.log('No problems.');
