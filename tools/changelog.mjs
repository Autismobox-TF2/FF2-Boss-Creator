// Keeps CHANGELOG.md, which the site shows too. Every day with an update is one version, called after its date, such as 1.2026.12.28.
//   node tools/changelog.mjs                         puts what was merged since the last time in CHANGELOG.md, and prints the version
//   node tools/changelog.mjs --notes 1.2026.12.28     prints the lines of that version, or of the newest one, for its release on GitHub
//   node tools/changelog.mjs --commit 1.2026.12.28    prints the commit that belongs to that version
//   node tools/changelog.mjs --check BASE            fails when a pull request changes the site without a file in changes/
// .github/workflows/changelog.yml runs these. See "Changelog" in AGENTS.md.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const FILE = 'CHANGELOG.md', DONE = /<!-- Up to ([0-9a-f]{7,40})\. .*? -->/;
const SITE = /^(ai|css|data|demos|examples|ff2ot|fonts|js|tf2|vendor)\/|^(index\.html|llms\.txt|icons?\.svg)$/;
const onSite = f => SITE.test(f) && !/(^|\/)README\.md$/.test(f); // visitors never see those
const NEWEST = /^## Version 1\.(\d{4}\.\d\d\.\d\d)$/m; // these sort as text
const CHANGE = /^changes\/(?!README\.md$)[^/]+\.md$/;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
const changed = (from, to, ...more) => git('diff', '--name-only', '--no-renames', ...more, from, to).split('\n').filter(Boolean);
// The lines of a file in changes/. "none" is for an update that nobody notices
const linesOf = text => (/^\s*none\s*$/i.test(text) ? [] : text.split(/\r?\n/).filter(l => /^\s*[-*]\s+\S/.test(l)).map(l => `- ${l.replace(/^\s*[-*]\s+/, '').trim()}`));

function update() {
  // The first two versions were called "Version 2 (28 December 2026)"
  let text = readFileSync(FILE, 'utf8').replace(/^## Version \d+ \((.*)\)$/gm, (_, day) => `## Version 1.${new Date(`${day} UTC`).toISOString().slice(0, 10).replaceAll('-', '.')}`);
  const from = DONE.exec(text)[1], to = git('rev-parse', 'HEAD').trim();
  for (const line of git('log', '--first-parent', '--reverse', '--format=%H %cI', `${from}..${to}`).split('\n').filter(Boolean)) {
    const [commit, time] = line.split(' '), files = changed(`${commit}^1`, commit);
    const written = changed(`${commit}^1`, commit, '--diff-filter=AM').filter(f => CHANGE.test(f));
    let lines = written.flatMap(f => linesOf(git('show', `${commit}:${f}`)));
    if (!written.length && files.some(onSite)) {
      // Nobody wrote a file, so the title of the pull request has to do
      const [subject, , title] = git('log', '-1', '--format=%B', commit).split('\n');
      lines = [`- ${(/Merge pull request #\d+ from /.test(subject) && title ? title : subject).replace(/^\[[^\]]*\]\s*/, '').replace(/\s*\(#\d+\)$/, '')}`];
    }
    if (!lines.length) continue;
    // The day where the person who merged it lives
    const newest = NEWEST.exec(text), day = time.slice(0, 10).replaceAll('-', '.');
    // In another time zone it can still be the day before. A version never goes back a day
    if (newest?.[1] >= day) {
      const start = newest.index, end = text.indexOf('\n## ', start + 1), part = end < 0 ? text.slice(start) : text.slice(start, end);
      const fresh = lines.filter(l => !part.split('\n').includes(l));
      if (fresh.length) text = `${text.slice(0, start)}${part.trimEnd()}\n${fresh.join('\n')}\n${end < 0 ? '' : text.slice(end)}`;
    } else {
      const at = newest ? newest.index : text.length;
      text = `${text.slice(0, at)}## Version 1.${day}\n\n${lines.join('\n')}\n\n${text.slice(at)}`;
    }
  }
  text = text.replace(DONE, `<!-- Up to ${to}. Written automatically from the files in changes/, see changes/README.md -->`);
  writeFileSync(FILE, `${text.trimEnd()}\n`);
  if (existsSync('changes')) for (const f of readdirSync('changes')) if (CHANGE.test(`changes/${f}`)) rmSync(`changes/${f}`);
  console.log(`1.${NEWEST.exec(text)[1]}`);
}

function notes(version) {
  const parts = readFileSync(FILE, 'utf8').split(/^## Version /m).slice(1), part = version ? parts.find(p => p.startsWith(`${version}\n`)) : parts[0];
  console.log(part.slice(part.indexOf('\n')).trim());
}

// The last commit where this version was the newest. When a run failed, it can have come in together with the next one
function commitOf(version) {
  let hit = '';
  for (const commit of git('log', '--first-parent', '--format=%H', '--', FILE).split('\n').filter(Boolean)) {
    const newest = `1.${NEWEST.exec(git('show', `${commit}:${FILE}`))?.[1] ?? ''}`;
    if (newest >= version) hit = commit;
    if (newest <= version) break;
  }
  console.log(hit);
}

function check(base) {
  const files = changed(base, 'HEAD'), added = changed(base, 'HEAD', '--diff-filter=AM').filter(f => CHANGE.test(f));
  const empty = added.filter(f => !linesOf(readFileSync(f, 'utf8')).length && !/^\s*none\s*$/i.test(readFileSync(f, 'utf8')));
  if (empty.length) fail(`${empty.join(', ')} has no line that starts with "- ". Write "none" if nobody will notice this update.`);
  for (const f of added) {
    const loose = readFileSync(f, 'utf8').split(/\r?\n/).find(l => l.trim() && !/^[-*]\s+\S/.test(l) && !/^\s*none\s*$/i.test(l));
    if (loose) fail(`${f} has a line that doesn't start with "- ": "${loose.trim()}". Keep every point on one line.`);
  }
  if (files.includes(FILE)) console.log(`${FILE} is written automatically. Put new lines in changes/ instead.`);
  if (files.some(onSite) && !added.length) fail('This changes the site. Add a file such as changes/my-update.md with a line about it, see "Changelog" in AGENTS.md.');
  console.log('The changelog is fine.');
}
function fail(text) { console.error(text); process.exit(1); }

const [what, base] = process.argv.slice(2);
if (what === '--check') check(base); else if (what === '--notes') notes(base); else if (what === '--commit') commitOf(base); else update();
