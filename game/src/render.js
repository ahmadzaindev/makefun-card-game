// All drawing: a candlelit table, big legible cards, suits told by
// colour and shape. Pure canvas shapes — zero image files.
import { W, H, SUITS, TUNING, DIFFICULTIES } from './config.js';

export const HAND_W = 138, HAND_H = 194;
export const BOARD_W = 112, BOARD_H = 150;

export function handCardRect(i, n) {
  const gap = Math.min(150, (760 - HAND_W) / Math.max(1, n - 1));
  const total = HAND_W + gap * (n - 1);
  return { x: 640 - total / 2 + i * gap, y: 506, w: HAND_W, h: HAND_H };
}
export function boardCardRect(who, i, n) {
  const gap = 128;
  const total = BOARD_W + gap * Math.max(0, n - 1);
  return { x: 640 - total / 2 + i * gap, y: who === 'keeper' ? 116 : 330, w: BOARD_W, h: BOARD_H };
}
export function keeperHandRect(i, n) {
  const gap = Math.min(64, 560 / Math.max(1, n));
  const total = 58 + gap * (n - 1);
  return { x: 640 - total / 2 + i * gap, y: 12, w: 58, h: 84 };
}
export const END_TURN_RECT = { x: 1064, y: 596, w: 196, h: 64 };
export const HELP_RECT = { x: 1064, y: 516, w: 92, h: 44 };
export const MUTE_RECT = { x: 1168, y: 516, w: 92, h: 44 };
export function difficultyRect(i) { return { x: 290 + i * 240, y: 470, w: 220, h: 92 }; }
export const START_RECT = { x: 490, y: 590, w: 300, h: 68 };
export const AGAIN_RECT = { x: 490, y: 520, w: 300, h: 68 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSuitShape(ctx, shape, cx, cy, s, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  if (shape === 'flame') {
    ctx.moveTo(cx, cy - s);
    ctx.bezierCurveTo(cx + s * 0.9, cy - s * 0.1, cx + s * 0.55, cy + s * 0.8, cx, cy + s);
    ctx.bezierCurveTo(cx - s * 0.55, cy + s * 0.8, cx - s * 0.9, cy - s * 0.1, cx, cy - s);
  } else if (shape === 'drop') {
    ctx.moveTo(cx, cy - s);
    ctx.bezierCurveTo(cx + s * 0.75, cy + s * 0.15, cx + s * 0.6, cy + s, cx, cy + s);
    ctx.bezierCurveTo(cx - s * 0.6, cy + s, cx - s * 0.75, cy + s * 0.15, cx, cy - s);
  } else if (shape === 'thorn') {
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx + s * 0.42, cy + s * 0.25);
    ctx.lineTo(cx + s, cy + s * 0.05);
    ctx.lineTo(cx + s * 0.4, cy + s * 0.55);
    ctx.lineTo(cx + s * 0.55, cy + s);
    ctx.lineTo(cx, cy + s * 0.7);
    ctx.lineTo(cx - s * 0.55, cy + s);
    ctx.lineTo(cx - s * 0.4, cy + s * 0.55);
    ctx.lineTo(cx - s, cy + s * 0.05);
    ctx.lineTo(cx - s * 0.42, cy + s * 0.25);
    ctx.closePath();
  } else { // star
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? s : s * 0.45;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

function wrapText(ctx, text, cx, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, cx, y + i * lineH));
  return Math.min(lines.length, maxLines);
}

