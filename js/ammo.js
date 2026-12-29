// How much spare ammo TF2 gives with each weapon, by the class name of the weapon. A given weapon uses this, because FF2R only
// sets the ammo that the config names. The rest is melee, or charges by itself.

const BY_CLASS = {
  32: 'shotgun shotgun_primary scattergun handgun_scout_primary soda_popper pep_brawler_blaster sentry_revenge',
  36: 'pistol handgun_scout_secondary',
  20: 'rocketlauncher rocketlauncher_directhit rocketlauncher_airstrike',
  16: 'grenadelauncher cannon flaregun shotgun_building_rescue',
  24: 'pipebomblauncher revolver',
  200: 'flamethrower minigun mechanical_arm',
  40: 'rocketlauncher_fireball',
  150: 'syringegun_medic',
  38: 'crossbow',
  25: 'sniperrifle sniperrifle_decap sniperrifle_classic',
  75: 'smg charged_smg',
  12: 'compound_bow',
  1: 'jar jar_milk cleaver lunchbox lunchbox_drink bat_wood bat_giftwrap',
};
const BY_ITEM = { 22: '200', 130: '36', 237: '60', 265: '72', 527: '200' }; // The Engineer's Pistol, Scottish Resistance, Rocket Jumper, Sticky Jumper, Widowmaker
const ammo = Object.fromEntries(Object.entries(BY_CLASS).flatMap(([n, names]) => names.split(' ').map(x => [`tf_weapon_${x}`, n])));

// undefined for a weapon without ammo
export const usualAmmo = (name, index) => BY_ITEM[index] ?? ammo[name];
