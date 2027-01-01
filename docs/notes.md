# Surprises in how FF2 and TF2 show a boss

What the engine and the game do with a boss, where nobody expects it. Only add something here when the site, a check or a fix in the engine can't take care of it.

- `"show" "false"` hides a weapon only for others. The boss still sees it.
- A custom `worldmodel` doesn't show in first person. Players see the normal model of the item.
- `catch_replace` needs a part of the name of the voice line as its value, such as `_pains`. Empty, it never plays. `catch_phrase` replaces every other line.
- `sound_block_vo` mutes only the normal lines of the class.
- "Where the boss looks" is the spot on the map behind the crosshair, so behind an enemy who stands there. "The enemy under the crosshair" is the player.
- A Soldier or Heavy with a Grenade Launcher has the whole screen covered in first person, in the game too.
- GitHub can show a conflict that git doesn't find, right after another pull request was merged. The commit of the changelog came in between. Merge `main` into the branch and push.
