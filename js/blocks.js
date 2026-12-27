// The Abilities screen: the palette, the blocks and the settings of the selected block.
import { $, el, fill, icon, draggable } from './dom.js';
import { parts, partById, linked, mouthLabel } from './parts.js';
import { TRIGGERS, newBlock, newItem, newId, lists, eachBlock, rowOf, rowName, rowCount, describe } from './boss.js';
import { parseKV, writeKV } from './keyvalues.js';

let app, selected = null, search = '', group = 'trigger', layout = 'stacks';
// Three ways to show the same abilities, until one is chosen
const LAYOUTS = { stacks: 'Stacks', cards: 'Cards', tree: 'Tree' };
const LAYOUT = 'ff2-boss-creator-layout';
const TRIGGER_ICONS = { 0: 'rage', '-1': 'life', 4: 'kill', 5: 'death', 6: 'stab', 7: 'market', 1: 'tick', 2: 'tick', 3: 'tick', always: 'always', chain: 'chain' };
const BUTTONS = { M2: 'alt-fire', Reload: 'reload', M3: 'special attack' };

export function initBlocks(a) {
  app = a;
  try { layout = LAYOUTS[localStorage.getItem(LAYOUT)] ? localStorage.getItem(LAYOUT) : layout; } catch { /* works without remembering */ }
  addEventListener('keydown', e => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected && !$('abilities').hidden && !e.target.closest('input,select,textarea,dialog')) {
      e.preventDefault();
      remove(selected);
    }
  });
}

// Opens the settings of the first of these blocks
export function showBlocks(ids) { select(ids[0]); }

export function drawBlocks() {
  $('abilities').dataset.layout = layout;
  drawPalette();
  drawCanvas();
  drawInspector();
}

// ---------- Finding things ----------

const passive = b => partById(b.part)?.kind === 'passive';
// Some parts only work once on a boss
function used(part) {
  let n = 0;
  if (part?.single) eachBlock(app.boss, b => { if (partById(b.part) === part) n++; });
  return n > 0;
}
// A part that is always on belongs under "Always on". Everything else goes anywhere but there
const fits = (b, list) => (list === app.boss.scripts.find(s => s.trigger === 'always')?.blocks) === passive(b);

function locate(id) {
  const look = list => {
    for (let n = 0; n < list.length; n++) {
      if (list[n].id === id) return { list, n, block: list[n] };
      for (const l of lists(list[n])) { const hit = look(l); if (hit) return hit; }
    }
  };
  for (const s of app.boss.scripts) { const hit = look(s.blocks); if (hit) return hit; }
}

function copy(b) {
  const c = structuredClone(b);
  const renew = x => { x.id = newId(); lists(x).flat().forEach(renew); };
  renew(c);
  return c;
}

function remove(id) {
  const at = locate(id);
  if (!at) return;
  app.change(() => at.list.splice(at.n, 1));
  selected = null;
  drawBlocks();
}

function select(id) {
  selected = id;
  document.querySelectorAll('#canvas .block').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  drawInspector();
}

// ---------- Dragging ----------

const listOf = new WeakMap(); // the page's list elements -> arrays of blocks
let target = null;

function dragBlock(node, make, from) {
  draggable(node, {
    start() {
      const b = make();
      node.classList.add('lifted');
      const g = drawBlock(b);
      g.dragged = b;
      dragBlock.now = b;
      return g;
    },
    move(e) { aim(e, dragBlock.now, from ? node : null); },
    drop(e) {
      node.classList.remove('lifted');
      const b = dragBlock.now, t = target;
      clearAim();
      if (!e) return;
      const over = document.elementFromPoint(e.clientX, e.clientY);
      if (t) {
        app.change(() => {
          let { list, n } = t;
          if (from) {
            const old = locate(b.id);
            old.list.splice(old.n, 1);
            if (old.list === list && old.n < n) n--;
          }
          list.splice(n, 0, b);
        });
        selected = b.id;
        drawBlocks();
      } else if (from && over?.closest('#palette')) remove(b.id);
    },
  });
}

