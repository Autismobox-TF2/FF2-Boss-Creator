#!/usr/bin/env python3
"""Makes tf2/lists.json: the particle effects, models and attributes that the boxes on the Abilities screen offer.

Usage: python3 tools/pack_lists.py ITEMS_GAME.TXT TF_ENGLISH.TXT
Both files come with TF2: scripts/items/items_game.txt and resource/tf_english.txt. Run it again after a TF2 update
with new unusual effects or attributes.

The particle effects and models that no file has a list of are written down here. Take only names that are in TF2:
the script stops at a model that isn't in tf2/names.bin."""
import json
import re
import sys
import zlib
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
BOTH = ('red', 'blue')

# {} is the team. Trails keep going, so they fit on a projectile. The others end by themselves
TRAILS = [('rockettrail', 'Rocket'), ('critical_rocket_{}', 'Crit rocket'), ('rockettrail_airstrike', 'Air Strike rocket'), ('drg_cow_rockettrail_normal', 'Cow Mangler (RED)'),
          ('drg_cow_rockettrail_normal_blue', 'Cow Mangler (BLU)'), ('drg_cow_rockettrail_charged', 'Charged Cow Mangler (RED)'), ('drg_cow_rockettrail_charged_blue', 'Charged Cow Mangler (BLU)'),
          ('halloween_rockettrail', 'Halloween rocket'), ('eyeboss_projectile', 'Monoculus rocket'), ('rockettrail_doomsday', 'Doomsday rocket'), ('pipebombtrail_{}', 'Grenade'), ('critical_pipe_{}', 'Crit grenade'),
          ('stickybombtrail_{}', 'Stickybomb'), ('flaregun_trail_{}', 'Flare'), ('scorchshot_trail_{}', 'Scorch Shot flare'), ('healshot_trail_{}', "Crusader's Crossbow bolt"), ('peejar_trail_red', 'Jarate (RED)'),
          ('peejar_trail_blu', 'Jarate (BLU)'), ('stunballtrail_{}', 'Sandman ball'), ('spell_fireball_small_{}', 'Fireball spell'), ('spell_batball_{}', 'Bat spell'), ('spell_lightningball_parent_{}', 'Ball of lightning'), ('flaming_arrow', 'Burning arrow')]
BURSTS = [('ExplosionCore_MidAir', 'Rocket explosion in the air'), ('ExplosionCore_Wall', 'Rocket explosion on a wall'), ('ExplosionCore_buildings', 'Building explosion'), ('drg_cow_explosioncore_charged', 'Charged Cow Mangler explosion (RED)'),
          ('drg_cow_explosioncore_charged_blue', 'Charged Cow Mangler explosion (BLU)'), ('halloween_explosion', 'Halloween explosion'), ('asplode_hoodoo', 'Hoodoo explosion'), ('hightower_explosion', 'Hightower explosion'),
          ('cinefx_goldrush', 'Gold Rush explosion'), ('skull_island_explosion', 'Skull Island explosion'), ('fluidSmokeExpl_ring_mvm', 'Sentry Buster explosion'), ('merasmus_dazed_explosion', 'Merasmus bomb'), ('pyro_blast', 'Airblast'),
          ('hammer_bell_ring_shockwave', 'Helltower hammer, shockwave'), ('hammer_bones_kickup', 'Helltower hammer, bones'), ('hammer_souls_rising', 'Helltower hammer, souls'), ('hammer_impact_button', 'Helltower hammer, dust'),
          ('taunt_headbutt_impact_stars', 'Headbutt stars'), ('yikes_fx', 'Stun stars'), ('teleported_{}', 'Teleporter'), ('teleported_flash', 'Teleporter flash'), ('teleported_mvm_bot', 'Robot teleporter'), ('spell_teleport_{}', 'Shadow leap spell'),
          ('spell_batball_impact_{}', 'Bat spell hit'), ('spell_lightningball_hit_{}', 'Ball of lightning hit'), ('ghost_smoke', 'Ghost smoke'), ('ghost_appearation', 'Ghost appears'), ('merasmus_spawn', 'Merasmus appears'), ('merasmus_tp', 'Merasmus teleports'),
          ('halloween_boss_summon', 'Horseless Headless Horsemann appears'), ('eyeboss_tp_vortex', 'Monoculus teleports'), ('eyeboss_death_vortex', 'Monoculus dies'), ('bday_confetti', 'Birthday confetti'), ('xms_snowburst', 'Snow')]
