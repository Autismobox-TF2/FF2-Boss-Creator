# FF2:OT Boss Creator

> A website for making bosses for Freak Fortress 2: Overtime (FF2OT), a Team Fortress 2 mode where everyone fights one player who is the boss. This file tells AI assistants how to make a boss for someone. A boss is one text file, its config.

## What to do

1. Ask what the boss should be like, or use what the person said.
2. Pick abilities from the list: {abilities}. It has one line per ability, and links to pages with every setting. Read the page of each ability you use. Don't invent abilities, settings or plugin names. FF2OT ignores what it doesn't know.
3. Write the config.
4. Give it to the person in one of these ways:
   - As text in a code block. They open {site}, press Open, then "Paste a config". This always works.
   - As a link that opens the boss: {site}#config= followed by the config, percent-encoded like encodeURIComponent does. If you can run code, use {site}#config64= followed by the config as base64url, plain or compressed with zlib. Only give a link that was made by code or that is short. The page first asks if it should open the boss, and the person has to press Open.
   - If you control their browser, see "In a browser" below.
5. Tell them to look at the warnings in the Abilities and Export tabs, and to test the boss on a server.

## The config

Pairs of "name" "value" and sections in braces, everything in double quotes. Write \n for a new line in a description. Comments start with //.

{example}

What this boss does: the rage (slot 0) looks for the enemy under the crosshair. If there is one, slot 10 freezes them. At the same time, rage_delay waits 3 seconds and then slot 11 stuns everyone nearby. It is only here to show the format, so make your own boss from what the person asked for.

### The boss itself

- name, description_en: other languages can be added, such as name_ru and description_ru. The description is what players read, so say how to use each ability
- class: scout, soldier, pyro, demoman, heavy, engineer, medic, sniper or spy
- model: path of a .mdl file, such as "models/player/heavy.mdl". Empty is the normal model of the class. Don't make up a path
- health_formula: n is the number of enemies. + - * / ^ and brackets work
- ragedamage: damage the boss has to take for a full rage meter. Can be a formula
- ragefromdamage: 0 means no rage from taking damage, so only abilities fill the meter, such as special_rage_gain. Leave it out for the usual way
- maxspeed: a Scout has 400, a Heavy 230. 340 is usual
- lives: leave it out for 1 life
- sound_block_vo: 1 mutes the normal voice lines of the class
- fversion: always 2
- healing: 0 means nobody can heal the boss, 1 only the boss, 2 only others, 3 both
- triple: 1 does extra damage against players. crits: 0 turns off random crits. They are on if left out. knockback: 0 is no rocket jumping, 1 is without self-damage, 2 is with self-damage

### Weapons

A section named after the weapon class, with "index" (the item number), "show" "true" to make it visible, "override" "true", and "attributes" as "number ; value" pairs. "2 ; 3.1" is 3.1 times the damage, which is usual for a boss, and "275 ; 1" is no fall damage. Without "override", FF2 adds both by itself, and "2 ; 3.1" on top makes it 9.61 times the damage. All weapons: {weapons}. All attributes: https://wiki.teamfortress.com/wiki/List_of_item_attributes

### Abilities and slots

An ability is a section named after it, with its settings and its "plugin_name". Without the right plugin_name it does nothing.

"slot" says when an ability happens. Several abilities can have the same slot, and then all of them happen.

- 0: the boss uses their rage, by calling for a Medic with a full meter
- -1: the boss loses a life
- 4: the boss kills someone
- 5: the boss dies
- 6: the boss is backstabbed
- 7: the boss is market gardened
- 1, 2 and 3: five times a second, only for abilities that say so, such as special_mobility
- 10 and higher: yours. Nothing happens until another ability activates the slot

Abilities with "low" and "high" activate every slot from low to high. That is how things follow each other: rage_delay waits first, rage_target_aim looks for a target first, special_button waits for a button, special_timer goes again and again. Other names that end in low and high are for other outcomes, such as "miss_low" when nobody was found. Always fill in both, and only point to slots that have abilities.

Abilities that are always on start with "special_" and need no slot, unless their page lists one. To keep an ability that starts with "rage_" on for the whole round, give it a slot and a "duration" of 9999, and point the low and high of a "special_start" to that slot.

To use an ability twice, add a suffix to the second one: "rage_stun" and "rage_stun_2".

