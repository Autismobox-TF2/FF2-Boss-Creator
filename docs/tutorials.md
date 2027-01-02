# Tutorials of cards

The Tutorial button of a card opens a small example that works, and how to make it in two to four steps. Every card has one. They are in `data/tutorials.json`, by the name of the card: the ability, such as `rage_freeze`, with `:` and its value for an ability that is split into several cards, `target:enemies`, `trigger:0`, `sound` or `chain`. A card that only fills in other values (`presets` in `data/block-looks.json`) has its title behind the `:`, such as `rage_place:Save a place`.

An add-on needs none. The site shows the example of the card that it is on, with the add-on in it. Write one as `target:limited uses` when the add-on does nothing without another card.

- `result`: what the example does, in one or two sentences.
- `example`: the cards under each trigger, as `[card, { setting: value }, { connection: [cards] }]`. Triggers have their slot or `always` as name. Settings that are left out are those of a new card, and `null` removes one. The first connection is `""`. One with options, such as the results of dice, has a list of cards for each option. `"spells"` has `[settings, connections]` for each spell. `"sounds"` has the paths of the sounds of a card such as `rage_target_sound`, or `{ section: [paths] }` for sounds of the whole boss. `["sound", path]` plays a sound, and `["chain", name]` runs the cards under the trigger `chain:name`.
- `steps`: `text`, and `card` for the card that gets the number. `target` puts it on a target card. `settings` are shown below the text as they are in the example. `trigger:0` is a trigger, and `spell` the number of a spell that the settings belong to.

Who and where can also be `"targets": [{ "who": "enemies", "around": "look", "distance": "400.0" }]`, with the settings of the engine's section for each card. `"target": "#1"` in a step is the first of them, and `settings` are then settings of that card.

Write the name of a card as `{rage_freeze}`, of a target as `{least health}` without `target:`, and of a setting as `{rage_freeze/duration}`. The site fills in what they are called now, so a tutorial stays right when a name changes.

- Show one use that someone would really put on a boss, as small as possible. Visitors can add it to their boss with one click, so it has to work without changes.
- Show only what the card itself does. Another card is there only when the example doesn't work without it.
- A step that shows a setting of an add-on needs the add-on in the example. Show one add-on per step. Its number goes on the add-on.
- Say what the card needs besides itself: another card, a target or a setting that has to be on.
- Say what something is in TF2 when the name alone doesn't, such as a key.
- Don't go through every setting. Their own texts do that.

`node tools/check_tutorials.mjs` fails when a tutorial uses a card or setting that doesn't exist, when its example gives a warning, or when a card has none. `node tools/check_examples.mjs` opens the site in Chromium and Firefox, puts every card on a boss, presses "Add this example to my boss", and fails when the boss doesn't have the example afterwards, gets a warning, or opens differently after the export. Both run on every pull request, and take about two minutes together. Name a few cards behind the second one to only try those.

Neither plays the example. Before you add one, put it on a boss on a server with the newest release of FF2, which is what visitors have, and see if it does what `result` says. If you don't have a server, see "When you can't make a clip or test on a server" in `CONTRIBUTING.md`.

When the boss already has a card that only works once, the button replaces the card that the tutorial was opened from. When that doesn't make room, the tutorial says why there is no button.
