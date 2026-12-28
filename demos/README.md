# Animations of the cards

Every card on the Abilities screen has a small looping scene that shows what it does, without a word of text. It plays in the pop-up of the card, and under its title in the details on the right.

The animations made so far are placeholders, made with AI. The goal is to replace each of them with one made by a human.

## Made by a human

**The style is up to you.** Nothing under "Made with AI" is a rule for you: not the look, the colors, the signs, the length or the size. Text, 3D, pixel art, a drawing or a recording from the game are all fine. It only has to show what the card does.

1. Put your file in `demos/human/`, with the name of the card, such as `rage_chain.gif`. When one ability is several cards, the value comes behind it, such as `special_mobility-1.gif`. The names are the ones in `demos/cards/`.
   - It can be a `.gif`, `.webp`, `.png`, `.svg`, `.webm` or `.mp4`. Videos play without sound.
   - Any size and shape works. It shows at about 300 wide and at most 300 high.
   - It loads each time someone looks at the card, so a small file helps.
   - Code works too, as a `.js` like the ones in `demos/cards/`. With `paint(c, t)` instead of `draw(s, t)` you get an empty canvas of 480 by 256, without the ground.
2. Delete the placeholder in `demos/cards/`.
3. Run `node tools/check_demos.mjs --seen rage_chain`, with `:1` instead of `-1` for a value. If you can't run it, say so in the pull request, and someone else does it.

## Made with AI

Everything from here on is only for animations made with AI, so that the placeholders look alike. The style comes from the item demos of Jojo's game Farm Slop, with Team Fortress 2 in the scenes.

![Moments from twelve of them](examples.png)

### Ask for it like this

> Make a small looping demo of [card] in a flat 2.5D vector style, like the Ponder scenes of the Minecraft mod Create but simpler. A continuous piece of ground seen from above at an angle, with simple shapes on it, no outlines, running to the edges, with dark grey above it. Show one cause and its effect. Everything that lands or changes does a quick squash and stretch. No text. Follow `demos/README.md`.

### The look

- **View:** the ground from straight in front and a bit above. Places are counted in tiles, which you don't see. A tile is 1 wide and 0.62 high on screen, so depth is squashed. Things on it stand upright and aren't squashed.
- **Ground:** one continuous piece, without blocks or lines between them. It runs to the edges of the scene, so that there is no border around it, with some small specks and a 0.2 thick strip of earth at the front.
- **Size:** a scene is 480 by 256, and shows at about 300 wide. Make things as big as fits, usually on 5 by 3 tiles with a `unit` of 78. When something goes high up, take a smaller `unit`, such as 62, so that it stays in view.
- **Shapes:** flat color, rounded ends, no outlines and no gradients. Depth comes from two or three tones of one color: light on top, normal in front, dark behind or below.
- **Shadows:** one black oval at 22%, only under loose things.
- **Background:** solid dark grey, `#212326`, only above the ground.
- **Colors:** the ones in `COLORS` in `kit.js`. The ground is the dirt of Badlands.
- **Things from TF2:** draw what is really in the game, such as a level 3 Sentry gun, and don't make things up. Look at the model of an item, such as Jarate, and draw it so that players recognize it.
- **Who is who:** Saxton Hale is always the boss. Players are RED, and the boss's teammates and minions are BLU. Use different classes, so that players are easy to tell apart.

### The motion

- **Length:** 3 to 9 seconds, one idea per scene. Show the cause, then what it leads to. When the boss does it on purpose, the boss moves first.
- **Pace:** the real thing sped up a lot. A rage of 10 seconds takes about 3.
- **Easing:** slow in and slow out for everything that travels (`go`). Things fall faster and faster.
- **Squash and stretch:** 22% when something lands, goes in, comes out or changes, gone within half a second (`land`). It squashes towards its foot.
- **Small particles:** 8 to 12 drops or crumbs at the moment something happens, gone within half a second (`crumbs`).
- **Looping:** things that never stop loop without a seam (`loop: true`). In a story, everything on the ground fades out and in, in 0.3 and 0.2 seconds, which happens by itself.

### Signs that mean the same everywhere

- **An ability starts:** an orange ring on the ground with sparks, `s.effect`. Cards that say when something happens, such as "When the boss kills someone", show the moment itself and then this ring.
- **Rage** is an orange bar above the boss, **mana** blue or purple, and **health** green, then yellow and red. `s.bar`
- **Lives** are hearts, and **kills** are skulls.
- **Who it works on** has a yellow outline, and the **target** has a red crosshair.
- **A spell** is a box above the boss. A red cross means that it doesn't work now, and it is orange when it does. `spell` in `things.js`
- **A choice or a list** is a row of boxes, and the chosen one is orange. `boxes` in `things.js`
- **A button** is a key or a mouse that goes down.
- **A weapon** goes in `hold`, never next to someone as a thing of its own. Then it is in the hands, points where the face looks, and turns the right way.
- **A text** is a few thick lines, because scenes have no letters.

### Avoid

Text and arrows, 3D renders, black outlines, glow, camera moves, and more than one thing to follow at a time.

### Making one

1. Read what the ability does in the code of its plugin, not only its description. The scene has to be true: who gets hurt, where things come from and what sets it off.
2. Make `demos/cards/NAME.js`. NAME is the name of the ability, such as `rage_chain`. When one ability is several cards, the value comes behind it, such as `special_mobility-1.js`. Start from one that looks like it:

   ```js
   // What happens, in one line
   import { boss, player, go, land } from '../kit.js';

   export default {
     seconds: 4, still: 1.4,
     draw(s, t) {
       s.thing([1, 1.7], b => boss(b, { arms: go(t, 0.3, 0.6) }), { shadow: 0.32, squash: land(t - 0.55) });
     },
   };
   ```

   `t` is the time in seconds, and the same `t` always draws the same. `still` is the moment that shows best what the card does, for pictures of it. Animations play for everyone, also when the system asks for less movement, and a click in the details pauses them. A place is `[x, y, z]` in tiles: to the right, to the front and up.
3. Look in `kit.js` and `things.js` first, and put things that more cards can use there. `kit.js` has the people, the ground and what happens to them, such as `s.boss`, `s.man`, `s.hurt`, `s.explosion` and `s.bar`. `things.js` has buildings, weapons and signs.
4. Run `node tools/check_demos.mjs --seen NAME`, with `:1` instead of `-1` for a value. It adds the animation to `index.json`.
5. Watch it on the site, in the pop-up and in the details. A check can't see if it is clear or looks good.

## When an ability changes

`index.json` remembers what a card said when its animation was last looked at: its title, its description and its settings. When one of those changes, the check fails. Watch the animation, change it if it's wrong, and run `node tools/check_demos.mjs --seen NAME`. Don't run that without watching it.

An ability can also start to work differently while its description stays the same. The check can't see that, so whoever changes the ability looks at its animation.

## The check

`node tools/check_demos.mjs` runs on every pull request. It fails when a card has no animation or changed since it was looked at. A block on the board has to show one too: an ability that is split into cards shows the first of them, and `INSTEAD` in `js/demos.js` is for old abilities without a card. An animation made with AI also has to draw, move, and have no text, glow, gradients or seam. For one made by a human it only checks that the site can show the file. Every day it also runs on the newest abilities of the engine, because those reach the site by themselves.
