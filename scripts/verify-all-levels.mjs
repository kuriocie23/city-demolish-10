import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const SHOTS_DIR = path.join(ROOT, 'shots');
const VIDEOS_DIR = path.join(ROOT, 'videos');
fs.mkdirSync(SHOTS_DIR, { recursive: true });
fs.mkdirSync(VIDEOS_DIR, { recursive: true });

const targetUrl = process.env.TEST_URL || null;
let server = null;
let baseUrl = targetUrl;

if (!baseUrl) {
  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
  };
  server = http.createServer((req, res) => {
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
  baseUrl = `http://127.0.0.1:${port}`;
}

const browser = await chromium.launch({ headless: true });
const errors = [];
const http404s = [];

// 1. Multi-viewport layout checks
const viewports = [
  { name: 'mobile_390x844', width: 390, height: 844, hasTouch: true },
  { name: 'mobile_360x800', width: 360, height: 800, hasTouch: true },
  { name: 'mobile_412x915', width: 412, height: 915, hasTouch: true },
  { name: 'mobile_landscape_844x390', width: 844, height: 390, hasTouch: true },
  { name: 'desktop_1920x1080', width: 1920, height: 1080, hasTouch: false },
];

const layoutReport = [];
for (const vp of viewports) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.hasTouch });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`[${vp.name}] PAGEERR: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`[${vp.name}] CONSOLE: ${m.text()}`); });
  p.on('response', (r) => { if (r.status() >= 400) http404s.push(`[${vp.name}] ${r.status()} ${r.url()}`); });

  await p.goto(baseUrl, { waitUntil: 'networkidle' });
  await p.waitForTimeout(300);
  await p.evaluate(() => window.__DEMOLISH_API__.startLevel(0));
  await p.waitForTimeout(350);
  const box = await p.locator('#gameCanvas').boundingBox();
  const heightCoverage = box ? Math.round((box.height / vp.height) * 100) : 0;
  if (vp.name === 'mobile_390x844' || vp.name === 'desktop_1920x1080') {
    await p.screenshot({ path: path.join(SHOTS_DIR, `vp_${vp.name}.png`) });
  }
  layoutReport.push({ name: vp.name, width: vp.width, height: vp.height, canvasBox: box, heightCoveragePct: heightCoverage });
  await ctx.close();
}

// 2. Full 10-level playthrough on 390x844 mobile with video recording
const playCtx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  recordVideo: { dir: VIDEOS_DIR, size: { width: 390, height: 844 } },
});
const page = await playCtx.newPage();
page.on('pageerror', (e) => errors.push(`[play] PAGEERR: ${e.message}`));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`[play] CONSOLE: ${msg.text()}`); });
page.on('response', (r) => { if (r.status() >= 400) http404s.push(`[play] ${r.status()} ${r.url()}`); });

await page.goto(baseUrl, { waitUntil: 'networkidle' });
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(SHOTS_DIR, '00_menu.png') });

const plans = [
  { idx: 0, type: 'tnt', slots: ['s1', 's4'] },
  { idx: 1, type: 'tnt', slots: ['s1', 's3'] },
  { idx: 2, type: 'tnt', slots: ['s1', 's4'] },
  { idx: 3, type: 'tnt', slots: ['s1', 's2', 's3'] },
  { idx: 4, type: 'missile', targets: [{ x: 275, y: 900 }, { x: 625, y: 900 }, { x: 450, y: 575 }] },
  { idx: 5, type: 'pendulum_tnt', slots: ['s2'], waitBeforeReleaseMs: 650 },
  { idx: 6, type: 'tnt', slots: ['s1', 's2'] },
  { idx: 7, type: 'missile', targets: [{ x: 305, y: 952 }, { x: 595, y: 952 }, { x: 450, y: 815 }] },
  { idx: 8, type: 'tnt', slots: ['s1', 's3', 's4'] },
  { idx: 9, type: 'combo', slots: ['s1', 's3'], targets: [{ x: 480, y: 905 }, { x: 755, y: 905 }] },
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
      await page.waitForTimeout(140);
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
      await page.waitForTimeout(100);
    }
    await page.click('#btnDetonate');
    await page.waitForTimeout(400);
    for (const t of plan.targets) {
      await page.evaluate(({ x, y }) => window.__DEMOLISH_API__.fireMissile(x, y), t);
      await page.waitForTimeout(450);
    }
  }

  for (let w = 0; w < 30; w++) {
    const done = await page.evaluate(() => window.__DEMOLISH_API__.isFinished());
    if (done) break;
    await page.waitForTimeout(250);
  }

  const finalPct = await page.evaluate(() => window.__DEMOLISH_API__.getPct());
  const starsText = await page.textContent('#resultStars');
  await page.screenshot({ path: path.join(SHOTS_DIR, `lv${numStr}_after.png`) });

  results.push({ level: plan.idx + 1, initialPct, finalPct, stars: starsText?.trim() });
}

const videoPath = await page.video()?.path();
await playCtx.close();
await browser.close();
if (server) server.close();

console.log(JSON.stringify({ baseUrl, layoutReport, results, videoPath, errors, http404s }, null, 2));
if (errors.length > 0 || http404s.length > 0) process.exit(1);
