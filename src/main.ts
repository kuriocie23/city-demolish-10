import { LEVELS } from './levels';
import { DemolitionWorld } from './physics';
import { ActiveMissile, CameraTransform, computeCamera, renderWorld } from './renderer';
import { LevelDef, LevelProgress, SlotDef } from './types';
import { sfx } from './audio';

const STORAGE_KEY = 'city_demolish_10_save_v2';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const hud = document.getElementById('hud')!;
const hudTitle = document.getElementById('hudTitle')!;
const pctFill = document.getElementById('pctFill')!;
const pctLabel = document.getElementById('pctLabel')!;
const hintPill = document.getElementById('hintPill')!;
const ammoBadge = document.getElementById('ammoBadge')!;
const btnDetonate = document.getElementById('btnDetonate') as HTMLButtonElement;
const btnPendulum = document.getElementById('btnPendulum') as HTMLButtonElement;
const btnMenu = document.getElementById('btnMenu') as HTMLButtonElement;
const btnMute = document.getElementById('btnMute') as HTMLButtonElement;
const btnReset = document.getElementById('btnReset') as HTMLButtonElement;

const menuOverlay = document.getElementById('menuOverlay')!;
const levelGrid = document.getElementById('levelGrid')!;

const resultOverlay = document.getElementById('resultOverlay')!;
const resultTitle = document.getElementById('resultTitle')!;
const resultStars = document.getElementById('resultStars')!;
const resultPct = document.getElementById('resultPct')!;
const resultMsg = document.getElementById('resultMsg')!;
const btnRetryResult = document.getElementById('btnRetryResult') as HTMLButtonElement;
const btnNextResult = document.getElementById('btnNextResult') as HTMLButtonElement;

let progress: Record<number, LevelProgress> = loadProgress();
let currentLevelIndex = 0;
let world: DemolitionWorld | null = null;
let placedSlots = new Set<string>();
let activeMissiles: ActiveMissile[] = [];
let missilesRemaining = 0;
let detonated = false;
let simTimer = 0;
let settleTimer = 0;
let levelFinished = false;
let aimPoint: { x: number; y: number } | null = null;
let animTime = 0;
let lastFrame = performance.now();
let parallaxX = 0;
let dpr = 1;
let currentCam: CameraTransform = computeCamera(900, 1150);

