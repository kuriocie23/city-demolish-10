import { MaterialType } from './types';

const patterns = new Map<MaterialType, CanvasPattern | null>();

function makeTile(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  return c;
}

function addSpeckles(ctx: CanvasRenderingContext2D, s: number, count: number, darkAlpha: number, lightAlpha: number): void {
  for (let i = 0; i < count; i++) {
    const x = (i * 73 + 19) % s;
    const y = (i * 137 + 41) % s;
    ctx.fillStyle = i % 2 === 0 ? `rgba(0,0,0,${darkAlpha})` : `rgba(255,255,255,${lightAlpha})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

export function getMaterialPattern(ctx: CanvasRenderingContext2D, mat: MaterialType): CanvasPattern | null {
  if (patterns.has(mat)) return patterns.get(mat)!;

  let tile: HTMLCanvasElement | null = null;

  switch (mat) {
    case 'brick':
      tile = makeTile(64, (t, s) => {
        t.fillStyle = '#991b1b';
        t.fillRect(0, 0, s, s);
        const rows = 4;
        const rh = s / rows;
        const bw = s / 2;
        for (let r = 0; r < rows; r++) {
          const offset = (r % 2) * (bw / 2);
          for (let c = -1; c < 3; c++) {
            t.fillStyle = (r + c) % 2 === 0 ? '#dc2626' : '#b91c1c';
            t.fillRect(c * bw + offset + 1, r * rh + 1, bw - 2, rh - 2);
          }
        }
        addSpeckles(t, s, 45, 0.14, 0.08);
      });
      break;

    case 'concrete':
      tile = makeTile(64, (t, s) => {
        t.fillStyle = '#94a3b8';
        t.fillRect(0, 0, s, s);
        t.strokeStyle = 'rgba(51,65,85,0.35)';
        t.lineWidth = 1;
        t.strokeRect(0, 0, s, s);
        t.beginPath();
        t.moveTo(0, s / 2);
        t.lineTo(s, s / 2);
        t.stroke();
        addSpeckles(t, s, 80, 0.12, 0.12);
      });
      break;

    case 'wood':
      tile = makeTile(64, (t, s) => {
        t.fillStyle = '#b45309';
        t.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 8) {
          t.fillStyle = y % 16 === 0 ? '#92400e' : '#d97706';
          t.fillRect(0, y, s, 2);
        }
        t.strokeStyle = 'rgba(69,26,3,0.45)';
        t.lineWidth = 1.5;
        t.beginPath();
        t.moveTo(0, 20);
        t.quadraticCurveTo(32, 24, s, 19);
        t.moveTo(0, 48);
        t.quadraticCurveTo(32, 43, s, 50);
        t.stroke();
        addSpeckles(t, s, 30, 0.1, 0.05);
      });
      break;

    case 'steel':
      tile = makeTile(64, (t, s) => {
        const g = t.createLinearGradient(0, 0, s, s);
        g.addColorStop(0, '#475569');
        g.addColorStop(0.5, '#64748b');
        g.addColorStop(1, '#334155');
        t.fillStyle = g;
        t.fillRect(0, 0, s, s);
        // Cross-hatch girder lines
        t.strokeStyle = 'rgba(15,23,42,0.38)';
        t.lineWidth = 2;
        t.beginPath();
        t.moveTo(0, 0);
        t.lineTo(s, s);
        t.moveTo(s, 0);
        t.lineTo(0, s);
        t.stroke();
      });
      break;

    case 'stone':
      tile = makeTile(64, (t, s) => {
        t.fillStyle = '#57534e';
        t.fillRect(0, 0, s, s);
        t.fillStyle = '#78716c';
        t.fillRect(2, 2, 28, 28);
        t.fillRect(34, 2, 28, 28);
        t.fillStyle = '#68635e';
        t.fillRect(16, 34, 30, 28);
        t.fillRect(-14, 34, 28, 28);
        t.fillRect(48, 34, 28, 28);
        addSpeckles(t, s, 60, 0.16, 0.1);
      });
      break;

    case 'ice':
      tile = makeTile(64, (t, s) => {
        t.fillStyle = 'rgba(186, 230, 253, 0.88)';
        t.fillRect(0, 0, s, s);
        t.strokeStyle = 'rgba(255,255,255,0.65)';
        t.lineWidth = 1.5;
        t.beginPath();
        t.moveTo(4, 12);
        t.lineTo(28, 28);
        t.lineTo(54, 10);
        t.moveTo(14, 52);
        t.lineTo(40, 38);
        t.stroke();
      });
      break;

    default:
      tile = null;
  }

  const pat = tile ? ctx.createPattern(tile, 'repeat') : null;
  patterns.set(mat, pat);
  return pat;
}
