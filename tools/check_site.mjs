#!/usr/bin/env node
// Opens the site in real browsers and fails on any error: in the console, in a script, or a file that doesn't load. Also when a
// browser still has files of the version before, as happens right after an update, and when it refuses to show 3D. Runs on GitHub for every pull request
//
// Usage: node tools/check_site.mjs                       with Chromium and Firefox
//        node tools/check_site.mjs --browser firefox     with one of them
//        node tools/check_site.mjs --before FOLDER       also the update from the version in that folder
// Needs Playwright: npm install playwright, then npx playwright install chromium firefox
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const playwright = createRequire(import.meta.url)('playwright');
const HERE = fileURLToPath(new URL('../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webm': 'video/webm', '.jpg': 'image/jpeg' };
const value = name => { const n = process.argv.indexOf(name); return n < 0 ? null : process.argv[n + 1]; };
const before = value('--before') && resolve(value('--before')), browsers = value('--browser')?.split(',') ?? ['chromium', 'firefox'];
const problems = [];

// ---------- A server like GitHub's: all files have the time of the last update, and browsers may keep them ----------

let folder = HERE, updated = new Date(Date.UTC(2026, 0, 1)), keep = {}, newer = null, pages = 0; // newer: what it says when the page asks for the time of the newest version, and how late
const server = createServer((request, response) => {
  let path = posix.normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (path.endsWith('/')) path += 'index.html';
  const file = join(folder, path), type = extname(path);
  if (!file.startsWith(folder) || !existsSync(file) || !statSync(file).isFile()) { response.writeHead(404).end(); return; }
  if (type === '.html' && request.method === 'GET') pages++;
  if (Date.parse(request.headers['if-modified-since']) >= updated) { response.writeHead(304).end(); return; }
  const ask = request.method === 'HEAD' && newer, answer = () => {
    response.writeHead(200, { 'content-type': TYPES[type] ?? 'application/octet-stream', 'last-modified': new Date(+updated + (ask ? newer.by : 0) * 1000).toUTCString(), 'cache-control': `max-age=${keep[type] ?? 0}` });
    if (request.method === 'HEAD') response.end(); else createReadStream(file).pipe(response);
  };
  if (ask) setTimeout(answer, newer.after * 1000); else answer();
});
await new Promise(done => { server.listen(0, '127.0.0.1', done); });
const address = `http://127.0.0.1:${server.address().port}/`;

// ---------- The list of scripts in index.html ----------

const list = readFileSync(join(HERE, 'index.html'), 'utf8').match(/const scripts = '([^']*)'/)[1].split(' ').map(s => `${s}.js`);
const scripts = ['js', 'js/convert'].flatMap(d => readdirSync(join(HERE, d)).filter(f => f.endsWith('.js')).map(f => `${d}/${f}`));
for (const s of scripts) if (!list.includes(s)) problems.push(`${s} is not on the list of scripts in index.html`);
for (const s of list) if (!scripts.includes(s)) problems.push(`index.html has ${s} on its list of scripts, but that file is gone`);

// ---------- Using the site ----------

function watch(page, where, bare = true) {
  const add = text => { const line = `${where}: ${text}`; if (!problems.includes(line)) problems.push(line); };
  page.on('pageerror', e => add(e.message));
  page.on('console', m => {
    // A machine without a graphics card shows the site without 3D
    if (m.type() === 'error' && !/WebGL/i.test(m.text())) add(`${m.text()} (${m.location().url?.replace(address, '') ?? ''})`);
  });
  page.on('response', r => { if (r.status() >= 400) add(`${r.url().replace(address, '')} gives error ${r.status()}`); });
  if (bare) page.on('request', r => {
    const path = r.url().replace(address, '');
    if (/^(js|css|data|examples|icons)\b.*\.(js|css|json|svg|txt)$/.test(path)) add(`${path} is loaded without "?v=". Use address() or fetchFile() from js/get.js, or the list in index.html`);
  });
  return add;
}
async function started(page) {
  await page.waitForFunction(() => document.querySelector('.fatal') || globalThis.bossCreator, null, { timeout: 120000 });
  const fatal = await page.evaluate(() => document.querySelector('.fatal')?.textContent);
  if (fatal) throw new Error(fatal);
}
async function use(page, most = Infinity) {
  await started(page);
  const tabs = await page.$$eval('[data-tab]', l => l.map(b => b.dataset.tab));
  const visit = async () => { for (const t of tabs) { await page.click(`[data-tab="${t}"]`); await page.waitForTimeout(300); } await page.click('[data-tab="boss"]'); };
  await visit();
  if (await page.isVisible('#version')) { await page.click('#version'); await page.click('#dialog .x'); }
  await page.click('#hello-close').catch(() => {});
  // Every boss of New, or only the first ones
  await page.click('#new');
  const choices = Math.min(most, await page.locator('#dialog .choice').count());
  await page.keyboard.press('Escape');
  for (let n = 0; n < choices; n++) {
    await page.click('#new');
    await page.locator('#dialog .choice').nth(n).click();
    await page.waitForTimeout(1500);
    await visit();
  }
  if (await page.isVisible('#first')) {
    await page.click('#first');
    await page.waitForTimeout(3000);
    await page.click('#first');
  }
  // The pop-up of a card has a clip
  await page.click('[data-tab="abilities"]');
  const find = page.locator('#find');
  await find.fill('super jump');
  const card = page.locator('#palette .piece:visible').first();
  await card.hover({ timeout: 40000 });
  await page.waitForFunction(() => document.querySelector('#tip video')?.currentTime > 0, null, { timeout: 40000 }).catch(() => { throw new Error('The pop-up of a card plays no clip'); });
  await find.fill('');
  // The picture of a range. Without 3D, it never comes
  for (const block of await page.locator('#canvas .block .head').all()) {
    await block.click();
    const distance = page.locator('#inspector [data-range]:visible input').first();
    if (!await distance.count()) continue;
    await distance.fill('600');
    await page.waitForTimeout(3000);
    break;
  }
  await page.waitForLoadState('networkidle');
}

