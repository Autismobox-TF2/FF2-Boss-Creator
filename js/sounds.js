// When the sounds of a boss play, and how each one is written in a config.
//
// FF2R only plays a sound when its value is exactly what it asks for (Bosses_GetRandomSoundCfg in core/bosses.sp). Most moments
// ask for nothing, and then a sound with any value is skipped. Some ask for a class, a number of lives or the slot of an
// ability, and then a sound without that value is skipped. So each moment here says what its value is.

import { get } from './keyvalues.js';

const CLASSES = ['scout', 'soldier', 'pyro', 'demoman', 'heavy', 'engineer', 'medic', 'sniper', 'spy'];
const NUMBERS = { scout: 1, sniper: 2, soldier: 3, demoman: 4, medic: 5, heavy: 6, pyro: 7, spy: 8, engineer: 9 }; // TFClassType
const capital = t => t && t[0].toUpperCase() + t.slice(1);
const classes = CLASSES.map(c => [c, capital(c)]);

// The Sounds screen. Every boss can have all of these. "rage" and "voice" are not names of sections, see app.js
export const MOMENTS = {
  Round: { sound_begin: 'Round starts', sound_win: 'Boss wins', sound_fail: 'Boss loses', sound_lastman: 'One enemy left' },
  Music: {
    sound_bgm: 'During the round', sound_intromusic: 'Before the round', sound_outtromusic: 'After the round',
    sound_outtromusic_win: 'After the boss wins', sound_outtromusic_lose: 'After the boss loses', sound_outtromusic_stalemate: 'After a stalemate',
  },
  Boss: {
    rage: 'Uses their rage', sound_full_rage: 'Rage meter is full', sound_ability: 'Jumps, teleports or uses another charged ability', sound_nextlife: 'Loses a life', sound_death: 'Dies',
    sound_stabbed: 'Is backstabbed', sound_stabbed_boss: 'Is backstabbed by another boss', sound_marketed: 'Is market gardened', sound_cabered: 'Is hit by a caber', sound_telefraged: 'Is telefragged',
    voice: 'Instead of a voice line of the class',
  },
  Kills: { sound_kill: 'Kills a player', sound_first_blood: 'Gets the first kill', sound_kspree: 'Killing spree', sound_kill_buildable: 'Destroys a building' },
};
const NAMES = {
  sound_intro: 'Round is about to start', sound_choice_empty: 'Not enough rage', sound_jarated: 'Jarate stops the spells', sound_footstep: 'Footstep',
  sound_action_jump: 'Jump', sound_action_attack: 'Attack', sound_action_kill: 'Kill',
};
export const eventName = (event, full = false) => {
  for (const [group, list] of Object.entries(MOMENTS)) if (list[event]) return full && group === 'Music' ? `Music ${list[event][0].toLowerCase()}${list[event].slice(1)}` : list[event];
  return NAMES[event] ?? capital(event.replace(/^(sound|catch)_/, '').replace(/_/g, ' '));
};
// Other sections that are shown as part of a moment
const SAME = { sound_lifeloss: 'sound_nextlife', sound_last_life: 'sound_nextlife', sound_hit: 'sound_kill', catch_phrase: 'voice', catch_replace: 'voice' };
export const momentOf = event => SAME[event] ?? event;
export const isMusic = event => /^sound_(bgm|intromusic|outtromusic\w*)$/.test(event);

// The value that a moment asks for: { label, options }. Without an option for '', there has to be a value
export const VALUES = {
  sound_kill: { label: 'Only', options: [['', 'Any class'], ...classes, ['sentry', 'Sentry Gun'], ['dispenser', 'Dispenser'], ['teleporter', 'Teleporter']] },
  sound_nextlife: { label: 'Lives left', options: [['', 'Any'], ...Array.from({ length: 9 }, (_, n) => [`${n + 1}`, `${n + 1}`])] },
  sound_ability: { label: 'Slot', options: [['1', '1, usually Super Jump or teleport'], ['2', '2, usually Weigh-down'], ['3', '3'], ['0', 'Rage']] },
  sound_late_kill: { label: 'Class', options: CLASSES.map(c => [`${NUMBERS[c]}`, capital(c)]) },
  sound_danmaku_reaction: { label: 'Class', options: classes },
  sound_danmaku_resupply: { label: 'Class', options: classes },
  sound_danmaku_wave: { label: 'When', options: [['tick', 'Last seconds'], ['end', 'Wave ends']] },
  sound_danmaku_killed: { label: 'When', options: [['revive', 'Can be revived'], ['dead', 'Is out of the round']] },
};
// These ask for the slot of the ability that plays them. So they are kept in its block, and writeConfig fills in the slot
export const OF_SLOT = new Set(['sound_target', 'sound_rockets']);

export const valueOf = s => (s.event === 'sound_last_life' ? '1' : (s.nodes ? get(s.nodes, 'key') : s.note) || (s.event === 'sound_ability' ? '0' : ''));
export function setValue(s, value) {
  if (momentOf(s.event) === 'sound_nextlife') s.event = value ? 'sound_lifeloss' : 'sound_nextlife';
  if (s.event === 'sound_hit' && value) s.event = 'sound_kill';
  if (!s.nodes) { s.note = value; return; }
  s.nodes = s.nodes.filter(n => n.k !== 'key');
  if (value !== '') s.nodes.unshift({ k: 'key', v: value });
}
export const newSound = (event, path) => ({ event, path, note: VALUES[event]?.options[0][0] ?? '' });

// Music has its length, title and artist in a section of its own. Without the length it plays once
export const MUSIC = { time: 'Seconds', name: 'Title', artist: 'Artist' };
const inSection = s => {
  if (s.nodes) return s.nodes;
  const more = s.more ?? [], of = k => more.find(r => r.k.toLowerCase() === k)?.v, n = s.num;
  const all = { time: s.note || of(`time${n}`) || of(`${n}music`), name: of(`name${n}`) ?? of(`${n}name`), artist: of(`artist${n}`) ?? of(`${n}artist`), overlay: of(`${n}_overlay`), duration: of(`${n}_overlay_time`) };
  return Object.entries(all).filter(([, v]) => v).map(([k, v]) => ({ k, v }));
};
export const musicValue = (s, k) => get(inSection(s), k) ?? '';
export function setMusic(s, k, v) {
  const nodes = inSection(s), at = nodes.find(n => n.k === k);
  if (at) at.v = v; else nodes.push({ k, v });
  s.nodes = nodes.filter(n => n.v !== '' || n.c);
  for (const old of ['note', 'num', 'key', 'more']) delete s[old];
}

// Sounds that this site wrote in a way that never plays, before it knew what each moment asks for
export function mend(s) {
  if (s.nodes || s.num) return s;
  if (isMusic(s.event) && s.note) setMusic(s, 'time', s.note);
  if (s.event === 'sound_lifeloss' && !s.note) s.event = 'sound_nextlife';
  return s;
}
