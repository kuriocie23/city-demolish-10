import Matter from 'matter-js';
import {
  BlockDef,
  DebrisShard,
  LevelDef,
  MaterialType,
  Particle,
  Shockwave,
} from './types';
import { sfx } from './audio';

export interface SimBodyMeta {
  id?: string;
  mat: MaterialType;
  w: number;
  h: number;
  shape: 'rect' | 'circle';
  radius?: number;
  isStatic: boolean;
  isTarget: boolean;
  initialX: number;
  initialY: number;
  area: number;
  hp: number;
  maxHp: number;
  windows?: boolean;
  facadeColor?: string;
  destroyed?: boolean;
  isPendulumBob?: boolean;
}

const MAT_PROPS: Record<MaterialType, { density: number; friction: number; restitution: number; hp: number }> = {
  wood: { density: 0.0018, friction: 0.72, restitution: 0.08, hp: 65 },
  concrete: { density: 0.0034, friction: 0.8, restitution: 0.04, hp: 145 },
  steel: { density: 0.0052, friction: 0.65, restitution: 0.08, hp: 220 },
  glass: { density: 0.0014, friction: 0.45, restitution: 0.12, hp: 26 },
  stone: { density: 0.0042, friction: 0.85, restitution: 0.03, hp: 170 },
  brick: { density: 0.0032, friction: 0.82, restitution: 0.04, hp: 120 },
  barrel: { density: 0.0022, friction: 0.7, restitution: 0.12, hp: 22 },
  ice: { density: 0.002, friction: 0.18, restitution: 0.06, hp: 42 },
  fuel_tank: { density: 0.0028, friction: 0.7, restitution: 0.08, hp: 35 },
  rocket_hull: { density: 0.0032, friction: 0.65, restitution: 0.08, hp: 130 },
};

export interface SimConstraintMeta {
  id: string;
  constraint: Matter.Constraint;
  renderType: 'cable' | 'axle' | 'clamp';
  broken: boolean;
}

export class DemolitionWorld {
  public engine: Matter.Engine;
  public level: LevelDef;
  public bodyMeta = new Map<number, SimBodyMeta>();
  public namedBodies = new Map<string, Matter.Body>();
  public constraints: SimConstraintMeta[] = [];
  public pendulumBob: Matter.Body | null = null;
  public pendulumConstraint: Matter.Constraint | null = null;
  public pendulumReleased = false;

  public particles: Particle[] = [];
  public shockwaves: Shockwave[] = [];
  public shards: DebrisShard[] = [];
  public trauma = 0;
  public slowMoTimer = 0;
  public totalTargetArea = 0;
  public destroyedArea = 0;