function resizeCanvas(): void {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(300, Math.floor(window.innerWidth * dpr));
  const h = Math.max(300, Math.floor(window.innerHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  currentCam = computeCamera(canvas.width, canvas.height, 900, 1150, parallaxX);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function loadProgress(): Record<number, LevelProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const init: Record<number, LevelProgress> = {};
  for (const lvl of LEVELS) {
    init[lvl.id] = { stars: 0, bestPct: 0, unlocked: true };
  }
  return init;
}

function saveProgress(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

function renderMenu(): void {
  levelGrid.innerHTML = '';
  for (let i = 0; i < LEVELS.length; i++) {
    const lvl = LEVELS[i];
    const p = progress[lvl.id] ?? { stars: 0, bestPct: 0, unlocked: true };
    const btn = document.createElement('button');
    btn.className = 'lvl-btn';
    btn.dataset.levelId = String(lvl.id);
    const starsStr = '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars);
    btn.innerHTML = `
      <div class="lvl-name">${lvl.name}</div>
      <div class="lvl-sub">${lvl.subtitle}</div>
      <div class="lvl-meta">
        <span>${starsStr}</span>
        <span>${p.bestPct}%</span>
      </div>
    `;
    btn.addEventListener('click', () => {
      sfx.playClick(580);
      startLevel(i);
    });
    levelGrid.appendChild(btn);
  }
}

function startLevel(index: number): void {
  currentLevelIndex = index;
  const lvl: LevelDef = LEVELS[index];
  world = new DemolitionWorld(lvl);
  placedSlots = new Set<string>();
  activeMissiles = [];
  missilesRemaining = lvl.missileCount;
  detonated = false;
  simTimer = 0;
  settleTimer = 0;
  levelFinished = false;
  aimPoint = null;

  menuOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  hud.classList.remove('hidden');

  hudTitle.textContent = `${lvl.name} • v2.0`;
  hintPill.textContent = lvl.hint;
  updateHud();
}

function updateHud(): void {
  if (!world) return;
  const lvl = world.level;
  const pct = world.getDestructionPercent();
  const minStar = lvl.starThresholds[0];
  pctFill.style.width = `${pct}%`;
  pctLabel.textContent = `${pct}% (Objectif : ${minStar}%)`;

  if (lvl.mode === 'missile') {
    ammoBadge.textContent = `🚀 Missiles : ${missilesRemaining} / ${lvl.missileCount}`;
    btnDetonate.classList.add('hidden');
    btnDetonate.classList.remove('pulse-ready');
  } else if (lvl.mode === 'combo') {
    ammoBadge.textContent = `🧨 ${placedSlots.size}/${lvl.tntCount}  🚀 ${missilesRemaining}`;
    btnDetonate.classList.remove('hidden');
    btnDetonate.disabled = detonated || placedSlots.size === 0;
    btnDetonate.classList.toggle('pulse-ready', !detonated && placedSlots.size === lvl.tntCount);
  } else {
    ammoBadge.textContent = `🧨 TNT : ${placedSlots.size} / ${lvl.tntCount}`;
    btnDetonate.classList.remove('hidden');
    btnDetonate.disabled = detonated || placedSlots.size === 0;
    btnDetonate.classList.toggle('pulse-ready', !detonated && placedSlots.size === lvl.tntCount);
  }

  if (lvl.hasPendulum) {
    btnPendulum.classList.remove('hidden');
    btnPendulum.disabled = world.pendulumReleased;
    btnPendulum.textContent = world.pendulumReleased ? '✓ BOULET LÂCHÉ' : `⚓ ${lvl.pendulum?.label ?? 'LÂCHER'}`;
  } else {
    btnPendulum.classList.add('hidden');
  }
}

function detonateTnt(): void {
  if (!world || detonated || placedSlots.size === 0) return;
  detonated = true;
  simTimer = 0;

  let delay = 0;
  for (const slot of world.level.slots) {
    if (placedSlots.has(slot.id)) {
      const s = slot;
      setTimeout(() => {
        if (!world) return;
        if (s.breaksConstraintId) {
          world.breakConstraint(s.breaksConstraintId);
        }
        world.triggerExplosion(s.x, s.y, s.power ?? 1.15);
      }, delay);
      delay += 130;
    }
  }
  updateHud();
}

function fireMissile(targetX: number, targetY: number): void {
  if (!world || missilesRemaining <= 0) return;
  missilesRemaining--;
  sfx.playMissile();
  activeMissiles.push({
    x: 60,
    y: 120,
    startX: 60,
    startY: 120,
    targetX,
    targetY,
    progress: 0,
  });
  updateHud();
}

function getWorldCoords(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const cx = ((clientX - rect.left) / rect.width) * canvas.width;
  const cy = ((clientY - rect.top) / rect.height) * canvas.height;
  return {
    x: (cx - currentCam.offsetX) / currentCam.scale,
    y: (cy - currentCam.offsetY) / currentCam.scale,
  };
}

canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  parallaxX = ((e.clientX - rect.left) / rect.width - 0.5) * -36;
  if (!world || levelFinished) return;
  const lvl = world.level;
  if (lvl.mode === 'missile' || (lvl.mode === 'combo' && detonated && missilesRemaining > 0)) {
    aimPoint = getWorldCoords(e.clientX, e.clientY);
  } else {
    aimPoint = null;
  }
});

function handleTap(clientX: number, clientY: number): void {
  if (!world || levelFinished) return;
  const lvl = world.level;
  const pt = getWorldCoords(clientX, clientY);

  if (lvl.mode === 'missile' && missilesRemaining > 0) {
    fireMissile(pt.x, pt.y);
    return;
  }
  if (lvl.mode === 'combo' && detonated && missilesRemaining > 0) {
    fireMissile(pt.x, pt.y);
    return;
  }

  if (!detonated && lvl.slots.length > 0) {
    let bestSlot: SlotDef | null = null;
    let bestDist = 66;
    for (const s of lvl.slots) {
      const d = Math.hypot(pt.x - s.x, pt.y - s.y);
      if (d < bestDist) {
        bestDist = d;
        bestSlot = s;
      }
    }
    if (bestSlot) {
      if (placedSlots.has(bestSlot.id)) {
        placedSlots.delete(bestSlot.id);
        sfx.playClick(380);
      } else if (placedSlots.size < lvl.tntCount) {
        placedSlots.add(bestSlot.id);
        sfx.playClick(640);
      }
      updateHud();
    }
  }
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  handleTap(e.clientX, e.clientY);
});

btnDetonate.addEventListener('click', () => detonateTnt());

btnPendulum.addEventListener('click', () => {
  if (!world) return;
  world.releasePendulum();
  updateHud();
});

btnReset.addEventListener('click', () => {
  sfx.playClick(420);
  startLevel(currentLevelIndex);
});

btnMenu.addEventListener('click', () => {
  sfx.playClick(420);
  hud.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
  renderMenu();
});

btnMute.addEventListener('click', () => {
  sfx.muted = !sfx.muted;
  btnMute.textContent = sfx.muted ? '🔇' : '🔊';
});

