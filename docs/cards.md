# Checklist for cards

Someone who never opened a config has to understand every card. Go through these points for a new card, and for a card that changes. `node tools/check_cards.mjs` looks at the points with a *, on every pull request too. With `--list` it prints every card with its settings in order, to read them like a visitor does.

## One thing

A card does exactly one thing. The check refuses a card that doesn't. *

- **One job.** A card says when (a trigger), who (a target), only if (a condition) or what (an effect). Never two of these.
- **One effect.** It changes one thing about the game. If someone could want one half without the other, it is two cards.
- **No hidden extras.** Nothing happens that the name doesn't say. A target card that finds nobody gives nobody. What happens then is up to the cards behind "found nobody".
- **Settings only tune it.** How much, how long, how far or what kind. A setting never adds a second effect.

How a card's own thing looks, such as the model or the trail of its rocket, is part of that thing. So is the text that says if a button is ready.

When an ability does more, that is an **add-on**: a small card that goes into the card of the ability, next to its targets. Add-ons are in `extras` and `addons` of `data/block-looks.json`, and a new card starts without them. They are another look at the same settings, so a config that is opened shows them by itself and stays the same.

A config can leave a setting out. The card then has to show what FF2 does, which isn't always the example in the engine's list. Put that in `"d"` of `data/setting-looks.json`. `node tools/check_defaults.mjs ENGINE_FOLDER` compares every add-on with the engine's code. Run it after a change to `extras`, and for a new engine release.

An add-on that does nothing without another one goes in `needs`, so the card warns about it and adds the other one.

A **target** is one card too, whatever it picks. Common choices are `ready` in `data/block-looks.json`: the title, the icon, the pop-up, and the settings of the `"targets"` section that it fills in. They show up on every ability that has the section by themselves. Add one there instead of a setting on the ability. Each needs a tutorial and a clip, as `target:` and its name. For a new one you change these files. "The enemy with the least health", or `least health`, is a good one to copy:

1. `data/block-looks.json`: the title, icon and settings in `ready`, and the text of the pop-up in `popup`, as `target:least health`. The icon is an `id` from `icons.svg`.
2. `data/tutorials.json`: its tutorial.
3. `tf2/cards/`: its clip, see `tf2/cards/README.md`. If you can't record one, see `CONTRIBUTING.md`.
4. `changes/`: a line for the changelog.
5. Run `node tools/make_ai_pages.mjs`, and commit what it changes.

A ready-made target needs its own who, spot or order. The site can't tell two apart that only differ in a number, such as how many.

`tools/atomic.json` lists the settings that only tune. A setting that is in neither list fails the check, so every new one gets looked at. When an ability always does two things and has no setting to turn one off, change the ability in the engine.

## Description

Every card has one: cards of abilities, each card of an ability that is split, cards with other values, targets, rules and add-ons. It is the text in the pop-up, under the name. *

- It says what happens in the game, or what the title leaves out, such as who it works on, how it ends or what the card needs. A description that only repeats the title fails the check.
- One or two short sentences, in the words that players use, and without names from the config.
- A new card shows the text of the engine until it has one in `popup` of `data/block-looks.json`. When that text only repeats the title, or is about all cards of a split ability, write one there. Presets have theirs in `presets`, rules in `rules` and add-ons in `addons`.
- A card also needs a tutorial, see `docs/tutorials.md`. *

## Settings

- The settings that decide what the card does are on it, the most important one first. Fine-tuning, looks, text positions and rare cases go under "more settings". List the first ones in `main` of `data/block-looks.json`. *
- Settings that belong together, such as one for each class, all stay on the card.
- No names from the config and no numbers that someone has to look up. Give a list to pick from.
- A setting that only does something together with another one says so, or only shows then.

## Words

- The title says what happens and when. Something that repeats says "every 10 seconds". A cooldown is called a cooldown: "10 second cooldown". *
- Buttons are called what TF2 calls them, with their usual key.
- The pop-up says which other card this one needs, with the name that card has in the list.

## Start values

- They come from the example in the engine's list, which isn't always a good start. See in the engine's code what each one does, and give another one in `data/setting-looks.json` if needed. Then run `node tools/check_cards.mjs --seen NAME`, which puts them in `tools/starts.json`. The check fails for values that nobody looked at. *
- A new card does something useful right away, with values that fit a normal round.
- No sound that the card isn't about. Add a start value of `""` in `data/setting-looks.json`. The exceptions, with the reason, are in `tools/check_cards.mjs`. *
- This only changes new cards. A boss that is opened keeps what its config says, also when it leaves a setting out.

## Warnings

- A warning is about the card that has the problem. Look at the card it is connected to, and not at whether any card on the boss has the setting.
- When one new card or one move fixes it, the warning gets a "Solve" button. That never changes a setting of a card that is there already. Where it would have to, the warning says which setting to change.
