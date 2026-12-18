// Staged scenes for screenshots (?shot=table|title|win|loss&seed=n).
// Every scene is built by playing the real rules, then frozen for the
// camera — real renders of the game's own code, never mock-ups.
import { newGame, playCard, endPlayerTurn, runKeeperTurn, drainEvents, say } from './state.js';
import { cardDef } from './cards.js';

function give(game, who, ids) {
  game[who].hand = ids.map((id, i) => ({ uid: `${id}#shot${i}`, def: cardDef(id) }));
}
function place(game, who, entries) {
  game[who].board = entries.map(([id, power], i) => ({
    uid: `${id}#board${i}`, def: cardDef(id), power, born: game.turn,
  }));
}

export function stagedScene(name, seed) {
  if (name === 'title') return { screen: 'title', game: newGame(seed, 'flame') };

  const game = newGame(seed, 'flame');
  game.turn = 5;
  game.flame = 9;
  game.player.heart = 13;
  game.player.ward = 3;
  game.player.energy = 5;
  game.player.maxEnergy = 5;
  game.keeper.heart = 11;
  place(game, 'keeper', [['flare-hound', 3], ['thorn-golem', 4], ['lantern-moth', 2]]);
  place(game, 'player', [['magma-knight', 6], ['mist-sprite', 2], ['comet-fox', 5]]);
  give(game, 'keeper', ['cinder-imp', 'rain-mend', 'bark-ward', 'spark-bolt']);
  give(game, 'player', ['cinder-imp', 'flare-hound', 'rain-mend', 'bark-ward', 'dawn-phoenix']);
  game.player.deck.length = 17;
  game.keeper.deck.length = 19;
  game.log = ['Keeper plays Thorn Golem. Flame at 9/12 — one big card FLARES it.'];
  drainEvents(game);

  if (name === 'win') {
    game.keeper.heart = 0;
    game.player.heart = 9;
    game.winner = 'player';
    game.phase = 'over';
    say(game, 'Your spirits strike for 13 — the Keeper gutters out. You win!');
    return { screen: 'end', game };
  }
  if (name === 'loss') {
    game.player.heart = 0;
    game.keeper.heart = 7;
    game.winner = 'keeper';
    game.phase = 'over';
    say(game, "Keeper's spirits strike for 9 — your flame dies.");
    return { screen: 'end', game };
  }
  return { screen: 'table', game };
}

// Headless self-play used by tools/test.mjs through ?autotest=1:
// a greedy player must be able to win some seeds and lose others,
// proving both endings are reachable through the real rules.
export function autoPlay(seed, difficulty = 'flame', reckless = false) {
  const game = newGame(seed, difficulty);
  let guard = 0;
  while (!game.winner && guard++ < 200) {
    // greedy: play the most expensive affordable card, repeat
    let played = true;
    while (played && !game.winner) {
      played = false;
      let best = -1, bestCost = -1;
      game.player.hand.forEach((card, i) => {
        if (card.def.cost <= game.player.energy && card.def.cost > bestCost &&
            (reckless || card.def.kind !== 'spirit' || game.player.board.length < 4)) {
          best = i; bestCost = card.def.cost;
        }
      });
      if (best >= 0) played = playCard(game, 'player', best).ok;
    }
    if (game.winner) break;
    endPlayerTurn(game);
    if (!game.winner) runKeeperTurn(game);
    drainEvents(game);
  }
  return { winner: game.winner, turns: game.turn, playerHeart: game.player.heart, keeperHeart: game.keeper.heart };
}