AROUND = [('burningplayer_{}', 'Burning player'), ('scout_dodge_{}', 'Bonk! trail'), ('speed_boost_trail', 'Speed boost'), ('merasmus_ambient_body', 'Merasmus'), ('merasmus_dazed', 'Dazed Merasmus'), ('god_rays_fog', 'Fog with light'), ('community_sparkle', 'Community sparkle')]
W, P = 'models/weapons/w_models/', 'models/props_'
SHOTS = [(W + 'w_rocket.mdl', 'Rocket'), (W + 'w_rocket_airstrike/w_rocket_airstrike.mdl', 'Air Strike rocket'), ('models/buildables/sentry3_rockets.mdl', 'Sentry rockets'), (P + 'halloween/eyeball_projectile.mdl', 'Monoculus eye'),
         (W + 'w_grenade_grenadelauncher.mdl', 'Grenade'), (W + 'w_grenade_pipebomb.mdl', 'Pipe bomb'), (W + 'w_cannonball.mdl', 'Cannonball'), (W + 'w_stickybomb.mdl', 'Stickybomb'), (W + 'w_stickybomb_defender.mdl', 'Scottish Resistance stickybomb'),
         (W + 'w_arrow.mdl', 'Arrow'), (W + 'w_repair_claw.mdl', 'Rescue Ranger claw'), (W + 'w_flaregun_shell.mdl', 'Flare'), (W + 'w_syringe_proj.mdl', 'Syringe'), (W + 'w_baseball.mdl', 'Baseball'), ('models/weapons/c_models/c_grapple_proj/c_grapple_proj.mdl', 'Grappling hook')]
THINGS = [(P + 'lakeside_event/bomb_temp.mdl', 'Cartoon bomb'), (P + 'halloween/pumpkin_explode.mdl', 'Pumpkin bomb'), (P + 'halloween/jackolantern_01.mdl', "Jack-o'-lantern"), (P + 'halloween/halloween_gift.mdl', 'Halloween gift'), ('models/items/tf_gift.mdl', 'Gift'),
          (P + 'halloween/ghost.mdl', 'Ghost'), (P + 'halloween/halloween_demoeye.mdl', 'Monoculus'), (P + 'halloween/bombonomicon.mdl', 'Bombinomicon'), ('models/gibs/hgibs.mdl', 'Skull'), (P + 'mvm/mvm_human_skull.mdl', 'Large skull'),
          (P + 'mvm/mvm_revive_tombstone.mdl', 'Revive marker'), (P + 'forest/sawblade_moving.mdl', 'Saw blade'), (P + 'forest/rock001.mdl', 'Rock'), (P + 'gameplay/ball001.mdl', 'Ball'), (P + 'gameplay/haybale.mdl', 'Hay bale'), (P + 'gameplay/orange_cone001.mdl', 'Traffic cone'),
          (P + 'gameplay/resupply_locker.mdl', 'Resupply locker'), ('models/items/target_duck.mdl', 'Target duck'), ('models/items/medkit_large.mdl', 'Large health kit'), ('models/items/medkit_large_bday.mdl', 'Birthday cake'), ('models/items/ammopack_large.mdl', 'Large ammo pack'),
          ('models/items/currencypack_large.mdl', 'Large pile of money'), ('models/items/plate.mdl', 'Sandvich'), ('models/bots/bot_worker/bot_worker_powercore.mdl', 'Robot power core'), ('models/bots/boss_bot/bomb_mechanism.mdl', 'Tank bomb')]
