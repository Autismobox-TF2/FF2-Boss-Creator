#!/usr/bin/env node
// Uses the site like a visitor, in real browsers, and fails when something that was made gets lost or doesn't work: undo, coming back later, the
// download, Copy, a link, opening a zip and adding a model. It also looks if the pages can be seen and fit on the screen of a computer and a phone.
// tools/check_site.mjs only looks for errors. Runs on GitHub for every pull request
//
// Usage: node tools/check_use.mjs                       with Chromium and Firefox
//        node tools/check_use.mjs --browser chromium    with one of them
// Needs Playwright: npm install playwright, then npx playwright install chromium firefox. And python3, which opens the zip
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMdl } from '../js/mdl.js';
import { readZip, writeZip } from '../js/zip.js';

const playwright = createRequire(import.meta.url)('playwright'), HERE = fileURLToPath(new URL('../', import.meta.url)), at = process.argv.indexOf('--browser');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webm': 'video/webm' };
const problems = [], browsers = at < 0 ? ['chromium', 'firefox'] : process.argv[at + 1].split(',');
const server = createServer((request, response) => {
  const path = posix.normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)), file = join(HERE, path.endsWith('/') ? `${path}index.html` : path);
  if (!file.startsWith(HERE) || !existsSync(file) || !statSync(file).isFile()) { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
});
await new Promise(done => { server.listen(0, '127.0.0.1', done); });
const address = `http://127.0.0.1:${server.address().port}/`;

const need = (right, text) => { if (!right) throw new Error(text); };
const config = page => page.evaluate(() => globalThis.bossCreator.config());
// What the page says now, as soon as it is right. Otherwise what it says after a while
async function becomes(page, right, text) {
  for (let n = 0; n < 200; n++) { if (right(await config(page))) return; await page.waitForTimeout(100); }
  throw new Error(text);
}
async function open(context, hash = '') {
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => problems.push(`An error on the page: ${e.message}`));
  await page.goto(address + hash);
  await page.waitForFunction(() => document.querySelector('.fatal') || globalThis.bossCreator, null, { timeout: 120000 });
  need(!await page.$('.fatal'), 'the site does not start');
  return page;
}
const tab = (page, name) => page.click(`[data-tab="${name}"]`);
const bytes = text => Buffer.from(text);
const BOSS = `"character"\n{\n\t"name"\t"Zip Boss"\n\t"class"\t"heavy"\n\t"health_formula"\t"5000"\n\t"fversion"\t"2"\n\t"tf_weapon_fists"\n\t{\n\t\t"index"\t"5"\n\t}\n\t"sound_begin"\n\t{\n\t\t"zip_boss/hello.mp3"\t""\n\t}\n}\n`;
const SOUND = readFileSync(join(HERE, 'vendor/three.module.min.js')).subarray(0, 5000); // never played here, it only has to come back the same
const zipOf = async files => Buffer.from(await (await writeZip(files)).arrayBuffer());

// The zip that the site makes, as another program sees it
async function downloaded(page) {
  await tab(page, 'export');
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.click('#zip')]), file = join(tmpdir(), `check_use_${process.pid}.zip`);
  await download.saveAs(file);
  const test = spawnSync('python3', ['-c', 'import sys, zipfile; bad = zipfile.ZipFile(sys.argv[1]).testzip(); sys.exit(bad and f"{bad} is damaged")', file], { encoding: 'utf8' });
  need(!test.status, `the zip doesn't open in another program: ${test.stderr.trim().split('\n').at(-1)}`);
  const data = readFileSync(file);
  return new Map((await readZip(data.buffer.slice(data.byteOffset, data.byteOffset + data.length))).map(f => [f.path, Buffer.from(f.data)]));
}

