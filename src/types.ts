export type BiomeId =
  | 'island'
  | 'construction'
  | 'harbor'
  | 'canyon'
  | 'neon_city'
  | 'arctic'
  | 'carnival'
  | 'volcano'
  | 'dam'
  | 'spaceport';

export type MaterialType =
  | 'wood'
  | 'concrete'
  | 'steel'
  | 'glass'
  | 'stone'
  | 'brick'
  | 'barrel'
  | 'ice'
  | 'fuel_tank'
  | 'rocket_hull';

export type LevelMode = 'tnt' | 'missile' | 'pendulum_tnt' | 'combo';

export interface BlockDef {
  id?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  mat: MaterialType;
  angle?: number;
  isStatic?: boolean;
  isTarget?: boolean; // Counts toward destruction % (defaults true for non-static)
  label?: string;
  shape?: 'rect' | 'circle';
  radius?: number;
  windows?: boolean;
  facadeColor?: string;
}

export interface SlotDef {
  id: string;
  x: number;
  y: number;
  radius?: number;
  power?: number;
  label?: string;
  /** Optional: if set, detonating this slot also breaks a named constraint */
  breaksConstraintId?: string;
}

export interface ConstraintDef {
  id: string;
  bodyAId?: string;
  bodyBId?: string;
  pointA?: { x: number; y: number };
  pointB?: { x: number; y: number };
  stiffness?: number;
  length?: number;
  renderType?: 'cable' | 'axle' | 'clamp';
}

export interface PendulumDef {
  id: string;
  anchorX: number;
  anchorY: number;
  length: number;
  bobRadius: number;
  startAngle: number; // radians from vertical
  label: string;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  biome: BiomeId;
  mode: LevelMode;
  /** Logical world is 900 x 1200 (or 1000 x 1100); ground at groundY */
  worldWidth: number;
  worldHeight: number;
  groundY: number;
  /** Debris/blocks above this Y count as still standing; below = demolished! */
  clearanceY: number;
  tntCount: number;
  missileCount: number;
  hasPendulum?: boolean;
  pendulum?: PendulumDef;
  hint: string;
  starThresholds: [number, number, number]; // e.g. [72, 86, 95]
  blocks: BlockDef[];
  slots: SlotDef[];
  constraints?: ConstraintDef[];
  /** Optional water level Y for splash FX */
  waterY?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'fire' | 'smoke' | 'spark' | 'dust' | 'splash' | 'confetti';
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

export interface DebrisShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
}

export interface LevelProgress {
  stars: number;
  bestPct: number;
  unlocked: boolean;
}
