# Files from Team Fortress 2

Everything in this folder comes from Team Fortress 2 and was made by Valve, except for some weapons that community members made for the Steam Workshop. They are not covered by the license of this repository. 
The files are here so that people can see and hear their boss in the browser.

The site works without this folder.

| Path | What it holds |
| --- | --- |
| `animations/`, `animations.json` | All animations of each class, and the list of them. The most used ones are in `<class>.bin`, all of them in `<class>_all.bin`, and the Workshop taunts in `<class>_workshop.bin` |
| `classes/` | The nine class models |
| `skeletons/` | The class models without their shape, one file per class, and the skeleton of a weapon. A model that someone drops in gets one of these |
| `weapons/`, `weapons.json` | Models of the regular weapons, one file each, and the list of weapons |
| `sounds/`, `sounds.json` | Sounds to listen to, in small groups, and the list of which sound is in which group |
| `cards/` | The clips and pictures of the cards. `cards/README.md` says how they are made |
| `bosses.bin` | Textures of TF2 that the bosses in `ff2ot/` use |
| `sound-names.bin` | TF2's names for sounds, such as `Halloween.HeadlessBossBoo`, each with a file that it plays |
| `names.bin` | The names of all models and sounds of TF2, so that the site doesn't warn about those |
| `lists.json` | Particle effects, models and attributes to choose from |
| `map/badlands.bin` | The middle of koth_badlands, behind the model |
| `map/loading.webp` | A picture of it, for until it has loaded |
| `eyes.bin` | Eye textures that many models share |
| `logo.png` | The logo on the doors before a match, a picture of `models/vgui/versus_doors.mdl` |
| `soldier.webp` | The Soldier that shows player height |

A `.bin` file is a zlib stream. `names.bin` has one name per line. The others have one line of JSON with the path and size of every file, then the files one after another. `tools/pack_tf2.py` and `tools/pack_map.py` make them from TF2's own files.
