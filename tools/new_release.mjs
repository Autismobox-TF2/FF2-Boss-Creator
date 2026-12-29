// After a release of the engine: node tools/new_release.mjs VERSION PARTS.JSON, with docs/parts.json of that release.
// Copies the list, and writes down which abilities are new, so the export can say which release a boss needs.
import { readFileSync, writeFileSync } from 'node:fs';

const [version, file] = process.argv.slice(2), path = name => new URL(`../data/${name}.json`, import.meta.url);
if (!/^\d+(\.\d+)+$/.test(version ?? '') || !file) throw new Error('Usage: node tools/new_release.mjs VERSION PARTS.JSON');
const text = readFileSync(file, 'utf8'), names = t => JSON.parse(t).parts.map(p => p.name), had = new Set(names(readFileSync(path('parts'), 'utf8')));
const added = names(text).filter(n => !had.has(n)).sort(), releases = JSON.parse(readFileSync(path('releases'), 'utf8'));
if (added.length) releases[version] = added;
writeFileSync(path('releases'), `${JSON.stringify(releases, null, 1)}\n`);
writeFileSync(path('parts'), text);
console.log(added.length ? `New: ${added.join(', ')}` : 'No new abilities');
