// EMBERFALL entry point: screens, the animation clock, and turning
// rule events into fire, floating numbers and sound.
import { W, H } from './config.js';
import {
  newGame, playCard, playBlocker, endPlayerTurn, runKeeperTurn,
  drainEvents,
} from './state.js';
import { drawTable, drawTitle, drawEnd, drawHelp } from './render.js';
import { attachInput } from './input.js';
import { stagedScene, autoPlay } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const view = {
  screen: 'title',
  difficulty: 'flame',
  game: null,
  hoverHand: -1,
  particles: [],
  floats: [],
  shake: 0,
  flash: 0,
  time: 0,
  muted: false,
  keeperTimer: 0,
};

function announce(text) { if (status) status.textContent = text; }

function burst(x, y, color, n = 22, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    view.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2 + Math.random() * 3.5, life: 0.7 + Math.random() * 0.5, color,
    });
  }
}
function floatText(text, x, y, color, size = 40) {
  view.floats.push({ text, x, y, color, size, life: 1.4 });
}

function presentEvents() {
  if (!view.game) return;
  for (const ev of drainEvents(view.game)) {
    const foeY = ev.who === 'keeper' ? 560 : 90;
    switch (ev.type) {
      case 'play':
        sfx.play();
        if (ev.resonance) { sfx.resonance(); floatText('RESONANCE +2', 640, ev.who === 'player' ? 430 : 250, '#7CFC9A', 34); }
        burst(640, ev.who === 'player' ? 405 : 190, '#ffb347', 14, 130);
        break;
      case 'strike':
        sfx.strike();
        view.shake = 9;
        floatText(`STRIKE ${ev.total}`, 640, ev.who === 'player' ? 150 : 500, '#ff7a2f', 46);
        burst(640, ev.who === 'player' ? 190 : 405, '#ff7a2f', 30, 240);
        break;
      case 'hurt':
        if (ev.amount > 0) { sfx.hurt(); floatText(`-${ev.amount} ♥`, ev.who === 'player' ? 120 : 120, foeY, '#fca5a5', 42); }
        if (ev.blocked > 0) floatText(`ward blocks ${ev.blocked}`, 300, foeY, '#7dd3fc', 26);
        break;
      case 'heal': sfx.heal(); floatText(`+${ev.amount} ♥`, 120, foeY, '#7CFC9A', 40); break;
      case 'ward': sfx.ward(); floatText(`+${ev.amount} ward`, 160, foeY, '#7dd3fc', 32); break;
      case 'surge': floatText(`spirits +${ev.amount}`, 640, foeY + 120, '#a7f3b8', 34); break;
      case 'flare':
        sfx.flare();
        view.flash = 0.55;
        view.shake = 13;
        floatText('FLARE!', 1158, 210, '#ffd23f', 58);
        burst(1158, 210, '#ffd23f', 60, 320);
        break;
      case 'melted': sfx.melt(); floatText(`${ev.name} melts away`, 640, ev.who === 'player' ? 470 : 280, '#cbb8ff', 24); break;
      case 'fatigue': floatText(`fatigue -${ev.amount}`, 160, foeY, '#fca5a5', 30); break;
      case 'over':
        if (ev.winner === 'player') { sfx.win(); burst(640, 300, '#ffd23f', 90, 380); }
        else sfx.lose();
        setTimeout(() => { if (view.game && view.game.winner) view.screen = 'end'; }, 900);
        break;
      default: break;
    }
  }
  const last = view.game.log[view.game.log.length - 1];
  if (last) announce(last);
}

const actions = {
  unlockAudio() { /* first gesture creates the AudioContext inside sfx */ },
  pickDifficulty(key) { view.difficulty = key; sfx.click(); },
  startGame() {
    const seed = params.has('seed') ? Number(params.get('seed')) : (Date.now() % 100000) + 1;
    view.game = newGame(seed, view.difficulty);
    view.screen = 'table';
    view.particles = [];
    view.floats = [];
    sfx.draw();
    announce('Duel started. Play cards, then end your turn.');
  },
  openHelp() { view.screen = 'help'; sfx.click(); },
  closeHelp() { view.screen = view.game ? 'table' : 'title'; sfx.click(); },
  toggleMute() {
    view.muted = !view.muted;
    setMuted(view.muted);
    if (!view.muted) sfx.click();
  },
  playHand(i) {
    if (!view.game || view.game.phase !== 'player' || view.game.winner) return;
    const blocker = playBlocker(view.game, 'player', i);
    if (blocker) {
      sfx.deny();
      floatText(blocker, 640, 470, '#fca5a5', 28);
      return;
    }
    playCard(view.game, 'player', i);
    presentEvents();
  },
  endTurn() {
    if (!view.game || view.game.phase !== 'player' || view.game.winner) return;
    endPlayerTurn(view.game);
    presentEvents();
    if (view.game.phase === 'keeper') view.keeperTimer = 0.85;
  },
};

attachInput(canvas, view, actions);

// Screenshot staging and the headless autotest hook.
if (params.has('shot')) {
  const scene = stagedScene(params.get('shot'), Number(params.get('seed') || 7));
  view.game = scene.game;
  view.screen = scene.screen;
  view.time = 3.25; // fixed flicker so shots are stable
}
if (params.has('autotest')) {
  const results = [];
  for (let seed = 1; seed <= 24; seed++) results.push(autoPlay(seed, 'flame'));
  const wins = results.filter((r) => r.winner === 'player').length;
  const losses = results.filter((r) => r.winner === 'keeper').length;
  const inferno = autoPlay(3, 'inferno');
  const el = document.createElement('pre');
  el.id = 'autotest-result';
  el.textContent = JSON.stringify({ wins, losses, unfinished: 24 - wins - losses, inferno });
  document.body.appendChild(el);
}
window.__emberfall = { view, actions, autoPlay };

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!params.has('shot')) view.time += dt;
  view.shake = Math.max(0, view.shake - dt * 26);
  view.flash = Math.max(0, view.flash - dt * 1.4);
  for (const p of view.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
  }
  view.particles = view.particles.filter((p) => p.life > 0);
  for (const f of view.floats) { f.y -= 42 * dt; f.life -= dt * 0.75; }
  view.floats = view.floats.filter((f) => f.life > 0);

  if (view.keeperTimer > 0 && view.game && view.game.phase === 'keeper') {
    view.keeperTimer -= dt;
    if (view.keeperTimer <= 0) {
      runKeeperTurn(view.game);
      presentEvents();
    }
  }

  if (view.screen === 'title') drawTitle(ctx, view);
  else if (view.screen === 'help') drawHelp(ctx, view);
  else if (view.screen === 'end') drawEnd(ctx, view);
  else drawTable(ctx, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
