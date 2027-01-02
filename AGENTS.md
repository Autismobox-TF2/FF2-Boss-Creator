# For agents and contributors

`README.md` says what this site is and how to run it. [CONTRIBUTING.md](CONTRIBUTING.md) has the rules for issues and pull requests, and how to check your change. This file says where things are and how to change them.

## Where things are

| File | What it does |
| --- | --- |
| `js/app.js` | The page, undo, saving, and the Boss, Sounds and Export screens |
| `js/blocks.js` | The Abilities screen |
| `js/demos.js`, `tf2/cards/` | The clips of the cards, recorded in TF2. `tf2/cards/README.md` says how to add one |
| `js/boss.js` | Turns a boss into a config and back, and checks it for mistakes |
| `js/sounds.js` | When each sound plays and what its value has to be. The engine skips a sound with another value, so a new kind of sound goes here |
| `js/player.js` | Plays sounds, with the bar for pause, stop and volume. Every play button of the site goes through it |
| `js/ammo.js` | How much spare ammo each weapon has |
| `js/parts.js` | Turns the engine's list of parts into blocks |
| `js/targets.js` | The cards inside a block that say who it hits and where, and the add-ons. Who and where is a list of parts, as in the "targets" section of the engine (`docs/targets.md` there). The site writes the older settings whenever they can say the same, so older bosses stay as they were |
| `js/chooser.js` | The settings of a target card, and who it picks in its picture |
| `js/targetview.js` | The picture of a target card: TF2's players on the ground of `js/range.js`, with the ones who are picked lit up. Without WebGL, the card shows its clip |
| `js/mdl.js`, `js/vtf.js`, `js/materials.js`, `js/viewer.js` | Read and show TF2 models and textures |
| `js/convert/` | Turns models from other programs into models of TF2: `read.js` opens them, `fit.js` gives them the skeleton of a class, `write.js` makes the files and `dialog.js` is the window. `sound.js` turns sounds into ones that TF2 plays. `old.js` turns configs for older versions of Freak Fortress 2 into ones for Overtime |
| `js/settings.js` | How each setting of an ability looks |
| `js/lists.js` | The boxes to search in a long list of TF2, such as particle effects and attributes. The lists are in `tf2/lists.json`, made by `tools/pack_lists.py` |
| `js/firstperson.js` | The first-person view: which animation plays when, the hands and the weapon. It follows Valve's code, so check that before you change something |
| `js/stage.js` | The piece of koth_badlands behind the model |
| `js/range.js` | The picture next to a setting that is a distance. Any number in units with "distance", "radius", "range" or "reach" in its name gets one by itself. `FROM` has the ones that are not measured from where you would expect, so check a new one there. `createRangeView` makes the same picture for another place on the page |
| `js/figure.js` | Reads a model into meshes, and makes one that stands still |
| `js/anim.js` | Reads and plays the animations inside a model |
| `js/tf2.js`, `tf2/` | TF2's own models, animations and sounds, each loaded only when someone picks it. `tf2/hands/` and `tf2/first-person.json` are for the first-person view: the hands of each class with their animations, and which weapon uses which animation. `tf2/animations.json` lists the rarer animations of each class. Those are in `<class>_all.bin` and `<class>_workshop.bin`, which load when someone picks one |
| `ff2ot/`, `examples/` | Default bosses, which New starts from. Saxton Hale opens first. Run `tools/pack_ff2r.py` again when one of them changes in the engine, so the downloads stay the same |
| `tools/pack_tf2.py`, `tools/pack_map.py`, `tools/pack_ff2r.py` | Make the files in `tf2/` and `ff2ot/` |
| `tools/encode_sounds.py` | Makes the copies of TF2's sounds that `pack_tf2.py` puts in `tf2/sounds/`. All of them together are about 330 MB, and GitHub Pages allows 1 GB for the whole site, so don't raise the quality without looking at the size |
| `js/keyvalues.js`, `js/zip.js`, `js/formula.js`, `js/files.js` | Config text, zip files, health formulas and dropped files |
| `data/parts.json` | A copy of `docs/parts.json` of the newest engine release, so every boss works on servers with that release. Do not edit it here, but run `node tools/new_release.mjs VERSION PARTS.JSON` after a release. It prints the old settings whose description changed: look for new values there, and add those to `data/releases.json` by hand |
| `data/releases.json` | Which abilities and settings came with which release, so the export can say which one a boss needs |
| `data/block-looks.json` | The category, name and icon of each ability |
| `data/setting-looks.json`, `data/conditions.json` | Names, units and choices of settings where the engine's list isn't clear enough, and TF2's conditions. `off` is for an old setting that is on when a config leaves it out: new bosses get that value |
| `llms.txt`, `ai/` | How to write a boss, as plain text for AI assistants. `tools/make_ai_pages.mjs` makes them from `data/`, `tools/ai_guide.md` and `tools/ai_example.cfg`. Run it after changing any of those |
| `docs/cards.md`, `tools/check_cards.mjs`, `tools/atomic.json`, `tools/starts.json` | What every card has to live up to, and the check for it. It fails for a card without a description, or with one that only repeats its title, and for a new card that starts with values nobody looked at. Runs on every pull request |
| `data/tutorials.json`, `js/tutorial.js` | The Tutorial button of a card: an example that works and how to make it, see `docs/tutorials.md`. `tools/check_tutorials.mjs` checks them on every pull request, and `tools/check_examples.mjs` adds every example to a boss in the browser |
| `tools/check_demos.mjs` | Checks that every card has a clip or a picture, and that it was looked at after the ability changed. Runs on every pull request |
| `tools/check_targets.mjs` | Puts random targets on every ability that has them, writes them and reads them back, and fails when something got lost. Runs on every pull request |
| `tools/check_export.mjs` | Makes random bosses, plays their export like FF2R does, and fails when a card doesn't run what is behind it. Runs on every pull request. Use `node tools/check_export.mjs 20000` after a change to how `js/boss.js` gives out slots |
| `tools/check_sounds.mjs` | Checks that FF2 plays the sounds of an export, and that each stays with its card. Runs on every pull request |
| `tools/check_known.mjs`, `tools/old_bosses/`, `tools/old_bosses.json` | Opens and exports the default bosses, and fails when something gets lost. It also turns every old ability and the made-up bosses in `tools/old_bosses/` into new ones, and fails when one becomes something else than before. Did you change that on purpose? Look at the difference it prints, and run it with `--seen`. Runs on every pull request |
| `tools/check_data.mjs` | Checks that the files in `data/`, `ai/`, `ff2ot/` and `tf2/` are whole and belong together: `data/parts.json` and `data/releases.json` against the engine's releases, icons that exist, pages for AI that are up to date, and downloads that open. Runs on every pull request |
| `tools/check_use.mjs` | Uses the site like a visitor in Chromium and Firefox: undo, coming back later, Copy, a link, opening and downloading a zip, and adding a model. It also fails when something important can't be seen or a page doesn't fit, on a computer and a phone. Something new that visitors make or save goes in here. Runs on every pull request |
| `tools/check_site.mjs` | Opens the site in Chromium and Firefox and fails on any error, also with files of the version before still in the browser, and in a browser that can't show 3D. Runs on every pull request |
| `tools/test_pr.mjs` | Runs everything that GitHub runs on a pull request, and prints the proof for its text. A check or a step that you add to a workflow goes in its lists too, or it stops |
| `tools/check_pr.mjs` | Checks the title, the text and the commits of a pull request, see "Text of a pull request". `node tools/check_pr.mjs TEXT.md` checks a text before you open it. Runs on every pull request, and again when its text changes |
| `tools/check_fps.mjs` | Measures the fps and the stutter of the 3D preview next to the version before, on the same machine, and fails when it got clearly slower or the camera turns unevenly. With `?fps` after the address, the site shows the same numbers. Does not run by itself: use it when you change how the preview draws or turns |
| `js/get.js`, the script at the top of `index.html` | Give the site's files new addresses at every update, so a browser never mixes old and new ones. A new script goes on the list in `index.html`, and everything a script loads goes through `address()` or `fetchFile()`. A new version of a library in `vendor/` needs a new file name |
| `CHANGELOG.md`, `changes/`, `tools/changelog.mjs` | The changelog, see below |
| `icons.svg` | All icons |

