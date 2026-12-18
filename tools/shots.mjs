// Real-browser screenshots + interaction test (playwright-core from the
// shared makefun workspace, headless shell in /tmp/pw-browsers).
// Run: node tools/shots.mjs
import { chromium } from '/home/hatch/workspace/makefun/space/node_modules/playwright-core/index.mjs';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let exe = '';
for (const base of ['/home/hatch/.cache/ms-playwright', '/tmp/pw-browsers']) {
  let dirs = [];
  try { dirs = readdirSync(base); } catch { continue; }
  for (const d of dirs) {
    for (const rel of ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell', 'chrome-linux/chrome']) {
      const p = join(base, d, rel);
      try { readFileSync(p); exe = p; } catch { /* keep looking */ }
    }
  }
}
if (!exe) { console.error('no headless shell found'); process.exit(1); }

const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
let external = 0;
const errors = [];
page.on('request', (r) => {
  const u = r.url();
  if (!u.startsWith('http://localhost:8080') && !u.startsWith('data:')) external++;
});
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
for (const s of shots) {
  await page.goto(`http://localhost:8080/${s.query}`, { waitUntil: 'load' });
  await page.waitForTimeout(650);
  const path = join(root, 'screenshots', s.name);
  await page.screenshot({ path, type: 'jpeg', quality: 84 });
  console.log('shot', s.name, statSync(path).size, 'bytes');
}

// Interaction: title -> start -> play a card by click -> end turn ->
// keeper replies -> help overlay -> back. Then autotest hook.
await page.goto('http://localhost:8080/?seed=9', { waitUntil: 'load' });
await page.waitForTimeout(400);
await page.mouse.click(640, 624); // LIGHT THE CANDLE
await page.waitForTimeout(300);
const started = await page.evaluate(() => window.__emberfall.view.screen);
const handBefore = await page.evaluate(() => window.__emberfall.view.game.player.hand.length);
// click each hand card until one plays (some may be unaffordable)
let played = false;
for (let i = 0; i < 5 && !played; i++) {
  const rect = await page.evaluate((idx) => {
    const n = window.__emberfall.view.game.player.hand.length;
    const gap = Math.min(150, (760 - 138) / Math.max(1, n - 1));
    const total = 138 + gap * (n - 1);
    return { x: 640 - total / 2 + idx * gap + 69, y: 600 };
  }, i);
  await page.mouse.click(rect.x, rect.y);
  await page.waitForTimeout(200);
  played = await page.evaluate((hb) => window.__emberfall.view.game.player.hand.length < hb, handBefore);
}
await page.keyboard.press('Enter'); // end turn
await page.waitForTimeout(1600); // keeper timer + turn
const after = await page.evaluate(() => ({
  screen: window.__emberfall.view.screen,
  phase: window.__emberfall.view.game.phase,
  turn: window.__emberfall.view.game.turn,
}));
await page.keyboard.press('h');
await page.waitForTimeout(250);
const helpScreen = await page.evaluate(() => window.__emberfall.view.screen);
await page.keyboard.press('h');
await page.waitForTimeout(200);

await page.goto('http://localhost:8080/?autotest=1', { waitUntil: 'load' });
await page.waitForTimeout(500);
const autotest = await page.evaluate(() =>
  document.getElementById('autotest-result')?.textContent || 'missing');

console.log('TEST started=', started, 'played=', played,
  'afterKeeper=', JSON.stringify(after), 'help=', helpScreen);
console.log('TEST autotest=', autotest);
console.log('TEST externalRequests=', external, 'pageErrors=', errors.length, errors.join(' | '));
await browser.close();
const ok = started === 'table' && played && after.phase === 'player' && after.turn === 2 &&
  helpScreen === 'help' && external === 0 && errors.length === 0;
console.log(ok ? 'BROWSER TEST PASS' : 'BROWSER TEST FAIL');
process.exit(ok ? 0 : 1);
