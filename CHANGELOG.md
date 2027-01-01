# Changelog

Every day with an update of the [FF2:OT Boss Creator](https://bosscreator.autismobox.com/) is one version.

<!-- Up to 05d0e45c930f34f82cf9952c994d0019ea52df03. Written automatically from the files in changes/, see changes/README.md -->

## Version 1.2027.01.01

- Turn off that the boss gains rage from taking damage, under "Health and rage"
- Fixed: the eagle of the Freedom Staff, and parts of six festive and other weapons, had no texture
- Hands that a boss brings along show in first person, also when only its plugin uses them, with their own animations
- Fixed: opening a large zip could stop halfway in Chrome
- Particle effects, models, weapons and attributes are lists of what TF2 has. You can search in them, or type your own
- The card for "the player from the trigger" says who that is, such as "The hit player" when a rocket hits someone
- "Give players attributes" says what each attribute does, shows an example with two, and its link to the TF2 Wiki works again
- "Give players a weapon" shows which weapon it gives. The weapon class and item number are below it, for weapons that aren't in the list
- New cards: Super Jump right away, Push players away, Pick one at random, Shoot and reload faster, and Airblast faster
- The results of "Roll dice" and "Do what the boss chose" each have their own box for a name
- "Go through a list in order" is now called "One step of a list each time", because every use does the next step
- "Change rage" is now called "Add or take rage"
- Cards with a duration of 0 seconds say how long that lasts, such as "until the round ends"
- Older bosses with a random choice open with the choices apart. They all happened at once before
- "Pick one at random" warns when it picks more than it has choices, because that breaks the ability in the game
- The settings that matter most are on each card, and only the finer ones are under "more settings"
- Cards with a cooldown say so, instead of "every 10 seconds"
- Buttons show which key they are, such as "Reload (R)"
- "Make players jump nonstop" no longer starts with a sound
- Fixed: a sound or effect that was cleared came back in the game
- "Solve" next to a warning adds the card that is missing, or puts a card where it works
- "Add uses to a button" has a list of the boss's buttons, and "Change a setting of another ability" a list of its cards and their settings
- Warns about a button that never works because nothing gives it uses, and about more than 4 buttons
- Fixed: the warning of "Add uses to a button" went away when another button had uses on
- Weapons, projectiles and weapon slots are picked from a list, instead of typing item numbers and class names
- Settings with a lowest and a highest value have a box for each
- Every card does one thing. What else an ability can do is an add-on, a small card that you put in it, such as "Knockback", "Costs rage" or "Only on the ground"
- New cards start without add-ons. Bosses that you open show theirs by themselves and work the same
- "Shoot faster" and "Reload faster" are two cards, and so are "For the nearest enemy" and "For a random enemy"
- New cards to save a place, select the next one, stop the debris, spit out swallowed enemies, return players to their team, and for when the boss looks at an enemy
- A Tutorial button on cards shows how to set them up, with an example to add to your boss
- Distances and radiuses show their range in a picture next to the setting, while you type or hold the mouse over it
- Every boss can have all sounds and music: before and after the round, a lost round, the first kill, a destroyed building and more
- Sounds have a volume slider, pause and stop, and they stop when you go to another tab
- Music fills in its own length, and can have a title and artist that players see
- Every card that plays a sound lets you choose it, such as "Play a sound from a player", Super Jump and footsteps
- Fixed: music, "Loses a life" and the sounds of some cards never played in the game. Open your boss and export it again to fix it
- All sounds of TF2 play in much better quality, and about 2,800 that were missing are there, such as `buttons/blip1.wav`
- Bosses made for older versions of Freak Fortress 2 open here too, and are converted to Overtime
- A download with more than one boss asks which one to open
- Easter Bunny, Seeman, Seeldier, Demopan and Ninja Spy under New
- Set the damage of weapons under Movement and damage, or for each weapon
- Fixed: the first weapon of a new boss did 9.61 times the damage instead of 3.1
- Warnings about files stay on the Files page until you close them
- The steps for installing a boss are open by default, with the full path of the config file
- Fixed: Random critical hits was shown as off for bosses that have them
- A warning for bosses with a companion, because both have to be on the server
- Every card shows a clip from the game instead of a drawn animation
- Fixed: the sounds of the default bosses had no length in the player
- Every card has a description in its pop-up
- Tutorial: the button also works for cards that a boss can have only once, and then replaces yours with the example
- Fixed: the example with names for triggers couldn't be added
- Fixed: names of triggers were lost after opening an exported boss
- A warning when something starts at a lost life, but the boss has only one
- Fixed: examples and texts that didn't do in the game what they said
- A warning for "Give the boss extra lives" on a boss with one life, where it does nothing
- New card: "For each target" picks players once and does everything inside for each of them
- New card: "Make players immune to conditions"
- New card: "Turn bosses into normal players"
- New card: "Airblasts speed up projectiles"
- New card: "Set the rage" gives the boss an exact amount of rage
- New cards that add to a setting of another ability or multiply it, such as a timer that gets shorter with every rage
- "Repeat" can go on without end, with 0 as the number of times
- "On hits by players" can do something else for hits during the cooldown
- The time that players and buildings are stunned can stay the same, whatever their health or level is
- "Strike players with lightning" only strikes. The shocks are a card that goes into it
- "Crouch to be hard to push" no longer changes the crouch speed of a new boss. There is a card for that, which goes into it
- "Hold a button to fly" is silent on a new boss. Its sounds are cards that go into it
- New sounds and particle effects for the toxic cloud, healing teammates, invisible players and taunts
- Fixed: the card "Change the music" kept a length of 60 seconds for every song. It now fills in the length of the song
- Fixed: a sound typed with "sound/" in front, or with a space around it, now plays, and a song typed like that gets its length too
- Added: a "Reset" button next to the length of a song, which turns it back to how long the song really is

## Version 1.2026.12.29

- A boss can have both the Super Jump and the teleport to a player, each with its own button. Works with the next release of FF2:OT
- Fixed: the teleport to a player said that it picks a random one
- 54 new cards, for everything in the newest FF2 release
- New cards: launch players into the air, make them drop, a giant hammer, slaps, a countdown, homing projectiles, a Dispenser and more
- New triggers: when the boss lands, on voice commands and on hits by players
- 42 cards with effects for players, such as flying, being invisible, lagging, a bomb on a leash and a second life
- Most cards can target the enemy under the crosshair, the nearest enemy or a random enemy
- Traps, beams, Sentry guns, dashes and teleports can happen at the boss, at a player or where the boss looks
- Super Jump and Teleport can be on the same boss, each with its own button
- A boss can have several cards that multiply its damage
- Removed cards that others do too: Slam, Water hurts the boss, Attacks dash to enemies, the homing trap, Teleport to a random player and Bodies dissolve. Bosses that have them keep them
- Fixed: a given weapon kept the ammo of the Huntsman, so a Flame Thrower had 1 ammo. Choosing a weapon now gives it its own ammo
- A warning when a given weapon only gets 1 ammo
- The export says which release of FF2: Overtime a boss needs
- Fixed: a boss made from Saxton Hale was still called Saxton Hale in the game after a new name

## Version 1.2026.12.28

- First-person view
- Fixed: Saxton Hale and six classes lay on the ground while they attacked
- Buttons show where the cards, settings and categories go on
- Fixed: a card could not be clicked right after its target card
- A changelog, behind the version number next to the name of the site
- Fixed: weapons in the card animations were next to the players instead of in their hands, and axes pointed the wrong way
- Dice in the card animations roll like real dice
- Fixed: some abilities on the board, such as "Disable buildings" and "Stun enemies", had no animation
- Clearer names on about 50 cards
- Pick another target in the menu of a target card
- Any ability can go under "Always on"
- Giving and taking away conditions are two cards, and so are some triggers that did more than one thing
- Kill feed icons are picked from a list
- Cards that did the same as another card are gone. Bosses that have them keep them
- "About this site" at the end of the Guide says what is made with AI and who made the models, sounds and icons
- Fixed: first person showed no hands with your own arms model in some cases, such as c_mecha_hale_arms.mdl
- Fixed: a boss without a class, or with one written as "Heavy" or "4", kept the hands of the boss before
- Fixed: the animations of the cards stood still when the system asks for less movement, which Windows does when "Animation effects" is off
- A click on an animation in the details pauses it
- Versions are called after their date
- Sounds that you drop in are converted for TF2, such as .ogg, .flac and .m4a, and .mp3 and .wav files that TF2 can't play
- All animations of Saxton Hale and the nine classes, also taunts from the Workshop. The rarer ones load when you pick them
- Boss models that use a class's animations can play all of them too
- Fixed: Saxton Hale and some classes ran sideways, and some gestures did not move
- An "!" on the version number when there is something new in the patch notes, with a switch to turn it off
- The patch notes are wider and fade out at the bottom while there is more to read
- TF2's own logo in the header, and the name "FF2:OT Boss Creator"
- Fixed: "New here? Start with the guide" was not below the Guide button
- A picture of the map while the map is loading
- The site has its own address, bosscreator.autismobox.com. Old links still work
- First person: holding F keeps looking at the weapon, and letting go puts it back, as in TF2
- The title leads to Freak Fortress 2: Overtime on GitHub, and the new GitHub icon to the site itself
- Bosses are BLU in the preview, as in the game
- New has four bosses to start from: Saxton Hale, Horseless Headless Horsemann Jr., Christian Brutal Sniper and Vagineer
- Their downloads have all their files, the same as in Overtime
- Sounds with a name from TF2, such as Halloween.HeadlessBossBoo, play and give no warning
- Metal and other smooth surfaces shine in the preview, as in the game
- Fixed: the site did not start for some people right after an update
- All first-person moves of every weapon in the list, such as the Sandman's ball, a blocked backstab, the Cow Mangler's charged shot, the Wrangler and the Grappling Hook
- Weapons without a critical hit of their own say that TF2 plays the normal hit
- In first person, the right mouse button does what it does in the game
- Nine more weapons: the Dragon's Fury, the Degreaser and seven festive ones
- The loose parts of weapons swing as in TF2, such as the Holy Mackerel, the Black Box and the Bat Outta Hell
- Turning the 3D preview with the mouse is smooth now. The camera sped up and slowed down with the signals of the mouse
- The 3D preview runs smoother on slow computers and in browsers with protection against tracking
- With ?fps after the address of the site, the preview shows how smooth it runs
- The row of categories under Abilities no longer jumps when you reach one of its ends, and its scroll bar no longer covers the names.
- "New" says more clearly that your previous edits get removed.
- The "!" next to the version is further inside its label.
- In first person, the view starts at the right height at once
- The list of animations in first person shows what the hands do right now, and picking one repeats it until you attack
- Walking around in first person is gone
- The categories under Abilities have a scroll bar again. It stays in view and does not cover the names
- The bottom row of cards under Abilities fades out while there are more below

## Version 1.2026.12.27

- First version of the site: stats, models in 3D, abilities, sounds, and a folder for your server
- AI assistants can read how to make a boss, and open one with a link
- Nearly 16,000 sounds from TF2 to pick from
- Pick which voice line a sound replaces, with a file of any name
- Spells and mana have their own category
- Cards for targets: drop them on an ability to choose who it hits and where
- Every card shows what it does in a small animation
- New starts with the whole Saxton Hale or with an empty boss
- Eyes of models look like in TF2
- The site also works in browsers without 3D
