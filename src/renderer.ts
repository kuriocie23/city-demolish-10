import Matter from 'matter-js';
import { drawBiomeBackground, ViewportWorldBounds } from './biomes';
import { DemolitionWorld, SimBodyMeta } from './physics';
import { getMaterialPattern } from './textures';
import { SlotDef } from './types';

export interface ActiveMissile {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number; // 0..1
}

export interface CameraTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  bounds: ViewportWorldBounds;
}

export function computeCamera(canvasW: number, canvasH: number, worldW = 900, worldH = 1150, parallaxX = 0): CameraTransform {
  const scale = Math.min(canvasW / worldW, canvasH / worldH);
  const offsetX = (canvasW - worldW * scale) / 2;
  const offsetY = (canvasH - worldH * scale) / 2;
  const minX = -offsetX / scale - 40;
  const minY = -offsetY / scale - 40;
  const maxX = (canvasW - offsetX) / scale + 40;
  const maxY = (canvasH - offsetY) / scale + 40;
  return {
    scale,
    offsetX,
    offsetY,
    bounds: { minX, minY, maxX, maxY, parallaxX },
  };
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: DemolitionWorld,
  placedSlots: Set<string>,
  missiles: ActiveMissile[],
  aimPoint: { x: number; y: number } | null,
  time: number,
  showSlots: boolean,
  cam: CameraTransform,
  tutorialSlot: SlotDef | null
): void {
  const { worldWidth, worldHeight, groundY, clearanceY, biome } = world.level;

  ctx.save();
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  ctx.translate(cam.offsetX, cam.offsetY);
  ctx.scale(cam.scale, cam.scale);

  // Camera shake (trauma^2)
  if (world.trauma > 0.01) {
    const shake = world.trauma * world.trauma * 26;
    const ox = (Math.random() * 2 - 1) * shake;
    const oy = (Math.random() * 2 - 1) * shake;
    ctx.translate(ox, oy);
  }

  // 1. Full-bleed Parallax Biome Background (zero black bars!)
  drawBiomeBackground(ctx, biome, worldWidth, worldHeight, groundY, time, cam.bounds);

  // 2. Clearance line (City Demolish / Fake Island style)
  ctx.save();
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(cam.bounds.minX, clearanceY);
  ctx.lineTo(cam.bounds.maxX, clearanceY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(14, clearanceY - 30, 215, 24);
  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('▼ LIGNE DE DÉMOLITION', 22, clearanceY - 13);
  ctx.restore();

  // 3. Constraints (cables, axles, clamps)
  for (const c of world.constraints) {
    if (c.broken) continue;
    const pA = Matter.Constraint.pointAWorld(c.constraint);
    const pB = Matter.Constraint.pointBWorld(c.constraint);
    ctx.save();
    ctx.strokeStyle = c.renderType === 'cable' ? '#eab308' : '#f43f5e';
    ctx.lineWidth = c.renderType === 'cable' ? 5 : 7;
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
    ctx.restore();
  }

  // Pendulum chain & crane support
  if (world.level.hasPendulum && world.level.pendulum) {
    const p = world.level.pendulum;
    ctx.save();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(p.anchorX - 180, p.anchorY - 80);
    ctx.lineTo(p.anchorX, p.anchorY);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(p.anchorX, p.anchorY, 11, 0, Math.PI * 2);
    ctx.fill();

    if (world.pendulumConstraint && world.pendulumBob) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(p.anchorX, p.anchorY);
      ctx.lineTo(world.pendulumBob.position.x, world.pendulumBob.position.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 4. Soft Drop Shadows under bodies
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  for (const body of Matter.Composite.allBodies(world.engine.world)) {
    if (body.label === 'ground' || body.label === 'wall') continue;
    const meta = world.bodyMeta.get(body.id);
    if (!meta || meta.destroyed) continue;
    ctx.save();
    ctx.translate(body.position.x + 6, body.position.y + 8);
    ctx.rotate(body.angle);
    if (meta.shape === 'circle') {
      const r = meta.radius ?? meta.w / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-meta.w / 2, -meta.h / 2, meta.w, meta.h);
    }
    ctx.restore();
  }
  ctx.restore();

  // 5. Textured Physics Bodies
  for (const body of Matter.Composite.allBodies(world.engine.world)) {
    if (body.label === 'ground' || body.label === 'wall') continue;
    const meta = world.bodyMeta.get(body.id);
    if (!meta || meta.destroyed) continue;
    drawBody(ctx, body, meta, time);
  }

  // 6. Shards
  for (const s of world.shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-s.size, -s.size * 0.5);
    ctx.lineTo(s.size, 0);
    ctx.lineTo(-s.size * 0.4, s.size);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 7. Obvious Blinking TNT Slots
  if (showSlots) {
    for (const slot of world.level.slots) {
      drawSlot(ctx, slot, placedSlots.has(slot.id), time);
    }
  }

  // 8. Animated Tutorial Hand (Level 1)
  if (tutorialSlot && showSlots) {
    drawTutorialHand(ctx, tutorialSlot.x, tutorialSlot.y, time);
  }

  // 9. Active Missiles
  for (const m of missiles) {
    const ang = Math.atan2(m.targetY - m.startY, m.targetX - m.startX);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(ang);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-18, -7);
    ctx.lineTo(-38 - Math.random() * 12, 0);
    ctx.lineTo(-18, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-16, -6, 26, 12);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(10, -6);
    ctx.lineTo(24, 0);
    ctx.lineTo(10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 10. Aim Reticle (Missile mode)
  if (aimPoint) {
    ctx.save();
    ctx.translate(aimPoint.x, aimPoint.y);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 30 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(-14, 0);
    ctx.moveTo(14, 0);
    ctx.lineTo(40, 0);
    ctx.moveTo(0, -40);
    ctx.lineTo(0, -14);
    ctx.moveTo(0, 14);
    ctx.lineTo(0, 40);
    ctx.stroke();
    ctx.restore();
  }

  // 11. Shockwaves & Particles
  for (const sw of world.shockwaves) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = sw.lineWidth;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 12. Subtle explosion flash
  if (world.trauma > 0.72) {
    ctx.fillStyle = `rgba(255, 250, 220, ${((world.trauma - 0.72) * 0.65).toFixed(2)})`;
    ctx.fillRect(cam.bounds.minX, cam.bounds.minY, cam.bounds.maxX - cam.bounds.minX, cam.bounds.maxY - cam.bounds.minY);
  }

  ctx.restore();
}

function drawBody(ctx: CanvasRenderingContext2D, body: Matter.Body, meta: SimBodyMeta, time: number): void {
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);

  if (meta.shape === 'circle') {
    const r = meta.radius ?? meta.w / 2;
    if (meta.id === 'ferris_wheel') {
      ctx.strokeStyle = meta.facadeColor ?? '#ec4899';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#38bdf8';
        ctx.fillRect(Math.cos(a) * (r - 6) - 8, Math.sin(a) * (r - 6) - 8, 16, 16);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(Math.cos(a) * (r - 6) - 8, Math.sin(a) * (r - 6) - 8, 16, 16);
      }
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (meta.isPendulumBob) {
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
      grad.addColorStop(0, '#cbd5e1');
      grad.addColorStop(0.5, '#475569');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else {
      const pat = getMaterialPattern(ctx, 'stone');
      ctx.fillStyle = pat ?? '#64748b';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const hw = meta.w / 2;
  const hh = meta.h / 2;
  const pat = getMaterialPattern(ctx, meta.mat);

  if (meta.mat === 'glass') {
    const g = ctx.createLinearGradient(-hw, -hh, hw, hh);
    g.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0.65)');
    ctx.fillStyle = g;
    ctx.fillRect(-hw, -hh, meta.w, meta.h);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.moveTo(-hw + 4, -hh + 4);
    ctx.lineTo(-hw + meta.w * 0.55, -hh + 4);
    ctx.lineTo(-hw + 4, -hh + meta.h * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-hw, -hh, meta.w, meta.h);
  } else if (meta.mat === 'barrel') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-hw, -hh, meta.w, meta.h);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-hw, -5, meta.w, 10);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', 0, 0.5);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-hw, -hh, meta.w, meta.h);
  } else if (meta.mat === 'fuel_tank') {
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-hw, -hh, meta.w, meta.h);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-hw + 5, -6, meta.w - 10, 12);
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-hw, -hh, meta.w, meta.h);
  } else if (meta.mat === 'rocket_hull') {
    ctx.fillStyle = meta.facadeColor ?? '#f8fafc';
    ctx.fillRect(-hw, -hh, meta.w, meta.h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-hw, -hh + 10, meta.w, 16);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-hw, hh - 20, meta.w, 12);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-hw, -hh, meta.w, meta.h);
  } else {
    ctx.fillStyle = pat ?? meta.facadeColor ?? '#94a3b8';
    ctx.fillRect(-hw, -hh, meta.w, meta.h);

    if (meta.facadeColor) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = meta.facadeColor;
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.restore();
    }

    // 3D Bevel lighting
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(-hw, -hh, meta.w, 4);
    ctx.fillRect(-hw, -hh, 4, meta.h);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(-hw, hh - 4, meta.w, 4);
    ctx.fillRect(hw - 4, -hh, 4, meta.h);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-hw, -hh, meta.w, meta.h);

    if (meta.mat === 'steel') {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-hw + 4, -hh + 4, 4, 4);
      ctx.fillRect(hw - 8, hh - 8, 4, 4);
    }
  }

  if (meta.windows && meta.w >= 50 && meta.h >= 40 && meta.mat !== 'glass') {
    const cols = Math.max(1, Math.floor((meta.w - 16) / 22));
    const rows = Math.max(1, Math.floor((meta.h - 14) / 26));
    const cw = (meta.w - 16) / cols;
    const rh = (meta.h - 14) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = -hw + 10 + c * cw;
        const wy = -hh + 9 + r * rh;
        const ww = Math.min(12, cw - 6);
        const wh = Math.min(14, rh - 6);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1;
        ctx.strokeRect(wx, wy, ww, wh);
      }
    }
  }

  if (meta.hp < meta.maxHp * 0.72 && !meta.isStatic) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.55, -hh * 0.45);
    ctx.lineTo(0, 0);
    ctx.lineTo(hw * 0.45, hh * 0.55);
    ctx.moveTo(hw * 0.3, -hh * 0.3);
    ctx.lineTo(0, 0);
    ctx.stroke();
  }

  void time;
  ctx.restore();
}

function drawSlot(ctx: CanvasRenderingContext2D, slot: SlotDef, placed: boolean, time: number): void {
  ctx.save();
  ctx.translate(slot.x, slot.y);
  const pulse = 1 + Math.sin(time * 7) * 0.16;

  if (placed) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-18, -13, 36, 26);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-18, -4, 36, 8);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.strokeRect(-18, -13, 36, 26);
    ctx.fillStyle = Math.sin(time * 16) > 0 ? '#fef08a' : '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -17, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.48)';
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(time * 1.6);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', 0, 1);
  }
  ctx.restore();
}

function drawTutorialHand(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const bounce = Math.abs(Math.sin(time * 4.5)) * 18;
  ctx.save();
  ctx.translate(x + 14, y + 26 + bounce);

  ctx.save();
  ctx.translate(-14, -26 - bounce);
  const r = 18 + ((time * 42) % 28);
  const a = 1 - ((time * 42) % 28) / 28;
  ctx.strokeStyle = `rgba(254, 240, 138, ${a.toFixed(2)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.font = '38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 8;
  ctx.fillText('👆', 0, 0);
  ctx.restore();
}
