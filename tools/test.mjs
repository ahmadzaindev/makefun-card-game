// Headless rules test: whole duels through the real state machine.
// Run: node tools/test.mjs
import { newGame, playCard, playBlocker, endPlayerTurn, runKeeperTurn, drainEvents } from '../game/src/state.js';
import { autoPlay } from '../game/src/shots.js';

let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) failures++;
}

// Determinism: same seed, same opening hand.
const a = newGame(42, 'flame');
const b = newGame(42, 'flame');
check('seeded deal is deterministic',
  a.player.hand.map((c) => c.def.id).join() === b.player.hand.map((c) => c.def.id).join());

// Blockers: unaffordable and full table are refused with reasons.
const g = newGame(7, 'flame');
g.player.energy = 0;
check('unaffordable card blocked', playBlocker(g, 'player', 0) === 'not enough ember');
check('blocked play does not consume the card',
  playCard(g, 'player', 0).ok === false && g.player.hand.length === 5);

// Resonance: same suit twice in a turn grants +2.
const r = newGame(11, 'flame');
r.player.energy = 9;
const { cardDef } = await import('../game/src/cards.js');
r.player.hand = [
  { uid: 'a', def: cardDef('cinder-imp') },
  { uid: 'b', def: cardDef('flare-hound') },
];
playCard(r, 'player', 0);
const res2 = playCard(r, 'player', 0);
check('resonance triggers on same suit', res2.resonance === true);
check('resonance adds +2 power', r.player.board[1].power === cardDef('flare-hound').power + 2);

// Melt: spirits strike then lose 1 power; a 1-power spirit dies striking.
const m = newGame(3, 'flame');
m.player.board = [
  { uid: 'x', def: cardDef('cinder-imp'), power: 1, born: 1 },
  { uid: 'y', def: cardDef('magma-knight'), power: 6, born: 1 },
];
const keeperBefore = m.keeper.heart;
endPlayerTurn(m);
check('strike deals board total', m.keeper.heart === keeperBefore - 7);
check('melt kills the 1-power spirit', m.player.board.length === 1 && m.player.board[0].power === 5);

// FLARE: feeding the candle to 12 melts both boards and refills hands.
const f = newGame(5, 'flame');
f.flame = 11;
f.player.energy = 9;
f.player.board = [{ uid: 'p', def: cardDef('magma-knight'), power: 6, born: 1 }];
f.keeper.board = [{ uid: 'k', def: cardDef('thorn-golem'), power: 5, born: 1 }];
f.player.hand = [{ uid: 'h', def: cardDef('cinder-imp') }];
const handBefore = f.player.hand.length;
playCard(f, 'player', 0); // cost 1 -> flame 12 -> FLARE
check('flare resets the candle', f.flame === 4);
check('flare melts both boards by 2',
  f.player.board.find((s) => s.uid === 'p').power === 4 && f.keeper.board[0].power === 3);
check('flare draws 2', f.player.hand.length === handBefore - 1 + 2);

// Whole duels: greedy player wins some, loses some, never hangs.
const results = [];
for (let seed = 1; seed <= 40; seed++) results.push(autoPlay(seed, 'flame'));
const wins = results.filter((x) => x.winner === 'player').length;
const losses = results.filter((x) => x.winner === 'keeper').length;
check('every duel finishes', wins + losses === 40, `${wins}W/${losses}L`);
check('player can win', wins >= 5, `${wins}/40`);
check('keeper can win', losses >= 3, `${losses}/40`);
const avgTurns = results.reduce((s, x) => s + x.turns, 0) / results.length;
check('duels are a sane length', avgTurns >= 4 && avgTurns <= 30, `avg ${avgTurns.toFixed(1)} turns`);

const spark = [];
for (let seed = 1; seed <= 20; seed++) spark.push(autoPlay(seed, 'spark'));
const sparkWins = spark.filter((x) => x.winner === 'player').length;
check('spark is easier than flame', sparkWins >= wins / 2, `spark ${sparkWins}/20`);

console.log(failures === 0 ? '\nALL TESTS PASS' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