function clearAim() {
  document.querySelector('.gap')?.remove();
  $('palette').classList.remove('bin');
  target = null;
}

function aim(e, b, lifted) {
  clearAim();
  const canvas = $('canvas'), view = canvas.getBoundingClientRect();
  if (lifted && document.elementFromPoint(e.clientX, e.clientY)?.closest('#palette')) return $('palette').classList.add('bin');
  if (e.clientX < view.left || e.clientX > view.right || e.clientY < view.top || e.clientY > view.bottom) return;
  if (e.clientY < view.top + 50) canvas.scrollTop -= 14;
  if (e.clientY > view.bottom - 50) canvas.scrollTop += 14;
  let best = null;
  for (const node of canvas.querySelectorAll('.list')) {
    if (lifted?.contains(node) || !fits(b, listOf.get(node))) continue;
    const r = node.getBoundingClientRect(), dx = Math.max(r.left - 24 - e.clientX, 0, e.clientX - r.right - 40), dy = Math.max(r.top - 14 - e.clientY, 0, e.clientY - r.bottom - 26);
    const score = Math.hypot(dx, dy) * 1000 + r.width * r.height / 1e4; // the closest one, and the innermost of those
    if (dx + dy < 90 && (!best || score < best.score)) best = { node, score };
  }
  if (!best) return;
  const kids = [...best.node.children].filter(c => c.classList.contains('block'));
  // Cards lie next to each other, in rows. Anything else is a stack
  const before = layout === 'cards' ? r => e.clientY < r.bottom + 6 && (e.clientX < r.left + r.width / 2 || e.clientY < r.top) : r => e.clientY < r.top + Math.min(r.height / 2, 24);
  let n = kids.findIndex(k => before(k.getBoundingClientRect()));
  if (n < 0) n = kids.length;
  best.node.insertBefore(el('div.gap'), kids[n] ?? null);
  target = { list: listOf.get(best.node), n };
}

// ---------- Palette ----------

function add(b) {
  const at = selected && locate(selected), always = app.boss.scripts.find(s => s.trigger === 'always');
  app.change(() => {
    if (passive(b)) always.blocks.push(b);
    else if (at && fits(b, at.list)) at.list.splice(at.n + 1, 0, b);
    else app.boss.scripts.find(s => s.trigger === '0').blocks.push(b);
  });
  selected = b.id;
  drawBlocks();
  document.querySelector('#canvas .block.on')?.scrollIntoView({ block: 'nearest' });
}

function paletteItem(cat, sign, text, help, make) {
  const b = el(`button.piece.${cat}`, { type: 'button', title: help, onclick: () => add(make()) }, icon(sign), el('span', {}, text));
  dragBlock(b, make, false);
  return b;
}

