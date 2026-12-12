// Rootbound — The Verdant Descent.
// A complete roguelike deckbuilder: descend 13 rings of the hollow
// World-Tree on a branching map, fight pests with a hand of seed-cards
// (energy, Block, Bloom, Vulnerable, Weak, Thorns), draft a card after
// every fight, rest, trade, gamble on events, and kill the Rotheart.
//
// Controls: mouse to play cards (click a card, then click a target),
// 1-9 plays a card, E ends the turn, D views the deck, M mutes, H help.
import { CARDS, STARTER_DECK, RELICS, POTIONS, ENEMIES, ENCOUNTERS } from './cards.js';
import { drawIcon, drawHero, drawCreature, rr, shade } from './art.js';
import { sfx, startMusic, setMuted, isMuted } from './audio.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let scale = 1, ox = 0, oy = 0;
function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  scale = Math.min(canvas.width / W, canvas.height / H);
  ox = (canvas.width - W * scale) / 2;
  oy = (canvas.height - H * scale) / 2;
}
addEventListener('resize', resize); resize();

// ---- seeded RNG (mulberry32): same seed, same run, every time ----
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let uid = 1;
const inst = (id, up = false) => ({ id, up, uid: uid++ });
function def(card) {
  const base = CARDS[card.id];
  return card.up && base.up ? { ...base, ...base.up, name: base.name + '+' } : base;
}
const RARITY_COLOR = { starter: '#9aa48e', common: '#cfd8c2', uncommon: '#6fb3c9', rare: '#e8c85a' };

// ---- game state ----
let G = null;          // run state
let screen = 'title';  // title | map | combat | reward | rest | shop | event | over | win
let overlay = null;    // 'help' | 'deck' | 'upgrade' | 'remove' | null
let combat = null;
let reward = null, shop = null, eventState = null;
let mouse = { x: -99, y: -99 };
let regions = [];
let floaters = [], particles = [];
let selected = -1;     // hand index awaiting a target
let banner = '', bannerT = 0, shake = 0, heroHurt = 0;
let tGlobal = 0;
const SHOT_T = 1.35;

function newRun(seed) {
  seedRng(seed);
  uid = 1;
  G = {
    seed, hp: 72, maxHp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => inst(id)),
    relics: [], potions: ['tonic'],
    floor: -1, node: null, kills: 0, cardsPlayed: 0, score: 0,
    map: genMap(),
  };
  combat = null; reward = null; overlay = null; selected = -1;
  floaters = []; particles = [];
}

function genMap() {
  const floors = [];
  const typeFor = (f) => {
    if (f === 0) return 'combat';
    if (f === 11) return 'rest';
    if (f === 5) return pick(['treasure', 'combat']);
    const r = rnd();
    if (f >= 4 && r < 0.16) return 'elite';
    if (r < 0.34) return 'combat';
    if (r < 0.52) return 'event';
    if (r < 0.66) return 'rest';
    if (r < 0.8) return 'shop';
    return 'combat';
  };
  for (let f = 0; f < 12; f++) {
    const cols = f === 0 ? [0, 1, 2] : [0, 1, 2];
    floors.push(cols.map((col) => ({
      floor: f, col, type: typeFor(f),
      x: 430 + col * 210 + ri(-30, 30),
      y: 672 - f * 40,
      next: [], done: false,
    })));
  }
  // boss floor
  floors.push([{ floor: 12, col: 1, type: 'boss', x: 640, y: 672 - 12 * 40, next: [], done: false }]);
  for (let f = 0; f < 12; f++) {
    for (const node of floors[f]) {
      const targets = floors[f + 1].filter((n) => Math.abs(n.col - node.col) <= 1 || f === 11);
      const chosen = targets.filter(() => rnd() < 0.75);
      if (!chosen.length) chosen.push(pick(targets));
      node.next = chosen.map((n) => n.col);
    }
    // every node above must be reachable from somewhere
    for (const up of floors[f + 1]) {
      if (!floors[f].some((n) => n.next.includes(up.col))) {
        const from = floors[f].reduce((a, b) => Math.abs(b.col - up.col) < Math.abs(a.col - up.col) ? b : a);
        from.next.push(up.col);
      }
    }
  }
  return floors;
}

function availableNodes() {
  if (!G) return [];
  if (G.floor < 0) return G.map[0];
  if (!G.node) return [];
  return G.map[G.floor + 1].filter((n) => G.node.next.includes(n.col));
}

function hasRelic(id) { return G.relics.includes(id); }
function gainRelic(id) {
  if (hasRelic(id)) { G.gold += 40; return; }
  G.relics.push(id);
  if (id === 'amberheart') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
}
function randomRelic() {
  const pool = Object.keys(RELICS).filter((r) => !hasRelic(r));
  return pool.length ? pick(pool) : null;
}
function draftChoices(n = 3, boost = 0) {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const out = [];
  while (out.length < n) {
    const r = rnd() + boost;
    const rarity = r > 0.93 ? 'rare' : r > 0.62 ? 'uncommon' : 'common';
    const ofRarity = pool.filter((id) => CARDS[id].rarity === rarity && !out.includes(id));
    if (ofRarity.length) out.push(pick(ofRarity));
  }
  return out;
}

// ---- combat ----
function startCombat(kind) {
  const tier = G.floor <= 2 ? 'early' : G.floor <= 7 ? 'mid' : 'late';
  const group = kind === 'boss' ? ENCOUNTERS.boss[0]
    : kind === 'elite' ? pick(ENCOUNTERS.elite)
    : pick(ENCOUNTERS[tier]);
  combat = {
    kind, turn: 0, energy: 3, block: 0, str: 0, thorns: 0, regen: 0,
    weak: 0, vuln: 0, saprot: 0,
    drawPile: shuffle([...G.deck]), hand: [], discard: [], exhaust: [],
    enemies: group.map((id) => {
      const e = ENEMIES[id];
      const hp = ri(e.hp[0], e.hp[1]) + (kind === 'combat' ? Math.floor(G.floor * 1.2) : 0);
      return {
        id, name: e.name, color: e.color, hp, maxHp: hp, block: 0,
        str: 0, weak: 0, vuln: 0, poison: 0,
        moveIdx: ri(0, e.moves.length - 1), flash: 0, lunge: 0, dead: false,
      };
    }),
    over: false,
  };
  if (hasRelic('mosscloak')) combat.block += 6;
  if (hasRelic('thorncrown')) combat.thorns += 3;
  if (hasRelic('sporejar')) combat.enemies.forEach((e) => { e.poison += 3; });
  screen = 'combat';
  if (kind === 'boss') { sfx.boss(); showBanner('THE ROTHEART'); }
  else if (kind === 'elite') showBanner('ELITE — ' + combat.enemies[0].name);
  startPlayerTurn(true);
  say(`Combat: ${combat.enemies.map((e) => e.name).join(', ')}. Your turn.`);
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!combat.drawPile.length) {
      if (!combat.discard.length) return;
      combat.drawPile = shuffle(combat.discard);
      combat.discard = [];
    }
    if (combat.hand.length < 10) combat.hand.push(combat.drawPile.pop());
    else combat.discard.push(combat.drawPile.pop());
  }
  sfx.draw();
}

function startPlayerTurn(first = false) {
  combat.turn++;
  combat.block = first ? combat.block : 0;
  combat.energy = 3 + (first && hasRelic('sunseed') ? 1 : 0);
  if (combat.regen) healPlayer(combat.regen, true);
  if (combat.saprot > 0) {
    damagePlayer(combat.saprot, true);
    floater(250, 300, `Saprot ${combat.saprot}`, '#b089c9');
    combat.saprot = Math.max(0, combat.saprot - 1);
    if (checkPlayerDead()) return;
  }
  drawCards(5 + (first && hasRelic('rootboots') ? 1 : 0));
  selected = -1;
  sfx.turn();
}

