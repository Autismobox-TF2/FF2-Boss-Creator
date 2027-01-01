# Tutorials of cards

The Tutorial button of a card opens a small example that works, and how to make it in two to four steps. They are in `data/tutorials.json`, by the name that the card also has in `demos/index.json`:

- `result`: what the example does, in one or two sentences.
- `example`: the cards under each trigger, as `[card, { setting: value }, { connection: [cards] }]`. Triggers have their slot or `always` as name. Settings that are left out are those of a new card, and `null` removes one. The first connection is `""`.
- `steps`: `text`, and `card` for the card that gets the number. `target` puts it on a target card. `settings` are shown below the text as they are in the example. `trigger:0` is a trigger.

Write the name of a card as `{rage_freeze}` and of a setting as `{rage_freeze/duration}`. The site fills in what they are called now, so a tutorial stays right when a name changes.

- Show one use that someone would really put on a boss, as small as possible. Visitors can add it to their boss with one click, so it has to work without changes.
- Say what the card needs besides itself: another card, a target or a setting that has to be on.
- Say what something is in TF2 when the name alone doesn't, such as a key.
- Don't go through every setting. Their own texts do that.

`node tools/check_tutorials.mjs` fails when a tutorial uses a card or setting that doesn't exist, or when its example gives a warning. It runs on every pull request.
