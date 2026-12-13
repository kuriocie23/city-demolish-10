import { LevelDef, BlockDef } from './types';

function makeBuildingFloor(
  x: number,
  baseY: number,
  floors: number,
  cols: number,
  colW: number,
  floorH: number,
  slabH: number,
  matPillar: BlockDef['mat'],
  matSlab: BlockDef['mat'],
  matInfill?: BlockDef['mat'],
  facadeColor?: string
): BlockDef[] {
  const blocks: BlockDef[] = [];
  const totalW = cols * 68;
  const startX = x - totalW / 2;

  for (let f = 0; f < floors; f++) {
    const pillarY = baseY - f * (floorH + slabH) - floorH / 2;
    const slabY = baseY - f * (floorH + slabH) - floorH - slabH / 2;

    for (let c = 0; c <= cols; c++) {
      const px = startX + c * (totalW / cols);
      blocks.push({
        x: px,
        y: pillarY,
        w: colW,
        h: floorH,
        mat: matPillar,
        facadeColor,
      });
    }

    if (matInfill) {
      for (let c = 0; c < cols; c++) {
        const ix = startX + (c + 0.5) * (totalW / cols);
        blocks.push({
          x: ix,
          y: pillarY,
          w: totalW / cols - colW - 4,
          h: floorH - 4,
          mat: matInfill,
          windows: matInfill === 'glass',
          facadeColor,
        });
      }
    }

    blocks.push({
      x,
      y: slabY,
      w: totalW + colW + 10,
      h: slabH,
      mat: matSlab,
      windows: true,
      facadeColor,
    });
  }
  return blocks;
}