function healPlayer(n, quiet = false) {
  G.hp = Math.min(G.maxHp, G.hp + n);
  if (!quiet) { sfx.heal(); floater(250, 290, `+${n} HP`, '#8fce6e'); }
}
function damagePlayer(n, ignoreBlock = false) {
  let dmg = n;
  if (!ignoreBlock && combat && combat.block > 0) {
    const absorbed = Math.min(combat.block, dmg);
    combat.block -= absorbed; dmg -= absorbed;
    if (absorbed) floater(250, 330, `Blocked ${absorbed}`, '#9fc7e8');
  }
  if (dmg > 0) {
    G.hp -= dmg; heroHurt = 0.35; shake = Math.max(shake, 6);
    floater(250, 300, `-${dmg}`, '#ff8a7a');
    sfx.hurt();
  }
  return dmg;
}
function checkPlayerDead() {
  if (G.hp > 0) return false;
  G.hp = 0;
  finishRun(false);
  return true;
}

function enemyPos(i) {
  const n = combat.enemies.length;
  const boss = combat.enemies[0].id === 'rotheart';
  if (boss) return { x: 880, y: 330, s: 230 };
  const xs = n === 1 ? [880] : n === 2 ? [760, 1010] : [660, 880, 1100];
  return { x: xs[i], y: 345, s: n === 3 ? 150 : 175 };
}

function hitEnemy(e, raw, isAttack = true) {
  if (e.dead) return;
  let dmg = raw;
  if (isAttack) {
    dmg += combat.str;
    if (combat.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  }
  dmg = Math.max(0, dmg);
  let left = dmg;
  if (e.block > 0) { const a = Math.min(e.block, left); e.block -= a; left -= a; }
  e.hp -= left;
  e.flash = 0.22;
  const i = combat.enemies.indexOf(e);
  const p = enemyPos(i);
  floater(p.x, p.y - p.s * 0.62, left > 0 ? `-${left}` : 'Blocked', left > 0 ? '#ffd678' : '#9fc7e8');
  burst(p.x, p.y - 20, e.color, 10);
  sfx.hit();
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; e.hp = 0; G.kills++;
    burst(p.x, p.y, '#e8c85a', 26);
    floater(p.x, p.y - p.s * 0.8, 'Felled!', '#8fce6e');
  }
}

function needsTarget(d) {
  return !d.aoe && (d.dmg || d.poison || d.vuln || d.weak) && livingEnemies().length > 1;
}
function livingEnemies() { return combat.enemies.filter((e) => !e.dead); }

function playCard(handIdx, target = null) {
  const card = combat.hand[handIdx];
  if (!card) return;
  const d = def(card);
  if (d.cost > combat.energy) { floater(640, 560, 'Not enough Energy', '#ff8a7a'); return; }
  const targets = d.aoe ? livingEnemies()
    : (d.dmg || d.poison || d.vuln || d.weak)
      ? [target && !target.dead ? target : livingEnemies()[0]]
      : [];
  combat.energy -= d.cost;
  combat.hand.splice(handIdx, 1);
  G.cardsPlayed++;
  selected = -1;
  sfx.play();
  burst(250, 360, d.color, 8);
  for (const e of targets) {
    if (d.dmg) for (let h = 0; h < (d.hits || 1); h++) hitEnemy(e, d.dmg);
    if (d.poison) { e.poison += d.poison; floater(enemyPos(combat.enemies.indexOf(e)).x, 210, `Bloom ${e.poison}`, '#c9a0dc'); sfx.poison(); }
    if (d.vuln) e.vuln += d.vuln;
    if (d.weak) e.weak += d.weak;
  }
  if (d.block) { combat.block += d.block; floater(250, 330, `+${d.block} Block`, '#9fc7e8'); sfx.block(); }
  if (d.str) { combat.str += d.str; floater(250, 300, `+${d.str} Strength`, '#e8c85a'); }
  if (d.thorns) combat.thorns += d.thorns;
  if (d.regen) combat.regen += d.regen;
  if (d.energy) combat.energy += d.energy;
  if (d.heal) healPlayer(d.heal);
  if (d.selfDmg) damagePlayer(d.selfDmg, true);
  if (d.draw) drawCards(d.draw);
  if (d.exhaust || d.type === 'Power') combat.exhaust.push(card);
  else combat.discard.push(card);
  if (checkPlayerDead()) return;
  if (!livingEnemies().length) winCombat();
}

function endTurn() {
  if (!combat || combat.over) return;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  selected = -1;
  // enemy phase: Bloom ticks first, then each living enemy acts on intent
  for (const e of combat.enemies) {
    if (e.dead) continue;
    if (e.poison > 0) {
      e.hp -= e.poison; e.flash = 0.22;
      const p = enemyPos(combat.enemies.indexOf(e));
      floater(p.x, p.y - p.s * 0.62, `Bloom -${e.poison}`, '#c9a0dc');
      sfx.poison();
      e.poison = Math.max(0, e.poison - 1);
      if (e.hp <= 0) { e.dead = true; e.hp = 0; G.kills++; burst(p.x, p.y, '#c9a0dc', 22); continue; }
    }
    e.block = 0;
    const move = ENEMIES[e.id].moves[e.moveIdx];
    e.moveIdx = (e.moveIdx + 1) % ENEMIES[e.id].moves.length;
    e.lunge = 0.3;
    if (move.kind === 'attack') {
      let dmg = move.dmg + e.str;
      if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
      for (let h = 0; h < (move.hits || 1); h++) {
        damagePlayer(dmg);
        if (combat.thorns > 0 && !e.dead) {
          e.hp -= combat.thorns;
          const p = enemyPos(combat.enemies.indexOf(e));
          floater(p.x, p.y - p.s * 0.62, `Thorns -${combat.thorns}`, '#a8d97a');
          if (e.hp <= 0) { e.dead = true; e.hp = 0; G.kills++; }
        }
        if (checkPlayerDead()) return;
      }
    } else if (move.kind === 'defend') {
      e.block += move.block;
      floater(enemyPos(combat.enemies.indexOf(e)).x, 215, `+${move.block} Block`, '#9fc7e8');
    } else if (move.kind === 'buff') {
      e.str += move.str;
      floater(enemyPos(combat.enemies.indexOf(e)).x, 215, `+${move.str} Strength`, '#e8c85a');
    } else if (move.kind === 'debuff') {
      if (move.weak) combat.weak += move.weak;
      if (move.vuln) combat.vuln += move.vuln;
      floater(250, 270, move.weak ? `Weak ${combat.weak}` : `Vulnerable ${combat.vuln}`, '#d98bb0');
    } else if (move.kind === 'poison') {
      combat.saprot += move.poison;
      floater(250, 270, `Saprot ${combat.saprot}`, '#b089c9');
      sfx.poison();
    }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
  }
  if (!livingEnemies().length) { winCombat(); return; }
  if (combat.weak > 0) combat.weak--;
  if (combat.vuln > 0) combat.vuln--;
  startPlayerTurn();
}

function winCombat() {
  if (combat.over) return;
  combat.over = true;
  const kind = combat.kind;
  sfx.win();
  if (hasRelic('dewstone')) healPlayer(2, true);
  if (kind === 'boss') { finishRun(true); return; }
  let gold = kind === 'elite' ? ri(38, 55) : ri(14, 28);
  if (hasRelic('goldenacorn')) gold = Math.floor(gold * 1.25);
  G.gold += gold;
  const potion = rnd() < 0.4 && G.potions.length < 3 ? pick(Object.keys(POTIONS)) : null;
  if (potion) G.potions.push(potion);
  reward = {
    gold, potion,
    cards: draftChoices(3, kind === 'elite' ? 0.12 : 0),
    relic: kind === 'elite' ? randomRelic() : null,
    elite: kind === 'elite',
  };
  screen = 'reward';
  say(`Victory. ${gold} gold. Choose a card to add to your deck.`);
}

function finishRun(won) {
  G.score = (G.floor + 1) * 100 + G.kills * 25 + G.gold + G.hp * 5 + (won ? 1000 : 0);
  screen = won ? 'win' : 'over';
  if (won) sfx.win(); else sfx.lose();
  say(won ? 'The Rotheart is felled. You win.' : 'The descent ends. Game over.');
}