// One card face. `power` overrides the printed power (melted spirits).
export function drawCard(ctx, rect, def, opts = {}) {
  const { x, y, w, h } = rect;
  const suit = SUITS[def.suit];
  const scale = w / HAND_W;
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14 * scale;
  ctx.shadowOffsetY = 6 * scale;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#fff8ea');
  grad.addColorStop(1, '#f3dfba');
  rr(ctx, x, y, w, h, 14 * scale);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.glow ? 5 : 3;
  ctx.strokeStyle = opts.glow ? '#7CFC9A' : suit.deep;
  ctx.stroke();
  // suit band
  rr(ctx, x + 5 * scale, y + 5 * scale, w - 10 * scale, 34 * scale, 9 * scale);
  ctx.fillStyle = suit.color;
  ctx.fill();
  ctx.fillStyle = '#1c1206';
  const nameSize = def.name.length > 12 ? 13.5 : 16;
  ctx.font = `800 ${Math.max(10, nameSize * scale)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(def.name.toUpperCase(), x + w / 2 + 17 * scale, y + 23 * scale, w - 62 * scale);
  // art window: big suit shape over a deep field, with a creature hint
  const ax = x + 9 * scale, ay = y + 45 * scale, aw = w - 18 * scale, ah = h * 0.42;
  const ag = ctx.createRadialGradient(x + w / 2, ay + ah / 2, 6, x + w / 2, ay + ah / 2, aw * 0.75);
  ag.addColorStop(0, suit.glow);
  ag.addColorStop(1, suit.deep);
  rr(ctx, ax, ay, aw, ah, 9 * scale);
  ctx.fillStyle = ag;
  ctx.fill();
  drawSuitShape(ctx, suit.shape, x + w / 2, ay + ah / 2, ah * 0.34, 'rgba(255,255,255,0.92)');
  drawSuitShape(ctx, suit.shape, x + w / 2, ay + ah / 2 + 3 * scale, ah * 0.2, suit.deep);
  // eyes make it a creature, not an icon
  ctx.fillStyle = '#fff8ea';
  for (const dx of [-0.11, 0.11]) {
    ctx.beginPath();
    ctx.arc(x + w / 2 + dx * w, ay + ah / 2 - ah * 0.05, Math.max(2, 4.5 * scale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1c1206';
  for (const dx of [-0.11, 0.11]) {
    ctx.beginPath();
    ctx.arc(x + w / 2 + dx * w, ay + ah / 2 - ah * 0.05, Math.max(1, 2.2 * scale), 0, Math.PI * 2);
    ctx.fill();
  }
  // rules text
  ctx.fillStyle = '#3a2a12';
  ctx.font = `${Math.max(10, 14.5 * scale)}px Georgia, serif`;
  wrapText(ctx, def.text, x + w / 2 - 13 * scale, ay + ah + 20 * scale, w - 58 * scale, 17 * scale, 2);
  // kind tag
  ctx.font = `700 ${Math.max(9, 12 * scale)}px Georgia, serif`;
  ctx.fillStyle = suit.deep;
  ctx.fillText(def.kind === 'spirit' ? 'SPIRIT — strikes, then melts' : 'SPELL — fires once',
    x + w / 2, y + h - 16 * scale, w - 14 * scale);
  // cost gem (top-left, overlapping the band)
  ctx.beginPath();
  ctx.arc(x + 20 * scale, y + 20 * scale, 17 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#ff8c1a';
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#7a3c00'; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${24 * scale}px Georgia, serif`;
  ctx.fillText(String(def.cost), x + 20 * scale, y + 21 * scale);
  // power badge (bottom-right)
  const power = opts.power !== undefined ? opts.power : def.power;
  ctx.beginPath();
  ctx.arc(x + w - 22 * scale, y + h - 40 * scale, 19 * scale, 0, Math.PI * 2);
  ctx.fillStyle = def.kind === 'spirit' ? '#b91c1c' : '#6d28d9';
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#fff8ea'; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${26 * scale}px Georgia, serif`;
  ctx.fillText(String(power), x + w - 22 * scale, y + h - 39 * scale);
  if (opts.dim) {
    rr(ctx, x, y, w, h, 14 * scale);
    ctx.fillStyle = 'rgba(10,8,20,0.45)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, rect, suitKey = 'ember') {
  const { x, y, w, h } = rect;
  const suit = SUITS[suitKey];
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 9);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#3b1d5e');
  g.addColorStop(1, '#170b2e');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.5; ctx.strokeStyle = suit.color; ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 6);
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,210,63,0.65)'; ctx.stroke();
  drawSuitShape(ctx, 'flame', x + w / 2, y + h / 2, h * 0.24, '#ffd23f');
  drawSuitShape(ctx, 'flame', x + w / 2, y + h / 2 + 3, h * 0.13, '#ff7a2f');
  ctx.restore();
}

