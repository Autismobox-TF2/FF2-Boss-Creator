// The Abilities screen: the palette, the blocks and the settings of the selected block.
import { $, el, fill, draggable } from './dom.js';
import { parts, partById, linked, mouthLabel } from './parts.js';
import { TRIGGERS, newBlock, newItem, newId, lists, eachBlock, rowOf, rowName, rowCount, describe } from './boss.js';
import { parseKV, writeKV } from './keyvalues.js';

let app, selected = null, search = '';
const BUTTONS = { M2: 'alt-fire', Reload: 'reload', M3: 'special attack' };

export function initBlocks(a) {
  app = a;
  $('find').oninput = e => { search = e.target.value.toLowerCase(); drawPalette(); };
  addEventListener('keydown', e => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected && !$('abilities').hidden && !e.target.closest('input,select,textarea,dialog')) {
      e.preventDefault();
      remove(selected);
    }
  });
}

export function drawBlocks() {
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
  let n = kids.findIndex(k => { const r = k.getBoundingClientRect(); return e.clientY < r.top + Math.min(r.height / 2, 24); });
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

function paletteItem(cat, text, help, make) {
  const b = el(`button.piece.${cat}`, { type: 'button', title: help, onclick: () => add(make()) }, text);
  dragBlock(b, make, false);
  return b;
}

function drawPalette() {
  const match = (...t) => !search || t.join(' ').toLowerCase().includes(search);
  const { boss } = app, groups = [];
  const free = Object.keys(TRIGGERS).filter(t => !boss.scripts.some(s => s.trigger === t) && match('trigger', TRIGGERS[t]));
  groups.push(['trigger', 'Triggers', [
    ...['0', '-1', '4', '5', '6', '7'].filter(t => free.includes(t)).map(t => el('button.piece.trigger', {
      type: 'button', onclick: () => {
        app.change(() => boss.scripts.splice(boss.scripts.findLastIndex(s => !['always', 'chain'].includes(s.trigger)) + 1, 0, { id: newId(), trigger: t, blocks: [] }));
        drawBlocks();
        document.querySelector(`[data-trigger="${t}"]`)?.scrollIntoView({ block: 'nearest' });
      },
    }, TRIGGERS[t])),
  ]]);
  groups.push(['looks', 'Sounds', match('play a sound') ? [paletteItem('looks', 'Play a sound', 'Plays one of the sounds you list', () => ({ id: newId(), sound: [''] }))] : []]);
  groups.push(['chain', 'Chains', [
    ...boss.scripts.filter(s => s.trigger === 'chain' && match('run', s.name)).map(s => paletteItem('chain', `Run ${s.name}`, 'Runs the blocks of this chain', () => ({ id: newId(), run: s.id }))),
    match('new chain') && el('button.piece.new', { type: 'button', title: 'Blocks you want to use from more than one place', onclick: () => {
      const n = boss.scripts.filter(s => s.trigger === 'chain').length + 1, s = { id: newId(), trigger: 'chain', name: `Chain ${n}`, blocks: [] };
      app.change(() => boss.scripts.splice(boss.scripts.findIndex(x => x.trigger === 'always'), 0, s));
      drawBlocks();
      document.querySelector(`[data-script="${s.id}"] input`)?.select();
    } }, 'New chain'),
  ].filter(Boolean)]);
  for (const [cat, name] of Object.entries(parts.categories))
    groups.push([cat, name, parts.list.filter(p => p.category === cat && !p.hidden && match(p.title, p.name, p.description, name)).map(p => {
      const text = p.title.replace(/\{[^}]+\}/g, '…').replace(/\s+/g, ' ');
      if (used(p)) return el(`button.piece.${cat}`, { type: 'button', disabled: true, title: 'The boss already has this, and it only works once' }, text);
      return paletteItem(cat, text, `${p.description}\n${p.name}`, () => newBlock(p));
    })]);
  fill($('blocks'), groups.filter(g => g[2].length).map(([cat, name, items]) => el('details', { open: search || drawPalette.open?.has(cat + name) || (!drawPalette.open && !['mode', 'minions'].includes(cat)), ontoggle: e => {
    drawPalette.open ??= new Set([...document.querySelectorAll('#blocks details[open]')].map(d => d.dataset.name));
    drawPalette.open[e.target.open ? 'add' : 'delete'](cat + name);
  }, dataset: { name: cat + name } }, el(`summary.${cat}`, {}, name), items)));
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

function drawBlock(b) {
  const part = partById(b.part), open = e => { e.stopPropagation(); if (!e.target.closest('input,select')) select(b.id); else if (selected !== b.id) select(b.id); };
  const shell = (cat, head, ...rest) => el(`div.block.${cat}${selected === b.id ? '.on' : ''}`, { onclick: open, dataset: { id: b.id } }, el('div.head', { tabIndex: 0, onkeydown: e => { if (e.target === e.currentTarget && e.key === 'Enter') select(b.id); } }, head), ...rest);
  if (b.sound) return shell('looks', ['Play ', el('span.pill', {}, b.sound.filter(Boolean).length > 1 ? `one of ${b.sound.length} sounds` : b.sound[0]?.replace(/^.*\//, '') || 'choose a sound')]);
  if (b.run) return shell('chain', ['Run ', el('span.pill', {}, app.boss.scripts.find(s => s.id === b.run)?.name ?? 'a chain that is gone')]);
  const head = part
    ? part.title.split(/(\{[^}]+\})/).map(t => { const s = t[0] === '{' && part.settings.find(x => x.name === t.slice(1, -1)); return s ? field(b, s) : t[0] === '{' ? '' : t; })
    : [`${b.name} `, el('small', {}, 'unknown part')];
  const mouths = [];
  const mouth = (label, list) => mouths.push(el('div.mouth', {}, label && el('div.say', {}, label), drawList(list, 'Drop blocks here')));
  for (const [m, l] of Object.entries(b.mouths)) mouth(part ? mouthLabel(part, m) : m || 'then', l);
  for (const l of part?.links ?? []) if (b.rows?.[l.key]) rowOf(b, l).forEach((list, n) => mouth((l.key && l.type === 'row' ? `${mouthLabel(part, l.key)}: ` : '') + rowName(b, l, n), list));
  (b.items ?? []).forEach(i => {
    for (const [m, l] of Object.entries(i.mouths)) {
      if (m === 'nocast_' && !l.length) continue;
      const cost = typeof i.values.cost === 'string' ? `, costs ${parseFloat(i.values.cost)}% rage` : '';
      mouth(m === 'nocast_' ? `${i.values.name}: when it can't be used` : `${i.values.name ?? 'Spell'}${cost}`, l);
    }
  });
  return shell(part?.category ?? 'other', head, ...mouths, mouths.length ? el('div.foot') : null);
}

function drawCanvas() {
  const c = $('canvas'), top = c.scrollTop, { boss } = app;
  fill(c, boss.scripts.map(s => {
    const always = s.trigger === 'always', chain = s.trigger === 'chain';
    const name = always ? 'Always on' : chain ? el('input', { value: s.name, ariaLabel: 'Name of the chain', oninput: e => {
      app.change(() => { s.name = e.target.value; }, s.id);
      drawPalette();
      document.querySelectorAll('.block.chain').forEach(n => { const b = locate(n.dataset.id)?.block; if (b?.run === s.id) n.querySelector('.pill').textContent = s.name; });
    } }) : TRIGGERS[s.trigger];
    const used = JSON.stringify(boss.scripts).includes(`"run":"${s.id}"`);
    const removable = !always && s.trigger !== '0' && !s.blocks.length && !used;
    return el('div.script', { dataset: { script: s.id, trigger: s.trigger } },
      el(`div.hat${always ? '.always' : chain ? '.chain' : ''}`, {}, chain && 'Chain ', name, removable && el('button.x', { title: 'Remove', onclick: () => { app.change(() => boss.scripts.splice(boss.scripts.indexOf(s), 1)); drawBlocks(); } }, '×')),
      drawList(s.blocks, always ? 'Drop movement and other passive blocks here' : 'Drop blocks here. They all start at the same moment'));
  }));
  c.scrollTop = top;
}

// ---------- Settings of the selected block ----------

const hasSingle = b => partById(b.part)?.single || lists(b).flat().some(hasSingle);

function sectionEditor(label, help, value, put) {
  const t = el('textarea', { rows: 6, spellcheck: false, value: Array.isArray(value) ? writeKV(value) : value ?? '', placeholder: '"name"  "value"' });
  const error = el('small.error');
  t.onchange = () => {
    const text = t.value.trim();
    try { put(text && /["{]/.test(text) ? parseKV(text) : text); error.textContent = ''; } catch (e) { error.textContent = e.message; }
  };
  return el('label', {}, el('b', {}, label), help && el('small', {}, help), t, error);
}

function settingRow(values, s, key) {
  const v = values[s.name], put = (x, merge) => { app.change(() => { if (x === '' && s.type !== 'text') delete values[s.name]; else values[s.name] = x; }, merge && `${key}/${s.name}`); drawCanvas(); };
  if (s.type === 'section' || s.type === 'attributes' || Array.isArray(v)) return sectionEditor(s.name, s.description, v, x => put(x));
  const label = [el('b', {}, s.name), s.description && el('small', {}, s.description)];
  if (s.type === 'boolean') return el('label.check', {}, el('input', { type: 'checkbox', checked: /^(true|1|yes|on)$/i.test(v ?? s.example ?? ''), onchange: e => put(String(e.target.checked)) }), el('span', {}, label));
  if (s.type === 'choice' && s.options) return el('label', {}, label, el('select', { onchange: e => put(e.target.value) },
    !s.options.some(o => String(o.value) === v) && el('option', { value: v ?? '' }, v ? `${v}` : 'Not set'),
    s.options.map(o => el('option', { value: o.value, selected: String(o.value) === v }, BUTTONS[o.text] ?? o.text))));
  if (s.type === 'flags' && s.options) return el('fieldset', {}, el('legend', {}, s.name), s.options.map(o => el('label.check', {}, el('input', { type: 'checkbox', checked: +(v ?? s.example ?? 0) & o.value, onchange: e => put(String(e.target.checked ? +(values[s.name] ?? s.example ?? 0) | o.value : +(values[s.name] ?? s.example ?? 0) & ~o.value)) }), el('span', {}, o.text))));
  return el('label', {}, label, el('input', { value: v ?? '', placeholder: s.default ? `not set, so ${s.default}` : s.example ? `not set, usually ${s.example}` : 'not set', spellcheck: false, inputMode: s.type === 'number' ? 'decimal' : 'text', oninput: e => put(e.target.value, true) }));
}

function drawInspector() {
  const box = $('inspector'), at = selected && locate(selected);
  if (box.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),textarea')) return; // being typed in
  if (!at) {
    fill(box, el('h2', {}, 'Block settings'), el('p', {}, 'Pick a block to see all of its settings.'),
      el('p', {}, 'Drag blocks from the left. Blocks in one stack start at the same moment. Use “Wait” to make something happen later.'));
    return;
  }
  const { block: b, list, n } = at, part = partById(b.part), rows = [];
  const act = (text, run, off) => el('button', { disabled: off, onclick: () => { app.change(run); drawBlocks(); } }, text);
  if (b.sound) {
    rows.push(el('p', {}, 'If you list more than one sound, the game picks one.'), b.sound.map((path, i) => el('label', {}, `Sound ${i + 1}`, app.soundInput(path, v => { app.change(() => { b.sound[i] = v; }, `${b.id}/${i}`); drawCanvas(); }))),
      el('button', { onclick: () => { app.change(() => b.sound.push('')); drawBlocks(); } }, 'Add another sound'));
  } else if (b.run) rows.push(el('p', {}, 'Runs all blocks of this chain.'));
  else {
    if (part) rows.push(el('p', {}, `${part.description}.`));
    const known = new Set(part?.settings.map(s => s.name)), hidden = linked(part?.links ?? []).add(part?.items?.key);
    for (const s of part?.settings ?? []) if (!hidden.has(s.name) && !(s.type === 'slot' && part.kind === 'action')) rows.push(settingRow(b.values, s, b.id));
    for (const k of Object.keys(b.values)) if (!known.has(k)) rows.push(settingRow(b.values, { name: k, description: '', type: 'text' }, b.id));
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
  fill(box, el('h2', {}, describe(b, app.boss)),
    el('div.row', {}, act('Up', swap(-1), !n), act('Down', swap(1), n === list.length - 1), act('Duplicate', () => { const c = copy(b); list.splice(n + 1, 0, c); selected = c.id; }, hasSingle(b)), el('button', { onclick: () => remove(b.id) }, 'Delete')),
    rows, part && el('small.tech', {}, `${b.name}, from ${part.plugin}`));
}