CLASSES = [('scout', 'Scout'), ('soldier', 'Soldier'), ('pyro', 'Pyro'), ('demo', 'Demoman'), ('heavy', 'Heavy'), ('engineer', 'Engineer'), ('medic', 'Medic'), ('sniper', 'Sniper'), ('spy', 'Spy')]
PLAYERS = [(f'models/player/{c}.mdl', n) for c, n in CLASSES] + [(f'models/bots/{c}/bot_{c}.mdl', f'{n} robot') for c, n in CLASSES] + [(f'models/bots/{c}_boss/bot_{c}_boss.mdl', f'Giant {n} robot') for c, n in CLASSES if c in ('scout', 'soldier', 'pyro', 'demo', 'heavy')] + [
    ('models/bots/demo/bot_sentry_buster.mdl', 'Sentry Buster'), ('models/bots/merasmus/merasmus.mdl', 'Merasmus'), ('models/bots/skeleton_sniper/skeleton_sniper.mdl', 'Skeleton'), ('models/bots/skeleton_sniper_boss/skeleton_sniper_boss.mdl', 'Skeleton King')]
ARMS = [(f'models/weapons/c_models/c_{c}_arms.mdl', n) for c, n in CLASSES] + [('models/weapons/c_models/c_engineer_gunslinger.mdl', 'Engineer with the Gunslinger')]

# Attributes about how an item looks, is named or is traded. They do nothing for a boss
# TF2 has no text for these
EXTRA = [(256, '+%s1% faster airblast', '-%', '0.5'), (443, '+%s1% greater jump height', '%', '1.5'), (819, 'Cannot jump', '', '1'), (820, 'Cannot crouch', '', '1'), (821, 'Cannot attack', '', '1'), (826, 'Airblast does not deflect projectiles', '', '1')]
# Their text is about something else
WRONG = {132, 136, 141, 142, 144, 145, 147, 148, 152, 188, 219, 227, 261, 262, 271, 296, 322, 391, 401, 407, 420, 422, 433, 444, 445, 453, 534, 661, 693, 694, 695, 696, 701, 702, 703, 705, 807, 811, 2053, *range(2069, 2080)}
# A new attribute starts with the value that most of TF2's own weapons have, so it does what its text says. No weapon has these, or
# only with a value that does nothing
START = {14: '0', 28: '0', 813: '0', 536: '1.5', 98: '-10', 110: '10', 111: '-10', 113: '10', 129: '-2', 140: '25', 157: '1', 159: '1', 182: '2', 190: '3', 191: '-2', 232: '5', 243: '-10', 244: '10', 253: '0.5',
         314: '2', 351: '1', 366: '2', 399: '25', 427: '3', 440: '2', 490: '3', 517: '25', 613: '5', 669: '5', 774: '-0.5', 1003: '3',
         **dict.fromkeys((63, 82, 96, 170, 173, 177, 234, 516, 525, 852), '1.5'), **dict.fromkeys((50, 91, 118, 171, 174, 313, 643, 2043), '0.5')}
# Attributes that are only a line of text in the game. Another attribute does the work
TEXT_ONLY = re.compile(r'^desc_|display_only|_dummy$', re.I)
NOTHING = re.compile(r'series|strange|unusual|paint|decal|halloween|gift|craft|trad|market|medal|tool|kit\b|killstreak|sheen|style|dedicat|taunt attack name|noise|voice|footprint|exorcism|tournament|quest|contract|loaner|expire|made by|imbued|spell', re.I)
FORMATS = {'value_is_percentage': '%', 'value_is_inverted_percentage': '-%', 'value_is_additive_percentage': '+%', 'value_is_additive': '', 'value_is_or': ''}


def teams(rows):
    for name, title in rows:
        yield from (((name.format(t), f'{title} ({s})') for t, s in zip(BOTH, ('RED', 'BLU'))) if '{}' in name else [(name, title)])