export const LEVELS: LevelDef[] = [
  // =========================================================================
  // LEVEL 1: FAKE ISLAND — THE COASTAL LIGHTHOUSE & PIER HUT
  // =========================================================================
  {
    id: 1,
    name: '1. Île du Phare',
    subtitle: 'Fake Island • Sabotage des pilotis',
    biome: 'island',
    mode: 'tnt',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 800,
    waterY: 960,
    tntCount: 2,
    missileCount: 0,
    hint: 'Fais sauter les pilotis côté mer pour coucher le phare sur le cabanon !',
    starThresholds: [72, 86, 95],
    blocks: [
      // Island rocky cliff platform (static)
      { x: 250, y: 940, w: 340, h: 80, mat: 'stone', isStatic: true, isTarget: false },
      // Wooden pier extending over water (static)
      { x: 540, y: 945, w: 260, h: 24, mat: 'wood', isStatic: true, isTarget: false },

      // Lighthouse stilts (4 legs)
      { x: 200, y: 855, w: 22, h: 90, mat: 'wood' },
      { x: 300, y: 855, w: 22, h: 90, mat: 'wood' },
      // Lighthouse deck
      { x: 250, y: 800, w: 145, h: 22, mat: 'stone' },
      // Tapered lighthouse tower (5 stacked sections)
      { x: 250, y: 745, w: 110, h: 88, mat: 'brick', windows: true, facadeColor: '#f8fafc' },
      { x: 250, y: 658, w: 96, h: 86, mat: 'brick', windows: true, facadeColor: '#ef4444' },
      { x: 250, y: 573, w: 82, h: 84, mat: 'brick', windows: true, facadeColor: '#f8fafc' },
      { x: 250, y: 491, w: 68, h: 80, mat: 'brick', windows: true, facadeColor: '#ef4444' },
      // Glass lantern room + cap
      { x: 250, y: 425, w: 58, h: 52, mat: 'glass', windows: true },
      { x: 250, y: 386, w: 72, h: 26, mat: 'steel', facadeColor: '#1e293b' },

      // Explosive barrel on the pier
      { x: 430, y: 910, w: 34, h: 46, mat: 'barrel' },

      // Beach Hut on the pier
      { x: 520, y: 888, w: 20, h: 90, mat: 'wood' },
      { x: 640, y: 888, w: 20, h: 90, mat: 'wood' },
      { x: 580, y: 888, w: 90, h: 86, mat: 'glass', windows: true },
      { x: 580, y: 832, w: 165, h: 22, mat: 'wood', facadeColor: '#f59e0b' },
      { x: 580, y: 800, w: 110, h: 42, mat: 'wood', facadeColor: '#d97706' },
    ],
    slots: [
      { id: 's1', x: 300, y: 855, power: 1.15, label: 'Pilotis Est' },
      { id: 's2', x: 200, y: 855, power: 1.15, label: 'Pilotis Ouest' },
      { id: 's3', x: 250, y: 745, power: 1.05, label: 'Base Phare' },
      { id: 's4', x: 520, y: 888, power: 1.0, label: 'Cabanon' },
    ],
  },

  // =========================================================================
  // LEVEL 2: CHANTIER URBAIN — LA GRUE & L'IMMEUBLE EN CONSTRUCTION
  // =========================================================================
  {
    id: 2,
    name: '2. Grue & Chantier',
    subtitle: 'Zone Urbaine • Chute du contrepoids',
    biome: 'construction',
    mode: 'tnt',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 790,
    tntCount: 2,
    missileCount: 0,
    hint: 'Libère le contrepoids de la grue et sape le pilier central de l’immeuble !',
    starThresholds: [72, 85, 94],
    blocks: [
      // Crane mast (tall steel tower on left)
      { x: 185, y: 905, w: 30, h: 150, mat: 'steel' },
      { x: 185, y: 755, w: 30, h: 150, mat: 'steel' },
      { x: 185, y: 605, w: 30, h: 150, mat: 'steel' },
      // Crane horizontal boom
      { x: 270, y: 515, w: 280, h: 26, mat: 'steel', facadeColor: '#eab308' },
      // Heavy wrecking counterweight hanging on cable
      { id: 'crane_weight', x: 390, y: 590, w: 72, h: 56, mat: 'concrete', facadeColor: '#f59e0b' },

      // 4-story office building under construction
      ...makeBuildingFloor(570, 980, 4, 2, 22, 86, 20, 'concrete', 'concrete', 'glass', '#94a3b8'),
      // Roof HVAC & Barrel
      { x: 525, y: 530, w: 48, h: 36, mat: 'steel' },
      { x: 615, y: 526, w: 34, h: 46, mat: 'barrel' },
    ],
    constraints: [
      {
        id: 'crane_cable',
        bodyBId: 'crane_weight',
        pointA: { x: 390, y: 515 },
        pointB: { x: 0, y: -28 },
        stiffness: 0.9,
        length: 75,
        renderType: 'cable',
      },
    ],
    slots: [
      { id: 's1', x: 390, y: 545, power: 1.0, label: 'Câble Grue', breaksConstraintId: 'crane_cable' },
      { id: 's2', x: 502, y: 935, power: 1.25, label: 'Pilier Gauche' },
      { id: 's3', x: 570, y: 935, power: 1.25, label: 'Pilier Central' },
      { id: 's4', x: 638, y: 935, power: 1.25, label: 'Pilier Droit' },
      { id: 's5', x: 185, y: 905, power: 1.2, label: 'Base Grue' },
    ],
  },

  // =========================================================================
  // LEVEL 3: PORT INDUSTRIEL — LES 3 SILOS EN DOMINO
  // =========================================================================
  {
    id: 3,
    name: '3. Silos du Port',
    subtitle: 'Port Industriel • Effet domino',
    biome: 'harbor',
    mode: 'tnt',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 790,
    waterY: 965,
    tntCount: 2,
    missileCount: 0,
    hint: '2 charges pour 3 silos ! Fais tomber le silo de gauche sur les barils pour déclencher la chaîne.',
    starThresholds: [74, 86, 94],
    blocks: [
      // Dock concrete slab (static)
      { x: 450, y: 965, w: 740, h: 30, mat: 'stone', isStatic: true, isTarget: false },

      // Silo 1 (Left) - on 2 legs
      { x: 190, y: 905, w: 20, h: 90, mat: 'steel' },
      { x: 260, y: 905, w: 20, h: 90, mat: 'steel' },
      { x: 225, y: 848, w: 108, h: 22, mat: 'steel' },
      { x: 225, y: 745, w: 92, h: 180, mat: 'concrete', windows: false, facadeColor: '#cbd5e1' },
      { x: 225, y: 642, w: 102, h: 26, mat: 'steel', facadeColor: '#dc2626' },

      // Explosive barrel between Silo 1 and Silo 2
      { x: 340, y: 926, w: 36, h: 48, mat: 'barrel' },

      // Silo 2 (Center) - tall
      { x: 415, y: 905, w: 20, h: 90, mat: 'steel' },
      { x: 485, y: 905, w: 20, h: 90, mat: 'steel' },
      { x: 450, y: 848, w: 108, h: 22, mat: 'steel' },
      { x: 450, y: 730, w: 92, h: 210, mat: 'concrete', facadeColor: '#94a3b8' },
      { x: 450, y: 612, w: 102, h: 26, mat: 'steel', facadeColor: '#dc2626' },

      // Overhead catwalk linking Silo 2 & 3
      { x: 562, y: 650, w: 150, h: 18, mat: 'steel' },
      { x: 562, y: 926, w: 36, h: 48, mat: 'barrel' },

      // Silo 3 (Right)
      { x: 640, y: 905, w: 20, h: 90, mat: 'steel' },
      { x: 710, y: 905, w: 20, h: 90, mat: 'steel' },
      { x: 675, y: 848, w: 108, h: 22, mat: 'steel' },
      { x: 675, y: 745, w: 92, h: 180, mat: 'concrete', facadeColor: '#cbd5e1' },
      { x: 675, y: 642, w: 102, h: 26, mat: 'steel', facadeColor: '#dc2626' },
    ],
    slots: [
      { id: 's1', x: 260, y: 905, power: 1.25, label: 'Jambe D1' },
      { id: 's2', x: 190, y: 905, power: 1.25, label: 'Jambe G1' },
      { id: 's3', x: 485, y: 905, power: 1.25, label: 'Jambe D2' },
      { id: 's4', x: 640, y: 905, power: 1.25, label: 'Jambe G3' },
      { id: 's5', x: 710, y: 905, power: 1.25, label: 'Jambe D3' },
    ],
  },

  // =========================================================================
  // LEVEL 4: CANYON ROUGE — LE VIADUC FERROVIAIRE & WAGON LOURD
  // =========================================================================
  {
    id: 4,
    name: '4. Viaduc du Canyon',
    subtitle: 'Canyon Rouge • Pont & convoi minier',
    biome: 'canyon',
    mode: 'tnt',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 790,
    tntCount: 3,
    missileCount: 0,
    hint: 'Brise les piles du viaduc pour précipiter les lourds wagons de minerai dans le ravin !',
    starThresholds: [74, 86, 95],
    blocks: [
      // Left and Right canyon ledges (static)
      { x: 90, y: 860, w: 180, h: 240, mat: 'stone', isStatic: true, isTarget: false },
      { x: 810, y: 860, w: 180, h: 240, mat: 'stone', isStatic: true, isTarget: false },

      // Lower trestle piers
      { x: 280, y: 890, w: 36, h: 180, mat: 'stone' },
      { x: 450, y: 890, w: 36, h: 180, mat: 'stone' },
      { x: 620, y: 890, w: 36, h: 180, mat: 'stone' },

      // Mid viaduct deck
      { x: 365, y: 790, w: 205, h: 24, mat: 'brick' },
      { x: 535, y: 790, w: 205, h: 24, mat: 'brick' },

      // Upper wooden trestle + steel rails
      { x: 260, y: 725, w: 26, h: 105, mat: 'wood' },
      { x: 385, y: 725, w: 26, h: 105, mat: 'wood' },
      { x: 515, y: 725, w: 26, h: 105, mat: 'wood' },
      { x: 640, y: 725, w: 26, h: 105, mat: 'wood' },

      // Top rail bridge spans
      { x: 310, y: 662, w: 260, h: 22, mat: 'steel' },
      { x: 590, y: 662, w: 260, h: 22, mat: 'steel' },

      // Heavy ore train cars + dynamite barrel on top!
      { x: 290, y: 612, w: 115, h: 74, mat: 'steel', facadeColor: '#991b1b' },
      { x: 445, y: 626, w: 34, h: 48, mat: 'barrel' },
      { x: 590, y: 612, w: 120, h: 74, mat: 'steel', facadeColor: '#b45309' },
    ],
    slots: [
      { id: 's1', x: 280, y: 890, power: 1.25, label: 'Pile Ouest' },
      { id: 's2', x: 450, y: 890, power: 1.25, label: 'Pile Centre' },
      { id: 's3', x: 620, y: 890, power: 1.25, label: 'Pile Est' },
      { id: 's4', x: 385, y: 725, power: 1.15, label: 'Charpente G' },
      { id: 's5', x: 515, y: 725, power: 1.15, label: 'Charpente D' },
    ],
  },

  // =========================================================================
  // LEVEL 5: MÉTROPOLE NOCTURNE — TOURS JUMELLES (CITY DEMOLISH MISSILES!)
  // =========================================================================
  {
    id: 5,
    name: '5. Tours Jumelles Néon',
    subtitle: 'Métropole • Frappe de missiles guidés',
    biome: 'neon_city',
    mode: 'missile',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 790,
    tntCount: 0,
    missileCount: 3,
    hint: 'Vise librement avec 3 missiles ! Frappe les cœurs vitrés à la base et la passerelle.',
    starThresholds: [74, 87, 95],
    blocks: [
      // Left 6-story skyscraper
      ...makeBuildingFloor(275, 980, 6, 2, 20, 72, 18, 'steel', 'concrete', 'glass', '#38bdf8'),
      // Right 6-story skyscraper
      ...makeBuildingFloor(625, 980, 6, 2, 20, 72, 18, 'steel', 'concrete', 'glass', '#a855f7'),
      // High skybridge linking both towers at floor 4
      { x: 450, y: 610, w: 205, h: 22, mat: 'steel', facadeColor: '#22d3ee' },
      { x: 450, y: 572, w: 165, h: 52, mat: 'glass', windows: true },
      { x: 450, y: 534, w: 195, h: 18, mat: 'steel', facadeColor: '#22d3ee' },
      // Explosive fuel generator on skybridge
      { x: 450, y: 500, w: 36, h: 48, mat: 'barrel' },
    ],
    slots: [],
  },

  // =========================================================================
  // LEVEL 6: GLACIER ARCTIQUE — BOULE DE DÉMOLITION + PLATEFORME PÉTROLIÈRE
  // =========================================================================
  {
    id: 6,
    name: '6. Plateforme Arctique',
    subtitle: 'Glacier • Boulet oscillant + TNT',
    biome: 'arctic',
    mode: 'pendulum_tnt',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 790,
    waterY: 960,
    tntCount: 1,
    missileCount: 0,
    hasPendulum: true,
    pendulum: {
      id: 'wrecking_ball',
      anchorX: 250,
      anchorY: 240,
      length: 340,
      bobRadius: 38,
      startAngle: -1.15,
      label: 'LÂCHER LE BOULET',
    },
    hint: 'Pose 1 TNT sur la plateforme, puis lâche le boulet géant quand il part vers la droite !',
    starThresholds: [72, 85, 94],
    blocks: [
      // Ice shelf on right
      { x: 780, y: 890, w: 220, h: 180, mat: 'ice', isStatic: true, isTarget: false },

      // Offshore rig legs in icy sea
      { x: 430, y: 895, w: 24, h: 170, mat: 'steel' },
      { x: 560, y: 895, w: 24, h: 170, mat: 'steel' },
      { x: 690, y: 895, w: 24, h: 170, mat: 'steel' },

      // Main rig deck
      { x: 560, y: 795, w: 320, h: 26, mat: 'steel', facadeColor: '#f97316' },

      // Upper modules + fuel tanks + derrick tower
      { x: 470, y: 726, w: 92, h: 110, mat: 'concrete', windows: true, facadeColor: '#e2e8f0' },
      { x: 560, y: 756, w: 54, h: 52, mat: 'fuel_tank' },
      { x: 650, y: 726, w: 92, h: 110, mat: 'glass', windows: true },
      { x: 560, y: 660, w: 280, h: 20, mat: 'steel' },

      // Derrick spire
      { x: 520, y: 589, w: 20, h: 120, mat: 'steel' },
      { x: 600, y: 589, w: 20, h: 120, mat: 'steel' },
      { x: 560, y: 518, w: 110, h: 20, mat: 'steel' },
      { x: 560, y: 484, w: 36, h: 48, mat: 'barrel' },

      // Ice boulder perched on right glacier shelf
      { x: 780, y: 756, w: 24, h: 86, mat: 'ice' },
      { x: 780, y: 676, w: 90, h: 72, mat: 'ice' },
    ],
    slots: [
      { id: 's1', x: 430, y: 895, power: 1.3, label: 'Pilier Ouest' },
      { id: 's2', x: 560, y: 895, power: 1.3, label: 'Pilier Centre' },
      { id: 's3', x: 690, y: 895, power: 1.3, label: 'Pilier Est' },
      { id: 's4', x: 565, y: 755, power: 1.15, label: 'Réservoir' },
    ],
  },

  // =========================================================================
  // LEVEL 7: PARC D'ATTRACTIONS — GRANDE ROUE ROULANTE & MONTAGNES RUSSES
  // =========================================================================
  {
    id: 7,
    name: '7. Fête Foraine',
    subtitle: 'Parc Abandonné • Grande roue en fuite',
    biome: 'carnival',
    mode: 'tnt',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 790,
    tntCount: 2,
    missileCount: 0,
    hint: 'Libère l’axe de la Grande Roue pour qu’elle dévale la rampe et pulvérise le grand huit !',
    starThresholds: [73, 86, 94],
    blocks: [
      // Elevated ramp on the left (static)
      { x: 195, y: 895, w: 330, h: 26, mat: 'wood', angle: 0.16, isStatic: true, isTarget: false },

      // Giant rolling Ferris Wheel! (held by axle above the ramp)
      {
        id: 'ferris_wheel',
        x: 175,
        y: 710,
        w: 170,
        h: 170,
        shape: 'circle',
        radius: 85,
        mat: 'steel',
        facadeColor: '#ec4899',
      },

      // Carnival ticket booth + Coaster wooden trestle on right
      { x: 440, y: 927, w: 22, h: 104, mat: 'wood' },
      { x: 530, y: 927, w: 22, h: 104, mat: 'wood' },
      { x: 485, y: 863, w: 125, h: 22, mat: 'wood', facadeColor: '#f43f5e' },
      { x: 485, y: 827, w: 36, h: 48, mat: 'barrel' },

      // Tall rollercoaster wooden structure
      ...makeBuildingFloor(675, 980, 3, 2, 20, 88, 20, 'wood', 'wood', 'glass', '#fb7185'),
      { x: 675, y: 635, w: 185, h: 22, mat: 'steel', facadeColor: '#facc15' },
    ],
    constraints: [
      {
        id: 'wheel_axle',
        bodyBId: 'ferris_wheel',
        pointA: { x: 175, y: 710 },
        pointB: { x: 0, y: 0 },
        stiffness: 0.95,
        length: 0,
        renderType: 'axle',
      },
    ],
    slots: [
      { id: 's1', x: 175, y: 710, power: 0.95, label: 'Axe Roue', breaksConstraintId: 'wheel_axle' },
      { id: 's2', x: 607, y: 936, power: 1.25, label: 'Grand Huit G' },
      { id: 's3', x: 743, y: 936, power: 1.25, label: 'Grand Huit D' },
      { id: 's4', x: 440, y: 925, power: 1.15, label: 'Guichet' },
    ],
  },

  // =========================================================================
  // LEVEL 8: VOLCAN & TEMPLE — PYRAMIDE À PIÈGES (MISSILES)
  // =========================================================================
  {
    id: 8,
    name: '8. Temple du Volcan',
    subtitle: 'Cratère • Pyramide & urnes de magma',
    biome: 'volcano',
    mode: 'missile',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 800,
    tntCount: 0,
    missileCount: 3,
    hint: 'Envoie 3 missiles dans les chambres internes du temple pour faire exploser les urnes de magma !',
    starThresholds: [74, 87, 95],
    blocks: [
      // Stepped Pyramid Tier 1 (base)
      { x: 240, y: 925, w: 40, h: 110, mat: 'stone', facadeColor: '#78716c' },
      { x: 370, y: 925, w: 36, h: 110, mat: 'stone', facadeColor: '#78716c' },
      { x: 530, y: 925, w: 36, h: 110, mat: 'stone', facadeColor: '#78716c' },
      { x: 660, y: 925, w: 40, h: 110, mat: 'stone', facadeColor: '#78716c' },
      // Powder urns inside Tier 1
      { x: 305, y: 952, w: 36, h: 48, mat: 'barrel' },
      { x: 450, y: 952, w: 36, h: 48, mat: 'barrel' },
      { x: 595, y: 952, w: 36, h: 48, mat: 'barrel' },
      { x: 450, y: 856, w: 470, h: 28, mat: 'stone', facadeColor: '#57534e' },

      // Stepped Pyramid Tier 2
      { x: 295, y: 790, w: 34, h: 100, mat: 'stone', facadeColor: '#78716c' },
      { x: 450, y: 790, w: 34, h: 100, mat: 'stone', facadeColor: '#78716c' },
      { x: 605, y: 790, w: 34, h: 100, mat: 'stone', facadeColor: '#78716c' },
      { x: 372, y: 814, w: 36, h: 48, mat: 'barrel' },
      { x: 528, y: 814, w: 36, h: 48, mat: 'barrel' },
      { x: 450, y: 726, w: 350, h: 28, mat: 'stone', facadeColor: '#57534e' },

      // Stepped Pyramid Tier 3 + Altar
      { x: 355, y: 665, w: 32, h: 90, mat: 'stone', facadeColor: '#a8a29e' },
      { x: 545, y: 665, w: 32, h: 90, mat: 'stone', facadeColor: '#a8a29e' },
      { x: 450, y: 608, w: 230, h: 26, mat: 'stone', facadeColor: '#d97706' },
      { x: 450, y: 562, w: 96, h: 66, mat: 'glass', windows: true },
      { x: 450, y: 516, w: 120, h: 24, mat: 'stone', facadeColor: '#f59e0b' },
    ],
    slots: [],
  },

  // =========================================================================
  // LEVEL 9: BARRAGE HYDROÉLECTRIQUE — BRÈCHE & AVALANCHE DE ROCHERS
  // =========================================================================
  {
    id: 9,
    name: '9. Barrage Alpin',
    subtitle: 'Vallée • Rupture & crue de rochers',
    biome: 'dam',
    mode: 'tnt',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 800,
    waterY: 965,
    tntCount: 3,
    missileCount: 0,
    hint: 'Perce le mur du barrage pour libérer les énormes blocs sur la centrale en contrebas !',
    starThresholds: [72, 85, 94],
    blocks: [
      // Elevated reservoir basin floor (static)
      { x: 165, y: 790, w: 330, h: 30, mat: 'stone', isStatic: true, isTarget: false },
      { x: 35, y: 650, w: 50, h: 310, mat: 'stone', isStatic: true, isTarget: false },

      // Trapped giant reservoir boulders ready to surge right!
      { x: 125, y: 725, w: 80, h: 80, shape: 'circle', radius: 40, mat: 'stone' },
      { x: 215, y: 725, w: 76, h: 76, shape: 'circle', radius: 38, mat: 'stone' },
      { x: 165, y: 635, w: 84, h: 84, shape: 'circle', radius: 42, mat: 'stone' },
      { x: 235, y: 635, w: 70, h: 70, shape: 'circle', radius: 35, mat: 'stone' },

      // Concrete Dam Wall holding them back
      { x: 315, y: 720, w: 46, h: 110, mat: 'concrete' },
      { x: 315, y: 610, w: 42, h: 110, mat: 'concrete' },
      { x: 315, y: 505, w: 38, h: 100, mat: 'concrete' },

      // Turbine Powerhouse down in the valley (right side)
      ...makeBuildingFloor(640, 980, 3, 2, 22, 82, 20, 'concrete', 'steel', 'glass', '#38bdf8'),
      { x: 505, y: 926, w: 36, h: 48, mat: 'barrel' },
      { x: 640, y: 635, w: 120, h: 45, mat: 'fuel_tank' },
    ],
    slots: [
      { id: 's1', x: 315, y: 720, power: 1.35, label: 'Base Barrage' },
      { id: 's2', x: 315, y: 610, power: 1.3, label: 'Milieu Barrage' },
      { id: 's3', x: 572, y: 938, power: 1.25, label: 'Centrale G' },
      { id: 's4', x: 708, y: 938, power: 1.25, label: 'Centrale D' },
      { id: 's5', x: 640, y: 635, power: 1.2, label: 'Transformateur' },
    ],
  },

  // =========================================================================
  // LEVEL 10: BASE SPATIALE — FUSÉE GÉANTE & TOUR DE LANCEMENT (FINALE!)
  // =========================================================================
  {
    id: 10,
    name: '10. Pas de Tir Orbital',
    subtitle: 'Base Spatiale • Combo Ultime',
    biome: 'spaceport',
    mode: 'combo',
    worldWidth: 900,
    worldHeight: 1150,
    groundY: 980,
    clearanceY: 790,
    tntCount: 2,
    missileCount: 2,
    hint: '1) Pose 2 TNT sur les réservoirs et la tour, 2) Déclenche, puis achève la fusée avec 2 missiles !',
    starThresholds: [75, 88, 96],
    blocks: [
      // Launchpad concrete apron (static)
      { x: 450, y: 965, w: 780, h: 30, mat: 'stone', isStatic: true, isTarget: false },

      // Left Umbilical Gantry Tower (5 levels)
      ...makeBuildingFloor(245, 950, 4, 1, 22, 92, 18, 'steel', 'steel', undefined, '#ef4444'),
      // Heavy Gantry Swing Arm pointing at rocket
      { id: 'gantry_arm', x: 365, y: 555, w: 170, h: 24, mat: 'steel', facadeColor: '#f59e0b' },

      // Giant 3-Stage Space Rocket (Center)
      { x: 445, y: 905, w: 22, h: 90, mat: 'steel' },
      { x: 515, y: 905, w: 22, h: 90, mat: 'steel' },
      { x: 480, y: 848, w: 110, h: 22, mat: 'steel' },
      // Stage 1 Booster
      { x: 480, y: 745, w: 86, h: 180, mat: 'rocket_hull', facadeColor: '#f8fafc' },
      // Stage 2 Core
      { x: 480, y: 590, w: 74, h: 126, mat: 'rocket_hull', facadeColor: '#e2e8f0' },
      // Nosecone Payload
      { x: 480, y: 475, w: 58, h: 98, mat: 'glass', windows: true },

      // Liquid Fuel Tanks & Control Bunker on right
      { x: 650, y: 905, w: 78, h: 86, mat: 'fuel_tank' },
      { x: 755, y: 905, w: 78, h: 86, mat: 'fuel_tank' },
      { x: 702, y: 848, w: 200, h: 22, mat: 'concrete' },
      { x: 702, y: 785, w: 155, h: 100, mat: 'glass', windows: true },
      { x: 702, y: 722, w: 185, h: 22, mat: 'concrete' },
    ],
    constraints: [
      {
        id: 'gantry_clamp',
        bodyBId: 'gantry_arm',
        pointA: { x: 295, y: 555 },
        pointB: { x: -70, y: 0 },
        stiffness: 0.95,
        length: 0,
        renderType: 'clamp',
      },
    ],
    slots: [
      { id: 's1', x: 211, y: 904, power: 1.25, label: 'Base Tour', breaksConstraintId: 'gantry_clamp' },
      { id: 's2', x: 445, y: 905, power: 1.25, label: 'Clamp Fusée' },
      { id: 's3', x: 650, y: 905, power: 1.35, label: 'Réservoir LOX' },
      { id: 's4', x: 755, y: 905, power: 1.35, label: 'Réservoir H2' },
    ],
  },
];
