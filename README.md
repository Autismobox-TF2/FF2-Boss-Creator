# FF2 Boss Creator

A website for making bosses for [Freak Fortress 2: Overtime](https://github.com/Autismobox-TF2/Freak-Fortress-2-Overtime). Fill in the boss's name and stats, drop in a TF2 model, or a .fbx, .obj, .glb or other 3D model, and look at it in 3D and through its own eyes, drag abilities together, add sounds, and download a folder for your server.

Everything happens in the browser. Files you add are kept on your own computer and are never uploaded.

The code and the animations of the cards were made with AI (Claude), under the direction of Autismobox. The libraries, fonts and icons under License were not.

**This is a first version to look at.** One boss with a converted model has been played on a server so far.

## Running it

There is nothing to build. Serve this folder with any web server, for example:

```
npx http-server
```

On GitHub Pages, choose "Deploy from a branch", `main`, and the root folder.

## Where things are

| File | What it does |
| --- | --- |
| `js/app.js` | The page, undo, saving, and the Boss, Sounds and Export screens |
| `js/blocks.js` | The Abilities screen |
| `js/demos.js`, `demos/` | The small animations of the cards. They are placeholders made with AI, and the goal is to replace them with ones made by humans, in any style. `demos/README.md` says how to add one |
| `js/boss.js` | Turns a boss into a config and back, and checks it for mistakes |
| `js/parts.js` | Turns the engine's list of parts into blocks |
| `js/targets.js` | The cards inside a block that say who it hits and where |
| `js/mdl.js`, `js/vtf.js`, `js/materials.js`, `js/viewer.js` | Read and show TF2 models and textures |
| `js/convert/` | Turns models from other programs into models of TF2: `read.js` opens them, `fit.js` gives them the skeleton of a class, `write.js` makes the files and `dialog.js` is the window |
| `js/settings.js` | How each setting of an ability looks |
| `js/firstperson.js` | The first-person view: which animation plays when, walking, the hands and the weapon. It follows Valve's code, so check that before you change something |
| `js/stage.js` | The piece of koth_badlands behind the model |
| `js/anim.js` | Reads and plays the animations inside a model |
| `js/tf2.js`, `tf2/` | TF2's own models, animations and sounds, each loaded only when someone picks it |
| `ff2r/`, `examples/` | The normal Saxton Hale, the boss that opens first. A new boss gets his abilities |
| `tools/pack_tf2.py`, `tools/pack_map.py`, `tools/pack_ff2r.py` | Make the files in `tf2/` and `ff2r/` |
| `js/keyvalues.js`, `js/zip.js`, `js/formula.js`, `js/files.js` | Config text, zip files, health formulas and dropped files |
| `data/parts.json` | A copy of `docs/parts.json` of the newest engine release, so every boss works on servers with that release. Do not edit it here, but copy it again after a release |
| `data/block-looks.json` | The category, name and icon of each ability |
| `data/setting-looks.json`, `data/conditions.json` | Names, units and choices of settings where the engine's list isn't clear enough, and TF2's conditions. `off` is for an old setting that is on when a config leaves it out: new bosses get that value |
| `llms.txt`, `ai/` | How to write a boss, as plain text for AI assistants. `tools/make_ai_pages.mjs` makes them from `data/`, `tools/ai_guide.md` and `tools/ai_example.cfg`. Run it after changing any of those |
| `tools/check_demos.mjs` | Checks that every card has an animation, and that it was looked at after the ability changed. Runs on every pull request |
| `CHANGELOG.md`, `changes/`, `tools/changelog.mjs` | The changelog, see below |
| `icons.svg` | All icons |

A new ability shows up once `data/parts.json` has it. Add a line to `data/block-looks.json` to give it a name and an icon, and make its animation, see `demos/README.md`. The pop-up of a card shows its description under the name. When that doesn't say enough, put a text in `popup`. A card does one thing: an ability that does more gets several cards under `variants`. Who it hits and where are target cards. The site finds the shared settings of the engine for those, and `places` is for abilities with settings of their own. `rules` are the cards for when a spell can be used. The animation can be added here before the ability is in the engine.

Files from Team Fortress 2 go in `tf2/` and nowhere else, see `tf2/README.md`. The site also works without that folder. Saxton Hale in `ff2r/` is the only model made by others here, see `ff2r/README.md`. Do not add more of those.

## Issues and pull requests

When an issue or pull request is about something you can see, such as the look of a page or how a model shows up, end its text with a `## Proof` section:

- An issue shows the problem. A pull request shows the same moment without and with the change, with a label on each. Something new only needs the new picture.
- Use a screenshot when one moment shows it, and a short video for movement or timing. Record the real page, no mock-ups. Cropping is fine.
- Use Saxton Hale or TF2's own models, not other models made by others. Leave out names and other personal details.
- Upload the files with the text on GitHub. Do not commit them.

Leave the section out when there is nothing to see.

## Changelog

Every day with an update of the site is one version. All updates of that day are in it, and a day without an update has none. The site shows `CHANGELOG.md` behind the version number at the top, and every version is a [release](https://github.com/Autismobox-TF2/FF2-Boss-Creator/releases) too.

A pull request that changes the site adds a file to `changes/` with its lines, see `changes/README.md`. A check on the pull request looks for it. After the merge, `.github/workflows/changelog.yml` puts the lines under the version of that day. Without a file, it uses the title of the pull request.

## License

AGPL-3.0, see `LICENSE`. [three.js](https://threejs.org) with its model readers, [fflate](https://github.com/101arrowz/fflate) and [meshoptimizer](https://github.com/zeux/meshoptimizer) are under the MIT license. The fonts Cabin and Changa One are under the SIL Open Font License. The icons are from [game-icons.net](https://game-icons.net), made by Lorc, Delapouite and others, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The files in `ff2r/` belong to their makers, see `ff2r/README.md`. Everything in `tf2/` comes from Team Fortress 2 and was made by Valve, except for some weapons that community members made for the Steam Workshop. This project is not made by or connected to Valve.