// [category, name, blocks] for everything that can be added
function groups() {
  const match = (...t) => search.toLowerCase().split(/\s+/).every(w => t.join(' ').toLowerCase().includes(w)), { boss } = app;
  const free = Object.keys(TRIGGERS).filter(t => !boss.scripts.some(s => s.trigger === t) && match('trigger', TRIGGERS[t]));
  const all = [['trigger', 'Triggers', ['0', '-1', '4', '5', '6', '7'].filter(t => free.includes(t)).map(t => el('button.piece.trigger', {
    type: 'button', onclick: () => {
      app.change(() => boss.scripts.splice(boss.scripts.findLastIndex(s => !['always', 'chain'].includes(s.trigger)) + 1, 0, { id: newId(), trigger: t, blocks: [] }));
      drawBlocks();
      document.querySelector(`[data-trigger="${t}"]`)?.scrollIntoView({ block: 'nearest' });
    },
  }, icon(TRIGGER_ICONS[t]), el('span', {}, TRIGGERS[t])))]];
  for (const [cat, name] of Object.entries(parts.categories)) all.push([cat, name, [
    cat === 'sounds' && match('play a sound') && paletteItem('sounds', 'sounds', 'Play a sound', 'Plays one of the sounds you list', () => ({ id: newId(), sound: [''] })),
    ...parts.list.filter(p => p.category === cat && !p.hidden && match(p.title, p.name, p.description, name)).map(p => {
      const text = shortTitle(p);
      return used(p) ? el(`button.piece.${cat}`, { type: 'button', disabled: true, title: 'The boss already has this. It only works once' }, icon(p.icon), el('span', {}, text)) : paletteItem(cat, p.icon, text, p.description, () => newBlock(p));
    }).sort((a, b) => a.textContent.localeCompare(b.textContent)),
  ].filter(Boolean)]);
  all.push(['chain', 'Chains', [
    ...boss.scripts.filter(s => s.trigger === 'chain' && match('run', s.name)).map(s => paletteItem('chain', 'chain', `Run ${s.name}`, 'Runs the blocks of this chain', () => ({ id: newId(), run: s.id }))),
    match('new chain') && el('button.piece.chain', { type: 'button', title: 'Blocks to use from more than one place', onclick: () => {
      const n = boss.scripts.filter(s => s.trigger === 'chain').length + 1, s = { id: newId(), trigger: 'chain', name: `Chain ${n}`, blocks: [] };
      app.change(() => boss.scripts.splice(boss.scripts.findIndex(x => x.trigger === 'always'), 0, s));
      drawBlocks();
      document.querySelector(`[data-script="${s.id}"] input`)?.select();
    } }, icon('chain'), el('span', {}, 'New chain')),
  ].filter(Boolean)]);
  return all.filter(g => g[2].length);
}
// The title without the values in it: "Freeze players for {duration} seconds" is "Freeze players"
const shortTitle = p => p.title.replace(/[,:]? ?(for|every|up to|after|to|within|with|by|of|under)? (exactly )?\{[^}]+\}( seconds| lives| health| damage|%)?/g, '').replace(/\s+/g, ' ').replace(/[,: ]+$/, '').trim() || p.title.replace(/[{}]/g, '');

function drawPalette() {
  const box = $('palette'), typing = document.activeElement?.id === 'find', at = typing && document.activeElement.selectionStart, all = groups();
  const find = el('input', { id: 'find', type: 'search', value: search, placeholder: 'Search', ariaLabel: 'Search abilities', oninput: e => { search = e.target.value; drawPalette(); } });
  if (!all.some(g => g[0] === group)) group = search ? all[0]?.[0] ?? group : group;
  const tab = ([cat, name], text) => el(`button.tab.${cat}`, { type: 'button', ariaPressed: cat === group, title: name, onclick: () => { group = cat; search = ''; drawPalette(); } }, icon(cat), text && el('span', {}, name));
  const now = all.filter(g => search || g[0] === group);
  if (layout === 'stacks') fill(box, find, all.map(g => el(`details.group.${g[0]}`, { open: !!search || g[0] === group, name: search ? '' : 'group', ontoggle: e => { if (e.target.open && !search) group = g[0]; } }, el('summary', {}, icon(g[0]), g[1], el('i', {}, g[2].length)), g[2])));
  else fill(box, el('div.tabs', {}, all.map(g => tab(g, layout === 'tree'))), el('div.shelf', {}, find, now.map(g => [layout === 'cards' && el('h3', {}, g[1]), el('div.pieces', {}, g[2])])));
  if (typing) { $('find').focus(); $('find').setSelectionRange(at, at); }
}

// ---------- Canvas ----------

function drawList(array, empty) {
  const l = el('div.list', {}, array.map(b => {
    const node = drawBlock(b);
    dragBlock(node, () => b, true);
    return node;
  }));
  if (!array.length) l.append(el('span.empty', {}, empty));
  listOf.set(l, array);
  return l;
}

function field(b, setting) {
  const { name, options, type } = setting, v = b.values[name], update = value => {
    app.change(() => { if (value === '') delete b.values[name]; else b.values[name] = value; }, `${b.id}/${name}`);
    drawInspector();
  };
  const label = setting.description || name;
  if (options && type === 'choice') return el('select', { title: label, ariaLabel: name, onchange: e => update(e.target.value) },
    !options.some(o => String(o.value) === v) && el('option', { value: v ?? '' }, v ?? '…'),
    options.map(o => el('option', { value: o.value, selected: String(o.value) === v }, BUTTONS[o.text] ?? o.text)));
  if (Array.isArray(v)) return el('em', {}, 'a list');
  const size = s => `width:${Math.min(20, Math.max(3, (s || String(setting.default ?? '')).length + 1.6))}ch`;
  const i = el('input', { value: v ?? '', placeholder: setting.default ?? '–', title: label, ariaLabel: name, style: size(v ?? ''), spellcheck: false });
  i.oninput = () => { i.style.cssText = size(i.value); update(i.value); };
  return i;
}