btnRetryResult.addEventListener('click', () => {
  sfx.playClick(480);
  startLevel(currentLevelIndex);
});

btnNextResult.addEventListener('click', () => {
  sfx.playClick(620);
  if (currentLevelIndex + 1 < LEVELS.length) {
    startLevel(currentLevelIndex + 1);
  } else {
    btnMenu.click();
  }
});

function finishLevel(): void {
  if (!world || levelFinished) return;
  levelFinished = true;
  const lvl = world.level;
  const pct = world.getDestructionPercent();
  const [s1, s2, s3] = lvl.starThresholds;
  let stars = 0;
  if (pct >= s3) stars = 3;
  else if (pct >= s2) stars = 2;
  else if (pct >= s1) stars = 1;

  const prev = progress[lvl.id] ?? { stars: 0, bestPct: 0, unlocked: true };
  progress[lvl.id] = {
    stars: Math.max(prev.stars, stars),
    bestPct: Math.max(prev.bestPct, pct),
    unlocked: true,
  };
  saveProgress();

  for (let i = 0; i < stars; i++) {
    setTimeout(() => sfx.playStar(i), i * 160);
  }

  resultTitle.textContent = stars > 0 ? 'Démolition Réussie !' : 'Structure Encore Debout';
  resultStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  resultPct.textContent = `${pct}%`;
  resultMsg.textContent = stars > 0 ? (stars === 3 ? 'Perfection absolue !' : 'Bien joué ! Essaie d’atteindre 3★.') : world.getStandingSummary();
  btnNextResult.style.display = currentLevelIndex + 1 < LEVELS.length && stars > 0 ? 'inline-block' : 'none';
  resultOverlay.classList.remove('hidden');
}

function getTutorialSlot(): SlotDef | null {
  if (!world || world.level.id !== 1 || detonated) return null;
  if (placedSlots.size >= world.level.tntCount) return null;
  const order = ['s1', 's4'];
  for (const id of order) {
    if (!placedSlots.has(id)) {
      return world.level.slots.find((s) => s.id === id) ?? null;
    }
  }
  return null;
}

function tick(now: number): void {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  animTime += dt;
  resizeCanvas();

  if (world && menuOverlay.classList.contains('hidden')) {
    world.step(dt);

    for (let i = activeMissiles.length - 1; i >= 0; i--) {
      const m = activeMissiles[i];
      m.progress += dt * 3.2;
      m.x = m.startX + (m.targetX - m.startX) * m.progress;
      m.y = m.startY + (m.targetY - m.startY) * m.progress;
      world.particles.push({
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        size: 6,
        color: '#cbd5e1',
        alpha: 0.7,
        life: 0.25,
        maxLife: 0.25,
        gravity: 0,
        kind: 'smoke',
      });
      if (m.progress >= 1) {
        world.triggerExplosion(m.targetX, m.targetY, 1.3);
        activeMissiles.splice(i, 1);
      }
    }

    const lvl = world.level;
    const allActionsSpent =
      (lvl.mode === 'tnt' && detonated) ||
      (lvl.mode === 'pendulum_tnt' && detonated && world.pendulumReleased) ||
      (lvl.mode === 'missile' && missilesRemaining === 0 && activeMissiles.length === 0) ||
      (lvl.mode === 'combo' && detonated && missilesRemaining === 0 && activeMissiles.length === 0);

    if (allActionsSpent && !levelFinished) {
      simTimer += dt;
      if (simTimer > 1.8) {
        settleTimer += dt;
        const pct = world.getDestructionPercent();
        if (pct >= lvl.starThresholds[2] && settleTimer > 0.9) {
          finishLevel();
        } else if (simTimer > 4.2) {
          finishLevel();
        }
      }
    }

    updateHud();
    const showSlots = !detonated && lvl.slots.length > 0;
    renderWorld(ctx, world, placedSlots, activeMissiles, aimPoint, animTime, showSlots, currentCam, getTutorialSlot());
  }

  requestAnimationFrame(tick);
}

(window as unknown as Record<string, unknown>).__DEMOLISH_API__ = {
  getLevels: () => LEVELS,
  startLevel: (idx: number) => startLevel(idx),
  getPct: () => (world ? world.getDestructionPercent() : 0),
  isFinished: () => levelFinished,
  getSlots: () => (world ? world.level.slots : []),
  placeSlot: (id: string) => {
    if (world && !detonated && placedSlots.size < world.level.tntCount) {
      placedSlots.add(id);
      updateHud();
    }
  },
  detonate: () => detonateTnt(),
  releasePendulum: () => {
    if (world) {
      world.releasePendulum();
      updateHud();
    }
  },
  fireMissile: (x: number, y: number) => fireMissile(x, y),
};

renderMenu();
requestAnimationFrame(tick);
