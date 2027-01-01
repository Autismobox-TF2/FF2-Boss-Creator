// The boxes to pick something from a long list of TF2, such as a particle effect, a model or an attribute, or to type your own.

import { el, fill } from './dom.js';
import { loadLists, loadWeapons } from './tf2.js';

const tidy = t => String(t ?? '').toLowerCase();
let open = null; // the list that is open. There is only one

// A button with what is chosen. A click opens a box to search in, with the list below it. groups is [[name, [[value, title]]]], or a
// promise of it. put gets the value, or null for none. none is what an empty value is called. own is what people can type themselves
export function picker({ value, groups, put, none = 'None', own = 'Search, or type your own', label = 'Choose', clear = true }) {
  let all = [];
  const text = el('span', {}, value || none), button = el('button.pick', { type: 'button', ariaHasPopup: 'listbox', ariaExpanded: 'false', ariaLabel: label, onclick: () => (box.lastChild === button ? show() : close()) }, text), box = el('div.picker', {}, button);
  const nameOf = v => all.flatMap(g => g[1]).find(([x]) => tidy(x) === tidy(v))?.[1];
  const close = () => { box.querySelector('.choices')?.remove(); button.ariaExpanded = 'false'; if (open === close) open = null; };
  const choose = v => { value = v ?? ''; text.textContent = nameOf(value) ?? (value || none); button.title = value; close(); button.focus(); put(v); };
  Promise.resolve(groups).then(g => { all = g.filter(x => x[1].length); text.textContent = nameOf(value) ?? (value || none); button.title = value ?? ''; });
  function show() {
    open?.();
    open = close;
    const find = el('input', { type: 'search', placeholder: own || 'Search', ariaLabel: own || 'Search', spellcheck: false }), list = el('div.options', { role: 'listbox' });
    const option = (v, t, extra = '') => el('button', { type: 'button', role: 'option', ariaSelected: String(tidy(v) === tidy(value)), title: v ?? '', onclick: () => choose(v) }, t, extra && el('small', {}, extra));
    const draw = () => {
      const typed = find.value.trim(), words = tidy(typed).split(/\s+/).filter(Boolean), exact = all.some(g => g[1].some(([v]) => tidy(v) === tidy(typed)));
      const found = all.map(([name, rows]) => [name, rows.filter(([v, t]) => words.every(w => tidy(t).includes(w) || tidy(v).includes(w)))]).filter(g => g[1].length);
      fill(list, clear && !typed && option(null, none), found.map(([name, rows]) => [all.length > 1 && el('h4', {}, name), rows.map(([v, t]) => option(v, t))]), own && typed && !exact && option(typed, `Use "${typed}"`), !found.length && !own && el('p', {}, 'Nothing found'));
    };
    find.oninput = draw;
    const go = way => { const buttons = [...list.querySelectorAll('button')], n = buttons.indexOf(document.activeElement) + way; (n < 0 ? find : buttons[Math.min(n, buttons.length - 1)])?.focus(); };
    const choices = el('div.choices', { onkeydown: e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); button.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); go(e.key === 'ArrowDown' ? 1 : -1); }
      if (e.key === 'Enter' && e.target === find) { e.preventDefault(); list.querySelector(find.value.trim() ? 'button' : '[aria-selected=true]')?.click(); }
      e.stopPropagation();
    } }, find, list);
    box.append(choices);
    button.ariaExpanded = 'true';
    draw();
    const now = list.querySelector('[aria-selected=true]');
    if (now) list.scrollTop = now.offsetTop - list.offsetTop - 40;
    find.focus({ preventScroll: true });
    choices.scrollIntoView({ block: 'nearest' });
  }
  return box;
}

// ---------- What is in the lists ----------

