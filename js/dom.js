// Small helpers for building the page. Text is always set as text, never as HTML.
import { address } from './get.js';

export const $ = id => document.getElementById(id);

// el('button.main', { onclick }, 'Save') makes <button class="main">Save</button>
export function el(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split('.');
  const e = document.createElement(name || 'div');
  if (classes.length) e.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'dataset') Object.assign(e.dataset, v);
    else if (k === 'style') e.style.cssText = v;
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  if (name === 'button' && props.title && classes.includes('x')) e.setAttribute('aria-label', props.title); // these only show a ×
  e.append(...children.flat(9).filter(c => c != null && c !== false));
  return e;
}
export const fill = (e, ...children) => e.replaceChildren(...children.flat(9).filter(c => c != null && c !== false));

// A picture from icons.svg. Some have a shorter name, see "icons" in block-looks.json
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `${address('icons.svg')}#${iconOf[name] ?? name}`);
  svg.append(use);
  return svg;
}
export const iconOf = {};

const moreButton = (way, text, onclick) => el(`button.more.${way}`, { type: 'button', hidden: true, title: text, ariaLabel: text, onclick }, way === 'down' && text, icon('play-button'));
const scrollBy = (box, to) => box.scrollBy({ ...to, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
// Calls look() whenever a box scrolls or something in it changes
function watchBox(box, look) {
  box.addEventListener('scroll', look, { passive: true });
  const sizes = new ResizeObserver(look), watch = () => { [box, ...box.children].forEach(c => sizes.observe(c)); look(); };
  new MutationObserver(watch).observe(box, { childList: true, attributes: true, attributeFilter: ['hidden'] });
  watch();
}
// How much of the end of a box fades out, for --fade in site.css. Nothing once people are there
export const fadeEnd = box => box.style.setProperty('--fade', `${Math.max(0, Math.min(45, box.scrollHeight - box.clientHeight - box.scrollTop))}px`);
// A button that scrolls a box down, to put next to it. It is only there while the box goes on, because many browsers hide the
// scroll bar until people scroll
export function scrollButton(box, text) {
  const button = moreButton('down', text, () => scrollBy(box, { top: 0.8 * box.clientHeight }));
  watchBox(box, () => { button.hidden = box.hidden || box.scrollHeight - box.clientHeight - box.scrollTop < 6; fadeEnd(box); });
  return button;
}
// A scroll bar below a row. Those of browsers can hide, or cover what is in the row. Keys don't need it, because they go through
// the row itself
function scrollBar(box) {
  const thumb = el('i'), bar = el('div.scroll-bar', { ariaHidden: 'true' }, thumb);
  let grip = null; // where on the thumb people hold it
  const go = e => { const { left, width } = bar.getBoundingClientRect(); box.scrollLeft = ((e.clientX - left - grip) / width) * box.scrollWidth; };
  bar.onpointerdown = e => {
    if (e.button) return;
    const { left, width } = thumb.getBoundingClientRect(), on = e.clientX >= left && e.clientX <= left + width;
    grip = on ? e.clientX - left : width / 2;
    bar.setPointerCapture(e.pointerId);
    go(e);
  };
  bar.onpointermove = e => { if (grip !== null) go(e); };
  bar.onpointerup = bar.onpointercancel = () => { grip = null; };
  const look = () => {
    bar.hidden = box.scrollWidth <= box.clientWidth;
    thumb.style.width = `${(box.clientWidth / box.scrollWidth) * 100}%`;
    thumb.style.left = `${(box.scrollLeft / box.scrollWidth) * 100}%`;
  };
  return { bar, look };
}
// A row between two arrows that scroll it. Both arrows are there or neither, so nothing moves aside at the ends of the row.
// look() updates them right away
export function scrollRow(box, before, after) {
  const by = part => () => scrollBy(box, { left: part * box.clientWidth }), left = moreButton('left', before, by(-0.8)), right = moreButton('right', after, by(0.8));
  const { bar, look: move } = scrollBar(box), row = el('div.tab-row', {}, left, el('div.scrolls', {}, box, bar), right);
  const look = () => {
    left.hidden = right.hidden = box.scrollWidth <= row.clientWidth;
    left.disabled = box.scrollLeft < 1;
    right.disabled = box.scrollWidth - box.clientWidth - box.scrollLeft < 1;
    move();
  };
  watchBox(box, look);
  return { row, look };
}

let timer;
export function toast(text, action, run) {
  const t = $('toast');
  fill(t, text, action && el('button', { onclick: () => { t.hidden = true; run(); } }, action));
  t.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { t.hidden = true; }, action ? 9000 : 5000);
}

// Dragging with mouse, pen or touch. start() returns the ghost to drag, move() and drop() get the pointer event.
export function draggable(node, { start, move, drop }) {
  node.addEventListener('pointerdown', down => {
    if (down.button || down.target.closest('input,select,textarea,.no-drag')) return;
    down.stopPropagation();
    let ghost = null, dx = 0, dy = 0, hold = null;
    const begin = () => {
      const box = node.getBoundingClientRect();
      ghost = start();
      dx = down.clientX - box.left;
      dy = down.clientY - box.top;
      ghost.classList.add('ghost');
      ghost.style.width = `${Math.max(box.width, 260)}px`;
      document.body.append(ghost);
      document.body.classList.add('dragging');
    };
    const onMove = e => {
      if (!ghost) {
        const far = Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 5;
        if (e.pointerType === 'touch') { if (far) end(); return; } // a quick swipe scrolls, a long press drags
        if (!far) return;
        begin();
      }
      e.preventDefault();
      ghost.style.transform = `translate(${e.clientX - Math.min(dx, 360)}px, ${e.clientY - dy}px)`;
      move(e);
    };
    const stopScroll = e => ghost && e.preventDefault();
    const onUp = e => {
      if (ghost) {
        // The browser may send a click after a drag. It should not count as one
        const eat = c => { c.stopPropagation(); c.preventDefault(); };
        addEventListener('click', eat, true);
        setTimeout(() => removeEventListener('click', eat, true), 0);
        const was = ghost;
        end();
        was.remove();
        drop(e.type === 'pointerup' ? e : null);
      } else end();
    };
    function end() {
      clearTimeout(hold);
      ghost?.remove();
      ghost = null;
      document.body.classList.remove('dragging');
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('touchmove', stopScroll);
    }
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    addEventListener('touchmove', stopScroll, { passive: false });
    if (down.pointerType === 'touch') hold = setTimeout(() => { begin(); onMove(down); }, 280);
  });
}
