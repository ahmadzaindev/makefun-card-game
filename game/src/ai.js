// The Keeper's brain: readable, counterable, and it knows the candle.
// It takes lethal when it sees it, wards when your board threatens it,
// chains resonance, and will push the flame into a FLARE when your
// board is bigger than its own.
import { TUNING } from './config.js';

function boardPower(side) { return side.board.reduce((a, s) => a + s.power, 0); }

function scorePlay(game, card) {
  const me = game.keeper;
  const foe = game.player;
  const def = card.def;
  const resonance = me.lastSuit === def.suit ? TUNING.resonance : 0;
  let score = 0;

  if (def.kind === 'spirit') {
    if (me.board.length >= TUNING.boardMax) return -Infinity;
    score = (def.power + resonance) * 2 - def.cost;
    // A spirit that survives the melt strikes again: fat spirits compound.
    if (def.power + resonance >= 5) score += 3;
  } else {
    switch (def.id) {
      case 'spark-bolt': case 'wildfire': case 'starfall': {
        const dmg = def.power + resonance;
        score = dmg * 1.6 - def.cost;
        if (dmg >= foe.heart + foe.ward) score += 100; // lethal now
        break;
      }
      case 'rain-mend': case 'wish': {
        const missing = me.maxHeart - me.heart;
        if (missing <= 1) score = -4;
        else score = Math.min(def.power + resonance, missing) * 1.5 - def.cost + (me.heart <= 6 ? 6 : 0);
        break;
      }
      case 'bark-ward': {
        const threat = boardPower(foe);
        score = threat >= 4 ? Math.min(def.power + resonance, threat) * 1.4 - def.cost : -2;
        if (threat >= me.heart + me.ward) score += 40; // ward or die
        break;
      }
      case 'second-wind':
        score = me.hand.length <= 3 ? 5 - def.cost : 1;
        break;
      case 'sap-surge':
        score = me.board.length >= 2 ? me.board.length * 3 - def.cost : -3;
        break;
      default: score = 0;
    }
  }

  // Candle sense: flaring melts both boards — good when behind,
  // wasteful when ahead, and never melt a board that is about to win.
  const wouldFlare = game.flame + def.cost >= TUNING.flameMax;
  if (wouldFlare) {
    const mine = boardPower(me);
    const theirs = boardPower(foe);
    if (theirs > mine + 2) score += 7;
    else if (mine > theirs + 2) score -= 8;
    else score += 1; // both draw: fine
  }
  // Resonance chains are free power; nudge toward keeping the suit.
  if (resonance) score += 1.5;
  return score;
}

export function keeperChoosePlay(game) {
  const me = game.keeper;
  let best = -1;
  let bestScore = 0.5; // pass rather than waste a card for nothing
  me.hand.forEach((card, i) => {
    if (card.def.cost > me.energy) return;
    const s = scorePlay(game, card);
    if (s > bestScore) { bestScore = s; best = i; }
  });
  return best;
}