Some abilities ask who they are for with "boss", "target", "enemies", "allies", "aimed enemy" (under the crosshair), "nearest enemy" and "random enemy", each "true" or "false". Some have "where" instead, for a place: "look" is where the boss looks, and the other values are the same names. "target" only works after another ability picked one, such as rage_target_aim, in the slot that it activates. Without one, use "enemies" where the ability has it.

For anything more exact, an ability with the setting "targets" takes a section instead. It then ignores "boss", "target", "enemies", "allies", "aimed enemy", "nearest enemy", "random enemy", "where" and its own max distance and angle, so leave those out. This is for a random enemy close to where the boss looks:

	"targets"
	{
		"1"
		{
			"who"		"enemies"
			"around"	"look"
			"distance"	"400.0"
			"order"		"random"
			"count"		"1"
		}
	}

- Parts are "1", "2" and so on, without gaps. A player who fits in more than one is affected once, by the first
- "who": enemies, allies, boss, target, other bosses, minions. Only for things that happen at a place also spot or random spot. More than one with commas
- "around": boss, look, target, enemies, allies, aimed enemy, nearest enemy or random enemy. "forward", "right" and "up" move that point
- "distance" and "min distance" are from that point. "height" is how far above or below it. "angle" makes it a cone and "width" a line, both in the direction that the boss looks. "visible" "true" leaves out who is behind a wall
- "count" is how many, or a part such as "50%". "order" is who goes first: closest, farthest, random, crosshair, lowest health, highest health or most damage. "skip" leaves out the first ones
- An ability with an amount for each group, such as rage_damage, needs "amount" in every part

Conditions, such as an ÜberCharge, are numbers: {conditions}

Distances are in units. A Soldier is 82 units tall. The rage of Saxton Hale reaches 800.

### Sounds

A section per moment, with "path" "value" pairs. Paths leave out "sound/". The game picks one of them.

The value has to be exactly what is listed here. With another value, the sound never plays.

- sound_begin, sound_win, sound_fail (the boss loses), sound_death, sound_lastman, sound_first_blood, sound_kspree, sound_kill_buildable, sound_stabbed, sound_marketed, sound_cabered, sound_telefraged, sound_full_rage: value ""
- sound_nextlife: the boss loses a life. Value ""
- sound_lifeloss: the same, but only with this number of lives left. Value "1" for the last life
- sound_kill: value "" or a class, for a kill of that class
- sound_ability: value is the slot. "0" plays with the rage, "1" with the jump
- Some abilities have a sound section of their own, such as sound_freeze. Their pages say so. Value "", but for sound_target and sound_rockets the slot of the ability
- sound_bgm: music during the round. Not a value but a section with the length in seconds, and if you like the title and artist, which players see: "ui/gamestartup1.mp3" { "time" "71.7" "name" "Team Fortress 2" "artist" "Valve Studio Orchestra" }
- sound_intromusic before the round, and sound_outtromusic, sound_outtromusic_win, sound_outtromusic_lose and sound_outtromusic_stalemate after it. Value "". Those after the round need music during the round

- catch_phrase: plays instead of the voice lines of the class. Value ""
- catch_replace: plays instead of one kind of voice line. Needs two rows per sound: "1" "path" and "vo1" with a part of the line's name, then "2" and "vo2". Names are "_pains" when hurt, "_paincr" when dying, "_medic0" for a Medic call and "_battlecry"

Only use sounds that come with TF2, or files the person has. Lists of what TF2 has: {sounds}

### Common mistakes

- An ability that isn't on the list, or a wrong plugin_name
- A setting that the ability doesn't have. The site warns about that
- "low" pointing to a slot without abilities, or a slot of 10 or higher that nothing activates
- "target" "true" without an ability that picks a target
- No weapon. Every boss needs at least one
- Too much at once. Most good bosses have a jump, one or two more abilities and one clear rage

## In a browser

Everything works with clicks, without dragging.

- New starts with one of the default bosses or with an empty boss. Open has "Paste a config", which is the fastest way in
- Abilities: click a trigger, or an empty place that says "Drop here", then click a card at the bottom. The card goes there. Click a card in the tree for its settings
- Warnings are listed at the top of Abilities, and all of them in Export
- Export has "Download boss", "Copy config" and "Copy link"

With scripts, `bossCreator.open(text)` opens a config, `bossCreator.config()` returns the current one, and `bossCreator.warnings()` returns the warnings as a list of texts. `open` doesn't ask first and also returns the warnings. After a link, the boss is only open once Open is pressed. In browsers with WebMCP, the same three are there as tools.
