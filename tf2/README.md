# Files from Team Fortress 2

Everything in this folder comes from Team Fortress 2 and was made by Valve, except for some weapons that community members made for the Steam Workshop. It is not covered by the license of this repository. The files are here so that people can see and hear their boss in the browser. They are made smaller than the originals and are not meant for use in the game, which has its own.

The site works without this folder: delete it, and the choices that need it disappear.

| Path | What it holds |
| --- | --- |
| `animations/` | The most used animations of each class, one file per class |
| `classes/` | The nine class models |
| `hands/`, `first-person.json` | The hands of each class with all their first-person animations, one file per class and one for the Gunslinger, and the list of which weapon uses which animation |
| `skeletons/` | The class models without their shape, one file per class, and the skeleton of a weapon. A model that someone drops in gets one of these |
| `weapons/`, `weapons.json` | Models of the regular weapons, one file each, and the list of weapons |
| `sounds/`, `sounds.json` | Sounds to listen to, in small groups, and the list of which sound is in which group |
| `names.bin` | The names of all models and sounds of TF2, so that the site doesn't warn about those |
| `map/badlands.bin` | The middle of koth_badlands, behind the model |
| `eyes.bin` | Eye textures that many models share |
| `soldier.webp` | The Soldier that shows player height |

A `.bin` file is a zlib stream. `names.bin` has one name per line. The others have one line of JSON with the path and size of every file, then the files one after another. `tools/pack_tf2.py` and `tools/pack_map.py` make them from TF2's own files.