  constructor(level: LevelDef) {
    this.level = level;
    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: 1.05 },
      positionIterations: 10,
      velocityIterations: 8,
    });
    this.buildLevel(level);
    this.bindCollisions();
  }

  private buildLevel(level: LevelDef): void {
    // Ground & invisible side walls
    const ground = Matter.Bodies.rectangle(
      level.worldWidth / 2,
      level.groundY + 120,
      level.worldWidth + 600,
      240,
      { isStatic: true, friction: 0.9, label: 'ground' }
    );
    const leftWall = Matter.Bodies.rectangle(-160, level.worldHeight / 2, 320, level.worldHeight * 2, {
      isStatic: true,
      label: 'wall',
    });
    const rightWall = Matter.Bodies.rectangle(
      level.worldWidth + 160,
      level.worldHeight / 2,
      320,
      level.worldHeight * 2,
      { isStatic: true, label: 'wall' }
    );
    Matter.Composite.add(this.engine.world, [ground, leftWall, rightWall]);

    // Blocks
    for (const b of level.blocks) {
      const props = MAT_PROPS[b.mat];
      const isStatic = Boolean(b.isStatic);
      const isTarget = b.isTarget !== undefined ? b.isTarget : !isStatic;
      const shape = b.shape ?? 'rect';
      const opts: Matter.IChamferableBodyDefinition = {
        isStatic,
        angle: b.angle ?? 0,
        density: props.density,
        friction: props.friction,
        frictionStatic: Math.min(1, props.friction + 0.15),
        restitution: props.restitution,
        sleepThreshold: 40,
      };

      const body =
        shape === 'circle'
          ? Matter.Bodies.circle(b.x, b.y, b.radius ?? b.w / 2, opts)
          : Matter.Bodies.rectangle(b.x, b.y, b.w, b.h, opts);

      const area = shape === 'circle' ? Math.PI * Math.pow(b.radius ?? b.w / 2, 2) : b.w * b.h;
      const meta: SimBodyMeta = {
        id: b.id,
        mat: b.mat,
        w: b.w,
        h: b.h,
        shape,
        radius: b.radius,
        isStatic,
        isTarget,
        initialX: b.x,
        initialY: b.y,
        area,
        hp: props.hp,
        maxHp: props.hp,
        windows: b.windows,
        facadeColor: b.facadeColor,
      };
      this.bodyMeta.set(body.id, meta);
      if (b.id) this.namedBodies.set(b.id, body);
      if (isTarget) this.totalTargetArea += area;

      Matter.Composite.add(this.engine.world, body);
    }

    // Constraints
    if (level.constraints) {
      for (const c of level.constraints) {
        const bodyA = c.bodyAId ? this.namedBodies.get(c.bodyAId) : undefined;
        const bodyB = c.bodyBId ? this.namedBodies.get(c.bodyBId) : undefined;
        const mc = Matter.Constraint.create({
          bodyA,
          bodyB,
          pointA: c.pointA,
          pointB: c.pointB,
          stiffness: c.stiffness ?? 0.9,
          length: c.length ?? 0,
        });
        Matter.Composite.add(this.engine.world, mc);
        this.constraints.push({
          id: c.id,
          constraint: mc,
          renderType: c.renderType ?? 'cable',
          broken: false,
        });
      }
    }

    // Pendulum Wrecking Ball
    if (level.hasPendulum && level.pendulum) {
      const p = level.pendulum;
      const bx = p.anchorX + Math.sin(p.startAngle) * p.length;
      const by = p.anchorY + Math.cos(p.startAngle) * p.length;
      const bob = Matter.Bodies.circle(bx, by, p.bobRadius, {
        density: 0.012,
        frictionAir: 0.001,
        restitution: 0.25,
      });
      this.bodyMeta.set(bob.id, {
        id: p.id,
        mat: 'steel',
        w: p.bobRadius * 2,
        h: p.bobRadius * 2,
        shape: 'circle',
        radius: p.bobRadius,
        isStatic: false,
        isTarget: false,
        initialX: bx,
        initialY: by,
        area: 0,
        hp: 9999,
        maxHp: 9999,
        isPendulumBob: true,
      });
      const pc = Matter.Constraint.create({
        pointA: { x: p.anchorX, y: p.anchorY },
        bodyB: bob,
        length: p.length,
        stiffness: 0.98,
      });
      this.pendulumBob = bob;
      this.pendulumConstraint = pc;
      Matter.Composite.add(this.engine.world, [bob, pc]);
    }
  }

  private bindCollisions(): void {
    Matter.Events.on(this.engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const relVel = Math.hypot(
          pair.bodyA.velocity.x - pair.bodyB.velocity.x,
          pair.bodyA.velocity.y - pair.bodyB.velocity.y
        );
        if (relVel < 3.2) continue;

        const impactEnergy = relVel * (pair.bodyA.mass + pair.bodyB.mass) * 0.25;
        this.applyImpactDamage(pair.bodyA, relVel, impactEnergy);
        this.applyImpactDamage(pair.bodyB, relVel, impactEnergy);

        if (relVel > 6.5) {
          const cx = (pair.bodyA.position.x + pair.bodyB.position.x) * 0.5;
          const cy = (pair.bodyA.position.y + pair.bodyB.position.y) * 0.5;
          this.spawnDust(cx, cy, Math.min(6, Math.floor(relVel / 3)));
          sfx.playCrumble(Math.min(1, relVel / 18));
        }
      }
    });
  }

  private applyImpactDamage(body: Matter.Body, relVel: number, _energy: number): void {
    const meta = this.bodyMeta.get(body.id);
    if (!meta || meta.isStatic || meta.destroyed) return;

    const dmg = relVel * (meta.mat === 'glass' ? 6.5 : meta.mat === 'ice' ? 4.5 : 2.6);
    meta.hp -= dmg;
    if (meta.hp <= 0) {
      this.destroyBody(body, meta);
    }
  }

  public destroyBody(body: Matter.Body, meta: SimBodyMeta): void {
    if (meta.destroyed) return;
    meta.destroyed = true;
    if (meta.isTarget) {
      this.destroyedArea += meta.area;
    }

    const { x, y } = body.position;
    Matter.Composite.remove(this.engine.world, body);

    if (meta.mat === 'barrel' || meta.mat === 'fuel_tank') {
      // Chain-reaction explosion!
      this.triggerExplosion(x, y, meta.mat === 'fuel_tank' ? 1.45 : 1.18);
    } else if (meta.mat === 'glass' || meta.mat === 'ice') {
      sfx.playShatter();
      const color = meta.mat === 'ice' ? '#bae6fd' : '#7dd3fc';
      for (let i = 0; i < 8; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 3 + Math.random() * 7;
        this.shards.push({
          x: x + (Math.random() - 0.5) * meta.w * 0.6,
          y: y + (Math.random() - 0.5) * meta.h * 0.6,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2,
          angle: Math.random() * Math.PI,
          vAngle: (Math.random() - 0.5) * 0.35,
          size: 7 + Math.random() * 9,
          color,
          alpha: 0.9,
          life: 1.1,
        });
      }
    } else {
      this.spawnDust(x, y, 8);
    }
  }

  public breakConstraint(id: string): void {
    for (const c of this.constraints) {
      if (c.id === id && !c.broken) {
        c.broken = true;
        Matter.Composite.remove(this.engine.world, c.constraint);
      }
    }
  }

  public releasePendulum(): void {
    if (this.pendulumReleased || !this.pendulumConstraint || !this.pendulumBob) return;
    this.pendulumReleased = true;
    Matter.Composite.remove(this.engine.world, this.pendulumConstraint);
    this.pendulumConstraint = null;
    // Give a slight forward boost if moving slowly
    sfx.playClick(280);
  }

  public triggerExplosion(x: number, y: number, power = 1.1): void {
    const blastRadius = 175 * power;
    const maxForce = 0.24 * power;

    sfx.playExplosion(power);
    this.trauma = Math.min(1, this.trauma + 0.52 * power);
    this.slowMoTimer = Math.max(this.slowMoTimer, 0.22);

    this.shockwaves.push({
      x,
      y,
      radius: 12,
      maxRadius: blastRadius * 1.15,
      alpha: 0.95,
      color: '#fde047',
      lineWidth: 10 * power,
    });

    // Fire & Smoke & Sparks
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 11 * power;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        size: 14 + Math.random() * 24 * power,
        color: i % 2 === 0 ? '#f97316' : '#fde047',
        alpha: 0.95,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        gravity: -0.08,
        kind: 'fire',
      });
    }
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1 + Math.random() * 5;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y + (Math.random() - 0.5) * 30,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 20 + Math.random() * 32,
        color: '#64748b',
        alpha: 0.65,
        life: 1.0 + Math.random() * 0.6,
        maxLife: 1.6,
        gravity: -0.05,
        kind: 'smoke',
      });
    }
    for (let i = 0; i < 18; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 14 * power;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 3,
        size: 3 + Math.random() * 4,
        color: '#fef08a',
        alpha: 1,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
        gravity: 0.35,
        kind: 'spark',
      });
    }

    // Apply blast impulse & damage to nearby bodies
    const bodies = Matter.Composite.allBodies(this.engine.world).slice();
    for (const body of bodies) {
      if (body.isStatic) continue;
      const dx = body.position.x - x;
      const dy = body.position.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist > blastRadius) continue;

      const falloff = 1 - dist / blastRadius;
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : -1;

      const meta = this.bodyMeta.get(body.id);
      if (meta && !meta.destroyed) {
        const blastDmg = falloff * 145 * power;
        meta.hp -= blastDmg;
        if (meta.hp <= 0 || (dist < 44 * power && meta.mat !== 'steel')) {
          this.destroyBody(body, meta);
          continue;
        }
      }

      const forceMag = maxForce * falloff * body.mass;
      Matter.Body.applyForce(body, body.position, {
        x: nx * forceMag,
        y: (ny - 0.35) * forceMag,
      });
      Matter.Body.setAngularVelocity(body, body.angularVelocity + (Math.random() - 0.5) * 0.25 * falloff);
    }
  }

  public spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 3,
        vy: -0.5 - Math.random() * 2.5,
        size: 12 + Math.random() * 18,
        color: '#cbd5e1',
        alpha: 0.5,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        gravity: -0.02,
        kind: 'dust',
      });
    }
  }

  public step(dtSec: number): void {
    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dtSec);
      timeScale = 0.42;
    }

    const subSteps = 2;
    const stepMs = (dtSec * 1000 * timeScale) / subSteps;
    for (let i = 0; i < subSteps; i++) {
      Matter.Engine.update(this.engine, Math.min(16.67, stepMs));
    }

    // Water splash check
    if (this.level.waterY) {
      for (const body of Matter.Composite.allBodies(this.engine.world)) {
        const meta = this.bodyMeta.get(body.id);
        if (!meta || meta.isStatic || meta.destroyed) continue;
        if (body.position.y > this.level.waterY && body.speed > 2) {
          if (Math.random() < 0.25) {
            this.particles.push({
              x: body.position.x + (Math.random() - 0.5) * 20,
              y: this.level.waterY,
              vx: (Math.random() - 0.5) * 4,
              vy: -3 - Math.random() * 5,
              size: 5 + Math.random() * 6,
              color: '#e0f2fe',
              alpha: 0.85,
              life: 0.55,
              maxLife: 0.55,
              gravity: 0.28,
              kind: 'splash',
            });
          }
        }
      }
    }

    // Update FX
    this.trauma = Math.max(0, this.trauma - dtSec * 1.4);

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * 0.22 + 4;
      sw.alpha -= dtSec * 2.2;
      if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dtSec;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.alpha = Math.max(0, (p.life / p.maxLife) * 0.9);
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life -= dtSec;
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.32;
      s.angle += s.vAngle;
      s.alpha = Math.max(0, s.life);
      if (s.life <= 0) this.shards.splice(i, 1);
    }
  }

  public getDestructionPercent(): number {
    if (this.totalTargetArea <= 0) return 100;
    let cleared = this.destroyedArea;
    const cy = this.level.clearanceY;

    for (const body of Matter.Composite.allBodies(this.engine.world)) {
      const meta = this.bodyMeta.get(body.id);
      if (!meta || !meta.isTarget || meta.destroyed) continue;

      const tilt = Math.abs(Math.sin(body.angle));
      const disp = Math.hypot(body.position.x - meta.initialX, body.position.y - meta.initialY);

      if (meta.initialY >= cy) {
        // Ground-floor block: only counts when displaced or toppled!
        const frac = Math.min(1, Math.max(0, (disp - 6) / 28) + Math.max(0, (tilt - 0.12) / 0.35));
        cleared += meta.area * frac;
      } else if (body.position.y >= cy) {
        // Upper-floor block fell below the clearance line -> 100% demolished!
        cleared += meta.area;
      } else {
        // Partial credit if it dropped significantly or tipped sideways
        const drop = Math.max(0, body.position.y - meta.initialY);
        const partial = Math.min(0.88, Math.max(0, drop - 5) / 115 + Math.max(0, tilt - 0.08) * 0.45);
        cleared += meta.area * partial;
      }
    }

    return Math.min(100, Math.round((cleared / this.totalTargetArea) * 100));
  }

  public getStandingSummary(): string {
    const cy = this.level.clearanceY;
    let standingCount = 0;
    for (const body of Matter.Composite.allBodies(this.engine.world)) {
      const meta = this.bodyMeta.get(body.id);
      if (!meta || !meta.isTarget || meta.destroyed) continue;
      if (body.position.y < cy) standingCount++;
    }
    if (standingCount === 0) return 'Zone rasée !';
    return `${standingCount} bloc(s) encore au-dessus de la ligne rouge — vise les appuis !`;
  }
}
