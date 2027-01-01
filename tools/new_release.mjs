// After a release of the engine: node tools/new_release.mjs VERSION PARTS.JSON, with docs/parts.json of that release.
// Copies the list, and writes down which abilities and settings are new, so the export can say which release a boss needs.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [version, file] = process.argv.slice(2), path = name => new URL(`../data/${name}.json`, import.meta.url), read = f => JSON.parse(readFileSync(f, 'utf8'));
if (!/^\d+(\.\d+)+$/.test(version ?? '') || !file) throw new Error('Usage: node tools/new_release.mjs VERSION PARTS.JSON');
const before = new Map(read(path('parts')).parts.map(p => [p.name, p])), abilities = [], settings = {};
for (const p of read(file).parts) {
  const was = before.get(p.name), old = was?.settings.map(s => s.name);
  if (!old || was.plugin !== p.plugin) { // an older release doesn't find one that moved to another plugin
    abilities.push(p.name);
    continue;
  }
  const added = p.settings.map(s => s.name).filter(n => !old.includes(n));
  if (added.length) settings[p.name] = added;
}
const releases = read(path('releases'));
if (abilities.length || Object.keys(settings).length) releases[version] = { ...releases[version], abilities: abilities.sort(), settings };
const lines = JSON.stringify(releases, null, 1).replace(/\[[^\][]*\]/g, l => l.replace(/\s*\n\s*/g, ' '));
writeFileSync(path('releases'), `${lines}\n`);
writeFileSync(path('parts'), readFileSync(file));
console.log(`${abilities.length} new abilities, new settings on ${Object.keys(settings).length} others`);
// What the new cards still need, such as a description, a tutorial or an animation. The same checks run on the pull request
for (const check of ['cards', 'tutorials', 'demos']) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [fileURLToPath(new URL(`check_${check}.mjs`, import.meta.url))], { encoding: 'utf8' });
  if (status) console.log(`\nStill to do, from tools/check_${check}.mjs:\n${stdout}${stderr}`);
}