const STEPS = {
  async 'undo and coming back later'(context) {
    const page = await open(context), first = await config(page);
    await page.click('#hello-close').catch(() => {});
    await page.fill('#f-name', 'Check Boss');
    await becomes(page, t => t.includes('"Check Boss"'), 'a new name is not in the config');
    await page.click('#undo');
    await becomes(page, t => t === first, 'Undo does not bring the boss back');
    await page.click('#redo');
    await becomes(page, t => t.includes('"Check Boss"'), 'Redo does not bring the change back');
    await tab(page, 'abilities');
    const before = await config(page);
    await page.fill('#find', 'super jump');
    await page.locator('#palette .piece:visible').first().click();
    await becomes(page, t => t !== before, 'a click on a card adds nothing');
    const added = await config(page);
    await page.keyboard.press('Escape');
    await page.locator('body').press('Control+z');
    await becomes(page, t => t === before, 'Ctrl+Z does not take the card away');
    await page.locator('body').press('Control+y');
    await becomes(page, t => t === added, 'Ctrl+Y does not bring the card back');
    // The last thing is a change, because undo and redo save by themselves
    await tab(page, 'boss');
    await page.fill('#f-name', 'Last Boss');
    await becomes(page, t => t.includes('"Last Boss"'), 'a second name is not in the config');
    const last = await config(page);
    await page.close();
    const again = await open(context);
    need(await config(again) === last, 'the boss is not the same after closing the page and coming back');
  },
  async 'a zip, its files and the download'(context) {
    let page = await open(context);
    await page.setInputFiles('#picker', { name: 'zip_boss.zip', mimeType: 'application/zip', buffer: await zipOf([{ path: 'zip_boss/addons/sourcemod/configs/freak_fortress_2/zip_boss.cfg', data: BOSS }, { path: 'zip_boss/sound/zip_boss/hello.mp3', data: SOUND }]) });
    await becomes(page, t => t.includes('"Zip Boss"'), 'the boss in a zip does not open');
    await tab(page, 'files');
    need(await page.isVisible('[data-file="sound/zip_boss/hello.mp3"]'), 'the sound in the zip is not on the Files page');
    await page.waitForTimeout(500);
    await page.close();
    page = await open(context);
    await tab(page, 'files');
    need(await page.isVisible('[data-file="sound/zip_boss/hello.mp3"]'), 'the files are gone after closing the page and coming back');
    const files = await downloaded(page), cfg = files.get('zip_boss/addons/sourcemod/configs/freak_fortress_2/zip_boss.cfg')?.toString();
    need(cfg, `the download has no config in the folder of the server, but ${[...files.keys()].join(', ')}`);
    need(cfg === await config(page), 'the config in the download is not the one on the page');
    need(files.get('zip_boss/sound/zip_boss/hello.mp3')?.equals(SOUND), 'the sound in the download is missing or not the same');
    need(/"download"[^}]*"sound\/zip_boss\/hello\.mp3"/.test(cfg), 'players would not download the sound, as the config does not name it');
    // What can't be used is said on the page
    await tab(page, 'files');
    await page.setInputFiles('#picker', { name: 'boss.rar', mimeType: 'application/x-rar', buffer: bytes('Rar!') });
    await page.waitForSelector('#file-notes .file-note');
    await page.setInputFiles('#picker', { name: 'broken.cfg', mimeType: 'text/plain', buffer: bytes('nothing that FF2 reads') });
    await page.waitForFunction(() => document.querySelectorAll('#file-notes .file-note').length > 1);
  },
  async 'the download of a default boss'(context) {
    const page = await open(context), list = JSON.parse(readFileSync(join(HERE, 'ff2ot/index.json'), 'utf8')).bosses, name = list[0];
    const files = await downloaded(page), paths = [...files.keys()];
    for (const [path, size] of name.whole) { const found = paths.find(p => p.endsWith(`/${path}`)); need(found && files.get(found).length === size, `${path} of ${name.name} is missing in the download`); }
  },
  async 'Copy and the link'(context) {
    await context.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { globalThis.copied = t; } } }); });
    const page = await open(context), copied = async button => { await page.evaluate(() => { globalThis.copied = null; }); await page.click(button); await page.waitForFunction(() => globalThis.copied !== null); return page.evaluate(() => globalThis.copied); };
    await page.evaluate(text => globalThis.bossCreator.open(text), BOSS);
    // Letters that need care in a link
    await page.evaluate(() => globalThis.bossCreator.open(globalThis.bossCreator.config().replace('Zip Boss', 'Böss №1 + ???')));
    await tab(page, 'export');
    const text = await config(page);
    need(await copied('#copy') === text, 'Copy config does not copy the config');
    for (let n = 0; n < 3; n++) { // other lengths end in another way
      const link = await copied('#link'), now = await config(page), visitor = await open(context, new URL(link).hash);
      await visitor.click('#dialog .main');
      await becomes(visitor, t => t === now, 'the link opens another boss than the one on the page');
      await visitor.close();
      await page.evaluate(() => globalThis.bossCreator.open(globalThis.bossCreator.config().replace('???', '????')));
    }
  },
  async 'a model from another program'(context) {
    const page = await open(context), cube = ['0 0 0', '1 0 0', '1 1 0', '0 1 0', '0 0 1', '1 0 1', '1 1 1', '0 1 1'].map(v => `v ${v}`).concat(['1 4 3 2', '5 6 7 8', '1 2 6 5', '2 3 7 6', '3 4 8 7', '4 1 5 8'].map(f => `f ${f}`)).join('\n');
    await page.setInputFiles('#picker', { name: 'crate.obj', mimeType: 'text/plain', buffer: bytes(cube) });
    await page.waitForFunction(() => { const b = document.querySelector('#dialog .main'), e = document.querySelector('#dialog .error'); return (b && !b.disabled) || e; }, null, { timeout: 120000 });
    need(!await page.$('#dialog .error'), `the model is not made: ${await page.$eval('#dialog .error', e => e.textContent).catch(() => '')}`);
    await page.click('#dialog .main');
    await becomes(page, t => /"model"\s+"models\/freak_fortress_2\/[^"]*crate\.mdl"/.test(t), 'the boss does not wear the model');
    const files = await downloaded(page), of = end => [...files].find(([p]) => p.endsWith(`crate${end}`))?.[1];
    for (const end of ['.mdl', '.vvd', '.dx90.vtx', '.phy']) need(of(end)?.length, `the download has no crate${end}`);
    const mdl = readMdl(of('.mdl'));
    need(mdl.materials.length === 1 && /crate\.mdl$/.test(mdl.name), 'the model that was made does not know its own name or material');
    need([...files.keys()].some(p => p.endsWith('.vtf')), 'the download has no texture for the model');
    need(of('.vvd').readInt32LE(16) >= 8, 'the model has no corners');
  },
  // Every page is there, can be seen and pressed, and fits
  async 'how it looks'(context) {
    const page = await open(context);
    await page.click('#hello-close').catch(() => {});
    const PAGES = { boss: ['#view canvas, #view', '#f-name', '#form'], abilities: ['#palette .piece', '#canvas .block', '#find'], sounds: ['#sounds .event', '#sounds button'], files: ['#files button'], export: ['#zip', '#copy', '#link', '#checks li'], guide: ['#guide h2', '#guide button'] };
    for (const [screen, width, height] of [['a computer', 1280, 800], ['a small window', 900, 700], ['a phone', 390, 800]]) {
      await page.setViewportSize({ width, height });
      for (const [name, wanted] of Object.entries(PAGES)) {
        await tab(page, name);
        await page.waitForTimeout(300);
        const wrong = await page.evaluate(list => {
          const out = [], main = document.querySelector('main section:not([hidden])');
          if (document.documentElement.scrollWidth > innerWidth + 1) out.push('the page is wider than the screen');
          for (const e of [document.querySelector('header'), document.querySelector('main'), main]) { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) out.push(`<${e.tagName.toLowerCase()}${e.id && ` id="${e.id}"`}> goes past the side of the screen`); }
          for (const query of ['header [data-tab]', '#undo', '#new', '#open', ...list]) {
            const e = [...document.querySelectorAll(query)].find(x => x.getBoundingClientRect().width);
            if (!e) { out.push(`there is no ${query}`); continue; }
            e.scrollIntoView({ block: 'center', inline: 'center' });
            if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) { out.push(`${query} can't be seen`); continue; }
            for (let p = e; p; p = p.parentElement) if (+getComputedStyle(p).opacity < 0.2) { out.push(`${query} can't be seen`); break; }
            const r = e.getBoundingClientRect(), x = Math.min(innerWidth, r.right) / 2 + Math.max(0, r.left) / 2, y = Math.min(innerHeight, r.bottom) / 2 + Math.max(0, r.top) / 2, top = document.elementFromPoint(x, y);
            if (!top || !(e.contains(top) || top.contains(e))) out.push(`${query} is behind ${top ? `<${top.tagName.toLowerCase()} class="${top.className}" id="${top.id}">` : 'the edge of the screen'}`);
          }
          return out;
        }, wanted);
        for (const w of wrong) problems.push(`${page.where}, ${name} on ${screen}: ${w}`);
      }
    }
  },
};

await Promise.all(browsers.map(async name => {
  const browser = await playwright[name].launch();
  for (const [what, steps] of Object.entries(STEPS)) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }), count = problems.length;
    context.on('page', p => { p.where = name; });
    try { await steps(context); } catch (e) { problems.push(`${name}, ${what}: ${e.message.split('\n')[0]}`); }
    await context.close();
    console.log(`${problems.length > count ? 'FAILED' : 'ok'}: ${name}, ${what}`);
  }
  await browser.close();
}));
server.close();
if (problems.length) { console.error(`\n${[...new Set(problems)].join('\n')}`); process.exitCode = 1; } else console.log('Everything works.');
