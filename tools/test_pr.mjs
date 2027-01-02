// Runs every test that GitHub runs on a pull request, on your own computer. Run it after your last commit, and
// paste what it prints at the end under "## Proof" in your pull request.
//   node tools/test_pr.mjs [FOLDER]
// FOLDER is where the browsers and the results go, about 1 GB. ff2-site-tests in your home folder when left out.
// It needs Node.js 22 or newer and Git, and works on Windows, macOS and Linux. It takes about 20 minutes. It tests a
// copy of your last commit, so you can go on with your work meanwhile.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, statSync, openSync, closeSync, realpathSync } from 'node:fs';
import { homedir, arch, platform } from 'node:os';
import { join, resolve, dirname, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TEXT = 'Text of the pull request';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..'), MAIN = 'https://github.com/Autismobox-TF2/FF2-Boss-Creator.git';
const stop = text => { console.error(text); process.exit(1); };
// The checks with the names they have on GitHub. BASE is main where your branch began, BEFORE a copy of it
export const TESTS = {
  'Line for the changelog': [['tools/changelog.mjs', '--check', 'BASE']],
  'Cards and clips': [['tools/check_cards.mjs'], ['tools/check_tutorials.mjs'], ['tools/check_targets.mjs'], ['tools/check_demos.mjs']],
  'The site can be published': [publishable],
  'The site opens and exports': [['tools/check_sounds.mjs'], ['tools/check_export.mjs'], ['tools/check_known.mjs'], ['tools/check_data.mjs'], ['tools/check_site.mjs', '--before', 'BEFORE']],
  'The site works for a visitor': [['tools/check_use.mjs']],
  'Examples of tutorials': [['tools/check_examples.mjs']],
};

// The steps of those checks on GitHub that are in the list above, and the ones that only get a computer there ready
const KNOWN = ['Install Checkout', 'Install the Browsers', 'Check for a Line in the Changelog', 'Check Cards', 'Check Tutorials of Cards', 'Check Targets of Cards', 'Check Clips of Cards', 'Check That the Site Can Be Published',
  'Check the Sounds of an Export', 'Check the Connections of an Export', 'Check That Bosses Keep Everything', 'Check the Files With Data', 'Open the Site and Look for Errors', 'Use the Site Like a Visitor', 'Add the Example of Every Tutorial to a Boss'];

const git = (words, cwd = ROOT, may = false) => {
  const done = spawnSync('git', words, { cwd, encoding: 'utf8', maxBuffer: 1e9 });
  if (done.error) stop('Install Git first: https://git-scm.com/downloads');
  if (done.status && !may) stop(`git ${words.join(' ')} went wrong:\n${done.stderr}`);
  return done.stdout.trim();
};

// GitHub Pages refuses links to other files, and sites over 1 GB
function publishable(copy) {
  let size = 0;
  const links = [];
  for (const file of git(['-c', 'core.quotePath=false', 'ls-files', '-s'], copy).split('\n')) {
    const [info, name] = file.split('\t');
    if (info.startsWith('120000')) links.push(name);
    else if (!name.startsWith('.')) size += statSync(join(copy, name)).size;
  }
  const said = `The site is ${Math.round(size / 1e6)} MB. GitHub Pages allows 1000 MB${links.length ? `\nIt can't publish links to other files: ${links.join(', ')}` : ''}`;
  return [!links.length && size <= 1e9, said];
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) run();

function run() {
  // So that a check that is added to GitHub can't be forgotten here
  const workflows = join(ROOT, '.github/workflows'), known = JSON.stringify(Object.values(TESTS));
  for (const file of readdirSync(workflows)) {
    const text = readFileSync(join(workflows, file), 'utf8').replace(/\r/g, '');
    // "on" can be one line, a list or a part with settings
    if (!/\bpull_request/.test(text.match(/^["']?on["']?:.*(\n([ #-].*)?)*/m)?.[0].replace(/#.*/g, ''))) continue;
    for (const job of text.slice(text.indexOf('\njobs:')).split(/^  (?=[\w-]+:$)/m).slice(1)) {
      if (/^    if: github\.event_name != 'pull_request'/m.test(job)) continue;
      const name = job.match(/^    name: (.+)$/m)?.[1] || job.split(':')[0];
      if (name === TEXT) continue;
      if (!TESTS[name]) stop(`GitHub has a check "${name}" in ${file} that tools/test_pr.mjs doesn't know. Add it here too`);
      const steps = job.slice(job.search(/^    steps:/m)).split(/^ +- (?=\w+:)/m).slice(1).map(s => s.startsWith('name: ') ? s.slice(6, s.indexOf('\n')).trim() : s.split('\n')[0].trim());
      const strange = steps.find((s, i) => !KNOWN.includes(s) && !(s === "Check Clips of the Engine's Newest Abilities" && /if: github\.event_name != 'pull_request'/.test(job.slice(job.indexOf(s)))));
      if (strange || !steps.length) stop(`"${name}" in ${file} has a step that tools/test_pr.mjs doesn't know: ${strange || 'no steps found'}. Add it here too`);
      for (const [, tool] of job.matchAll(/node (tools\/\w+\.mjs)/g)) if (!known.includes(`"${tool}"`)) stop(`GitHub runs ${tool} in ${file}, and tools/test_pr.mjs doesn't. Add it here too`);
    }
  }

  if (+process.versions.node.split('.')[0] < 22) stop(`Install Node.js 22 or newer first: https://nodejs.org. This is ${process.version}`);
  const folder = resolve(process.argv[2] || join(homedir(), 'ff2-site-tests')), inside = relative(ROOT, folder);
  if (!inside || !inside.startsWith('..') && !isAbsolute(inside)) stop('Choose a folder outside this repository');
  const changed = git(['status', '--porcelain']);
  if (changed) stop(`Commit these files first, or take them away. Only what is in a commit gets tested:\n${changed}`);
  const commit = git(['rev-parse', 'HEAD']);
  git(['fetch', '--no-tags', MAIN, 'main']);
  const main = git(['rev-parse', 'FETCH_HEAD']), base = git(['merge-base', main, commit]);
  if (!git(['diff', '--name-only', base, commit])) stop('This branch has no changes compared with main');
  const behind = +git(['rev-list', '--count', `${base}..${main}`]);
  if (behind) console.log(`main has ${behind} newer commits than your branch. GitHub tests your change together with those. Merge main first if you want the same`);

  // The same version of the browsers as on GitHub, outside this folder so that it doesn't end up in a commit
  const version = readFileSync(join(workflows, 'site.yml'), 'utf8').match(/playwright@([\d.]+)/)[1];
  const browsers = join(folder, 'playwright'), logs = join(folder, 'test_pr'), env = { ...process.env, NODE_PATH: join(browsers, 'node_modules') };
  mkdirSync(browsers, { recursive: true });
  console.log('This takes about 20 minutes. "The site opens and exports" is most of that, and says nothing until it is done.\nInstalling the browsers ...');
  const quote = text => `"${text}"`, shell = { shell: true, encoding: 'utf8', env };
  const cli = join(browsers, 'node_modules/playwright/cli.js');
  for (const command of [`npm install --no-audit --no-fund --prefix ${quote(browsers)} playwright@${version}`, `node ${quote(cli)} install chromium firefox`]) {
    const done = spawnSync(command, shell);
    if (done.status) stop(`This went wrong: ${command}\n${done.stdout}${done.stderr}`);
  }
  const opens = spawnSync(process.execPath, ['-e', "const p = require('playwright'); (async () => { for (const b of ['chromium', 'firefox']) await (await p[b].launch()).close(); })().catch(e => { console.error(e.message); process.exit(1); })"], { env, encoding: 'utf8' });
  if (opens.status) stop(`The browsers don't start. On Ubuntu and Debian, this installs what they need: sudo "${process.execPath}" "${cli}" install-deps chromium firefox\nDoesn't that help? Start the workflow "Everything" in your fork on GitHub, see CONTRIBUTING.md\n${opens.stderr}`);

  rmSync(logs, { recursive: true, force: true });
  mkdirSync(logs);
  const copy = join(folder, 'commit'), before = join(folder, 'before'), rows = [], failed = [];
  const clean = () => { for (const path of [copy, before]) { git(['worktree', 'remove', '--force', path], ROOT, true); rmSync(path, { recursive: true, force: true }); } git(['worktree', 'prune'], ROOT, true); };
  clean();
  git(['-c', 'core.autocrlf=false', 'worktree', 'add', '--detach', copy, commit]);
  git(['-c', 'core.autocrlf=false', 'worktree', 'add', '--detach', before, base]);
  const time = ms => ms < 1e5 ? `${Math.round(ms / 1e3)} s` : `${Math.round(ms / 6e4)} min`;
  process.on('SIGINT', () => { clean(); process.exit(1); });
  for (const [name, commands] of Object.entries(TESTS)) {
    const log = join(logs, `${name.toLowerCase().replace(/\W+/g, '-')}.log`), began = Date.now();
    console.log(`${name} ...`);
    const wrong = [], file = openSync(log, 'w');
    for (const command of commands) {
      if (typeof command === 'function') {
        const [right, said] = command(copy);
        writeFileSync(file, `${said}\n`);
        if (!right) wrong.push('a file or the size');
      } else {
        const words = command.map(w => w === 'BASE' ? base : w === 'BEFORE' ? before : w);
        if (spawnSync(process.execPath, words, { cwd: copy, env, stdio: ['ignore', file, file] }).status) wrong.push(command[0]);
      }
    }
    closeSync(file);
    rows.push([name, wrong.length ? 'failed' : 'passed', `${time(Date.now() - began)}${wrong.length ? `, ${wrong.join(', ')}` : ''}`]);
    console.log(`    ${rows.at(-1).slice(1).join(', ')}`);
    if (wrong.length) { failed.push(name); console.log(`${readFileSync(log, 'utf8').trim().split('\n').slice(-40).join('\n')}\n    Everything it said: ${log}`); }
  }
  clean();
  rows.push([TEXT, 'only on GitHub', 'it reads the text that this goes in']);

  const ran = rows.length - 1, proof = ['### test_pr', '', `Commit ${commit}, compared with main at ${base.slice(0, 10)}, on ${new Date().toISOString().slice(0, 10)} with ${platform()} ${arch()}, Node.js ${process.versions.node}.`, '',
    '| Test | Result | Details |', '| --- | --- | --- |', ...rows.map(r => `| ${r.join(' | ')} |`), '', `**${ran - failed.length} of ${ran} passed**`].join('\n');
  writeFileSync(join(folder, 'proof.md'), `${proof}\n`);
  console.log(`\nPaste this under "## Proof" in your pull request. It is also in ${join(folder, 'proof.md')}\n\n${proof}`);
  if (failed.length) stop(`\nSolve these first, commit, and run this again: ${failed.join(', ')}`);
}
