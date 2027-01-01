# Checklist for cards

Someone who never opened a config has to understand every card. Go through these points for a new card, and for a card that changes. `node tools/check_cards.mjs` looks at the points with a *, on every pull request too. With `--list` it prints every card with its settings in order, to read them like a visitor does.

## Settings

- The settings that decide what the card does are on it, the most important one first. A setting that changes how the card is used is one of those, such as "Only works a number of times" of a button. Fine-tuning, looks, text positions and rare cases go under "more settings". List the first ones in `main` of `data/block-looks.json`. *
- Settings that belong together, such as one for each class, all stay on the card.
- No names from the config and no numbers that someone has to look up. Give a list to pick from.
- A setting that only does something together with another one says so, or only shows then.

## Words

- The title says what happens and when. Something that repeats says "every 10 seconds". A cooldown is called a cooldown: "10 second cooldown". *
- Buttons are called what TF2 calls them, with their usual key.
- The pop-up says which other card this one needs, with the name that card has in the list.

## Start values

- A new card does something useful right away, with values that fit a normal round.
- No sound that the card isn't about. Add a start value of `""` in `data/setting-looks.json`. The exceptions, with the reason, are in `tools/check_cards.mjs`. *
- This only changes new cards. A boss that is opened keeps what its config says, also when it leaves a setting out.

## Warnings

- A warning is about the card that has the problem. Look at the card it is connected to, and not at whether any card on the boss has the setting.
- When one new card or one move fixes it, the warning gets a "Solve" button. That never changes a setting of a card that is there already. Where it would have to, the warning says which setting to change.
