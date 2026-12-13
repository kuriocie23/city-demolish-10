import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const SHOTS_DIR = path.join(ROOT, 'shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 540, height: 740 } });

const errors = [];
page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`CONSOLE_ERR: ${msg.text()}`);
});

await page.goto(baseUrl, { waitUntil: 'networkidle' });
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(SHOTS_DIR, '00_menu.png') });

// Intended solution plan per level (index 0..9)
const plans = [
  { idx: 0, type: 'tnt', slots: ['s1', 's4'] }, // Lv1: East stilt + beach hut
  { idx: 1, type: 'tnt', slots: ['s1', 's3'] }, // Lv2: Crane cable + central pillar
  { idx: 2, type: 'tnt', slots: ['s1', 's4'] }, // Lv3: Silo 1 right leg + Silo 3 left leg
  { idx: 3, type: 'tnt', slots: ['s1', 's2', 's3'] }, // Lv4: 3 viaduct piers
  { idx: 4, type: 'missile', targets: [{ x: 275, y: 900 }, { x: 625, y: 900 }, { x: 450, y: 575 }] }, // Lv5: Twin towers base + skybridge
  { idx: 5, type: 'pendulum_tnt', slots: ['s2'], waitBeforeReleaseMs: 650 }, // Lv6: Center leg + wrecking ball
  { idx: 6, type: 'tnt', slots: ['s1', 's2'] }, // Lv7: Ferris wheel axle + coaster left
  { idx: 7, type: 'missile', targets: [{ x: 305, y: 952 }, { x: 595, y: 952 }, { x: 450, y: 815 }] }, // Lv8: Temple powder urns
  { idx: 8, type: 'tnt', slots: ['s1', 's3', 's4'] }, // Lv9: Dam base + powerhouse legs
  { idx: 9, type: 'combo', slots: ['s1', 's3'], targets: [{ x: 480, y: 905 }, { x: 755, y: 905 }] }, // Lv10: Gantry + LOX + Rocket + H2
];

const results = [];

for (const plan of plans) {
  await page.evaluate((idx) => window.__DEMOLISH_API__.startLevel(idx), plan.idx);
  await page.waitForTimeout(450);

  const initialPct = await page.evaluate(() => window.__DEMOLISH_API__.getPct());
  const numStr = String(plan.idx + 1).padStart(2, '0');
  await page.screenshot({ path: path.join(SHOTS_DIR, `lv${numStr}_before.png`) });

  if (plan.type === 'tnt') {
    for (const s of plan.slots) {
      await page.evaluate((id) => window.__DEMOLISH_API__.placeSlot(id), s);
      await page.waitForTimeout(100);
    }
    await page.click('#btnDetonate');
  } else if (plan.type === 'missile') {
    for (const t of plan.targets) {
      await page.evaluate(({ x, y }) => window.__DEMOLISH_API__.fireMissile(x, y), t);
      await page.waitForTimeout(420);
    }
  } else if (plan.type === 'pendulum_tnt') {
    for (const s of plan.slots) {
      await page.evaluate((id) => window.__DEMOLISH_API__.placeSlot(id), s);
    }
    await page.click('#btnDetonate');
    await page.waitForTimeout(plan.waitBeforeReleaseMs || 500);
    await page.click('#btnPendulum');
  } else if (plan.type === 'combo') {
    for (const s of plan.slots) {
      await page.evaluate((id) => window.__DEMOLISH_API__.placeSlot(id), s);
      await page.waitForTimeout(80);
    }
    await page.click('#btnDetonate');
    await page.waitForTimeout(400);
    for (const t of plan.targets) {
      await page.evaluate(({ x, y }) => window.__DEMOLISH_API__.fireMissile(x, y), t);
      await page.waitForTimeout(450);
    }
  }

  // Wait for finish
  for (let w = 0; w < 30; w++) {
    const done = await page.evaluate(() => window.__DEMOLISH_API__.isFinished());
    if (done) break;
    await page.waitForTimeout(250);
  }

  const finalPct = await page.evaluate(() => window.__DEMOLISH_API__.getPct());
  const starsText = await page.textContent('#resultStars');
  await page.screenshot({ path: path.join(SHOTS_DIR, `lv${numStr}_after.png`) });

  results.push({
    level: plan.idx + 1,
    initialPct,
    finalPct,
    stars: starsText?.trim(),
  });
}

console.log(JSON.stringify({ results, errors }, null, 2));
await browser.close();
server.close();
if (errors.length > 0) process.exit(1);
