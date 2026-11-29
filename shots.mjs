// Ember Clash playtest + screenshots: opens the game in real Chrome,
// checks for console/page errors, plays a live round, and captures 3 shots.
// 1-start.jpg — title screen with both fighters and the controls (cover).
// 2-play.jpg  — mid-fight: Kira's jab connects, Bram reels, spark bursts.
// 3-end.jpg   — round won by K.O.: Bram down, Kira celebrates.
// Usage: node shots.mjs  (serve.ts must be running on :8080)

import { chromium } from '/home/hatch/.npm/_npx/f0a362733743bae2/node_modules/playwright/index.mjs';

const errors = [];
const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
  args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => errors.push('reqfail: ' + r.url()));

const state = () => page.evaluate(() => window.__clash.state());

// 1. Cover: the title screen.
await page.goto('http://localhost:8080/?shot=start', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'screenshots/1-start.jpg', type: 'jpeg', quality: 82 });
console.log('SHOT1', JSON.stringify(await state()));

// 2. Mid-fight hit, frozen at the impact.
await page.goto('http://localhost:8080/?shot=play', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/2-play.jpg', type: 'jpeg', quality: 82 });
console.log('SHOT2', JSON.stringify(await state()));

// 3. Round won by K.O.
await page.goto('http://localhost:8080/?shot=end', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.screenshot({ path: 'screenshots/3-end.jpg', type: 'jpeg', quality: 82 });
console.log('SHOT3', JSON.stringify(await state()));

// 4. Live play: start the match, walk P1 into range, jab until P2 bleeds.
await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.keyboard.press('KeyA'); // any key starts the match
await page.waitForTimeout(2200); // intro banner passes
console.log('LIVE after start', JSON.stringify(await state()));
await page.keyboard.down('KeyD'); // P1 walks right toward Bram
await page.waitForTimeout(1800); // ~420px: closes the 440px gap to jab range
await page.keyboard.up('KeyD');
for (let i = 0; i < 6; i++) {
  await page.keyboard.press('KeyF'); // jab
  await page.waitForTimeout(320);
}
const afterJabs = await state();
console.log('LIVE after jabs', JSON.stringify(afterJabs));
// P2 blocks now: hold Right Ctrl, P1 jabs again — damage should be chip only.
await page.keyboard.down('ControlRight');
await page.waitForTimeout(200);
await page.keyboard.press('KeyF');
await page.waitForTimeout(400);
await page.keyboard.up('ControlRight');
const afterBlock = await state();
console.log('LIVE after blocked jab', JSON.stringify(afterBlock));
// Jump check: P1 jumps, read mid-air (250ms in, still rising).
await page.keyboard.press('KeyW');
await page.waitForTimeout(250);
const midJump = await state();
console.log('LIVE mid-jump', JSON.stringify(midJump));
await page.waitForTimeout(600);
const afterJump = await state();
console.log('LIVE after jump', JSON.stringify(afterJump));

const okJabs = afterJabs.p2.health < 100;
const okBlock = afterBlock.p2.health >= afterJabs.p2.health - 2;
const okJump = midJump.p1.state === 'jump';
console.log('CHECKS jabsHurt=' + okJabs + ' blockChipsOnly=' + okBlock + ' jumpWorked=' + okJump);
console.log('ERRORS', errors.length ? errors.join('\n') : 'none');
await browser.close();
if (!okJabs || !okBlock) process.exitCode = 1;