A new ability shows up once `data/parts.json` has it. Add a line to `data/block-looks.json` to give it a name and an icon, and make its clip, see `tf2/cards/README.md`. Then go through the checklist in `docs/cards.md`. Every card needs a description and a tutorial, and the checks on a pull request fail without them. The pop-up of a card shows its description under the name. When the engine's text doesn't say more than the title, put one in `popup`. Write the tutorial in `data/tutorials.json`. A card does one thing, see `docs/cards.md`: an ability that does more gets several cards under `variants`, and a second effect or a condition becomes an add-on under `extras`. Who it hits and where are target cards. The site finds the shared settings of the engine for those, and `places` is for abilities with settings of their own. `rules` are the cards for when a spell can be used. `sounds` names sections for the sounds of an ability that the engine's list leaves out. A setting called `sound` gets a box with Play and a list of TF2's sounds by itself; one with another name needs `"y": "sound"` in `data/setting-looks.json`. The clip can be added here before the ability is in the engine.

When the engine reads a setting by position, such as the third effect for the third mark or the section "3" for the third result, an empty place has to stay empty, and removing one has to move the rest along. Give such a setting `each` in `data/setting-looks.json`. Also look up what the engine does with a number that is too high: if that breaks something, add a warning to `NEEDS` in `js/boss.js`.

