# Notes for changing the site

What earlier changes taught us. `AGENTS.md` says where things are. Read the part here that your change is about, and add a note only when the next change is likely to need it.

## Cards

- **The site only offers what the newest release of the engine can do.** After a release, run `node tools/new_release.mjs VERSION PARTS.JSON`. It doesn't see new values of an old setting, so add those by hand.
- **Some abilities start slot 0, 10 or 20 when nothing is connected to them.** The site gives those an empty slot. Add a new ability like that to `NEVER_BARE` in `js/boss.js`, or it starts the whole rage.
- **An ability that other cards replace** goes on the `retired` list in `data/block-looks.json`. It is no longer offered, but a boss that has it still shows it.
- **Flags of spells are decimal numbers.** FF2 reads `0x0003` as 0. A rule below 0 is a card for when that number is not there.
- **Who and where:** "where the boss looks" is the spot on the map behind the crosshair, and "the enemy under the crosshair" is a player. Don't mix them up in a title.
- **Any ability can go under "Always on".** It gets a duration of 9999 and starts with `special_start_always`.
- **Check every starting value in the engine's code.** The examples in the opening comment of a plugin aren't good starting values by themselves. They once gave every new boss a third person view and an explosion when he died.

## What FF2 does with a config

- `class` can have any capitals, be a part of a name or be a number. Without it the boss is a Scout. `classOf` in `js/tf2.js` does the same.
- A weapon does 3.1 times its damage without `"override" "true"`.
- `"show" "false"` hides a weapon only for others. The boss still sees it.
- A custom `worldmodel` doesn't show in first person.
- `catch_replace` needs a part of the name of the voice line as its value, such as `_pains`. Empty, it never plays. `catch_phrase` replaces every other line. `sound_block_vo` mutes only the normal lines of the class.
- `knockback` 0 blocks the damage and the knockback from the boss's own weapons. 1 is meant to allow only the knockback and 2 the damage too, but the engine's code treats 1 and 2 the same. This was read in the code, not tested.
- Bosses are on BLU by default, so start with blue sleeves and textures.

## Models, sounds and first person

- **Follow Valve's public code** (source-sdk-2013) for what the preview shows, such as `tf_weaponbase.cpp` for which animation plays, `jigglebones.cpp` and `skin_ps20b.fxc`. Don't guess.
- **Limits of TF2:** 128 bones and 65,536 vertices for each model. Sounds are 11025, 22050 or 44100 Hz, and only a `.wav` can loop.
- **The gaze of eyes** comes from the attachment `eyes`. The direction of the eye itself is wrong in about half of the custom models.
- **The Heavy has no first-person swing** for normal melee weapons, except for critical hits. A class without an animation for a weapon keeps the pose of its normal weapon.
- **A Soldier or Heavy with a Grenade Launcher** has the whole screen covered, in the game too.

## Testing

- **Test in Chromium and in Firefox**, with and without 3D (`webgl.disabled` in Firefox). A browser can refuse WebGL, and the site has to work then.
- **Turn the camera when you test the preview.** A stutter once came from counting mouse events for each frame, and a still picture at a steady fps didn't show it.
- **Compare speed with the version before, on the same machine.** The machines of GitHub draw at 3 to 10 fps, so the number itself says nothing there.
- **When someone reports a problem**, look for the update of the site that caused it first, and only then at their browser.
- **A change of how configs are written** needs a check with many bosses: open each one, export it, and compare. Try random combinations too, with triggers inside triggers.
- **Before you test cards on a server**, export them with their starting values. Then only retest cards whose config changed.
- **Look at a failed card before you change it.** Bots get no menus and no texts, and a test can rely on a default of the engine that the site replaces.

## Pull requests

- **A pull request on top of another one** gets `main` as its base as soon as the lower one is merged. Otherwise its changes go into the old branch and never reach the site.
- **GitHub shows a conflict that git doesn't find:** the commit of the changelog came in between. Merge `main` into the branch and push.
- **Push commits with big files one at a time.** One large push can be cut off.
