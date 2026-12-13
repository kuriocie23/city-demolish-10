import Matter from 'matter-js';
import { drawBiomeBackground } from './biomes';
import { DemolitionWorld, SimBodyMeta } from './physics';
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

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: DemolitionWorld,
  placedSlots: Set<string>,
  missiles: ActiveMissile[],
  aimPoint: { x: number; y: number } | null,
  time: number,
  showSlots: boolean
): void {
  const { worldWidth, worldHeight, groundY, clearanceY, biome } = world.level;

  ctx.save();

  // Camera shake (trauma^2)
  if (world.trauma > 0.01) {
    const shake = world.trauma * world.trauma * 24;
    const ox = (Math.random() * 2 - 1) * shake;
    const oy = (Math.random() * 2 - 1) * shake;
    ctx.translate(ox, oy);
  }

  // 1. Biome background
  drawBiomeBackground(ctx, biome, worldWidth, worldHeight, groundY, time);

  // 2. Clearance line (City Demolish / Fake Island style)
  ctx.save();
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(0, clearanceY);
  ctx.lineTo(worldWidth, clearanceY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(239, 68, 68, 0.88)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('▼ LIGNE DE DÉMOLITION', 18, clearanceY - 8);
  ctx.restore();

  // 3. Constraints (cables, axles)
  for (const c of world.constraints) {
    if (c.broken) continue;
    const pA = Matter.Constraint.pointAWorld(c.constraint);
    const pB = Matter.Constraint.pointBWorld(c.constraint);
    ctx.save();
    ctx.strokeStyle = c.renderType === 'cable' ? '#eab308' : '#f43f5e';
    ctx.lineWidth = c.renderType === 'cable' ? 4 : 6;
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
    ctx.restore();
  }

  // Pendulum chain & crane support
  if (world.level.hasPendulum && world.level.pendulum) {
    const p = world.level.pendulum;
    // Crane jib support
    ctx.save();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(p.anchorX - 180, p.anchorY - 80);
    ctx.lineTo(p.anchorX, p.anchorY);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(p.anchorX, p.anchorY, 10, 0, Math.PI * 2);
    ctx.fill();

    if (world.pendulumConstraint && world.pendulumBob) {
      ctx.strokeStyle = '#94a3b8';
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

  // 4. Physics Bodies
  for (const body of Matter.Composite.allBodies(world.engine.world)) {
    if (body.label === 'ground' || body.label === 'wall') continue;
    const meta = world.bodyMeta.get(body.id);
    if (!meta || meta.destroyed) continue;
    drawBody(ctx, body, meta, time);
  }

  // 5. Shards
  for (const s of world.shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(-s.size, -s.size * 0.5);
    ctx.lineTo(s.size, 0);
    ctx.lineTo(-s.size * 0.4, s.size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 6. TNT Slots
  if (showSlots) {
    for (const slot of world.level.slots) {
      drawSlot(ctx, slot, placedSlots.has(slot.id), time);
    }
  }

  // 7. Active Missiles
  for (const m of missiles) {
    const ang = Math.atan2(m.targetY - m.startY, m.targetX - m.startX);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(ang);
    // Flame
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-18, -6);
    ctx.lineTo(-34 - Math.random() * 10, 0);
    ctx.lineTo(-18, 6);
    ctx.closePath();
    ctx.fill();
    // Missile body
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-16, -6, 26, 12);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(10, -6);
    ctx.lineTo(22, 0);
    ctx.lineTo(10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 8. Aim Reticle (Missile mode)
  if (aimPoint) {
    ctx.save();
    ctx.translate(aimPoint.x, aimPoint.y);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 28 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-38, 0);
    ctx.lineTo(-14, 0);
    ctx.moveTo(14, 0);
    ctx.lineTo(38, 0);
    ctx.moveTo(0, -38);
    ctx.lineTo(0, -14);
    ctx.moveTo(0, 14);
    ctx.lineTo(0, 38);
    ctx.stroke();
    ctx.restore();
  }

  // 9. Shockwaves & Particles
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

  ctx.restore();
}

function drawBody(ctx: CanvasRenderingContext2D, body: Matter.Body, meta: SimBodyMeta, time: number): void {
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);

  if (meta.shape === 'circle') {
    const r = meta.radius ?? meta.w / 2;
    if (meta.id === 'ferris_wheel') {
      // Draw Giant Ferris Wheel!
      ctx.strokeStyle = meta.facadeColor ?? '#ec4899';
      ctx.lineWidth = 8;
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
        // Gondola cabin
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#38bdf8';
        ctx.fillRect(Math.cos(a) * (r - 6) - 8, Math.sin(a) * (r - 6) - 8, 16, 16);
      }
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (meta.isPendulumBob) {
      // Heavy iron wrecking ball
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
      grad.addColorStop(0, '#94a3b8');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      // Stone boulder
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const hw = meta.w / 2;
  const hh = meta.h / 2;

  switch (meta.mat) {
    case 'wood':
      ctx.fillStyle = meta.facadeColor ?? '#b45309';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      break;

    case 'concrete':
      ctx.fillStyle = meta.facadeColor ?? '#94a3b8';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      break;

    case 'steel':
      ctx.fillStyle = meta.facadeColor ?? '#475569';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      // Rivets
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-hw + 4, -hh + 4, 4, 4);
      ctx.fillRect(hw - 8, hh - 8, 4, 4);
      break;

    case 'glass':
      ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      // Diagonal reflection
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(-hw + 4, -hh + 4);
      ctx.lineTo(-hw + meta.w * 0.45, -hh + 4);
      ctx.lineTo(-hw + 4, -hh + meta.h * 0.55);
      ctx.closePath();
      ctx.fill();
      break;

    case 'stone':
      ctx.fillStyle = meta.facadeColor ?? '#78716c';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      break;

    case 'brick':
      ctx.fillStyle = meta.facadeColor ?? '#b91c1c';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      break;

    case 'ice':
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      break;

    case 'barrel':
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-hw, -4, meta.w, 8);
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      break;

    case 'fuel_tank':
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-hw + 6, -6, meta.w - 12, 12);
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      break;

    case 'rocket_hull':
      ctx.fillStyle = meta.facadeColor ?? '#f8fafc';
      ctx.fillRect(-hw, -hh, meta.w, meta.h);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-hw, -hh + 10, meta.w, 16);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-hw, hh - 20, meta.w, 12);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, meta.w, meta.h);
      break;
  }

  // Lit architectural windows on large facades
  if (meta.windows && meta.w >= 50 && meta.h >= 40 && meta.mat !== 'glass') {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.65)';
    const cols = Math.max(1, Math.floor((meta.w - 16) / 22));
    const rows = Math.max(1, Math.floor((meta.h - 14) / 26));
    const cw = (meta.w - 16) / cols;
    const rh = (meta.h - 14) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(-hw + 10 + c * cw, -hh + 9 + r * rh, Math.min(12, cw - 6), Math.min(14, rh - 6));
      }
    }
  }

  // Damage cracks if HP < 70%
  if (meta.hp < meta.maxHp * 0.7 && !meta.isStatic) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.5, -hh * 0.4);
    ctx.lineTo(0, 0);
    ctx.lineTo(hw * 0.4, hh * 0.5);
    ctx.stroke();
  }

  // Pulse warning if standing above clearance line? (Handled subtly)
  void time;
  ctx.restore();
}

function drawSlot(ctx: CanvasRenderingContext2D, slot: SlotDef, placed: boolean, time: number): void {
  ctx.save();
  ctx.translate(slot.x, slot.y);
  const pulse = 1 + Math.sin(time * 6) * 0.12;

  if (placed) {
    // Placed TNT bundle!
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-16, -12, 32, 24);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-16, -4, 32, 8);
    // Blinking LED
    ctx.fillStyle = Math.sin(time * 14) > 0 ? '#fde047' : '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Empty glowing target slot
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', 0, 1);
  }
  ctx.restore();
}