Files from Team Fortress 2 go in `tf2/` and nowhere else, see `tf2/README.md`. The site also works without that folder. The bosses in `ff2ot/` are the only models made by others here, see `ff2ot/README.md`. Do not add more of those.

## Bosses of older versions

`js/convert/old.js` runs before a config is read, for dropped files, pasted text and links. A config is old when it has an `ability1` section, or no `"fversion" "2"`.

- `ABILITIES` has a function for each old ability, which returns abilities of Overtime. To support another one, add it there. When two plugins use the same name, put the plugin in front: `"plugin:ability"`
- Old plugins gave their settings as `arg1` or as words. `a.called('duration distance')` makes the words `arg1` and `arg2`
- An ability without a function stays in the config with its old plugin, and the site warns about it. It also warns about settings that a function never asks for. When such a value changes nothing, put it in `SAME`
- Keep what the boss did, also when it looks like a mistake: old versions used the first of two equal settings, and read nothing after a `}` too many. A forgotten quote is repaired, because those bosses did work
- Test a change with many real configs: each has to convert, open and export. Do not add configs of others to this repository

## Pull requests

[CONTRIBUTING.md](CONTRIBUTING.md) has the rules for issues, pull requests, proof and agents, and lists which checks to run. They apply to you too. Read it before you change something. In short:

- Open an issue first, and solve only that issue.
- Write the text as "Text of a pull request" in `CONTRIBUTING.md` says.
- Test it yourself, and put the proof in the text, see "Proof" in `CONTRIBUTING.md`. Run `node tools/test_pr.mjs` after the last commit, and paste what it prints at the end. Can't you download the browsers? Then start the workflow "Everything" on your branch, which runs it on GitHub. Paste real output, never output from memory. Ask the person you work for to record what you can't.
- Start the text with 🤖, and never say that a person reviewed it or that something was tested unless that happened.
- Never claim how the game behaves from memory. Look it up in the engine's code, or say that you didn't check it.
- Leave "Generated by" lines and links to conversations out of everything on GitHub and out of commits, also when your tools add them by default.

## Changelog

Every day with an update of the site is one version, called after its date, such as 1.2026.12.28. All updates of that day are in it, and a day without an update has none. The site shows `CHANGELOG.md` behind the version number at the top, and every version is a [release](https://github.com/Autismobox-TF2/FF2-Boss-Creator/releases) too.

A pull request that changes the site adds a file to `changes/` with its lines, see `changes/README.md`. A check on the pull request looks for it. Documents, tests and workflows need no file. After the merge, `.github/workflows/changelog.yml` puts the lines under the version of that day. Without a file, it uses the title of the pull request. Then it publishes the site, once per merge. That only works with "GitHub Actions" as the source under Settings > Pages.
