# FF2 Boss Creator

A website for making bosses for [Freak Fortress 2 Rewrite](https://github.com/Autismobox-TF2/Freak-Fortress-2-Rewrite). Fill in the boss's name and stats, drop in a TF2 model and look at it in 3D, snap ability blocks together, add sounds, and download a folder for your server.

Everything happens in the browser. Files you add are kept on your own computer and are never uploaded.

**This is a first version to look at.** Bosses made with it have not been tested on a server yet.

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
| `js/boss.js` | Turns a boss into a config and back, and checks it for mistakes |
| `js/parts.js` | Turns the engine's list of parts into blocks |
| `js/mdl.js`, `js/vtf.js`, `js/viewer.js` | Read and show TF2 models and textures |
| `js/anim.js` | Reads and plays the animations inside a model |
| `js/keyvalues.js`, `js/zip.js`, `js/formula.js`, `js/files.js` | Config text, zip files, health formulas and dropped files |
| `data/parts.json` | A copy of `docs/parts.json` in the engine repository. Do not edit it here |
| `data/block-looks.json` | The text and color of each block |

A new ability part shows up as a block by itself once it is in the engine's list. Add a line to `data/block-looks.json` to give it a nicer text.

Do not add Valve's files, or models and sounds made by others, to this repository.

## License

AGPL-3.0, see `LICENSE`. [three.js](https://threejs.org) is under the MIT license. The fonts Cabin and Changa One are under the SIL Open Font License. This project is not made by or connected to Valve.