function drawRoom(ctx, time) {
  const g = ctx.createRadialGradient(640, 330, 120, 640, 360, 900);
  g.addColorStop(0, '#4a2c14');
  g.addColorStop(0.45, '#2a1830');
  g.addColorStop(1, '#0d0817');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // floating embers
  for (let i = 0; i < 46; i++) {
    const seed = i * 137.5;
    const ex = (seed * 7.3) % W;
    const ey = H - ((time * (14 + (i % 5) * 6) + seed * 3.1) % (H + 40));
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time * 2 + i));
    ctx.fillStyle = i % 4 === 0 ? '#ffd23f' : '#ff8c1a';
    ctx.beginPath();
    ctx.arc(ex + Math.sin(time + i) * 12, ey, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the table
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(640, 372, 470, 322, 0, 0, Math.PI * 2);
  const tg = ctx.createRadialGradient(640, 340, 60, 640, 372, 520);
  tg.addColorStop(0, '#7c4a21');
  tg.addColorStop(0.8, '#5a3312');
  tg.addColorStop(1, '#3d2008');
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = '#2a1503'; ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(640, 372, 428, 284, 0, 0, Math.PI * 2);
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,210,120,0.35)'; ctx.stroke();
  ctx.restore();
}

function drawCandle(ctx, cx, cy, flame, time, scale = 1) {
  const flick = Math.sin(time * 11) * 2 + Math.sin(time * 23) * 1.2;
  const fh = (26 + flame * 5.5) * scale;
  ctx.save();
  // halo
  const halo = ctx.createRadialGradient(cx, cy - 60 * scale, 4, cx, cy - 60 * scale, 130 * scale + flame * 7);
  halo.addColorStop(0, 'rgba(255,180,60,0.5)');
  halo.addColorStop(1, 'rgba(255,140,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy - 60 * scale, 130 * scale + flame * 7, 0, Math.PI * 2); ctx.fill();
  // wax body with drips
  rr(ctx, cx - 26 * scale, cy - 44 * scale, 52 * scale, 92 * scale, 10 * scale);
  const wg = ctx.createLinearGradient(cx - 26 * scale, cy, cx + 26 * scale, cy);
  wg.addColorStop(0, '#e8d5ae'); wg.addColorStop(0.5, '#fff3d6'); wg.addColorStop(1, '#d9bd8a');
  ctx.fillStyle = wg; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#8a6a35'; ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  for (const [dx, len] of [[-18, 26], [-4, 40], [12, 20], [20, 32]]) {
    rr(ctx, cx + dx * scale - 4 * scale, cy - 44 * scale, 8 * scale, len * scale, 4 * scale);
    ctx.fill();
  }
  // flame: outer, inner, core
  const fy = cy - 44 * scale;
  const layers = [
    [fh, fh * 0.52, 'rgba(255,122,47,0.85)'],
    [fh * 0.68, fh * 0.36, '#ffb347'],
    [fh * 0.4, fh * 0.2, '#fff3b0'],
  ];
  for (const [hh, ww, color] of layers) {
    ctx.beginPath();
    ctx.moveTo(cx + flick * (hh / fh), fy - hh);
    ctx.bezierCurveTo(cx + ww, fy - hh * 0.35, cx + ww * 0.6, fy, cx, fy + 4 * scale);
    ctx.bezierCurveTo(cx - ww * 0.6, fy, cx - ww, fy - hh * 0.35, cx + flick * (hh / fh), fy - hh);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawHeartPanel(ctx, x, y, label, side, accent, intentText) {
  ctx.save();
  rr(ctx, x, y, 212, 118, 16);
  ctx.fillStyle = 'rgba(16,10,28,0.82)';
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = accent; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText(label, x + 16, y + 24);
  // heart
  drawSuitShape(ctx, 'flame', x + 30, y + 66, 20, '#ef4444');
  ctx.fillStyle = '#fff';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(String(Math.max(0, side.heart)), x + 56, y + 68);
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#cbb8ff';
  ctx.fillText(`/ ${side.maxHeart} heart`, x + 118, y + 80);
  if (side.ward > 0) {
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 19px Georgia, serif';
    ctx.fillText(`🛡 ward ${side.ward}`, x + 118, y + 52);
  }
  if (intentText) {
    ctx.fillStyle = '#ffb347';
    ctx.font = '800 17px Georgia, serif';
    ctx.fillText(intentText, x + 16, y + 102);
  }
  ctx.restore();
}

function drawEnergy(ctx, x, y, side) {
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '800 18px Georgia, serif';
  ctx.fillText('EMBER', x, y);
  for (let i = 0; i < side.maxEnergy; i++) {
    const cx = x + 78 + i * 30;
    ctx.beginPath(); ctx.arc(cx, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < side.energy ? '#ff8c1a' : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#7a3c00'; ctx.stroke();
    if (i < side.energy) drawSuitShape(ctx, 'flame', cx, y, 7, '#fff3b0');
  }
  ctx.restore();
}

function button(ctx, rect, text, opts = {}) {
  ctx.save();
  const { x, y, w, h } = rect;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) { g.addColorStop(0, '#4b4358'); g.addColorStop(1, '#322b40'); }
  else if (opts.primary) { g.addColorStop(0, '#ff9a2f'); g.addColorStop(1, '#d95f06'); }
  else { g.addColorStop(0, '#5b3a8a'); g.addColorStop(1, '#3b2160'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.strokeStyle = opts.selected ? '#7CFC9A' : (opts.primary ? '#ffe1b0' : '#cbb8ff');
  ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#9a92ad' : '#fff8ea';
  ctx.font = `900 ${opts.fontSize || 24}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1, w - 14);
  ctx.restore();
}

export function drawTable(ctx, view) {
  const { game, time } = view;
  ctx.save();
  if (view.shake > 0) ctx.translate((Math.random() - 0.5) * view.shake, (Math.random() - 0.5) * view.shake);
  drawRoom(ctx, time);

  // Keeper hand (backs) + board
  game.keeper.hand.forEach((c, i) => drawCardBack(ctx, keeperHandRect(i, game.keeper.hand.length)));
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '800 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`KEEPER'S HAND · ${game.keeper.hand.length} cards · deck ${game.keeper.deck.length}`, 640, 108);
  game.keeper.board.forEach((s, i) => {
    const r = boardCardRect('keeper', i, game.keeper.board.length);
    drawCard(ctx, r, s.def, { power: s.power });
  });
  if (game.keeper.board.length === 0) emptySlots(ctx, 'keeper');

  // centre strip: log line
  rr(ctx, 300, 274, 680, 44, 12);
  ctx.fillStyle = 'rgba(16,10,28,0.78)';
  ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,210,120,0.5)'; ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 19px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const last = game.log[game.log.length - 1] || '';
  ctx.fillText(last, 640, 297, 660);

  // Player board + hand
  game.player.board.forEach((s, i) => {
    const r = boardCardRect('player', i, game.player.board.length);
    drawCard(ctx, r, s.def, { power: s.power });
  });
  if (game.player.board.length === 0) emptySlots(ctx, 'player');
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '800 16px Georgia, serif';
  ctx.fillText(`YOUR SPIRITS strike for ${game.player.board.reduce((a, s) => a + s.power, 0)} at END TURN, then melt 1 · deck ${game.player.deck.length}`, 640, 494);
  game.player.hand.forEach((card, i) => {
    const r = handCardRect(i, game.player.hand.length);
    const playable = game.phase === 'player' && !game.winner &&
      card.def.cost <= game.player.energy &&
      (card.def.kind !== 'spirit' || game.player.board.length < TUNING.boardMax);
    const lift = view.hoverHand === i ? -26 : 0;
    drawCard(ctx, { ...r, y: r.y + lift }, card.def, { glow: playable && view.hoverHand === i, dim: !playable });
  });

  // side panels
  const intent = game.keeper.board.reduce((a, s) => a + s.power, 0);
  drawHeartPanel(ctx, 16, 16, '🔥 THE KEEPER', game.keeper, '#ff7a2f',
    intent > 0 ? `⚔ will strike for ${intent}` : 'no spirits yet');
  drawHeartPanel(ctx, 16, 452, '✦ YOU', game.player, '#ffd23f',
    `turn ${game.turn} · ${game.phase === 'player' ? 'your move' : game.phase === 'keeper' ? 'Keeper…' : 'duel over'}`);
  drawEnergy(ctx, 16, 600, game.player);
  ctx.fillStyle = '#cbb8ff';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click a card or press 1–8', 16, 636);
  ctx.fillText('Same suit twice = RESONANCE +2', 16, 660);
  ctx.fillText('H help · M mute · Enter end turn', 16, 684);

  // right: the shared candle + flame meter
  rr(ctx, 1052, 16, 212, 430, 16);
  ctx.fillStyle = 'rgba(16,10,28,0.82)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = game.flame >= 9 ? '#ef4444' : '#ffb347';
  ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '800 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHARED CANDLE', 1158, 44);
  drawCandle(ctx, 1158, 250, game.flame, time, 1.15);
  ctx.font = '900 46px Georgia, serif';
  ctx.fillStyle = game.flame >= 9 ? '#fca5a5' : '#ffd23f';
  ctx.fillText(`${game.flame} / ${TUNING.flameMax}`, 1158, 330);
  ctx.font = '700 16px Georgia, serif';
  ctx.fillStyle = '#ffe9c4';
  wrapText(ctx, game.flame >= 9 ? 'Careful — the next cards may FLARE!' :
    'Every card played feeds the flame. At 12 it FLARES: both boards melt 2, both draw 2.',
    1158, 362, 188, 20, 4);

  button(ctx, HELP_RECT, 'HELP', { fontSize: 19 });
  button(ctx, MUTE_RECT, view.muted ? 'SOUND OFF' : 'SOUND ON', { fontSize: 16 });
  button(ctx, END_TURN_RECT, game.phase === 'player' ? 'END TURN ⏎' : 'KEEPER…',
    { primary: game.phase === 'player', disabled: game.phase !== 'player' });

  // particles + floating numbers
  for (const p of view.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of view.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = `900 ${f.size || 40}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 5;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  if (view.flash > 0) {
    ctx.fillStyle = `rgba(255,190,80,${Math.min(0.55, view.flash)})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function emptySlots(ctx, who) {
  for (let i = 0; i < TUNING.boardMax; i++) {
    const r = boardCardRect(who, i, TUNING.boardMax);
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fill();
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255,233,196,0.4)';
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = 'rgba(255,233,196,0.75)';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(who === 'keeper' ? "Keeper's spirits appear here" : 'Play spirits here — they strike, then melt',
    640, who === 'keeper' ? 196 : 410);
}

export function drawTitle(ctx, view) {
  drawRoom(ctx, view.time);
  // fanned hero cards
  const fan = [
    { def: { name: 'Magma Knight', suit: 'ember', kind: 'spirit', cost: 4, power: 6, text: 'A wall of living lava.' }, x: 150, rot: -0.16 },
    { def: { name: 'Deep Leviathan', suit: 'tide', kind: 'spirit', cost: 5, power: 7, text: 'The tide, given teeth.' }, x: 992, rot: 0.16 },
    { def: { name: 'Dawn Phoenix', suit: 'star', kind: 'spirit', cost: 6, power: 9, text: 'Burns brightest, last.' }, x: 892, rot: 0.07 },
    { def: { name: 'Elder Treant', suit: 'thorn', kind: 'spirit', cost: 5, power: 8, text: 'It remembers every fire.' }, x: 250, rot: -0.07 },
  ];
  for (const f of fan) {
    ctx.save();
    ctx.translate(f.x + 69, 300);
    ctx.rotate(f.rot);
    drawCard(ctx, { x: -69, y: -97, w: HAND_W, h: HAND_H }, f.def, {});
    ctx.restore();
  }
  drawCandle(ctx, 640, 352, 5, view.time, 1.35);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 96px Georgia, serif';
  ctx.strokeStyle = '#2a1503'; ctx.lineWidth = 10;
  ctx.strokeText('EMBERFALL', 640, 92);
  const g = ctx.createLinearGradient(0, 40, 0, 140);
  g.addColorStop(0, '#fff3b0'); g.addColorStop(0.6, '#ffb347'); g.addColorStop(1, '#ff7a2f');
  ctx.fillStyle = g;
  ctx.fillText('EMBERFALL', 640, 92);
  ctx.font = 'italic 700 27px Georgia, serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('Your army is wax: every strike melts it. Burn the Keeper down', 640, 158);
  ctx.fillText('before your spirits gutter out — and mind the shared candle.', 640, 192);

  // how to play, one screen
  rr(ctx, 390, 408, 500, 52, 12);
  ctx.fillStyle = 'rgba(16,10,28,0.85)';
  ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,210,120,0.6)'; ctx.stroke();
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('Play cards with ember · spirits strike at END TURN, then melt 1', 640, 426);
  ctx.fillText('Same suit twice = RESONANCE +2 · flame at 12 = FLARE melts both', 640, 448);

  Object.values(DIFFICULTIES).forEach((d, i) => {
    const r = difficultyRect(i);
    button(ctx, r, '', { selected: view.difficulty === Object.keys(DIFFICULTIES)[i] });
    ctx.fillStyle = '#fff8ea';
    ctx.font = '900 25px Georgia, serif';
    ctx.fillText(d.label, r.x + r.w / 2, r.y + 28);
    ctx.font = '700 15px Georgia, serif';
    ctx.fillStyle = '#e9dcff';
    wrapText(ctx, d.blurb, r.x + r.w / 2, r.y + 56, r.w - 22, 18, 2);
  });
  button(ctx, START_RECT, 'LIGHT THE CANDLE ▶', { primary: true, fontSize: 27 });
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = '#cbb8ff';
  ctx.fillText('Mouse or keys 1–8 · Enter ends turn · H help · M mute · works offline', 640, 692);
}

export function drawEnd(ctx, view) {
  drawTable(ctx, view);
  const won = view.game.winner === 'player';
  ctx.fillStyle = 'rgba(8,4,18,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (won) drawCandle(ctx, 640, 352, 7, view.time, 0.95);
  ctx.font = '900 88px Georgia, serif';
  ctx.strokeStyle = '#2a1503'; ctx.lineWidth = 10;
  const title = won ? 'YOU WIN!' : 'YOU LOSE';
  ctx.strokeText(title, 640, 150);
  ctx.fillStyle = won ? '#ffd23f' : '#fca5a5';
  ctx.fillText(title, 640, 150);
  ctx.font = 'italic 700 26px Georgia, serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(won ? 'The Keeper gutters out. Your flame still stands.'
    : 'Your candle dies in the dark. The Keeper keeps the light.', 640, 212);
  const g = view.game;
  rr(ctx, 440, 380, 400, 108, 16);
  ctx.fillStyle = 'rgba(16,10,28,0.9)';
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = won ? '#ffd23f' : '#ef4444'; ctx.stroke();
  ctx.font = '800 22px Georgia, serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(`Turns: ${g.turn}   ·   Your heart: ${Math.max(0, g.player.heart)}   ·   Keeper: ${Math.max(0, g.keeper.heart)}`, 640, 414);
  ctx.fillText(`Difficulty: ${DIFFICULTIES[g.difficulty].label}   ·   Final flame: ${g.flame}/${TUNING.flameMax}`, 640, 452);
  button(ctx, AGAIN_RECT, 'PLAY AGAIN ↻', { primary: true, fontSize: 27 });
}

export function drawHelp(ctx, view) {
  drawTable(ctx, view);
  ctx.fillStyle = 'rgba(8,4,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  rr(ctx, 290, 70, 700, 580, 20);
  ctx.fillStyle = '#1d1230';
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffb347'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 42px Georgia, serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('HOW TO PLAY', 640, 118);
  const lines = [
    ['Goal', 'Burn the Keeper\'s heart to 0 before yours dies.'],
    ['Ember', 'Each turn you get ember (grows to 7). Cards cost ember — the orange gem.'],
    ['Spirits', 'Stay on the table. At END TURN they strike for their red power,'],
    ['', 'then MELT by 1. A spirit at 0 is gone. Timing is everything.'],
    ['Spells', 'Fire once: burn, heal, ward, draw, or surge your spirits.'],
    ['Resonance', 'Play the same suit twice in a turn: the second gains +2.'],
    ['The candle', 'EVERY card either duelist plays feeds the shared flame.'],
    ['', 'At 12 it FLARES: all spirits melt 2 and both draw 2.'],
    ['', 'Behind? Push it over. Ahead? Starve it.'],
    ['Ward', 'Blocks strike and spell damage until it is spent.'],
    ['Fatigue', 'An empty deck burns you when you draw. Do not stall.'],
    ['Controls', 'Click a card or press 1–8 · Enter = END TURN · H help · M mute'],
  ];
  ctx.textAlign = 'left';
  lines.forEach(([head, body], i) => {
    const y = 172 + i * 38;
    ctx.font = '900 20px Georgia, serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText(head, 340, y);
    ctx.font = '700 20px Georgia, serif';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(body, 480, y, 480);
  });
  ctx.textAlign = 'center';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillStyle = '#cbb8ff';
  ctx.fillText('Click anywhere or press H to return to the duel', 640, 622);
}
