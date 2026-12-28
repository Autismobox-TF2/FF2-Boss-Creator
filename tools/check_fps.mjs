#!/usr/bin/env node
// Measures the fps of the 3D preview, next to that of another version on the same machine, and fails when it got clearly slower or
// stutters more. The number itself says little: the machines of GitHub have no graphics card, so they draw 3D slowly.
// Also checks that the camera turns evenly
//
// Usage: node tools/check_fps.mjs --before FOLDER                       with Chromium and Firefox
//        node tools/check_fps.mjs --before FOLDER --browser chromium    with one of them
// Needs Playwright, see tools/check_site.mjs
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const playwright = createRequire(import.meta.url)('playwright');
const value = name => { const n = process.argv.indexOf(name); return n < 0 ? null : process.argv[n + 1]; };
const HERE = fileURLToPath(new URL('../', import.meta.url)), before = resolve(value('--before')), browsers = value('--browser')?.split(',') ?? ['chromium', 'firefox'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const ROUNDS = 3, SECONDS = 8;
// What is measured, with how much slower it may get. Everything in milliseconds, and a few more never matter
const LIMITS = { 'usual picture': [1.3, 5], 'slow pictures (1 of 20)': [1.5, 10], 'scripts for a picture': [1.6, 2], 'slowest scripts': [2, 15] };
const problems = [];

async function serve(folder) {
  const server = createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)), file = join(folder, path.endsWith('/') ? `${path}index.html` : path);
    if (!file.startsWith(folder) || !existsSync(file) || !statSync(file).isFile()) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    if (request.method === 'HEAD') response.end(); else createReadStream(file).pipe(response);
  });
  await new Promise(done => { server.listen(0, '127.0.0.1', done); });
  return server;
}
// Runs in the page, before its own scripts. Keeps how long the scripts of every picture take
function spy() {
  const next = globalThis.requestAnimationFrame.bind(globalThis);
  globalThis.scriptTimes = [];
  globalThis.requestAnimationFrame = run => next(t => { const start = performance.now(); run(t); globalThis.scriptTimes.push(performance.now() - start); });
  globalThis.measure = seconds => new Promise(done => {
    const gaps = [], at = (list, part) => { list.sort((a, b) => a - b); return list[Math.floor((list.length - 1) * part)]; }, start = performance.now();
    let last = start;
    globalThis.scriptTimes = [];
    const step = () => {
      const now = performance.now();
      gaps.push(now - last);
      globalThis.moveMouse?.(3);
      last = now;
      if (now - start < seconds * 1000) next(step);
      else done({ 'usual picture': at(gaps, 0.5), 'slow pictures (1 of 20)': at(gaps, 0.95), 'scripts for a picture': at(globalThis.scriptTimes, 0.5), 'slowest scripts': at(globalThis.scriptTimes, 1) });
    };
    next(step);
  });
}
// Grabs the canvas, and returns what moves the mouse. Runs in the page
function grab() {
  const canvas = document.querySelector('#view canvas'), { left, top } = canvas.getBoundingClientRect();
  let x = left + 10;
  const send = type => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', buttons: 1, clientX: x, clientY: top + 100, bubbles: true }));
  canvas.setPointerCapture = canvas.releasePointerCapture = () => {}; // these only accept a real mouse
  send('pointerdown');
  globalThis.moveMouse = pixels => { x += pixels; send('pointermove'); };
}
// The camera has to move once for every picture. When it also moves at every signal of the mouse, it turns unevenly, because some
// pictures get more signals than others. Returns how far it turned right after a few signals, and a while later
async function turn() {
  const { camera } = document.querySelector('.fps'), start = camera();
  for (let i = 0; i < 5; i++) globalThis.moveMouse(10);
  const atOnce = camera() - start;
  await new Promise(done => { setTimeout(done, 3000); });
  return [atOnce, camera() - start].map(Math.abs);
}
async function open(browser, server, density, query = '') {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: density });
  await page.addInitScript(spy);
  await page.goto(`http://127.0.0.1:${server.address().port}/${query}`);
  await page.waitForFunction(() => document.querySelector('.nogl') || (document.querySelector('#view canvas') && !document.querySelector('.wait')), null, { timeout: 90000 });
  if (await page.isVisible('.nogl')) { await page.close(); return null; }
  await page.waitForTimeout(3000);
  return page;
}

const servers = [await serve(before), await serve(HERE)];
for (const name of browsers) {
  const browser = await playwright[name].launch(name === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true } } : {});
  const best = [{}, {}]; // for both versions, the best of all rounds. Something else can slow the machine down, but nothing makes it faster
  let skipped = false;
  for (let round = 0; round < ROUNDS && !skipped; round++) for (const n of [0, 1]) {
    const page = await open(browser, servers[n], 1);
    if (!page) { skipped = true; break; }
    for (const view of ['turning the camera', 'first person']) {
      if (view === 'turning the camera') await page.evaluate(grab); else { await page.click('#first'); await page.evaluate(() => { globalThis.moveMouse = null; }); await page.waitForTimeout(5000); }
      const result = await page.evaluate(s => globalThis.measure(s), SECONDS);
      best[n][view] ??= { ...result };
      for (const [k, v] of Object.entries(result)) best[n][view][k] = Math.min(best[n][view][k], v);
    }
    await page.close();
  }
  if (skipped) {
    console.log(`${name} has no 3D on this machine`);
    if (name === 'chromium') problems.push('chromium shows no 3D');
    await browser.close();
    continue;
  }
  for (const [view, now] of Object.entries(best[1])) {
    const old = best[0][view], fps = r => (1000 / r['usual picture']).toFixed(1);
    console.log(`\n${name}, ${view}: ${fps(old)} fps before, ${fps(now)} fps now`);
    for (const [what, [times, more]] of Object.entries(LIMITS)) {
      const slower = now[what] > Math.max(old[what] * times, old[what] + more);
      console.log(`  ${slower ? 'SLOWER' : 'ok'}: ${what} ${old[what].toFixed(1)} ms before, ${now[what].toFixed(1)} ms now`);
      if (slower) problems.push(`${name}, ${view}: ${what} takes ${now[what].toFixed(1)} ms instead of ${old[what].toFixed(1)} ms`);
    }
  }
  const turning = await open(browser, servers[1], 1, '?fps');
  await turning.evaluate(grab);
  const [atOnce, later] = await turning.evaluate(turn), even = !atOnce && later > 0.01;
  console.log(`\n${name}, the camera follows the mouse: ${even ? 'ok' : 'WRONG'}`);
  if (atOnce) problems.push(`${name}: the camera moves at every signal of the mouse, not once for every picture`);
  if (later <= 0.01) problems.push(`${name}: the camera does not follow the mouse`);
  await turning.close();
  // A slow machine with a sharp screen has to get fewer pixels
  const page = await open(browser, servers[1], 2);
  const slow = await page.evaluate(() => globalThis.measure(4)), less = () => { const c = document.querySelector('#view canvas'); return c.width < c.clientWidth * 1.9; };
  if (slow['usual picture'] > 30 && !await page.waitForFunction(less, null, { timeout: 60000 }).then(() => true, () => false)) problems.push(`${name}: the preview is slow, and still draws every pixel of a sharp screen`);
  await browser.close();
}
servers.forEach(s => { s.close(); s.closeAllConnections(); });

if (problems.length) { console.error(`\n${problems.join('\n')}`); process.exitCode = 1; } else console.log('\nThe preview is not slower.');