const shown = (b, setting) => {
  const v = b.values[setting.name], option = setting.options?.find(o => String(o.value) === v);
  return Array.isArray(v) ? 'a list' : BUTTONS[option?.text] ?? option?.text ?? (v || setting.default || (setting.name === 'distance' ? 'any distance' : '…')).replace(/^(-?\d+)\.0$/, '$1');
};
function drawBlock(b) {
  const part = partById(b.part), pick = e => { e.stopPropagation(); if (selected !== b.id) select(b.id); };
  const shell = (cat, sign, head, ...rest) => el(`div.block.${cat}${selected === b.id ? '.on' : ''}${rest.some(Boolean) ? '.has' : ''}`, { onclick: pick, dataset: { id: b.id } }, el('div.head', { tabIndex: 0, onkeydown: e => { if (e.target === e.currentTarget && e.key === 'Enter') select(b.id); } }, icon(sign), el('span', {}, head)), ...rest);
  if (b.sound) return shell('sounds', 'sounds', ['Play ', el('b', {}, b.sound.filter(Boolean).length > 1 ? `one of ${b.sound.length} sounds` : b.sound[0]?.replace(/^.*\//, '') || 'a sound')]);
  if (b.run) return shell('chain', 'chain', ['Run ', el('b.name', {}, app.boss.scripts.find(s => s.id === b.run)?.name ?? 'a chain that is gone')]);
  // Stacks have the values to fill in on the block. In the other two, they are only in the settings
  const head = part
    ? part.title.split(/(\{[^}]+\})/).map(t => { const s = t[0] === '{' && part.settings.find(x => x.name === t.slice(1, -1)); return s ? (layout === 'stacks' ? field(b, s) : el('b', {}, shown(b, s))) : t[0] === '{' ? '' : t; })
    : b.name;
  const mouths = [];
  const mouth = (label, list) => mouths.push(el('div.mouth', {}, label && el('div.say', {}, label), drawList(list, 'Drop here')));
  for (const [m, l] of Object.entries(b.mouths)) mouth(part ? mouthLabel(part, m) : m || 'then', l);
  for (const l of part?.links ?? []) if (b.rows?.[l.key]) rowOf(b, l).forEach((list, n) => mouth((l.key && l.type === 'row' ? `${mouthLabel(part, l.key)}: ` : '') + rowName(b, l, n), list));
  (b.items ?? []).forEach(i => {
    for (const [m, l] of Object.entries(i.mouths)) {
      if (m === 'nocast_' && !l.length) continue;
      const cost = typeof i.values.cost === 'string' ? `, ${parseFloat(i.values.cost)}% rage` : '';
      mouth(m === 'nocast_' ? `${i.values.name}: when it can't be used` : `${i.values.name ?? 'Spell'}${cost}`, l);
    }
  });
  return shell(part?.category ?? 'other', part?.icon ?? 'other', head, mouths.length ? el('div.mouths', {}, mouths) : null);
}

const folded = new Set(); // scripts that are closed
function drawCanvas() {
  const c = $('canvas'), top = c.scrollTop, { boss } = app;
  const choose = el('div.layouts', {}, 'Version', Object.entries(LAYOUTS).map(([k, name]) => el('button', { type: 'button', ariaPressed: k === layout, onclick: () => { layout = k; try { localStorage.setItem(LAYOUT, k); } catch { /* works without remembering */ } drawBlocks(); } }, name)));
  fill(c, choose, boss.scripts.map(s => {
    const always = s.trigger === 'always', chain = s.trigger === 'chain', closed = folded.has(s.id);
    const name = always ? 'Always on' : chain ? el('input', { value: s.name, ariaLabel: 'Name of the chain', oninput: e => {
      app.change(() => { s.name = e.target.value; }, s.id);
      drawPalette();
      document.querySelectorAll('.block.chain').forEach(n => { const b = locate(n.dataset.id)?.block; if (b?.run === s.id) n.querySelector('.name').textContent = s.name; });
    } }) : TRIGGERS[s.trigger];
    const inUse = JSON.stringify(boss.scripts).includes(`"run":"${s.id}"`);
    const removable = !always && s.trigger !== '0' && !s.blocks.length && !inUse;
    return el(`div.script${closed ? '.closed' : ''}`, { dataset: { script: s.id, trigger: s.trigger } },
      el(`div.hat${always ? '.always' : chain ? '.chain' : ''}`, {}, icon(TRIGGER_ICONS[s.trigger] ?? 'trigger'), el('span', {}, name),
        removable ? el('button.x', { title: 'Remove', onclick: () => { app.change(() => boss.scripts.splice(boss.scripts.indexOf(s), 1)); drawBlocks(); } }, '×')
          : s.blocks.length > 0 && el('button.fold', { ariaExpanded: !closed, title: closed ? 'Open' : 'Close', onclick: () => { folded[closed ? 'delete' : 'add'](s.id); drawCanvas(); } }, closed ? `${s.blocks.length} hidden` : '–')),
      !closed && drawList(s.blocks, always ? 'Drop movement and other passive abilities here' : 'Drop abilities here'));
  }));
  c.scrollTop = top;
}

// ---------- Settings of the selected block ----------

const hasSingle = b => partById(b.part)?.single || lists(b).flat().some(hasSingle);

const capital = t => t && t[0].toUpperCase() + t.slice(1);
function sectionEditor(label, title, value, put) {
  const t = el('textarea', { rows: 6, spellcheck: false, value: Array.isArray(value) ? writeKV(value) : value ?? '', placeholder: '"name"  "value"' });
  const error = el('span.error');
  t.onchange = () => {
    const text = t.value.trim();
    try { put(text && /["{]/.test(text) ? parseKV(text) : text); error.textContent = ''; } catch (e) { error.textContent = e.message; }
  };
  return el('label', { title }, label, t, error);
}

function settingRow(values, s, key) {
  const v = values[s.name], put = (x, merge) => { app.change(() => { if (x === '' && s.type !== 'text') delete values[s.name]; else values[s.name] = x; }, merge && `${key}/${s.name}`); drawCanvas(); };
  // The first sentence says what it is. Anything after it is about values, and goes behind it
  const [, first, more] = /^(.*?)(?:\.\s+(.*))?$/s.exec((s.description || s.name).trim()), about = first.replace(/^If (to )?(?=\w)/, '').replace(/ ?\((?:-?\d+ ?=|n is).*\)$/, '');
  const label = [capital(about), more && el('i', {}, ` ${more.replace(/\.$/, '')}`)], title = s.name;
  if (s.type === 'section' || s.type === 'attributes' && Array.isArray(v) || Array.isArray(v)) return sectionEditor(label, title, v, x => put(x));
  const on = +(v ?? s.example ?? 0);
  if (s.type === 'boolean') return el('label.switch', { title }, el('input', { type: 'checkbox', role: 'switch', checked: /^(true|1|yes|on)$/i.test(v ?? s.example ?? ''), onchange: e => put(String(e.target.checked)) }), el('span', {}, label));
  if (s.type === 'choice' && s.options) return el('label', { title }, label, el('select', { onchange: e => put(e.target.value) },
    !s.options.some(o => String(o.value) === v) && el('option', { value: v ?? '' }, v ? `${v}` : 'Not set'),
    s.options.map(o => el('option', { value: o.value, selected: String(o.value) === v }, BUTTONS[o.text] ?? o.text))));
  if (s.type === 'flags' && s.options) return el('fieldset', { title }, el('legend', {}, label), s.options.map(o => el('label.switch', {}, el('input', { type: 'checkbox', checked: on & o.value, onchange: e => put(String(e.target.checked ? on | o.value : on & ~o.value)) }), el('span', {}, o.text))));
  return el('label', { title }, label, el('input', { value: v ?? '', placeholder: s.default || (s.example ? `Usually ${s.example}` : 'Not set'), spellcheck: false, inputMode: s.type === 'number' ? 'decimal' : 'text', oninput: e => put(e.target.value, true) }));
}

let moreOpen = false;
function drawInspector() {
  const box = $('inspector'), at = selected && locate(selected);
  if (box.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),textarea')) return; // being typed in
  box.hidden = !at;
  if (!at) return;
  const { block: b, list, n } = at, part = partById(b.part), rows = [];
  const act = (text, run, off) => el('button', { disabled: off, onclick: () => { app.change(run); drawBlocks(); } }, text);
  if (b.sound) {
    rows.push(b.sound.length > 1 && el('p', {}, 'The game picks one of these.'), b.sound.map((path, i) => el('label', {}, `Sound ${i + 1}`, app.soundInput(path, v => { app.change(() => { b.sound[i] = v; }, `${b.id}/${i}`); drawCanvas(); }))),
      el('button', { onclick: () => { app.change(() => b.sound.push('')); drawBlocks(); } }, 'Add another sound'));
  } else if (!b.run) {
    if (part) rows.push(el('p', {}, `${part.description}.`));
    const known = new Set(part?.settings.map(s => s.name)), hidden = linked(part?.links ?? []).add(part?.items?.key);
    const list = [...(part?.settings ?? []).filter(s => !hidden.has(s.name) && !(s.type === 'slot' && part.kind === 'action')), ...Object.keys(b.values).filter(k => !known.has(k)).map(name => ({ name, description: '', type: 'text' }))];
    // The ones in the title come first, and long lists are folded in
    const main = list.filter(s => part?.title.includes(`{${s.name}}`)), rest = list.filter(s => !main.includes(s)), room = rest.length > 7 ? Math.max(0, 5 - main.length) : rest.length;
    rows.push([...main, ...rest.slice(0, room)].map(s => settingRow(b.values, s, b.id)));
    if (rest.length > room) rows.push(el('details.more', { open: moreOpen, ontoggle: e => { moreOpen = e.target.open; } }, el('summary', {}, `${rest.length - room} more settings`), el('div', {}, rest.slice(room).map(s => settingRow(b.values, s, b.id)))));
    for (const l of part?.links ?? []) if (b.rows?.[l.key] && !rowCount(b, l)) {
      const row = b.rows[l.key];
      rows.push(el('div.row', {}, act('Add an option', () => row.push([])), act('Remove the last option', () => row.pop(), row.length < 2 || row.at(-1).length > 0)));
    }
    if (b.items) {
      b.items.forEach((item, i) => rows.push(el('details.item', { open: b.items.length < 3 }, el('summary', {}, item.values.name || `Spell ${i + 1}`),
        part.items.settings.filter(s => s.type !== 'slot to activate').map(s => settingRow(item.values, s, `${b.id}/${i}`)),
        el('button', { onclick: () => { app.change(() => b.items.splice(i, 1)); drawBlocks(); } }, 'Remove this spell'))));
      rows.push(el('button', { onclick: () => { app.change(() => b.items.push(newItem(part, b.items.length))); drawBlocks(); } }, 'Add a spell'));
    }
  }
  const swap = d => () => { list.splice(n, 1); list.splice(n + d, 0, b); };
  fill(box, el('h2', { title: part ? `${b.name}, ${part.plugin}` : b.name }, icon(part?.icon ?? (b.sound ? 'sounds' : b.run ? 'chain' : 'other')), part ? shortTitle(part) : describe(b, app.boss)),
    el('button.x', { title: 'Close', onclick: () => { selected = null; drawBlocks(); } }, '×'),
    el('div.row', {}, act('Up', swap(-1), !n), act('Down', swap(1), n === list.length - 1), act('Duplicate', () => { const c = copy(b); list.splice(n + 1, 0, c); selected = c.id; }, hasSingle(b)), el('button', { onclick: () => remove(b.id) }, 'Delete')),
    rows);
}
