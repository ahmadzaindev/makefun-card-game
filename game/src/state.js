// EMBERFALL rules, pure and DOM-free so Node can play whole duels
// headlessly. The twist: your spirits are wax — every strike melts
// them — and every card either duelist plays feeds ONE shared candle.
// Push the flame to 12 and it FLARES: both boards melt, both draw.
import { TUNING, DIFFICULTIES } from './config.js';
import { buildDeck } from './cards.js';
import { keeperChoosePlay } from './ai.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function makeSide(rng, heart) {
  return {
    heart, maxHeart: heart, ward: 0,
    deck: buildDeck(rng), hand: [], board: [], discard: [],
    energy: TUNING.energyStart, maxEnergy: TUNING.energyStart,
    fatigue: TUNING.fatigueStart, lastSuit: null,
  };
}

export function newGame(seed = 1, difficulty = 'flame') {
  const rng = makeRng(seed);
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.flame;
  const game = {
    seed, difficulty, rng, turn: 1, phase: 'player', // player|keeper|over
    flame: 3, winner: null, log: [], events: [],
    player: makeSide(rng, TUNING.startHeart),
    keeper: makeSide(rng, diff.keeperHeart),
    diff,
  };
  game.keeper.maxEnergy += diff.keeperEnergyBonus;
  game.keeper.energy = game.keeper.maxEnergy;
  for (let i = 0; i < TUNING.handSize; i++) { drawCard(game, 'player'); drawCard(game, 'keeper'); }
  say(game, 'Your move. Play cards, then END TURN — your spirits strike and melt.');
  return game;
}

export function say(game, text) { game.log.push(text); if (game.log.length > 6) game.log.shift(); }
function emit(game, ev) { game.events.push(ev); }
export function drainEvents(game) { const e = game.events; game.events = []; return e; }

export function foeOf(who) { return who === 'player' ? 'keeper' : 'player'; }
export function boardPower(side) { return side.board.reduce((a, s) => a + s.power, 0); }

export function drawCard(game, who) {
  const side = game[who];
  if (side.deck.length === 0) {
    side.heart -= side.fatigue;
    emit(game, { type: 'fatigue', who, amount: side.fatigue });
    say(game, `${who === 'player' ? 'Your' : "The Keeper's"} deck is ash — fatigue burns ${side.fatigue}.`);
    side.fatigue += 1;
    checkOver(game);
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length >= 8) { side.discard.push(card); return card; }
  side.hand.push(card);
  return card;
}

function hurt(game, who, amount, source) {
  const side = game[who];
  const blocked = Math.min(side.ward, amount);
  side.ward -= blocked;
  const through = amount - blocked;
  side.heart -= through;
  emit(game, { type: 'hurt', who, amount: through, blocked, source });
  checkOver(game);
  return through;
}

function checkOver(game) {
  if (game.winner) return;
  if (game.keeper.heart <= 0 && game.player.heart > 0) game.winner = 'player';
  else if (game.player.heart <= 0) game.winner = 'keeper';
  if (game.winner) {
    game.phase = 'over';
    emit(game, { type: 'over', winner: game.winner });
    say(game, game.winner === 'player' ? 'The Keeper gutters out. You win!' : 'Your flame dies. The Keeper wins.');
  }
}

// Why a card cannot be played right now, or null if it can.
export function playBlocker(game, who, handIndex) {
  if (game.phase !== who) return 'not your turn';
  const side = game[who];
  const card = side.hand[handIndex];
  if (!card) return 'no card';
  if (card.def.cost > side.energy) return 'not enough ember';
  if (card.def.kind === 'spirit' && side.board.length >= TUNING.boardMax) return 'table is full';
  return null;
}

export function playCard(game, who, handIndex) {
  const blocker = playBlocker(game, who, handIndex);
  if (blocker) return { ok: false, reason: blocker };
  const side = game[who];
  const foe = foeOf(who);
  const [card] = side.hand.splice(handIndex, 1);
  const def = card.def;
  side.energy -= def.cost;
  const resonance = side.lastSuit === def.suit;
  side.lastSuit = def.suit;
  const bonus = resonance ? TUNING.resonance : 0;
  emit(game, { type: 'play', who, card, resonance });

  if (def.kind === 'spirit') {
    side.board.push({ uid: card.uid, def, power: def.power + bonus, born: game.turn });
    say(game, `${who === 'player' ? 'You play' : 'Keeper plays'} ${def.name}${resonance ? ` — RESONANCE +${bonus}!` : ''}`);
  } else {
    castSpell(game, who, def, bonus);
    side.discard.push(card);
  }
  feedFlame(game, def.cost);
  checkOver(game);
  return { ok: true, resonance };
}