function usePotion(i) {
  const id = G.potions[i];
  if (!id) return;
  if (id === 'tonic') { healPlayer(12); }
  else if (!combat || screen !== 'combat') { floater(640, 120, 'Use that in combat', '#ffd678'); return; }
  else if (id === 'bomb') { livingEnemies().forEach((e) => hitEnemy(e, 12, false)); }
  else if (id === 'draught') { combat.energy += 2; drawCards(2); }
  else if (id === 'shield') { combat.block += 14; sfx.block(); }
  G.potions.splice(i, 1);
  sfx.pick();
  if (combat && screen === 'combat' && !livingEnemies().length) winCombat();
}

// ---- map nodes ----
function enterNode(node) {
  G.floor = node.floor;
  G.node = node;
  node.done = true;
  sfx.pick();
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'rest') { screen = 'rest'; say('A resting hollow. Heal, or upgrade a card.'); }
  else if (node.type === 'shop') openShop();
  else if (node.type === 'treasure') {
    const relic = randomRelic();
    if (relic) gainRelic(relic);
    const gold = ri(30, 55); G.gold += gold;
    reward = { gold, potion: null, cards: [], relic, treasure: true };
    screen = 'reward';
  } else if (node.type === 'event') openEvent();
}

function openShop() {
  shop = {
    cards: draftChoices(4).map((id) => ({ id, price: CARDS[id].rarity === 'rare' ? 150 : CARDS[id].rarity === 'uncommon' ? 95 : 55, sold: false })),
    relic: randomRelic(), relicPrice: 160, relicSold: false,
    potion: pick(Object.keys(POTIONS)), potionPrice: 50, potionSold: false,
    removePrice: 75, removed: false,
  };
  screen = 'shop';
}

const EVENTS = [
  {
    title: 'The Singing Hollow', art: 'moth',
    text: 'A hollow in the trunk hums with old songs. Something glitters\nin the dark, and something else is listening back.',
    choices: [
      { label: 'Reach in for the glitter', sub: 'Gain 45 gold. Take 6 damage.', fn: () => { G.gold += 45; G.hp = Math.max(1, G.hp - 6); } },
      { label: 'Hum along', sub: 'Heal 10 HP.', fn: () => healPlayer(10, true) },
      { label: 'Walk on', sub: 'Nothing happens.', fn: () => {} },
    ],
  },
  {
    title: 'A Fallen Gardener', art: 'fungal',
    text: 'Another gardener came down before you. Their satchel is still\nbuckled, their seed-cards fanned where they fell.',
    choices: [
      { label: 'Take a seed-card', sub: 'Add a random uncommon or rare card.', fn: () => G.deck.push(inst(draftChoices(1, 0.35)[0])) },
      { label: 'Take their supplies', sub: 'Gain a relic, if one remains.', fn: () => { const r = randomRelic(); if (r) gainRelic(r); else G.gold += 50; } },
      { label: 'Leave them in peace', sub: '+8 Max HP. The tree approves.', fn: () => { G.maxHp += 8; G.hp += 8; } },
    ],
  },
  {
    title: 'The Sap Fountain', art: 'dew',
    text: 'Golden sap wells from a crack in the ring-wall, warm as\nsunlight. It smells of honey and deep roots.',
    choices: [
      { label: 'Drink deep', sub: 'Heal to full. Gain a Saprot-scar: -4 Max HP.', fn: () => { G.maxHp = Math.max(30, G.maxHp - 4); G.hp = G.maxHp; } },
      { label: 'Fill your flasks', sub: 'Gain 2 potions (if you have room).', fn: () => { while (G.potions.length < 3) G.potions.push(pick(Object.keys(POTIONS))); } },
      { label: 'Bottle it to sell', sub: 'Gain 70 gold.', fn: () => { G.gold += 70; } },
    ],
  },
  {
    title: 'Thorn Shrine', art: 'thorn',
    text: 'Thorns woven into an arch, offerings of acorns at its feet.\nThe old gardeners paid in blood or in gold.',
    choices: [
      { label: 'Offer blood', sub: 'Take 8 damage. Upgrade 2 random cards.', fn: () => {
        G.hp = Math.max(1, G.hp - 8);
        shuffle(G.deck.filter((c) => !c.up)).slice(0, 2).forEach((c) => { c.up = true; });
      } },
      { label: 'Offer gold', sub: 'Pay 60 gold. Remove a card from your deck.', fn: () => {
        if (G.gold >= 60) { G.gold -= 60; overlay = 'remove'; }
      } },
      { label: 'Bow and pass', sub: 'Nothing happens.', fn: () => {} },
    ],
  },
];
function openEvent() {
  eventState = { ...pick(EVENTS), resolved: null };
  screen = 'event';
}

// ---- fx ----
function floater(x, y, text, color) {
  if (SHOT) return;
  floaters.push({ x: x + ri(-14, 14), y, text, color, t: 0 });
}
function burst(x, y, color, n) {
  if (SHOT) return;
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y, vx: (rnd() - 0.5) * 260, vy: -rnd() * 220 - 30,
      life: 0.5 + rnd() * 0.5, t: 0, color, r: 2 + rnd() * 3.5,
    });
  }
}
function showBanner(text) { banner = text; bannerT = 2.2; }
function say(text) { statusEl.textContent = text; }

// ---- drawing helpers ----
function text(str, x, y, size = 18, color = '#e8e2d0', align = 'center', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrapText(str, x, y, size, color, lh = 1.25) {
  str.split('\n').forEach((line, i) => text(line, x, y + i * size * lh, size, color));
}
function panel(x, y, w, h, fill = 'rgba(16,30,22,0.88)', stroke = 'rgba(201,180,88,0.45)') {
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; rr(ctx, x, y, w, h, 14); ctx.stroke();
}
function button(x, y, w, h, label, fn, opts = {}) {
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  const dis = opts.disabled;
  ctx.fillStyle = dis ? 'rgba(60,66,58,0.85)' : hover ? (opts.color || '#4f7d3a') : (opts.color ? shade(opts.color, -22) : '#38592c');
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = hover && !dis ? '#e8c85a' : 'rgba(201,180,88,0.6)';
  ctx.lineWidth = hover && !dis ? 2.4 : 1.4;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 20, dis ? '#9aa48e' : '#f5eedd');
  if (!dis) regions.push({ x, y, w, h, fn });
  return hover;
}
function region(x, y, w, h, fn) { regions.push({ x, y, w, h, fn }); }
const hovered = (x, y, w, h) => mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;

function drawBackground(t, dark = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#12241a');
  g.addColorStop(0.55, '#0d1d15');
  g.addColorStop(1, '#08130d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // the hollow trunk: great curved ring-walls either side
  for (const side of [-1, 1]) {
    const cx = side < 0 ? -420 : W + 420;
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = `rgba(${86 + i * 8},${64 + i * 6},${40 + i * 4},${0.5 - i * 0.07})`;
      ctx.lineWidth = 26 - i * 3;
      ctx.beginPath(); ctx.arc(cx, H * 0.52, 560 + i * 44, 0, 7); ctx.stroke();
    }
  }
  // light shaft from the canopy far above
  const shaft = ctx.createLinearGradient(0, 0, 0, H);
  shaft.addColorStop(0, 'rgba(255,230,160,0.16)');
  shaft.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(520, 0); ctx.lineTo(760, 0); ctx.lineTo(940, H); ctx.lineTo(340, H);
  ctx.closePath(); ctx.fill();
  // hanging vines + leaves
  ctx.strokeStyle = 'rgba(93,156,89,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 145 + Math.sin(i * 7.3) * 26;
    const len = 70 + ((i * 53) % 130);
    const sway = Math.sin(t * 0.8 + i * 1.7) * 7;
    ctx.beginPath(); ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + sway, len * 0.6, x + sway * 1.6, len); ctx.stroke();
    drawIcon(ctx, 'leaf', x + sway * 1.6, len + 8, 15, '#5d9c59');
  }
  // ground: mossy ring-floor
  const gg = ctx.createLinearGradient(0, 470, 0, H);
  gg.addColorStop(0, 'rgba(52,84,52,0)');
  gg.addColorStop(0.25, 'rgba(44,74,46,0.85)');
  gg.addColorStop(1, '#16281a');
  ctx.fillStyle = gg; ctx.fillRect(0, 470, W, H - 470);
  ctx.fillStyle = 'rgba(143,206,110,0.25)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % W, y = 500 + ((i * 97) % 200);
    ctx.beginPath(); ctx.ellipse(x, y, 16 + (i % 5) * 7, 4.5, 0, 0, 7); ctx.fill();
  }
  // fireflies
  for (let i = 0; i < 26; i++) {
    const x = ((i * 211 + Math.sin(t * 0.4 + i * 2.1) * 46) % W + W) % W;
    const y = 90 + ((i * 137) % 460) + Math.cos(t * 0.55 + i * 1.3) * 22;
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.8 + i * 2.7));
    ctx.fillStyle = `rgba(255,220,130,${a})`;
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
  }
  if (dark) { ctx.fillStyle = `rgba(4,10,7,${dark})`; ctx.fillRect(0, 0, W, H); }
}

