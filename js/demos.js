// The small animations of the cards: in the pop-up of a card, and in the details of a block. demos/README.md is about making them.
import { el, fill, icon } from './dom.js';
import { partOf } from './parts.js';

// The name of the card of a block, which is also the name of its animation. A card made out of one value of an ability has
// that value behind it, such as "special_mobility:1"
export const cardName = part => part.name + (part.value != null ? `:${part.value}` : '');
// An ability that is split into several cards can be on the board as a whole, such as one from a config. Then it shows the first card.
// Old abilities without a card of their own show the one that took their place
const INSTEAD = { rage_rockets: 'rage_projectiles:eyes', rage_meteors: 'rage_projectiles:sky', special_gravity: 'rage_gravity', special_scale: 'rage_scale', special_color: 'rage_color', rage_danmaku_teleport: 'rage_teleport_aim', rage_block_weapon: 'rage_disarm', rage_stun: 'rage_daze', rage_overlay: 'rage_picture:show', rage_cloneattack: 'rage_minions:dead', rage_new_weapon: 'rage_give_weapon', special_menu_manager: 'special_spell_menu', rage_random_slot: 'rage_dice', special_interval: 'special_timer' };
export const partCard = part => (!part ? null : part.variants?.length ? cardName(part.variants[0]) : INSTEAD[part.name] ?? cardName(part));
export const demoOf = b => (b.target ? `target:${b.target}` : b.on != null ? `trigger:${b.on}` : b.sound ? 'sound' : b.run ? 'chain' : partCard(partOf(b)));
export const fileName = card => card.replace(/[: ]/g, '-');
export const demoFile = card => `demos/cards/${fileName(card)}.js`;
// Animations made by humans can be any of these, in any style and size
export const VIDEOS = ['webm', 'mp4'], IMAGES = ['gif', 'webp', 'png', 'svg'];

let list;
const known = () => (list ??= fetch('demos/index.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})));

// A box with the animation, which stays hidden when a card has none. Nothing is loaded before this is called
export function demo(card) {
  const box = el('div.demo', { hidden: true });
  const load = async () => {
    if (!card || !(card in await known())) return;
    // The list has the file of a human-made animation behind the letters of the card
    const human = (await known())[card].split(' ')[1], type = human?.split('.').pop();
    if (human && type !== 'js') {
      box.classList.add('own');
      box.append(await (VIDEOS.includes(type) ? video : image)(`demos/human/${human}`));
      box.hidden = false;
    } else {
      const [kit, { default: scene }] = await Promise.all([import('../demos/kit.js'), import(human ? `../demos/human/${human}` : `../${demoFile(card)}`)]);
      const canvas = el('canvas', { ariaHidden: 'true' });
      box.append(canvas);
      box.hidden = false;
      kit.play(canvas, scene);
    }
    box.dispatchEvent(new Event('ready'));
  };
  load().catch(() => { /* the card works without its animation */ });
  return box;
}

// People who turned movement off see the first moment of these, and a click plays them
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
async function video(src) {
  const node = el('video', { src, muted: true, loop: true, playsInline: true, autoplay: !still(), ariaHidden: 'true' });
  await new Promise((done, fail) => { node.onloadeddata = done; node.onerror = fail; node.load(); });
  if (still()) node.addEventListener('click', () => (node.paused ? node.play() : node.pause()));
  return node;
}
async function image(src) {
  const node = el('img', { src, alt: '' });
  await node.decode();
  if (!still()) return node;
  const first = el('canvas', { width: node.naturalWidth || 480, height: node.naturalHeight || 256, ariaHidden: 'true' });
  first.getContext('2d').drawImage(node, 0, 0, first.width, first.height);
  first.addEventListener('click', () => first.replaceWith(node));
  node.addEventListener('click', () => node.replaceWith(first));
  return first;
}

// ---------- The pop-up of a card ----------

let pop, timer, owner, clicked;
function hide() {
  clearTimeout(timer);
  pop?.remove();
  owner?.removeAttribute('aria-describedby');
  pop = owner = null;
}

function show(node, { title, icon: sign, about, off, card }) {
  hide();
  if (!node.isConnected) return;
  const moving = demo(card);
  pop = el('div.tip', { id: 'tip', role: 'tooltip' });
  fill(pop, moving, el('h3', {}, icon(sign), title), about && el('p', {}, about.replace(/\s*See https:\S+/, '')), off && el('p.off', {}, off));
  document.body.append(pop);
  owner = node;
  node.setAttribute('aria-describedby', 'tip');
  const place = () => {
    if (!pop?.contains(moving)) return;
    const n = node.getBoundingClientRect(), p = pop.getBoundingClientRect(), above = n.top - p.height - 8;
    pop.style.left = `${Math.max(8, Math.min(n.left, innerWidth - p.width - 8))}px`;
    pop.style.top = `${above >= 8 ? above : Math.min(n.bottom + 8, innerHeight - p.height - 8)}px`;
  };
  place();
  moving.addEventListener('ready', place);
}

// Shows a pop-up when the mouse rests on a card or the keyboard gets to it. On a touchscreen the details have the same
export function tip(node, what) {
  node.addEventListener('pointerenter', e => {
    // Clicking a card draws the cards again. The new one under the mouse shouldn't open a pop-up by itself
    if (clicked && Math.hypot(e.clientX - clicked.x, e.clientY - clicked.y) < 2) return;
    if (e.pointerType === 'touch' || document.body.classList.contains('dragging')) return;
    clearTimeout(timer);
    timer = setTimeout(() => show(node, what()), pop ? 60 : 250);
  });
  node.addEventListener('focus', () => { if (node.matches(':focus-visible')) show(node, what()); });
  for (const over of ['pointerleave', 'pointerdown', 'blur']) node.addEventListener(over, hide);
  node.addEventListener('click', e => { clicked = { x: e.clientX, y: e.clientY }; hide(); });
}
if (typeof addEventListener === 'function') {
  addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  addEventListener('scroll', hide, true);
}