function castSpell(game, who, def, bonus) {
  const side = game[who];
  const foe = foeOf(who);
  const label = who === 'player' ? 'You cast' : 'Keeper casts';
  switch (def.id) {
    case 'spark-bolt': case 'wildfire': case 'starfall': {
      const dmg = def.power + bonus;
      say(game, `${label} ${def.name} — ${dmg} burn.`);
      hurt(game, foe, dmg, def.id);
      break;
    }
    case 'rain-mend': {
      const heal = Math.min(def.power + bonus, side.maxHeart - side.heart);
      side.heart += heal;
      emit(game, { type: 'heal', who, amount: heal });
      say(game, `${label} Rain Mend — heal ${heal}.`);
      break;
    }
    case 'second-wind':
      say(game, `${label} Second Wind — draw 2.`);
      drawCard(game, who); drawCard(game, who);
      break;
    case 'bark-ward': {
      const ward = def.power + bonus;
      side.ward += ward;
      emit(game, { type: 'ward', who, amount: ward });
      say(game, `${label} Bark Ward — +${ward} ward.`);
      break;
    }
    case 'sap-surge': {
      const up = Math.ceil((def.power + bonus) / 2) + 1;
      for (const s of side.board) s.power += up;
      emit(game, { type: 'surge', who, amount: up });
      say(game, `${label} Sap Surge — spirits +${up} power.`);
      break;
    }
    case 'wish': {
      const heal = Math.min(def.power + bonus, side.maxHeart - side.heart);
      side.heart += heal;
      emit(game, { type: 'heal', who, amount: heal });
      say(game, `${label} Small Wish — heal ${heal}, draw 1.`);
      drawCard(game, who);
      break;
    }
    default: break;
  }
}

// The shared candle. Feeding it past the top is sometimes right:
// a FLARE melts the foe's bigger board and refills both hands.
export function feedFlame(game, amount) {
  game.flame += amount;
  emit(game, { type: 'flame', value: game.flame });
  if (game.flame >= TUNING.flameMax && !game.winner) {
    game.flame = TUNING.flameReset;
    emit(game, { type: 'flare' });
    say(game, 'FLARE! The candle bursts — every spirit melts 2, both draw 2.');
    for (const who of ['player', 'keeper']) {
      meltBoard(game, who, TUNING.flareMelt);
      drawCard(game, who); drawCard(game, who);
    }
  }
}

function meltBoard(game, who, amount) {
  const side = game[who];
  for (const s of side.board) s.power -= amount;
  const dead = side.board.filter((s) => s.power <= 0);
  side.board = side.board.filter((s) => s.power > 0);
  for (const s of dead) emit(game, { type: 'melted', who, uid: s.uid, name: s.def.name });
  return dead.length;
}

// End of a side's turn: its spirits strike the foe, then melt by 1.
export function strikePhase(game, who) {
  const side = game[who];
  const foe = foeOf(who);
  const total = boardPower(side);
  if (total > 0 && !game.winner) {
    emit(game, { type: 'strike', who, total });
    const through = hurt(game, foe, total, 'strike');
    say(game, `${who === 'player' ? 'Your' : "Keeper's"} spirits strike for ${total}${through < total ? ` (${total - through} warded)` : ''}, then melt.`);
  }
  meltBoard(game, who, TUNING.meltPerStrike);
}

function startTurn(game, who) {
  const side = game[who];
  side.maxEnergy = Math.min(TUNING.energyMax,
    TUNING.energyStart + Math.floor((game.turn - 1) / 2) + (who === 'keeper' ? game.diff.keeperEnergyBonus : 0));
  side.energy = side.maxEnergy;
  side.lastSuit = null;
  drawCard(game, who);
  if (who === 'keeper' && game.diff.keeperDraws > 1) drawCard(game, who);
}

export function endPlayerTurn(game) {
  if (game.phase !== 'player' || game.winner) return;
  strikePhase(game, 'player');
  if (game.winner) return;
  game.phase = 'keeper';
  startTurn(game, 'keeper');
  say(game, 'The Keeper considers the flame…');
}

// The Keeper plays its whole turn (the UI animates the events).
export function runKeeperTurn(game) {
  if (game.phase !== 'keeper' || game.winner) return;
  let guard = 0;
  while (!game.winner && guard++ < 12) {
    const idx = keeperChoosePlay(game);
    if (idx < 0) break;
    const res = playCard(game, 'keeper', idx);
    if (!res.ok) break;
  }
  if (!game.winner) strikePhase(game, 'keeper');
  if (game.winner) return;
  game.turn += 1;
  game.phase = 'player';
  startTurn(game, 'player');
  say(game, `Turn ${game.turn}. Your move — flame at ${game.flame}/${TUNING.flameMax}.`);
}

// What the Keeper will strike for if nothing changes: readable intent.
export function keeperIntent(game) {
  return boardPower(game.keeper);
}