function drawCard(x, y, w, h, card, opts = {}) {
  const d = def(card);
  const hover = opts.hover;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (opts.rot) ctx.rotate(opts.rot);
  if (hover) ctx.scale(1.07, 1.07);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = hover ? 22 : 10; ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f2e7c9'); g.addColorStop(1, '#dcc99c');
  ctx.fillStyle = g; rr(ctx, 0, 0, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffd678' : RARITY_COLOR[d.rarity];
  ctx.lineWidth = opts.selected ? 4 : 2.6;
  rr(ctx, 0, 0, w, h, 12); ctx.stroke();
  // art window
  const ag = ctx.createLinearGradient(0, 34, 0, h * 0.52);
  ag.addColorStop(0, shade(d.color.startsWith('#') ? d.color : '#7fae4c', 26));
  ag.addColorStop(1, shade(d.color.startsWith('#') ? d.color : '#7fae4c', -38));
  ctx.fillStyle = ag; rr(ctx, 9, 36, w - 18, h * 0.52 - 36, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,0.6)'; ctx.lineWidth = 1.4;
  rr(ctx, 9, 36, w - 18, h * 0.52 - 36, 8); ctx.stroke();
  drawIcon(ctx, d.icon, w / 2, 36 + (h * 0.52 - 36) / 2, Math.min(w, h) * 0.34, 'rgba(255,250,235,0.95)');
  // name + type
  text(d.name, w / 2, 20, w > 150 ? 17.5 : 15, '#3a2c16', 'center', 700);
  text(d.type + (d.rarity !== 'starter' ? ' · ' + d.rarity : ''), w / 2, h * 0.52 + 15, 12.5, '#7a6438', 'center', 700);
  wrapText(d.text, w / 2, h * 0.52 + 40, w > 150 ? 15.5 : 13.5, '#43351c', 1.3);
  // cost orb
  const cg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 20);
  cg.addColorStop(0, '#ffe9a8'); cg.addColorStop(1, '#c98f2a');
  ctx.fillStyle = opts.unaffordable ? '#8a8578' : cg;
  ctx.beginPath(); ctx.arc(4, 4, 19, 0, 7); ctx.fill();
  ctx.strokeStyle = '#6e5216'; ctx.lineWidth = 2; ctx.stroke();
  text(String(d.cost), 4, 5, 21, '#3a2c08', 'center', 800);
  ctx.restore();
}

function drawTopBar(t) {
  if (!G) return;
  panel(14, 12, 1252, 52, 'rgba(10,22,15,0.92)');
  drawIcon(ctx, 'heart', 46, 38, 24, '#e86a5a');
  text(`${G.hp} / ${G.maxHp}`, 66, 39, 20, '#f5eedd', 'left', 700);
  // hp bar
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, 150, 30, 150, 16, 8); ctx.fill();
  ctx.fillStyle = G.hp / G.maxHp > 0.3 ? '#7fae4c' : '#e86a5a';
  rr(ctx, 150, 30, 150 * Math.max(0, G.hp / G.maxHp), 16, 8); ctx.fill();
  drawIcon(ctx, 'acorn', 336, 38, 23, '#e8c85a');
  text(`${G.gold}`, 356, 39, 20, '#ffd678', 'left', 700);
  text(G.floor < 0 ? 'The Canopy Gate' : `Ring ${G.floor + 1} of 13`, 640, 39, 19, '#cfd8c2');
  // potions
  G.potions.forEach((p, i) => {
    const x = 828 + i * 46;
    const hov = hovered(x - 19, 19, 38, 38);
    ctx.fillStyle = hov ? 'rgba(232,200,90,0.3)' : 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.arc(x, 38, 19, 0, 7); ctx.fill();
    drawIcon(ctx, POTIONS[p].icon, x, 38, 22, '#ffd678');
    region(x - 19, 19, 38, 38, () => usePotion(i));
    if (hov) text(`${POTIONS[p].name} — ${POTIONS[p].text}`, 640, 84, 16, '#ffd678');
  });
  for (let i = G.potions.length; i < 3; i++) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(828 + i * 46, 38, 19, 0, 7); ctx.stroke();
  }
  // relics
  G.relics.forEach((r, i) => {
    const x = 452 + i * 40;
    if (x > 800) return;
    const hov = hovered(x - 16, 22, 32, 32);
    ctx.fillStyle = hov ? 'rgba(232,200,90,0.3)' : 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.arc(x, 38, 16, 0, 7); ctx.fill();
    drawIcon(ctx, RELICS[r].icon, x, 38, 19, '#a8d97a');
    if (hov) text(`${RELICS[r].name} — ${RELICS[r].text}`, 640, 84, 16, '#a8d97a');
  });
  button(984, 20, 118, 36, `Deck (${G.deck.length})`, () => { overlay = overlay === 'deck' ? null : 'deck'; sfx.pick(); }, { size: 16 });
  button(1112, 20, 62, 36, isMuted() ? '♪ off' : '♪ on', () => setMuted(!isMuted()), { size: 15 });
  button(1184, 20, 62, 36, 'Help', () => { overlay = overlay === 'help' ? null : 'help'; }, { size: 15 });
  void t;
}

// ---- screens ----
function drawTitle(t) {
  drawBackground(t);
  // hero + pests tableau
  drawHero(ctx, 255, 405, 235, t);
  drawCreature(ctx, 'beetle', 1035, 395, 165, t, ENEMIES.beetle.color);
  drawCreature(ctx, 'moth', 925, 205, 118, t, ENEMIES.moth.color);
  drawCreature(ctx, 'fungal', 1155, 520, 125, t, ENEMIES.fungal.color);
  text('ROOTBOUND', 640, 128, 84, '#f2e7c9', 'center', 800);
  text('—  T H E   V E R D A N T   D E S C E N T  —', 640, 182, 21, '#a8d97a', 'center', 700);
  wrapText('The World-Tree is rotting from the root up. You are its last gardener.\nDescend 13 rings, draft a deck of seed-cards, and fell the Rotheart.',
    640, 228, 19, '#e8e2d0', 1.45);
  // fanned sample hand
  const sample = ['thornstorm', 'heartwood', 'rotbloom', 'canopy', 'verdantwrath'];
  sample.forEach((id, i) => {
    drawCard(395 + i * 104, 492 + Math.abs(i - 2) * 10, 150, 210, inst(id), { rot: (i - 2) * 0.08 });
  });
  button(520, 300, 240, 58, 'Begin the Descent', () => {
    startMusic(); newRun((Math.random() * 1e9) | 0); screen = 'map';
    showBanner('CHOOSE YOUR PATH');
    say('Map. Choose a ring-room to enter.');
  }, { size: 22 });
  button(545, 370, 190, 44, 'How to Play', () => { overlay = 'help'; }, { size: 18 });
  text('A roguelike deckbuilder · mouse + keyboard · every run seeded, every card drafted', 640, 452, 15, 'rgba(232,226,208,0.65)');
}

