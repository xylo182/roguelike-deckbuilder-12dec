// Rootbound card pool. Every card is data: the combat engine in main.js
// reads these fields, so a card is its numbers plus a line of flavour.
// Fields: dmg (per hit), hits, block, draw, energy, poison (Bloom: damage
// at the start of the enemy turn, then -1), vuln (+50% damage taken),
// weak (-25% damage dealt), str (permanent +damage), heal, gold, aoe,
// exhaust (leave the fight after use), selfDmg, thorns, regen.
export const CARDS = {
  // ---- starter deck ----
  thornlash:  { name: 'Thornlash', cost: 1, type: 'Attack', rarity: 'starter', icon: 'thorn', color: '#7fae4c', dmg: 6, text: 'Deal 6 damage.', up: { dmg: 9, text: 'Deal 9 damage.' } },
  barkskin:   { name: 'Barkskin', cost: 1, type: 'Skill', rarity: 'starter', icon: 'bark', color: '#a9805a', block: 5, text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  seedshot:   { name: 'Seedshot', cost: 0, type: 'Attack', rarity: 'starter', icon: 'seed', color: '#c9b458', dmg: 3, draw: 1, text: 'Deal 3 damage.\nDraw 1 card.', up: { dmg: 5, text: 'Deal 5 damage.\nDraw 1 card.' } },
  // ---- common ----
  vinewhip:   { name: 'Vine Whip', cost: 1, type: 'Attack', rarity: 'common', icon: 'vine', color: '#5d9c59', dmg: 4, hits: 2, text: 'Deal 4 damage twice.', up: { dmg: 6, text: 'Deal 6 damage twice.' } },
  spores:     { name: 'Spore Cloud', cost: 1, type: 'Skill', rarity: 'common', icon: 'spore', color: '#b089c9', poison: 4, text: 'Apply 4 Bloom.', up: { poison: 6, text: 'Apply 6 Bloom.' } },
  mossveil:   { name: 'Moss Veil', cost: 1, type: 'Skill', rarity: 'common', icon: 'moss', color: '#6fa287', block: 7, weak: 1, aoe: true, text: 'Gain 7 Block.\nALL enemies Weak 1.', up: { block: 10, text: 'Gain 10 Block.\nALL enemies Weak 1.' } },
  rootgrasp:  { name: 'Root Grasp', cost: 2, type: 'Attack', rarity: 'common', icon: 'root', color: '#8a6b46', dmg: 9, vuln: 2, text: 'Deal 9 damage.\nApply 2 Vulnerable.', up: { dmg: 12, vuln: 3, text: 'Deal 12 damage.\nApply 3 Vulnerable.' } },
  dewdrinker: { name: 'Dew Drinker', cost: 1, type: 'Skill', rarity: 'common', icon: 'dew', color: '#6fb3c9', draw: 2, text: 'Draw 2 cards.', up: { draw: 3, text: 'Draw 3 cards.' } },
  sapmend:    { name: 'Sap Mend', cost: 1, type: 'Skill', rarity: 'common', icon: 'sap', color: '#d9a441', heal: 4, exhaust: true, text: 'Heal 4 HP. Exhaust.', up: { heal: 7, text: 'Heal 7 HP. Exhaust.' } },
  bramble:    { name: 'Bramble Wall', cost: 2, type: 'Skill', rarity: 'common', icon: 'bramble', color: '#55703f', block: 12, thorns: 2, text: 'Gain 12 Block.\nGain 2 Thorns.', up: { block: 16, thorns: 3, text: 'Gain 16 Block.\nGain 3 Thorns.' } },
  petalcut:   { name: 'Petal Cut', cost: 1, type: 'Attack', rarity: 'common', icon: 'petal', color: '#d98bb0', dmg: 5, poison: 2, text: 'Deal 5 damage.\nApply 2 Bloom.', up: { dmg: 7, poison: 3, text: 'Deal 7 damage.\nApply 3 Bloom.' } },
  sunbeam:    { name: 'Sunbeam', cost: 1, type: 'Attack', rarity: 'common', icon: 'sun', color: '#e8c85a', dmg: 8, text: 'Deal 8 damage.', up: { dmg: 11, text: 'Deal 11 damage.' } },
  quicksprout:{ name: 'Quicksprout', cost: 0, type: 'Skill', rarity: 'common', icon: 'sprout', color: '#8fce6e', energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },
  // ---- uncommon ----
  thornstorm: { name: 'Thornstorm', cost: 2, type: 'Attack', rarity: 'uncommon', icon: 'storm', color: '#7fae4c', dmg: 5, aoe: true, text: 'Deal 5 damage to\nALL enemies.', up: { dmg: 8, text: 'Deal 8 damage to\nALL enemies.' } },
  photosynth: { name: 'Photosynthesis', cost: 1, type: 'Power', rarity: 'uncommon', icon: 'leaf', color: '#4f9e6e', regen: 2, text: 'At the start of your\nturn, heal 2 HP.', up: { regen: 3, text: 'At the start of your\nturn, heal 3 HP.' } },
  heartwood:  { name: 'Heartwood Stance', cost: 1, type: 'Power', rarity: 'uncommon', icon: 'heart', color: '#a9805a', str: 2, text: 'Gain 2 Strength.', up: { str: 3, text: 'Gain 3 Strength.' } },
  fungalbloom:{ name: 'Fungal Bloom', cost: 2, type: 'Skill', rarity: 'uncommon', icon: 'fungus', color: '#b089c9', poison: 5, aoe: true, text: 'Apply 5 Bloom to\nALL enemies.', up: { poison: 8, text: 'Apply 8 Bloom to\nALL enemies.' } },
  canopy:     { name: 'Canopy Guard', cost: 2, type: 'Skill', rarity: 'uncommon', icon: 'canopy', color: '#5d9c59', block: 10, draw: 1, text: 'Gain 10 Block.\nDraw 1 card.', up: { block: 14, draw: 2, text: 'Gain 14 Block.\nDraw 2 cards.' } },
  leechvine:  { name: 'Leechvine', cost: 1, type: 'Attack', rarity: 'uncommon', icon: 'leech', color: '#9c4f6e', dmg: 6, heal: 3, text: 'Deal 6 damage.\nHeal 3 HP.', up: { dmg: 9, heal: 4, text: 'Deal 9 damage.\nHeal 4 HP.' } },
  pollenhex:  { name: 'Pollen Hex', cost: 1, type: 'Skill', rarity: 'uncommon', icon: 'pollen', color: '#d9c441', weak: 2, vuln: 2, text: 'Apply 2 Weak and\n2 Vulnerable.', up: { weak: 3, vuln: 3, text: 'Apply 3 Weak and\n3 Vulnerable.' } },
  acornbomb:  { name: 'Acorn Bomb', cost: 2, type: 'Attack', rarity: 'uncommon', icon: 'acorn', color: '#b07a3f', dmg: 14, selfDmg: 2, text: 'Deal 14 damage.\nTake 2 damage.', up: { dmg: 19, text: 'Deal 19 damage.\nTake 2 damage.' } },
  grovepact:  { name: 'Grove Pact', cost: 0, type: 'Skill', rarity: 'uncommon', icon: 'pact', color: '#6fb3c9', draw: 2, selfDmg: 2, text: 'Draw 2 cards.\nTake 2 damage.', up: { draw: 3, text: 'Draw 3 cards.\nTake 2 damage.' } },
  // ---- rare ----
  worldroot:  { name: 'Worldroot Slam', cost: 3, type: 'Attack', rarity: 'rare', icon: 'worldroot', color: '#8a6b46', dmg: 24, text: 'Deal 24 damage.', up: { dmg: 32, text: 'Deal 32 damage.' } },
  verdantwrath:{ name: 'Verdant Wrath', cost: 2, type: 'Attack', rarity: 'rare', icon: 'wrath', color: '#4f9e6e', dmg: 4, hits: 4, text: 'Deal 4 damage\n4 times.', up: { dmg: 6, text: 'Deal 6 damage\n4 times.' } },
  ancientbark:{ name: 'Ancient Bark', cost: 2, type: 'Power', rarity: 'rare', icon: 'ancient', color: '#a9805a', block: 8, thorns: 4, regen: 1, text: 'Gain 8 Block, 4 Thorns\nand heal 1 each turn.', up: { block: 12, thorns: 6, text: 'Gain 12 Block, 6 Thorns\nand heal 1 each turn.' } },
  rotbloom:   { name: 'Rotbloom', cost: 1, type: 'Skill', rarity: 'rare', icon: 'rot', color: '#9c6e4f', poison: 9, text: 'Apply 9 Bloom.', up: { poison: 13, text: 'Apply 13 Bloom.' } },
  firstrain:  { name: 'First Rain', cost: 2, type: 'Skill', rarity: 'rare', icon: 'rain', color: '#6fb3c9', heal: 8, draw: 2, exhaust: true, text: 'Heal 8 HP. Draw 2.\nExhaust.', up: { heal: 12, draw: 3, text: 'Heal 12 HP. Draw 3.\nExhaust.' } },
  crownofthorns:{ name: 'Crown of Thorns', cost: 1, type: 'Power', rarity: 'rare', icon: 'crown', color: '#d98bb0', thorns: 5, str: 1, text: 'Gain 5 Thorns and\n1 Strength.', up: { thorns: 8, str: 2, text: 'Gain 8 Thorns and\n2 Strength.' } },
};

export const STARTER_DECK = [
  'thornlash', 'thornlash', 'thornlash', 'thornlash',
  'barkskin', 'barkskin', 'barkskin', 'barkskin',
  'seedshot', 'seedshot',
];

export const RELICS = {
  dewstone:  { name: 'Dewstone', icon: 'dew', text: 'Heal 2 HP after every fight.' },
  amberheart:{ name: 'Amber Heart', icon: 'heart', text: '+12 Max HP. Heal 12 now.' },
  thorncrown:{ name: 'Thorn Circlet', icon: 'crown', text: 'Start each fight with 3 Thorns.' },
  sunseed:   { name: 'Sunseed', icon: 'sun', text: 'Start each fight with 1 extra Energy on turn 1.' },
  mosscloak: { name: 'Moss Cloak', icon: 'moss', text: 'Start each fight with 6 Block.' },
  sporejar:  { name: 'Spore Jar', icon: 'spore', text: 'ALL enemies start with 3 Bloom.' },
  rootboots: { name: 'Root Boots', icon: 'root', text: 'Draw 1 extra card on turn 1.' },
  goldenacorn:{ name: 'Golden Acorn', icon: 'acorn', text: 'Gain 25% more gold.' },
};

export const POTIONS = {
  tonic:  { name: 'Sap Tonic', icon: 'sap', text: 'Heal 12 HP.' },
  bomb:   { name: 'Spore Bomb', icon: 'spore', text: 'Deal 12 damage to ALL enemies.' },
  draught:{ name: 'Dew Draught', icon: 'dew', text: 'Gain 2 Energy. Draw 2 cards.' },
  shield: { name: 'Bark Brew', icon: 'bark', text: 'Gain 14 Block.' },
};

// Enemy kinds: hp range, move cycle (intent shown before they act).
// move: {kind:'attack', dmg, hits} | {kind:'defend', block} |
//       {kind:'buff', str} | {kind:'debuff', weak/vuln on player} |
//       {kind:'poison', poison on player (Saprot: lose HP each turn)}
export const ENEMIES = {
  grub:    { name: 'Bark Grub', hp: [24, 30], color: '#c9b458', moves: [
    { kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'defend', block: 6 } ] },
  aphid:   { name: 'Sap Aphid', hp: [18, 24], color: '#8fce6e', moves: [
    { kind: 'attack', dmg: 4 }, { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 7 } ] },
  beetle:  { name: 'Ironbark Beetle', hp: [38, 46], color: '#6b7f8c', moves: [
    { kind: 'defend', block: 10 }, { kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 6, hits: 2 } ] },
  moth:    { name: 'Dusk Moth', hp: [26, 32], color: '#b089c9', moves: [
    { kind: 'debuff', weak: 1 }, { kind: 'attack', dmg: 8 }, { kind: 'attack', dmg: 5, hits: 2 } ] },
  fungal:  { name: 'Sporecap', hp: [30, 38], color: '#d98bb0', moves: [
    { kind: 'poison', poison: 2 }, { kind: 'attack', dmg: 7 }, { kind: 'defend', block: 8 } ] },
  wasp:    { name: 'Thorn Wasp', hp: [22, 28], color: '#e8c85a', moves: [
    { kind: 'attack', dmg: 3, hits: 3 }, { kind: 'attack', dmg: 10 }, { kind: 'buff', str: 2 } ] },
  slug:    { name: 'Mire Slug', hp: [44, 54], color: '#6fa287', moves: [
    { kind: 'attack', dmg: 11 }, { kind: 'debuff', vuln: 1 }, { kind: 'defend', block: 12 } ] },
  // elites
  stag:    { name: 'Hollow Stag', hp: [78, 88], color: '#a9805a', elite: true, moves: [
    { kind: 'attack', dmg: 12 }, { kind: 'buff', str: 3 }, { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'defend', block: 14 } ] },
  widow:   { name: 'Canopy Widow', hp: [68, 78], color: '#9c4f6e', elite: true, moves: [
    { kind: 'poison', poison: 3 }, { kind: 'attack', dmg: 6, hits: 3 }, { kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 14 } ] },
  // boss
  rotheart:{ name: 'The Rotheart', hp: [165, 165], color: '#7a4a3a', boss: true, moves: [
    { kind: 'attack', dmg: 13 }, { kind: 'poison', poison: 3 }, { kind: 'attack', dmg: 8, hits: 2 },
    { kind: 'buff', str: 2 }, { kind: 'defend', block: 16 }, { kind: 'attack', dmg: 18 } ] },
};

export const ENCOUNTERS = {
  early: [['grub'], ['aphid', 'aphid'], ['grub', 'aphid'], ['moth'], ['beetle']],
  mid:   [['beetle', 'aphid'], ['wasp', 'grub'], ['fungal', 'moth'], ['slug'], ['wasp', 'wasp'], ['fungal', 'grub']],
  late:  [['slug', 'moth'], ['beetle', 'wasp'], ['fungal', 'fungal'], ['slug', 'aphid', 'aphid'], ['wasp', 'moth', 'grub']],
  elite: [['stag'], ['widow']],
  boss:  [['rotheart']],
};