for (const name of browsers) {
  const browser = await playwright[name].launch();
  const run = async (what, steps, from = browser) => {
    const context = await from.newContext({ viewport: { width: 1280, height: 900 } }), count = problems.length;
    try { await steps(context, `${name}, ${what}`); } catch (e) { problems.push(`${name}, ${what}: ${e.message}`); }
    await context.close();
    console.log(`${problems.length > count ? 'FAILED' : 'ok'}: ${name}, ${what}`);
  };
  const as = (dir, day, kept) => { folder = dir; updated = new Date(Date.UTC(2026, 0, day)); keep = kept; };

  await run('a first visit', async (context, where) => {
    as(HERE, 1, {});
    const page = await context.newPage();
    page.setDefaultTimeout(120000); // A computer without a graphics card draws the 3D slowly
    watch(page, where);
    await page.goto(address);
    await use(page);
  });

  // Some browsers refuse WebGL, such as without a graphics driver. The site says so, and everything but the 3D works
  const flat = await playwright[name].launch(name === 'firefox' ? { firefoxUserPrefs: { 'webgl.disabled': true } } : { args: ['--disable-3d-apis'] });
  await run('a visit without 3D', async (context, where) => {
    as(HERE, 1, {});
    const page = await context.newPage();
    page.setDefaultTimeout(120000); // A computer without a graphics card draws the 3D slowly
    watch(page, where);
    await page.goto(address);
    await started(page);
    if (!await page.isVisible('.nogl')) throw new Error('the site does not say that the browser can\'t show 3D');
    await use(page, 1);
  }, flat);
  await flat.close();

  // Someone opens a boss from a link, and hears about a newer version while the site asks whether to open it
  for (const [what, news] of [['a link while an update comes in', { by: 600, after: 4 }], ['a server with a slightly other time', { by: 5, after: 0 }]]) await run(what, async (context, where) => {
    as(HERE, 1, {});
    newer = news;
    const page = await context.newPage();
    page.setDefaultTimeout(120000); // A computer without a graphics card draws the 3D slowly
    pages = 0;
    watch(page, where);
    await page.goto(`${address}#config=${encodeURIComponent('"character"\n{\n"name" "Test"\n"fversion" "2"\n}')}`);
    await started(page);
    await page.waitForTimeout(5000);
    if (pages > 1) throw new Error('the page loads twice');
    if (!await page.isVisible('#dialog[open]')) throw new Error('the question about the boss is gone');
    newer = null;
  });
  newer = null;

  // The second visit has files in the browser from before the update. With the page itself in there too, it has to notice
  const all = { '.js': 14400, '.css': 14400, '.json': 14400, '.svg': 14400, '.html': 14400 };
  if (before) for (const [what, kept] of [['an update with old scripts', { '.js': 14400, '.css': 14400 }], ['an update with an old list of files', { '.json': 14400 }], ['an update with an old page', all]]) {
    if (kept === all && !readFileSync(join(before, 'index.html'), 'utf8').includes('document.lastModified')) continue; // older than 28 December 2026
    await run(what, async (context, where) => {
      as(before, 1, kept);
      const page = await context.newPage();
      page.setDefaultTimeout(120000); // A computer without a graphics card draws the 3D slowly
      await page.goto(address);
      await started(page);
      await page.waitForLoadState('networkidle');
      await page.goto('about:blank');
      as(HERE, 2, kept);
      watch(page, where, false);
      await page.goto(address);
      if (kept === all) await page.waitForFunction(() => new Date(document.lastModified).getUTCDate() === 2, null, { timeout: 60000 });
      await started(page);
      await page.waitForLoadState('networkidle');
    });
  }
  await browser.close();
}
server.close();

if (problems.length) { console.error(`\n${problems.join('\n')}`); process.exitCode = 1; } else console.log('No errors.');