const NODE_STYLE = {
  combat: { icon: 'thorn', label: 'Fight', color: '#c96a4a' },
  elite: { icon: 'crown', label: 'Elite', color: '#e8c85a' },
  boss: { icon: 'rot', label: 'The Rotheart', color: '#e86a5a' },
  rest: { icon: 'leaf', label: 'Rest', color: '#8fce6e' },
  shop: { icon: 'acorn', label: 'Trader', color: '#d9a441' },
  event: { icon: 'pollen', label: 'Mystery', color: '#b089c9' },
  treasure: { icon: 'heart', label: 'Treasure', color: '#6fb3c9' },
};
function drawMap(t) {
  drawBackground(t, 0.25);
  drawTopBar(t);
  text('THE DESCENT', 640, 96, 30, '#f2e7c9', 'center', 800);
  text(G.floor < 0 ? 'Pick a first ring-room. The Rotheart waits at the root.' : 'Choose the next ring-room down.', 640, 124, 16.5, '#cfd8c2');
  const avail = availableNodes();
  // paths
  for (let f = 0; f < 12; f++) {
    for (const node of G.map[f]) {
      for (const col of node.next) {
        const up = G.map[f + 1].find((n) => n.col === col);
        const isAvail = avail.includes(up) && (G.node === node || G.floor < 0);
        const taken = node.done && up.done;
        ctx.strokeStyle = taken ? 'rgba(232,200,90,0.9)' : isAvail ? 'rgba(168,217,122,0.75)' : 'rgba(207,216,194,0.22)';
        ctx.lineWidth = taken || isAvail ? 3.4 : 2;
        ctx.setLineDash(taken || isAvail ? [] : [5, 7]);
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.quadraticCurveTo((node.x + up.x) / 2, (node.y + up.y) / 2 - 8, up.x, up.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  for (const floor of G.map) {
    for (const node of floor) {
      const st = NODE_STYLE[node.type];
      const isAvail = avail.includes(node);
      const isHere = G.node === node;
      const r = node.type === 'boss' ? 34 : 24;
      const hov = isAvail && hovered(node.x - r, node.y - r, r * 2, r * 2);
      if (isAvail) {
        const pulse = 1 + Math.sin(t * 3.4) * 0.08;
        ctx.strokeStyle = 'rgba(168,217,122,0.85)'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(node.x, node.y, r * 1.28 * pulse, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = node.done ? 'rgba(70,80,62,0.95)' : hov ? shade(st.color, 24) : 'rgba(18,34,24,0.95)';
      ctx.beginPath(); ctx.arc(node.x, node.y, r * (hov ? 1.12 : 1), 0, 7); ctx.fill();
      ctx.strokeStyle = isHere ? '#ffd678' : st.color;
      ctx.lineWidth = isHere ? 3.6 : 2.2; ctx.stroke();
      drawIcon(ctx, st.icon, node.x, node.y, r * 1.05, node.done ? '#9aa48e' : st.color);
      if (node.type === 'boss') text('THE ROTHEART', node.x, node.y - 48, 17, '#ff9a8a', 'center', 800);
      if (hov) {
        panel(node.x - 95, node.y + r + 10, 190, 40);
        text(st.label + (node.type === 'elite' ? ' — relic reward' : ''), node.x, node.y + r + 31, 16, '#f5eedd', 'center', 700);
      }
      if (isAvail) region(node.x - r - 6, node.y - r - 6, (r + 6) * 2, (r + 6) * 2, () => enterNode(node));
    }
  }
  if (G.node) drawHero(ctx, G.node.x - 52, G.node.y - 6, 62, t);
  // legend
  panel(28, 150, 196, 252);
  text('Ring-rooms', 126, 176, 17, '#f2e7c9', 'center', 700);
  Object.entries(NODE_STYLE).forEach(([k, st], i) => {
    drawIcon(ctx, st.icon, 58, 206 + i * 29, 20, st.color);
    text(st.label, 78, 207 + i * 29, 15.5, '#e8e2d0', 'left');
    void k;
  });
  panel(1056, 150, 196, 150);
  text('Your deck', 1154, 176, 17, '#f2e7c9', 'center', 700);
  text(`${G.deck.length} cards`, 1154, 206, 17, '#a8d97a');
  text(`${G.relics.length} relics · ${G.kills} felled`, 1154, 234, 15.5, '#cfd8c2');
  wrapText('Draft after every fight.\nElites drop relics.\nRest to heal or upgrade.', 1154, 262, 14, '#cfd8c2', 1.35);
}

function intentLabel(e) {
  const move = ENEMIES[e.id].moves[e.moveIdx];
  if (move.kind === 'attack') {
    let dmg = move.dmg + e.str;
    if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
    return { icon: 'thorn', color: '#ff9a8a', label: `Attack ${dmg}${move.hits ? ' × ' + move.hits : ''}` };
  }
  if (move.kind === 'defend') return { icon: 'bark', color: '#9fc7e8', label: `Defend ${move.block}` };
  if (move.kind === 'buff') return { icon: 'heartwood' in CARDS ? 'leaf' : 'leaf', color: '#e8c85a', label: `Grow +${move.str} Str` };
  if (move.kind === 'debuff') return { icon: 'pollen', color: '#d98bb0', label: move.weak ? 'Hex: Weak' : 'Hex: Vulnerable' };
  return { icon: 'spore', color: '#c9a0dc', label: `Saprot ${move.poison}` };
}

function statusPips(x, y, items) {
  let cx = x;
  for (const item of items) {
    if (!item) continue;
    const [label, color] = item;
    const w = 16 + label.length * 8.2;
    ctx.fillStyle = 'rgba(8,16,11,0.82)';
    rr(ctx, cx, y, w, 24, 12); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.3; rr(ctx, cx, y, w, 24, 12); ctx.stroke();
    text(label, cx + w / 2, y + 13, 13.5, color, 'center', 700);
    cx += w + 6;
  }
}

function drawCombat(t) {
  drawBackground(t);
  drawTopBar(t);
  const c = combat;
  text(c.kind === 'boss' ? 'THE ROOT — FINAL RING' : `Ring ${G.floor + 1} · Turn ${c.turn}`, 640, 92, 17, 'rgba(232,226,208,0.8)', 'center', 700);
  // hero
  drawHero(ctx, 250, 360 + (heroHurt > 0 ? Math.sin(t * 40) * 3 : 0), 235, t, heroHurt);
  text('The Gardener', 250, 492, 18, '#f2e7c9', 'center', 700);
  // hero hp + block
  ctx.fillStyle = 'rgba(8,16,11,0.8)'; rr(ctx, 158, 504, 184, 26, 13); ctx.fill();
  ctx.fillStyle = G.hp / G.maxHp > 0.3 ? '#7fae4c' : '#e86a5a';
  rr(ctx, 160, 506, 180 * Math.max(0, G.hp / G.maxHp), 22, 11); ctx.fill();
  text(`${G.hp} / ${G.maxHp}`, 250, 518, 15.5, '#fff', 'center', 800);
  if (c.block > 0) {
    ctx.fillStyle = '#3d6e96'; ctx.beginPath(); ctx.arc(140, 517, 21, 0, 7); ctx.fill();
    ctx.strokeStyle = '#9fc7e8'; ctx.lineWidth = 2; ctx.stroke();
    text(String(c.block), 140, 518, 17, '#fff', 'center', 800);
    text('BLOCK', 140, 548, 11, '#9fc7e8', 'center', 700);
  }
  statusPips(158, 540, [
    c.str ? [`Str ${c.str}`, '#e8c85a'] : null,
    c.thorns ? [`Thorns ${c.thorns}`, '#a8d97a'] : null,
    c.regen ? [`Regen ${c.regen}`, '#8fce6e'] : null,
    c.weak ? [`Weak ${c.weak}`, '#d98bb0'] : null,
    c.vuln ? [`Vuln ${c.vuln}`, '#ff9a8a'] : null,
    c.saprot ? [`Saprot ${c.saprot}`, '#c9a0dc'] : null,
  ]);
  // enemies
  c.enemies.forEach((e, i) => {
    const p = enemyPos(i);
    if (e.dead) {
      ctx.globalAlpha = 0.28;
      drawCreature(ctx, e.id, p.x, p.y + 26, p.s * 0.9, 0, '#5a6a58');
      ctx.globalAlpha = 1;
      text('felled', p.x, p.y + 78, 14, 'rgba(232,226,208,0.55)');
      return;
    }
    const lungeX = e.lunge > 0 ? -Math.sin((0.3 - e.lunge) / 0.3 * Math.PI) * 34 : 0;
    if (selected >= 0) {
      ctx.strokeStyle = `rgba(255,214,120,${0.65 + Math.sin(t * 6) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + p.s * 0.42, p.s * 0.52, p.s * 0.16, 0, 0, 7); ctx.stroke();
      region(p.x - p.s * 0.55, p.y - p.s * 0.75, p.s * 1.1, p.s * 1.3, () => playCard(selected, e));
    }
    drawCreature(ctx, e.id, p.x + lungeX, p.y, p.s, t, e.color, e.flash);
    text(e.name, p.x, p.y + p.s * 0.58 + 14, 17.5, '#f2e7c9', 'center', 700);
    // hp bar
    const bw = Math.min(210, p.s * 1.15);
    ctx.fillStyle = 'rgba(8,16,11,0.82)'; rr(ctx, p.x - bw / 2, p.y + p.s * 0.58 + 28, bw, 24, 12); ctx.fill();
    ctx.fillStyle = e.hp / e.maxHp > 0.35 ? '#c96a4a' : '#e84a3a';
    rr(ctx, p.x - bw / 2 + 2, p.y + p.s * 0.58 + 30, (bw - 4) * Math.max(0, e.hp / e.maxHp), 20, 10); ctx.fill();
    text(`${e.hp} / ${e.maxHp}`, p.x, p.y + p.s * 0.58 + 41, 14.5, '#fff', 'center', 800);
    if (e.block > 0) {
      ctx.fillStyle = '#3d6e96'; ctx.beginPath(); ctx.arc(p.x - bw / 2 - 4, p.y + p.s * 0.58 + 40, 19, 0, 7); ctx.fill();
      ctx.strokeStyle = '#9fc7e8'; ctx.lineWidth = 2; ctx.stroke();
      text(String(e.block), p.x - bw / 2 - 4, p.y + p.s * 0.58 + 41, 15, '#fff', 'center', 800);
    }
    // intent bubble
    const intent = intentLabel(e);
    const iw = 58 + intent.label.length * 9.4;
    const ix = p.x - iw / 2, iy = p.y - p.s * 0.78 - 52;
    panel(ix, iy, iw, 42, 'rgba(10,20,14,0.92)', intent.color);
    drawIcon(ctx, intent.icon, ix + 24, iy + 21, 24, intent.color);
    text(intent.label, ix + 42, iy + 22, 16.5, intent.color, 'left', 800);
    text('INTENT', p.x, iy - 11, 10.5, 'rgba(232,226,208,0.6)', 'center', 700);
    statusPips(p.x - bw / 2, p.y + p.s * 0.58 + 58, [
      e.poison ? [`Bloom ${e.poison}`, '#c9a0dc'] : null,
      e.vuln ? [`Vuln ${e.vuln}`, '#ff9a8a'] : null,
      e.weak ? [`Weak ${e.weak}`, '#d98bb0'] : null,
      e.str ? [`Str ${e.str}`, '#e8c85a'] : null,
    ]);
  });
  // energy orb
  const eg = ctx.createRadialGradient(66, 578, 6, 84, 596, 52);
  eg.addColorStop(0, '#fff3c4'); eg.addColorStop(0.55, '#e8c85a'); eg.addColorStop(1, '#a87c22');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(84, 596, 46, 0, 7); ctx.fill();
  ctx.strokeStyle = '#6e5216'; ctx.lineWidth = 3; ctx.stroke();
  drawIcon(ctx, 'sun', 84, 578, 30, 'rgba(110,82,22,0.75)');
  text(`${c.energy} / 3`, 84, 612, 22, '#3a2c08', 'center', 800);
  text('ENERGY', 84, 656, 12, '#ffd678', 'center', 700);
  // piles
  const pile = (x, label, n, color) => {
    ctx.fillStyle = 'rgba(10,22,15,0.9)'; rr(ctx, x, 580, 62, 84, 9); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; rr(ctx, x, 580, 62, 84, 9); ctx.stroke();
    drawIcon(ctx, 'leaf', x + 31, 612, 30, color);
    text(String(n), x + 31, 644, 19, '#fff', 'center', 800);
    text(label, x + 31, 682, 11.5, color, 'center', 700);
  };
  pile(146, 'DRAW', c.drawPile.length, '#a8d97a');
  pile(1096, 'DISCARD', c.discard.length, '#cfd8c2');
  pile(1170, 'EXHAUST', c.exhaust.length, '#b089c9');
  // hand
  const n = c.hand.length;
  const cw = 158, ch = 220;
  const spread = Math.min(152, n > 1 ? 780 / (n - 1) : 0);
  const startX = 640 - (spread * (n - 1)) / 2 - cw / 2;
  // draw non-hovered first, hovered/selected last (on top)
  const order = c.hand.map((_, i) => i).sort((a, b) =>
    (a === selected || hovered(startX + a * spread, 512, cw, ch) ? 1 : 0) -
    (b === selected || hovered(startX + b * spread, 512, cw, ch) ? 1 : 0));
  for (const i of order) {
    const card = c.hand[i];
    const d = def(card);
    const x = startX + i * spread;
    const hov = hovered(x, 500, cw, ch);
    const lift = i === selected ? 46 : hov ? 30 : 0;
    const y = 500 - lift + Math.abs(i - (n - 1) / 2) * 7;
    drawCard(x, y, cw, ch, card, {
      rot: (i - (n - 1) / 2) * 0.045,
      hover: hov || i === selected,
      selected: i === selected,
      unaffordable: d.cost > c.energy,
    });
    text(String(i + 1), x + cw - 14, y + 16, 13, 'rgba(58,44,22,0.65)', 'center', 800);
    region(x, 500, cw, ch, () => clickHandCard(i));
  }
  if (selected >= 0) text('Choose a target — click an enemy (Esc to cancel)', 640, 486, 18, '#ffd678', 'center', 700);
  button(1096, 486, 150, 54, 'End Turn  ⏎', () => endTurn(), { size: 19, color: '#8a5a2a' });
}

function clickHandCard(i) {
  const card = combat.hand[i];
  if (!card) return;
  const d = def(card);
  if (d.cost > combat.energy) { floater(640, 486, 'Not enough Energy', '#ff8a7a'); return; }
  if (needsTarget(d)) { selected = selected === i ? -1 : i; sfx.pick(); }
  else playCard(i);
}

function drawReward(t) {
  drawBackground(t, 0.18);
  drawTopBar(t);
  drawHero(ctx, 190, 400, 210, t);
  text(reward.treasure ? 'A CACHE IN THE ROOTS' : reward.elite ? 'ELITE FELLED!' : 'VICTORY', 640, 130, 44, '#f2e7c9', 'center', 800);
  const bits = [`+${reward.gold} gold`];
  if (reward.potion) bits.push(`+ ${POTIONS[reward.potion].name} potion`);
  if (reward.relic) bits.push(`+ relic: ${RELICS[reward.relic].name}`);
  text(bits.join('   ·   '), 640, 176, 20, '#ffd678', 'center', 700);
  if (reward.relic) {
    drawIcon(ctx, RELICS[reward.relic].icon, 640, 222, 40, '#a8d97a');
    text(RELICS[reward.relic].text, 640, 256, 16.5, '#a8d97a');
  }
  if (reward.cards.length) {
    text('Draft one card into your deck — this is how the deck grows:', 640, 300, 19, '#e8e2d0');
    reward.cards.forEach((id, i) => {
      const x = 640 - 270 + i * 205 - 92;
      const hov = hovered(x, 330, 184, 256);
      drawCard(x, 330 - (hov ? 14 : 0), 184, 256, inst(id), { hover: hov });
      region(x, 320, 184, 270, () => {
        G.deck.push(inst(id));
        sfx.pick(); burst(x + 92, 420, '#e8c85a', 18);
        reward = null; screen = 'map';
        say(`Added ${CARDS[id].name}. Back to the map.`);
      });
    });
    button(560, 616, 160, 46, 'Skip draft', () => { reward = null; screen = 'map'; }, { size: 17 });
  } else {
    button(545, 470, 190, 54, 'Continue', () => { reward = null; screen = 'map'; }, { size: 20 });
  }
}

function drawRest(t) {
  drawBackground(t, 0.12);
  drawTopBar(t);
  drawHero(ctx, 330, 410, 240, t);
  // campfire of glowing fungi
  for (let i = 0; i < 7; i++) {
    drawCreature(ctx, 'fungal', 560 + i * 34, 500 + (i % 2) * 22, 52, t + i, '#d98bb0');
  }
  text('A RESTING HOLLOW', 760, 170, 40, '#f2e7c9', 'center', 800);
  wrapText('Moss soft as a mattress, dew sweet as honey.\nThe tree holds its breath while you mend.', 760, 224, 18, '#e8e2d0', 1.45);
  const healAmt = Math.floor(G.maxHp * 0.3);
  button(600, 320, 320, 62, `Rest — heal ${healAmt} HP`, () => {
    healPlayer(healAmt); screen = 'map';
  }, { size: 20 });
  const upgradable = G.deck.some((c) => !c.up);
  button(600, 400, 320, 62, 'Tend — upgrade a card', () => { overlay = 'upgrade'; },
    { size: 20, disabled: !upgradable });
  text(`HP ${G.hp} / ${G.maxHp} · deck of ${G.deck.length}`, 760, 510, 17, '#cfd8c2');
}

function drawShop(t) {
  drawBackground(t, 0.2);
  drawTopBar(t);
  drawCreature(ctx, 'beetle', 150, 330, 170, t, '#6b7f8c');
  text('Bram the Beetle', 150, 452, 17, '#f2e7c9', 'center', 700);
  text('“Fine seeds, gardener.\nNo refunds past the root.”', 150, 492, 15, '#cfd8c2');
  text('THE TRADER’S HOLLOW', 700, 112, 36, '#f2e7c9', 'center', 800);
  shop.cards.forEach((item, i) => {
    const x = 330 + i * 196;
    if (item.sold) {
      panel(x, 170, 172, 240);
      text('SOLD', x + 86, 290, 24, '#9aa48e', 'center', 800);
      return;
    }
    const hov = hovered(x, 170, 172, 240);
    drawCard(x, 170 - (hov ? 10 : 0), 172, 240, inst(item.id), { hover: hov, unaffordable: G.gold < item.price });
    drawIcon(ctx, 'acorn', x + 52, 448, 22, '#e8c85a');
    text(`${item.price}`, x + 72, 449, 19, G.gold >= item.price ? '#ffd678' : '#ff8a7a', 'left', 800);
    region(x, 160, 172, 260, () => {
      if (G.gold < item.price) { floater(700, 140, 'Not enough gold', '#ff8a7a'); return; }
      G.gold -= item.price; item.sold = true;
      G.deck.push(inst(item.id)); sfx.gold();
    });
  });
  // relic / potion / removal row
  const stall = (x, title, icon, desc, price, sold, fn) => {
    panel(x, 490, 250, 128);
    drawIcon(ctx, icon, x + 42, 540, 44, '#e8c85a');
    text(title, x + 76, 522, 17.5, '#f5eedd', 'left', 700);
    wrapText(desc, x + 76, 548, 13.5, '#cfd8c2');
    if (sold) text('SOLD', x + 190, 592, 16, '#9aa48e', 'center', 800);
    else button(x + 130, 576, 104, 36, `${price} gold`, fn, { size: 15, disabled: G.gold < price });
  };
  if (shop.relic) stall(330, RELICS[shop.relic].name, RELICS[shop.relic].icon,
    RELICS[shop.relic].text, shop.relicPrice, shop.relicSold, () => {
      G.gold -= shop.relicPrice; shop.relicSold = true; gainRelic(shop.relic); sfx.gold();
    });
  stall(600, POTIONS[shop.potion].name, POTIONS[shop.potion].icon,
    POTIONS[shop.potion].text, shop.potionPrice, shop.potionSold || G.potions.length >= 3, () => {
      G.gold -= shop.potionPrice; shop.potionSold = true; G.potions.push(shop.potion); sfx.gold();
    });
  stall(870, 'Prune a card', 'thorn', 'Remove one card\nfrom your deck.', shop.removePrice, shop.removed, () => {
    G.gold -= shop.removePrice; shop.removed = true; overlay = 'remove';
  });
  button(560, 648, 200, 50, 'Leave the hollow', () => { shop = null; screen = 'map'; }, { size: 18 });
}

function drawEvent(t) {
  drawBackground(t, 0.22);
  drawTopBar(t);
  const ev = eventState;
  panel(290, 120, 700, 480);
  drawIcon(ctx, ev.art, 640, 196, 74, '#b089c9');
  text(ev.title.toUpperCase(), 640, 268, 34, '#f2e7c9', 'center', 800);
  wrapText(ev.text, 640, 322, 18.5, '#e8e2d0', 1.5);
  if (ev.resolved) {
    text(ev.resolved, 640, 420, 19, '#a8d97a', 'center', 700);
    button(545, 470, 190, 52, 'Descend on', () => { eventState = null; screen = 'map'; }, { size: 19 });
  } else {
    ev.choices.forEach((choice, i) => {
      const y = 396 + i * 66;
      const hov = hovered(390, y, 500, 56);
      ctx.fillStyle = hov ? 'rgba(79,125,58,0.9)' : 'rgba(30,52,38,0.92)';
      rr(ctx, 390, y, 500, 56, 12); ctx.fill();
      ctx.strokeStyle = hov ? '#e8c85a' : 'rgba(201,180,88,0.5)'; ctx.lineWidth = 1.6;
      rr(ctx, 390, y, 500, 56, 12); ctx.stroke();
      text(choice.label, 640, y + 20, 18.5, '#f5eedd', 'center', 700);
      text(choice.sub, 640, y + 42, 14, '#cfd8c2');
      region(390, y, 500, 56, () => {
        choice.fn();
        sfx.pick();
        if (overlay === 'remove') { eventState.resolved = 'Choose a card to prune.'; }
        else ev.resolved = choice.sub;
        if (checkPlayerDead()) return;
      });
    });
  }
}

function drawEnd(t, won) {
  drawBackground(t, won ? 0.05 : 0.45);
  if (won) {
    drawHero(ctx, 640, 330, 260, t);
    for (let i = 0; i < 8; i++) drawIcon(ctx, 'petal', 300 + i * 96, 150 + Math.sin(t * 2 + i) * 16, 34, '#d98bb0');
    text('THE TREE BREATHES AGAIN', 640, 120, 46, '#f2e7c9', 'center', 800);
    wrapText('The Rotheart cracks like a seed-pod, and green light pours up\nthrough every ring. Spring, gardener. You did that.', 640, 500, 19, '#e8e2d0', 1.5);
  } else {
    drawCreature(ctx, 'rotheart', 640, 300, 240, t, ENEMIES.rotheart.color);
    text('THE DESCENT ENDS', 640, 120, 46, '#f2e7c9', 'center', 800);
    wrapText(`You fell on ring ${G.floor + 1} of 13. The tree keeps your seeds\nfor the next gardener. (That is also you. Try again.)`, 640, 500, 19, '#e8e2d0', 1.5);
  }
  text(`Score ${G.score}  ·  ${G.kills} pests felled  ·  deck of ${G.deck.length}  ·  ${G.relics.length} relics  ·  ${G.cardsPlayed} cards played`,
    640, 572, 18, '#ffd678', 'center', 700);
  button(520, 606, 240, 56, 'New Descent', () => {
    newRun((Math.random() * 1e9) | 0); screen = 'map'; showBanner('CHOOSE YOUR PATH');
  }, { size: 21 });
}

function drawDeckOverlay(mode) {
  ctx.fillStyle = 'rgba(4,10,7,0.86)'; ctx.fillRect(0, 0, W, H);
  const title = mode === 'upgrade' ? 'Choose a card to upgrade' :
    mode === 'remove' ? 'Choose a card to prune from your deck' : `Your deck (${G.deck.length} cards)`;
  text(title, 640, 52, 30, '#f2e7c9', 'center', 800);
  const cards = [...G.deck].sort((a, b) => def(a).name.localeCompare(def(b).name));
  const cols = 8, cw = 138, ch = 192;
  cards.forEach((card, i) => {
    const x = 640 - (cols * (cw + 12)) / 2 + (i % cols) * (cw + 12);
    const y = 86 + Math.floor(i / cols) * (ch + 14);
    if (y + ch > H - 70) return;
    const actionable = (mode === 'upgrade' && !card.up) || mode === 'remove';
    const hov = actionable && hovered(x, y, cw, ch);
    ctx.globalAlpha = mode === 'upgrade' && card.up ? 0.45 : 1;
    drawCard(x, y, cw, ch, card, { hover: hov });
    ctx.globalAlpha = 1;
    if (actionable) region(x, y, cw, ch, () => {
      if (mode === 'upgrade') { card.up = true; sfx.heal(); overlay = null; screen = 'map'; }
      else {
        G.deck.splice(G.deck.indexOf(card), 1); sfx.pick(); overlay = null;
        if (screen === 'event' && eventState) eventState.resolved = 'Pruned. The deck breathes easier.';
      }
    });
  });
  button(565, H - 58, 150, 42, mode === 'deck' ? 'Close' : 'Cancel', () => { overlay = null; }, { size: 17 });
}

function drawHelp() {
  ctx.fillStyle = 'rgba(4,10,7,0.88)'; ctx.fillRect(0, 0, W, H);
  panel(240, 70, 800, 580);
  text('HOW TO PLAY', 640, 118, 34, '#f2e7c9', 'center', 800);
  const lines = [
    ['The descent', 'Pick a glowing ring-room on the map. 13 rings down, the Rotheart waits.'],
    ['Combat', 'Each turn: 3 Energy, draw 5 cards. Click a card to play it;'],
    ['', 'targeted cards then ask you to click an enemy. E or the button ends your turn.'],
    ['Intents', 'Every enemy shows what it will do next — Attack, Defend, Grow, Hex, Saprot.'],
    ['Block', 'Absorbs damage, then fades at the start of your next turn.'],
    ['Bloom', 'Poison for pests: damage at the start of their turn, then -1.'],
    ['Vulnerable / Weak', '+50% damage taken / -25% damage dealt, for that many turns.'],
    ['Drafting', 'After every fight, add 1 of 3 cards (or skip). Elites also drop a relic.'],
    ['Rest / Trader / Mystery', 'Heal or upgrade · buy cards, relics, potions, prune · gamble on events.'],
    ['Keys', '1-9 play a card · E end turn · D deck · M mute · H help · Esc cancel.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 172 + i * 42;
    if (head) text(head, 300, y, 18, '#a8d97a', 'left', 700);
    text(body, 520, y, 17, '#e8e2d0', 'left');
  });
  button(565, 596, 150, 44, 'Close', () => { overlay = null; }, { size: 18 });
}

// ---- screenshot beats (deterministic staged states) ----
function setupShot() {
  newRun(20261212);
  if (SHOT === 'cover') { screen = 'title'; return; }
  // a mid-run gardener for the other beats
  G.hp = 54; G.gold = 132;
  G.deck = [
    ...STARTER_DECK.map((id) => inst(id)),
    inst('thornstorm'), inst('spores', true), inst('heartwood'), inst('canopy'),
    inst('leechvine'), inst('pollenhex'), inst('rotbloom'), inst('bramble'),
  ];
  G.relics = ['dewstone', 'thorncrown', 'sunseed'];
  G.potions = ['bomb', 'draught'];
  G.kills = 9;
  // walk a path down the map so the map beat shows progress
  let node = G.map[0][1];
  const pathCols = [1, 1, 2, 2, 1, 1];
  for (let f = 0; f < 6; f++) {
    node = G.map[f][pathCols[f]];
    node.done = true;
    if (f < 5 && !node.next.includes(pathCols[f + 1])) node.next.push(pathCols[f + 1]);
  }
  G.floor = 5; G.node = node;
  if (SHOT === 'map') { screen = 'map'; return; }
  if (SHOT === 'reward') {
    reward = { gold: 47, potion: 'shield', cards: ['verdantwrath', 'ancientbark', 'fungalbloom'], relic: 'sporejar', elite: true };
    screen = 'reward';
    return;
  }
  // combat beat: a staged fight with intents, statuses and a full hand
  G.floor = 6;
  startCombat('combat');
  combat.enemies = [
    { id: 'beetle', name: 'Ironbark Beetle', color: ENEMIES.beetle.color, hp: 31, maxHp: 44, block: 10, str: 0, weak: 0, vuln: 2, poison: 3, moveIdx: 1, flash: 0, lunge: 0, dead: false },
    { id: 'moth', name: 'Dusk Moth', color: ENEMIES.moth.color, hp: 19, maxHp: 29, block: 0, str: 0, weak: 1, vuln: 0, poison: 5, moveIdx: 1, flash: 0, lunge: 0, dead: false },
    { id: 'wasp', name: 'Thorn Wasp', color: ENEMIES.wasp.color, hp: 24, maxHp: 24, block: 0, str: 2, weak: 0, vuln: 0, poison: 0, moveIdx: 0, flash: 0, lunge: 0, dead: false },
  ];
  combat.turn = 3; combat.energy = 2; combat.block = 9;
  combat.str = 2; combat.thorns = 3; combat.regen = 2;
  combat.hand = [inst('thornstorm'), inst('rootgrasp', true), inst('canopy'), inst('seedshot'), inst('rotbloom')];
  combat.drawPile = G.deck.slice(0, 7);
  combat.discard = G.deck.slice(7, 12);
  combat.exhaust = [inst('quicksprout')];
  screen = 'combat';
}

// ---- main loop ----
let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  if (!SHOT) tGlobal += dt;
  const t = SHOT ? SHOT_T : tGlobal;
  if (bannerT > 0) bannerT -= dt;
  if (heroHurt > 0) heroHurt -= dt;
  if (shake > 0) shake = Math.max(0, shake - dt * 26);
  if (combat) combat.enemies.forEach((e) => {
    if (e.flash > 0) e.flash -= dt;
    if (e.lunge > 0) e.lunge -= dt;
  });
  floaters = floaters.filter((f) => (f.t += dt) < 1.15);
  particles = particles.filter((p) => {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
    return p.t < p.life;
  });

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#08130d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const sx = shake ? (rnd() - 0.5) * shake : 0;
  const sy = shake ? (rnd() - 0.5) * shake : 0;
  ctx.setTransform(scale, 0, 0, scale, ox + sx * scale, oy + sy * scale);
  regions = [];

  if (screen === 'title') drawTitle(t);
  else if (screen === 'map') drawMap(t);
  else if (screen === 'combat') drawCombat(t);
  else if (screen === 'reward') drawReward(t);
  else if (screen === 'rest') drawRest(t);
  else if (screen === 'shop') drawShop(t);
  else if (screen === 'event') drawEvent(t);
  else if (screen === 'win') drawEnd(t, true);
  else if (screen === 'over') drawEnd(t, false);

  if (overlay === 'help') drawHelp();
  else if (overlay) drawDeckOverlay(overlay);

  for (const p of particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    ctx.globalAlpha = 1 - f.t / 1.15;
    text(f.text, f.x, f.y - f.t * 52, 21, f.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
  if (bannerT > 0 && banner) {
    ctx.globalAlpha = Math.min(1, bannerT);
    panel(340, 300, 600, 76, 'rgba(10,22,15,0.88)', 'rgba(232,200,90,0.8)');
    text(banner, 640, 339, 36, '#ffd678', 'center', 800);
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}

function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * devicePixelRatio;
  const py = (e.clientY - rect.top) * devicePixelRatio;
  return { x: (px - ox) / scale, y: (py - oy) / scale };
}
canvas.addEventListener('pointermove', (e) => { mouse = toGame(e); });
canvas.addEventListener('pointerdown', (e) => {
  mouse = toGame(e);
  startMusic();
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
      r.fn();
      return;
    }
  }
  if (screen === 'combat') selected = -1;
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') setMuted(!isMuted());
  else if (k === 'h') overlay = overlay === 'help' ? null : 'help';
  else if (k === 'd' && G) overlay = overlay === 'deck' ? null : 'deck';
  else if (k === 'escape') { overlay = null; selected = -1; }
  else if (screen === 'combat' && !overlay) {
    if (k === 'e' || k === 'enter') endTurn();
    else if (/^[1-9]$/.test(k)) clickHandCard(Number(k) - 1);
  }
});

if (SHOT) setupShot();
else { newRun(20261212); screen = 'title'; }
requestAnimationFrame(frame);
