# Clips of the cards

Every card on the Abilities screen has a short clip that shows what it does. It plays in the pop-up of the card, and under its title in the details on the right. Each file is only loaded when someone looks at its card.

There are three kinds:

| Kind | For |
| --- | --- |
| A clip of the game, seen from the side | Everything that players can see happen. Without the HUD |
| A clip through the eyes of a player or the boss, with the HUD | What only changes something on the screen, such as a text or a meter |
| An icon from TF2 in front of the blurred background | What can't be seen, such as sounds and settings |

## The look

- **Place:** arena_lumberyard, at the railway, with the rocks and mountains behind it. The boss stands at `-992 2464 8` and looks to `330`.
- **Who is who:** Saxton Hale is always the boss and stands on the left. Players are RED, and the boss's teammates and minions are BLU. Use different classes.
- **Camera:** it stands still, to the right of the boss. Seen from the boss it is 165 forward, 560 to the side and 125 up, with an fov of 38. For things that are wide it is further away, and for jumps also higher.
- **Moves:** only what the card is about. The boss doesn't crouch to charge a Super Jump, for example.
- **Length:** 3 to 6 seconds. Show the cause, then what it leads to. A moving icon, such as `sound.webm`, can be shorter, because it only repeats.
- **Never in view:** names of players, the chat, the console and menus of plugins that have nothing to do with the card.

## Adding one

1. Record it on a server without VAC, with `cl_drawhud 0` when the HUD isn't needed.
2. Cut it and make it small. A clip is 480 by 256, without sound, and usually 40 to 300 KB:

   ```
   ffmpeg -ss START -t LENGTH -i film.mp4 -an -vf "crop=iw:trunc(iw*256/960)*2,scale=480:256:flags=lanczos,fps=25" -c:v libvpx-vp9 -crf 34 -b:v 0 -pix_fmt yuv420p rage_chain.webm
   ```
3. Put it in this folder, with the name of the card, such as `rage_chain.webm`. When one ability is several cards, the value comes behind it, such as `special_mobility-1.webm`. A picture is a `.jpg`, `.png` or `.webp`.
4. Run `node tools/check_demos.mjs --seen rage_chain`, with `:1` instead of `-1` for a value. It adds the file to `index.json`.
5. Watch it on the site, in the pop-up and in the details. A check can't see if it is clear.

## When an ability changes

`index.json` remembers what a card said when its clip was last looked at: its title, its description and its settings. When one of those changes, the check fails. Watch the clip, make a new one if it's wrong, and run `node tools/check_demos.mjs --seen NAME`. Don't run that without watching it.

An ability can also start to work differently while its description stays the same. The check can't see that, so whoever changes the ability looks at its clip.

## The check

`node tools/check_demos.mjs` runs on every pull request. It fails when a card has no clip or picture, or changed since its clip was looked at. A block on the board has to show one too: an ability that is split into cards shows the first of them, and `INSTEAD` in `js/demos.js` is for old abilities without a card. Every day it also runs on the newest abilities of the engine.
