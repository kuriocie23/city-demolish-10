import { BiomeId } from './types';

export function drawBiomeBackground(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  w: number,
  h: number,
  groundY: number,
  time: number
): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);

  switch (biome) {
    case 'island': {
      skyGrad.addColorStop(0, '#0284c7');
      skyGrad.addColorStop(0.55, '#38bdf8');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      // Sun + glow
      drawGlowCircle(ctx, 740, 155, 52, '#fef08a', 'rgba(254,240,138,0.28)');
      // Fluffy clouds
      drawCloud(ctx, 180 + Math.sin(time * 0.15) * 14, 150, 1.1);
      drawCloud(ctx, 510 + Math.cos(time * 0.12) * 18, 220, 0.85);

      // Distant volcanic island silhouette
      ctx.fillStyle = '#0e7490';
      ctx.beginPath();
      ctx.moveTo(0, groundY - 40);
      ctx.quadraticCurveTo(130, groundY - 190, 290, groundY - 40);
      ctx.lineTo(0, groundY - 40);
      ctx.fill();

      // Palm trees on left cliff
      drawPalmTree(ctx, 115, groundY - 80, 0.9, time);
      drawPalmTree(ctx, 155, groundY - 75, 0.7, time + 1);

      // Turquoise ocean & sand
      const seaGrad = ctx.createLinearGradient(0, groundY - 25, 0, h);
      seaGrad.addColorStop(0, '#06b6d4');
      seaGrad.addColorStop(0.5, '#0284c7');
      seaGrad.addColorStop(1, '#0369a1');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, groundY - 20, w, h - groundY + 20);
      drawWaves(ctx, w, groundY - 15, time, 'rgba(255,255,255,0.35)');
      break;
    }

    case 'construction': {
      skyGrad.addColorStop(0, '#1e1b4b');
      skyGrad.addColorStop(0.5, '#c2410c');
      skyGrad.addColorStop(1, '#fdba74');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      drawGlowCircle(ctx, 710, 260, 64, '#fde047', 'rgba(251,146,60,0.25)');
      // Distant city skyline silhouettes
      drawSkyline(ctx, w, groundY, '#431407', '#7c2d12', false);

      // Dirt & asphalt ground
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, groundY, w, h - groundY);
      // Hazard stripe along curb
      drawHazardStripe(ctx, 0, groundY, w, 16);
      break;
    }

    case 'harbor': {
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(0.5, '#1d4ed8');
      skyGrad.addColorStop(1, '#93c5fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      drawCloud(ctx, 240, 170, 1.0);
      drawCloud(ctx, 640, 130, 1.2);
      // Distant cargo ship silhouette
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(580, groundY - 95, 230, 65);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(595, groundY - 140, 65, 45);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(675, groundY - 130, 50, 35);

      // Harbor water
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(0, groundY - 15, w, h - groundY + 15);
      drawWaves(ctx, w, groundY - 10, time, 'rgba(186,230,253,0.3)');
      break;
    }

    case 'canyon': {
      skyGrad.addColorStop(0, '#7c2d12');
      skyGrad.addColorStop(0.45, '#ea580c');
      skyGrad.addColorStop(1, '#fef08a');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      drawGlowCircle(ctx, 450, 210, 70, '#fef9c3', 'rgba(253,224,71,0.22)');

      // Red rock mesas
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(80, groundY - 260);
      ctx.lineTo(220, groundY - 260);
      ctx.lineTo(280, groundY);
      ctx.fill();

      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(600, groundY);
      ctx.lineTo(660, groundY - 220);
      ctx.lineTo(820, groundY - 220);
      ctx.lineTo(900, groundY);
      ctx.fill();

      // Canyon floor
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, groundY, w, h - groundY);
      break;
    }

    case 'neon_city': {
      skyGrad.addColorStop(0, '#020617');
      skyGrad.addColorStop(0.6, '#1e1b4b');
      skyGrad.addColorStop(1, '#3b0764');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      // Stars + searchlights
      drawStars(ctx, w, groundY * 0.6, time);
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(150, groundY);
      ctx.lineTo(50 + Math.sin(time * 0.7) * 80, 0);
      ctx.lineTo(220 + Math.sin(time * 0.7) * 80, 0);
      ctx.fill();
      ctx.restore();

      drawSkyline(ctx, w, groundY, '#0f172a', '#1e293b', true);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, groundY, w, h - groundY);
      break;
    }

    case 'arctic': {
      skyGrad.addColorStop(0, '#042f2e');
      skyGrad.addColorStop(0.5, '#0f172a');
      skyGrad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      // Aurora borealis ribbons
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const grad = ctx.createLinearGradient(0, 80 + i * 50, w, 240 + i * 40);
        grad.addColorStop(0, 'rgba(52, 211, 153, 0.0)');
        grad.addColorStop(0.4, 'rgba(52, 211, 153, 0.22)');
        grad.addColorStop(0.7, 'rgba(167, 139, 250, 0.2)');
        grad.addColorStop(1, 'rgba(52, 211, 153, 0.0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 120 + i * 45);
        for (let x = 0; x <= w; x += 60) {
          ctx.lineTo(x, 120 + i * 45 + Math.sin(x * 0.01 + time * 0.8 + i) * 32);
        }
        ctx.lineTo(w, 240 + i * 45);
        ctx.lineTo(0, 240 + i * 45);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Distant glacier peaks
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(140, groundY - 210);
      ctx.lineTo(290, groundY - 90);
      ctx.lineTo(440, groundY - 240);
      ctx.lineTo(650, groundY);
      ctx.fill();

      // Snow particles
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (let i = 0; i < 28; i++) {
        const sx = ((i * 97 + time * 24) % w);
        const sy = ((i * 131 + time * 42) % groundY);
        ctx.beginPath();
        ctx.arc(sx, sy, 2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }

      // Icy sea
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, groundY - 20, w, h - groundY + 20);
      drawWaves(ctx, w, groundY - 14, time, 'rgba(224,242,254,0.4)');
      break;
    }

    case 'carnival': {
      skyGrad.addColorStop(0, '#701a75');
      skyGrad.addColorStop(0.5, '#ec4899');
      skyGrad.addColorStop(1, '#fde047');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      drawGlowCircle(ctx, 450, 340, 90, '#fef08a', 'rgba(253,224,71,0.22)');
      // Distant circus tent silhouettes
      ctx.fillStyle = '#4a044e';
      ctx.beginPath();
      ctx.moveTo(310, groundY);
      ctx.lineTo(390, groundY - 120);
      ctx.lineTo(470, groundY);
      ctx.fill();

      // Boardwalk ground
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(0, groundY, w, 16);
      break;
    }

    case 'volcano': {
      skyGrad.addColorStop(0, '#18181b');
      skyGrad.addColorStop(0.55, '#7f1d1d');
      skyGrad.addColorStop(1, '#f97316');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      // Volcano cone behind
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.moveTo(140, groundY);
      ctx.lineTo(370, groundY - 380);
      ctx.lineTo(530, groundY - 380);
      ctx.lineTo(760, groundY);
      ctx.fill();

      // Glowing lava crater
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.ellipse(450, groundY - 380, 76, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Obsidian floor + lava river glow
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, groundY, w, h - groundY);
      const lavaGrad = ctx.createLinearGradient(0, groundY, 0, groundY + 45);
      lavaGrad.addColorStop(0, '#f97316');
      lavaGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = lavaGrad;
      ctx.fillRect(0, groundY + 18, w, 28);
      break;
    }

    case 'dam': {
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(0.45, '#0284c7');
      skyGrad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      // Alpine mountain peaks
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(180, groundY - 420);
      ctx.lineTo(380, groundY - 140);
      ctx.lineTo(610, groundY - 390);
      ctx.lineTo(900, groundY);
      ctx.fill();

      // Snow caps
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(180, groundY - 420);
      ctx.lineTo(130, groundY - 300);
      ctx.lineTo(235, groundY - 295);
      ctx.closePath();
      ctx.fill();

      // Valley floor + river
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, groundY - 14, w, 22);
      break;
    }

    case 'spaceport': {
      skyGrad.addColorStop(0, '#020617');
      skyGrad.addColorStop(0.55, '#0f172a');
      skyGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, groundY);

      drawStars(ctx, w, groundY * 0.75, time);
      // Giant planet/moon on upper left
      drawGlowCircle(ctx, 130, 175, 58, '#cbd5e1', 'rgba(148,163,184,0.18)');

      // Distant mountain range
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(190, groundY - 160);
      ctx.lineTo(420, groundY - 80);
      ctx.lineTo(720, groundY - 190);
      ctx.lineTo(900, groundY);
      ctx.fill();

      // Concrete launchpad base
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, groundY, w, h - groundY);
      drawHazardStripe(ctx, 0, groundY, w, 14);
      break;
    }
  }
}

function drawGlowCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  coreColor: string,
  glowColor: string
): void {
  const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.5);
  g.addColorStop(0, glowColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.arc(28, -8, 32, 0, Math.PI * 2);
  ctx.arc(62, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPalmTree(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, time: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-12, -55, 8, -110);
  ctx.stroke();

  const sway = Math.sin(time * 1.4) * 0.08;
  ctx.translate(8, -110);
  ctx.rotate(sway);
  ctx.fillStyle = '#15803d';
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i - 2) * 0.55);
    ctx.beginPath();
    ctx.ellipse(26, 0, 28, 8, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawWaves(ctx: CanvasRenderingContext2D, w: number, y: number, time: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 24) {
    const wy = y + Math.sin(x * 0.04 + time * 2.5) * 4;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
}

function drawSkyline(
  ctx: CanvasRenderingContext2D,
  w: number,
  groundY: number,
  c1: string,
  c2: string,
  litWindows: boolean
): void {
  const heights = [180, 290, 210, 350, 240, 310, 190, 270, 220];
  const bw = w / heights.length;
  heights.forEach((bh, idx) => {
    const bx = idx * bw;
    ctx.fillStyle = idx % 2 === 0 ? c1 : c2;
    ctx.fillRect(bx, groundY - bh, bw + 2, bh);
    if (litWindows) {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(56,189,248,0.35)' : 'rgba(250,204,21,0.35)';
      for (let wy = groundY - bh + 18; wy < groundY - 24; wy += 24) {
        for (let wx = bx + 12; wx < bx + bw - 14; wx += 18) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx, wy, 8, 12);
          }
        }
      }
    }
  });
}

function drawStars(ctx: CanvasRenderingContext2D, w: number, maxH: number, time: number): void {
  for (let i = 0; i < 45; i++) {
    const sx = (i * 197 + 43) % w;
    const sy = (i * 113 + 29) % maxH;
    const alpha = 0.35 + 0.45 * Math.abs(Math.sin(time * 1.5 + i));
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.fillRect(sx, sy, 2.5, 2.5);
  }
}

function drawHazardStripe(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#eab308';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0f172a';
  for (let sx = -20; sx < w + 20; sx += 28) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + 14, y + h);
    ctx.lineTo(sx + 24, y);
    ctx.lineTo(sx + 10, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
