// Mouse and keyboard, translated into game intents for main.js.
import {
  handCardRect, END_TURN_RECT, HELP_RECT, MUTE_RECT,
  difficultyRect, START_RECT, AGAIN_RECT,
} from './render.js';
import { DIFFICULTIES } from './config.js';

function inside(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

export function attachInput(canvas, view, actions) {
  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (canvas.width / rect.width),
      y: (ev.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (ev) => {
    const { x, y } = toGame(ev);
    view.hoverHand = -1;
    if (view.screen === 'table' && view.game) {
      view.game.player.hand.forEach((card, i) => {
        if (inside(x, y, handCardRect(i, view.game.player.hand.length))) view.hoverHand = i;
      });
    }
    canvas.style.cursor = view.hoverHand >= 0 ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (ev) => {
    const { x, y } = toGame(ev);
    actions.unlockAudio();
    if (view.screen === 'help') { actions.closeHelp(); return; }
    if (view.screen === 'title') {
      Object.keys(DIFFICULTIES).forEach((key, i) => {
        if (inside(x, y, difficultyRect(i))) actions.pickDifficulty(key);
      });
      if (inside(x, y, START_RECT)) actions.startGame();
      return;
    }
    if (view.screen === 'end') {
      if (inside(x, y, AGAIN_RECT)) actions.startGame();
      return;
    }
    if (view.screen === 'table') {
      if (inside(x, y, HELP_RECT)) { actions.openHelp(); return; }
      if (inside(x, y, MUTE_RECT)) { actions.toggleMute(); return; }
      if (inside(x, y, END_TURN_RECT)) { actions.endTurn(); return; }
      // topmost hand card wins where cards overlap
      for (let i = view.game.player.hand.length - 1; i >= 0; i--) {
        if (inside(x, y, handCardRect(i, view.game.player.hand.length))) {
          actions.playHand(i);
          return;
        }
      }
    }
  });

  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    actions.unlockAudio();
    if (key === 'h') {
      if (view.screen === 'help') actions.closeHelp();
      else if (view.screen === 'table') actions.openHelp();
      return;
    }
    if (key === 'm') { actions.toggleMute(); return; }
    if (view.screen === 'title' && (key === 'enter' || key === ' ')) { actions.startGame(); return; }
    if (view.screen === 'end' && (key === 'enter' || key === ' ')) { actions.startGame(); return; }
    if (view.screen !== 'table') return;
    if (key === 'enter') { actions.endTurn(); return; }
    const n = Number(key);
    if (n >= 1 && n <= 8) actions.playHand(n - 1);
  });
}