const first = (groups, name) => [...groups.filter(g => g[0] === name), ...groups.filter(g => g[0] !== name)];
export const particleGroups = kind => loadLists().then(l => first(Object.entries(l.particles), kind));
export const modelGroups = (kind, files, extra = []) => Promise.all([loadLists(), kind === 'Weapons' ? loadWeapons() : []]).then(([l, weapons]) => [
  ['', extra], ['Your files', files.filter(f => /\.mdl$/i.test(f)).map(f => [f, f.replace(/^.*\//, '')])],
  ...(kind === 'Weapons' ? [['Weapons', [...new Map(weapons.filter(w => w.model).map(w => [w.model, w.name]))].sort((a, b) => a[1].localeCompare(b[1]))]] : []),
  ...first(Object.entries(l.models), kind),
]);

let weapons = new Map();
const readWeapons = () => loadWeapons().then(l => { weapons = new Map(l.map(w => [String(w.index), w.name])); });
export const weaponName = index => weapons.get(String(index));
// The names that the cards themselves show
export const loadNames = () => Promise.all([readWeapons(), loadAttributes()]);

// ---------- Attributes ----------

// [number, text, format, a value to start with]. The formats are "%" for a multiplier, "-%" for one where lower is better, "+%" for a part, and "" for the number itself
let attributes = [];
export const loadAttributes = () => loadLists().then(l => { attributes = l.attributes; return attributes; });
const capital = t => t && t[0].toUpperCase() + t.slice(1);
// "+%s1% damage bonus" is called "Damage bonus" in the list
const plain = t => capital(t.replace(/^[+-]?%s1%? ?/, '').replace(/[+-]?%s1%?/g, '…').trim());
const short = t => (t.length > 90 ? `${t.slice(0, 88).replace(/\s\S*$/, '')}…` : t);
const ROUND = n => String(Math.round(n * 10) / 10);
// What TF2 says about an attribute with this value, such as "+50% damage bonus"
export function attributeText(number, value) {
  const [, text, format] = attributes.find(a => String(a[0]) === String(number).trim()) ?? [];
  if (!text) return '';
  if (!/^-?\d*\.?\d+$/.test(String(value ?? '').trim())) return plain(text);
  const n = { '%': (value - 1) * 100, '-%': (1 - value) * 100, '+%': value * 100 }[format] ?? +value, sign = /\+%s1/.test(text);
  return text.replace(/[+-]?%s1/g, `${sign && n > 0 ? '+' : /-%s1/.test(text) && n > 0 ? '-' : ''}${ROUND(n)}`);
}
// "2 ; 1.5 ; 6 ; 0.5" as rows
export const pairs = v => { const p = String(v ?? '').split(';').map(x => x.trim()); if (!p.at(-1)) p.pop(); return Array.from({ length: Math.ceil(p.length / 2) }, (_, n) => [p[2 * n], p[2 * n + 1] ?? '']); };

export function attributeEditor(value, put) {
  const rows = pairs(value), box = el('div.rows'), save = () => put(rows.filter(r => r[0]).map(r => r.join(' ; ')).join(' ; '));
  const groups = loadAttributes().then(l => {
    const seen = new Map();
    for (const a of l) if (!seen.has(short(plain(a[1])))) seen.set(short(plain(a[1])), String(a[0])); // some are in TF2 more than once
    return [['Attributes', [...seen].map(([t, n]) => [n, t]).sort((a, b) => a[1].localeCompare(b[1]))]];
  });
  const line = (r, n) => {
    const says = el('span.hint', {}, attributeText(...r)), again = () => { says.textContent = attributeText(...r); };
    groups.then(again);
    return el('div.attribute', {}, picker({ value: r[0], groups, none: 'Choose an attribute', clear: false, own: 'Search, or type a number', label: 'Attribute', put: v => { r[0] = v; const a = attributes.find(x => String(x[0]) === v); if (a) r[1] = a[3]; save(); draw(); } }),
      el('div.row', {}, el('input', { value: r[1], ariaLabel: 'Value', placeholder: 'Value', spellcheck: false, oninput: e => { r[1] = e.target.value.replace(/;/g, ''); save(); again(); } }), says, el('button.x', { type: 'button', title: 'Remove', onclick: () => { rows.splice(n, 1); save(); draw(); } }, '×')));
  };
  const draw = () => fill(box, rows.map(line), el('button', { type: 'button', onclick: () => { rows.push(['', '']); draw(); box.querySelectorAll('.pick')[rows.length - 1].click(); } }, rows.length ? 'Add another attribute' : 'Add an attribute'));
  draw();
  return box;
}

// Several picks with ; between them, such as a random model. With each, the place of a pick counts, such as an effect for each mark: every
// place has its own box then, and an empty one stays empty
export function manyPicker(value, put, options, add, each) {
  const all = String(value ?? '').split(';').map(x => x.trim());
  if (each) {
    const save = () => { const last = all.findLastIndex(Boolean); put(all.slice(0, last + 1).join(' ; ')); };
    const box = el('div.rows', { dataset: { amount: each.amount } });
    // Also called when the amount changes
    box.again = () => fill(box, Array.from({ length: Math.min(Math.max(each.count(), all.findLastIndex(Boolean) + 1, 1), 16) }, (_, n) => el('div', {}, el('span', {}, `${each.word} ${n + 1}`), picker({ ...options, value: all[n], label: `${options.label}: ${each.word} ${n + 1}`, put: v => { while (all.length < n) all.push(''); all[n] = v ?? ''; save(); } }))));
    box.again();
    return box;
  }
  const rows = all.filter(Boolean), box = el('div.rows'), save = () => put(rows.filter(Boolean).join(' ; '));
  const draw = () => fill(box, rows.map((r, n) => el('div.row', {}, picker({ ...options, value: r, clear: false, put: v => { rows[n] = v; save(); } }), el('button.x', { type: 'button', title: 'Remove', onclick: () => { rows.splice(n, 1); save(); draw(); } }, '×'))),
    picker({ ...options, value: '', clear: false, none: rows.length ? 'Add another' : add, put: v => { rows.push(v); save(); draw(); } }));
  draw();
  return box;
}