def unusuals(items, text, section):
    block = re.search(r'^\t\t"%s"\s*\n\t\t\{(.*?)^\t\t\}' % section, items, re.M | re.S)[1]
    for number, body in re.findall(r'"(\d+)"\s*\{([^{}]*)\}', block):
        name = re.search(r'"system"\s+"([^"]+)"', body)[1]
        title = text.get(f'attrib_particle{number}')
        team = re.search(r'_teamcolor_(red|blue)$', name)
        if team and not title:  # only the RED one has a name
            title = text.get(f'attrib_particle{int(number) - 1}')
        if title:
            yield name, title + (f" ({'RED' if team[1] == 'red' else 'BLU'})" if team else '')


def used(items):
    values = {}
    for name, value in re.findall(r'"([^"\n]+)"\s*\{\s*"attribute_class"\s+"[^"]*"\s*"value"\s+"(-?[\d.]+)"', items):
        values.setdefault(name, Counter())[f'{float(value):g}'] += 1
    return values


def attributes(items, text):
    weapons = used(items)
    block = re.search(r'^\t"attributes"\s*\n\t\{(.*?)^\t\}', items, re.M | re.S)[1]
    for number, body in re.findall(r'^\t\t"(\d+)"\s*\n\t\t\{(.*?)^\t\t\}', block, re.M | re.S):
        own = dict(re.findall(r'"(\w+)"\s+"([^"]*)"', body))
        says = text.get(own.get('description_string', '').lstrip('#').lower(), '').replace('\\n', '\n').replace('\n', ' ').strip()
        if says and int(number) not in WRONG and not TEXT_ONLY.search(own.get('attribute_class', '')) and own.get('description_format') in FORMATS and own.get('attribute_type') != 'string' and not NOTHING.search(says) and not NOTHING.search(own['name']):
            form, good = FORMATS[own['description_format']], own.get('effect_type') != 'negative'
            usual = {'%': '1.5' if good else '0.5', '-%': '0.5' if good else '1.5', '+%': '0.5'}.get(form, '1')
            own_value = next((v for v, _ in weapons.get(own['name'], Counter()).most_common()), None)
            # The last one is a value to start with
            yield int(number), says.replace(' on wearer', ''), form, START.get(int(number)) or own_value or usual


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    raw = Path(sys.argv[2]).read_bytes()
    english = raw.decode('utf-16' if raw[:2] in (b'\xff\xfe', b'\xfe\xff') else 'utf-8', 'replace')
    items = Path(sys.argv[1]).read_text('utf-8', 'replace')
    text = {k.lower(): v for k, v in re.findall(r'^\s*"([^"]+)"\s+"((?:[^"\\]|\\.)*)"', english, re.M)}
    models = {'Projectiles': SHOTS, 'Things': THINGS, 'Characters': PLAYERS, 'Arms': ARMS}
    known = set(zlib.decompress((HERE / 'tf2/names.bin').read_bytes()).decode().split('\n'))
    gone = [p for rows in models.values() for p, _ in rows if p not in known]
    if gone:
        sys.exit('Not in TF2: ' + ', '.join(gone))
    hats, taunts = (sorted(unusuals(items, text, f'{s}_unusual_effects'), key=lambda r: r[1].lower()) for s in ('cosmetic', 'taunt'))
    out = {
        'particles': {'Trails': list(teams(TRAILS)), 'Explosions and flashes': list(teams(BURSTS)), 'Around a player': list(teams(AROUND)), 'Unusual hats': hats, 'Unusual taunts': taunts},
        'models': models,
        'attributes': sorted([*attributes(items, text), *EXTRA]),
    }
    (HERE / 'tf2/lists.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('],[', '],\n[') + '\n', 'utf-8')
    print({k: len(v) if isinstance(v, list) else {n: len(r) for n, r in v.items()} for k, v in out.items()})


main()
