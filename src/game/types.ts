export type GamePhase =
  | 'title'
  | 'playing'
  | 'waveClear'
  | 'upgrades'
  | 'inventory'
  | 'shop'
  | 'paused'
  | 'gameOver'
  | 'victory';

export type GameMode = 'openWorld' | 'tower';

export type WorldRegionId = 'hub' | 'bamboo' | 'golden' | 'ice' | 'volcano';

export interface WorldRegionDef {
  id: WorldRegionId;
  floor: number;
  name: string;
  subtitle: string;
  levelMin: number;
  levelMax: number;
  mapColor: string;
  centerX: number;
  centerZ: number;
  bossName?: string;
}

export const WORLD_RADIUS = 96;
export const HUB_RADIUS = 22.5;

export const WORLD_REGIONS: Record<WorldRegionId, WorldRegionDef> = {
  hub: {
    id: 'hub',
    floor: 1,
    name: 'Sakuros Kaimelis',
    subtitle: 'Saugi zona · Gyvybės šaltinis',
    levelMin: 0,
    levelMax: 0,
    mapColor: '#f472b6',
    centerX: 0,
    centerZ: 0,
  },
  bamboo: {
    id: 'bamboo',
    floor: 2,
    name: 'Bambukų Rūkas',
    subtitle: 'Šiaurė · Lygių 1–12 monstrai',
    levelMin: 2,
    levelMax: 12,
    mapColor: '#34d399',
    centerX: 0,
    centerZ: -58,
    bossName: 'Pelkių Sargybinis',
  },
  golden: {
    id: 'golden',
    floor: 3,
    name: 'Auksinė Audra',
    subtitle: 'Rytai · Lygių 12–22 monstrai',
    levelMin: 12,
    levelMax: 22,
    mapColor: '#fbbf24',
    centerX: 58,
    centerZ: 0,
    bossName: 'Auksinis Karalius',
  },
  ice: {
    id: 'ice',
    floor: 4,
    name: 'Ledinė Sostinė',
    subtitle: 'Vakarai · Lygių 24–34 monstrai',
    levelMin: 24,
    levelMax: 34,
    mapColor: '#38bdf8',
    centerX: -58,
    centerZ: 0,
    bossName: 'Ledo Valdovas',
  },
  volcano: {
    id: 'volcano',
    floor: 5,
    name: 'Vulkano Viršūnė',
    subtitle: 'Pietūs · Lygių 36–50 (Bosas)',
    levelMin: 36,
    levelMax: 50,
    mapColor: '#f97316',
    centerX: 0,
    centerZ: 58,
    bossName: 'Bokšto Valdovas (Galutinis Bosas)',
  },
};

export function getRegionAt(x: number, z: number): WorldRegionId {
  const dist = Math.hypot(x, z);
  if (dist <= HUB_RADIUS) return 'hub';
  if (Math.abs(z) >= Math.abs(x)) {
    return z < 0 ? 'bamboo' : 'volcano';
  }
  return x > 0 ? 'golden' : 'ice';
}

export interface WorldStationDef {
  id: 'shop' | 'upgrades' | 'tower';
  label: string;
  hint: string;
  x: number;
  z: number;
  radius: number;
}

export const WORLD_STATIONS: WorldStationDef[] = [
  { id: 'shop', label: 'Parduotuvė', hint: 'Pirk ir parduok įrangą', x: -11.5, z: 5.5, radius: 4.2 },
  { id: 'upgrades', label: 'Tobulinimų aukuras', hint: 'Stiprink kataną ir Luck', x: 11.5, z: 5.5, radius: 4.2 },
  { id: 'tower', label: 'Bokšto portalas', hint: '50 bangų iššūkis', x: 0, z: -15.5, radius: 4.6 },
];

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'enemy' | 'boss' | 'chest';
}

export interface MinimapData {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  regionId: WorldRegionId;
  blips: MinimapBlip[];
}

export interface TowerFloorDef {
  floor: number;
  name: string;
  minWave: number;
  maxWave: number;
  checkpointWave: number;
  topSky: string;
  midSky: string;
  horizonSky: string;
  fogColor: number;
  fogDensity: number;
  floorTint: number;
  cliffTint: number;
  mtNear: number;
  mtFar: number;
  curbTint: number;
  petalTint: number;
}

export const MAX_TOWER_WAVE = 50;
export const CHECKPOINT_WAVES = [1, 10, 20, 30, 40, 50] as const;

export const TOWER_FLOORS: TowerFloorDef[] = [
  {
    floor: 1,
    name: 'Sakuros Šventykla',
    minWave: 1,
    maxWave: 9,
    checkpointWave: 1,
    topSky: '#2b325b',
    midSky: '#9c5b7c',
    horizonSky: '#ffb7a5',
    fogColor: 0xe49d9d,
    fogDensity: 0.0085,
    floorTint: 0xffffff,
    cliffTint: 0x56465b,
    mtNear: 0x6d4c6b,
    mtFar: 0x4c4068,
    curbTint: 0x8e8380,
    petalTint: 0xffffff,
  },
  {
    floor: 2,
    name: 'Bambukų Rūkas',
    minWave: 10,
    maxWave: 19,
    checkpointWave: 10,
    topSky: '#143336',
    midSky: '#2d6a6c',
    horizonSky: '#8fd1c4',
    fogColor: 0x68ada3,
    fogDensity: 0.0115,
    floorTint: 0x8fa89d,
    cliffTint: 0x264240,
    mtNear: 0x2a5452,
    mtFar: 0x1e3b3f,
    curbTint: 0x607a72,
    petalTint: 0xa7f3d0,
  },
  {
    floor: 3,
    name: 'Auksinė Audra',
    minWave: 20,
    maxWave: 29,
    checkpointWave: 20,
    topSky: '#3b2416',
    midSky: '#a85a2a',
    horizonSky: '#fbd38d',
    fogColor: 0xd99b52,
    fogDensity: 0.01,
    floorTint: 0xd4b083,
    cliffTint: 0x5c3a21,
    mtNear: 0x7d4c2a,
    mtFar: 0x593420,
    curbTint: 0x9c7b57,
    petalTint: 0xfde047,
  },
  {
    floor: 4,
    name: 'Ledinė Sostinė',
    minWave: 30,
    maxWave: 39,
    checkpointWave: 30,
    topSky: '#131d3d',
    midSky: '#2f4e85',
    horizonSky: '#bae6fd',
    fogColor: 0x8ab4d9,
    fogDensity: 0.0105,
    floorTint: 0xa8c2db,
    cliffTint: 0x2f4363,
    mtNear: 0x3b5882,
    mtFar: 0x26395c,
    curbTint: 0x7c93b0,
    petalTint: 0xe0f2fe,
  },
  {
    floor: 5,
    name: 'Vulkano Viršūnė',
    minWave: 40,
    maxWave: 50,
    checkpointWave: 40,
    topSky: '#1f0b12',
    midSky: '#6e1d26',
    horizonSky: '#f97316',
    fogColor: 0x6b261e,
    fogDensity: 0.011,
    floorTint: 0x735b5e,
    cliffTint: 0x2b1b1d,
    mtNear: 0x452024,
    mtFar: 0x2c1318,
    curbTint: 0x573b3e,
    petalTint: 0xfb923c,
  },
];

export function getFloorForWave(wave: number): TowerFloorDef {
  for (let i = TOWER_FLOORS.length - 1; i >= 0; i--) {
    if (wave >= TOWER_FLOORS[i].minWave) return TOWER_FLOORS[i];
  }
  return TOWER_FLOORS[0];
}

export function getCheckpointForWave(wave: number): number {
  let best = 1;
  for (const cp of CHECKPOINT_WAVES) {
    if (wave >= cp) best = cp;
  }
  return best;
}

export type BladeId = 'sakura' | 'storm' | 'solar' | 'void';
export type MusicTheme = 'cheerful' | 'heroic' | 'calm';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'rainbow';
export type ItemType =
  | 'weapon'
  | 'helmet'
  | 'armor'
  | 'gloves'
  | 'boots'
  | 'amulet'
  | 'elixir';

export type EquipSlot = Exclude<ItemType, 'elixir'>;

export const MAX_ELIXIR_STACK = 99;

export interface InventoryItem {
  id: string;
  name: string;
  type: ItemType;
  rarity: ItemRarity;
  damageBonus?: number;
  critBonus?: number;
  hpBonus?: number;
  armorDef?: number;
  speedBonus?: number;
  luckBonus?: number;
  healAmount?: number;
  quantity?: number;
  sellValue: number;
}

export interface PickupToast {
  id: number;
  name: string;
  rarity: ItemRarity;
  type: ItemType;
  statText: string;
}

export type UpgradeKey =
  | 'damageLvl'
  | 'speedLvl'
  | 'hpLvl'
  | 'dashLvl'
  | 'critLvl'
  | 'vampLvl'
  | 'spiritLvl'
  | 'manaRegenLvl'
  | 'magicPowerLvl'
  | 'luckLvl';

export interface UpgradeLevels {
  damageLvl: number;
  speedLvl: number;
  hpLvl: number;
  dashLvl: number;
  critLvl: number;
  vampLvl: number;
  spiritLvl: number;
  manaRegenLvl: number;
  magicPowerLvl: number;
  luckLvl: number;
}

export interface SaveData {
  totalShards: number;
  bestWave: number;
  bestScore: number;
  upgrades: UpgradeLevels;
  selectedBlade: BladeId;
  unlockedBlades: BladeId[];
  inventory: InventoryItem[];
  equippedWeaponId: string | null;
  equippedHelmetId: string | null;
  equippedArmorId: string | null;
  equippedGlovesId: string | null;
  equippedBootsId: string | null;
  equippedAmuletId: string | null;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicTheme: MusicTheme;
  checkpointWave: number;
  towerCleared: boolean;
}

export interface BladeSkin {
  id: BladeId;
  name: string;
  description: string;
  cost: number;
  bladeColor: string;
  emissive: string;
  arcColor: string;
  scarfColor: string;
}

export interface UpgradeDef {
  key: UpgradeKey;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  formatValue: (level: number) => string;
}

export interface DamageNumber {
  id: number;
  value: string;
  x: number;
  y: number;
  isCrit: boolean;
  isPlayer: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  hp: number;
  maxHp: number;
  spirit: number;
  maxSpirit: number;
  comboCount: number;
  comboTimer: number;
  wave: number;
  floorNumber: number;
  floorName: string;
  regionId: WorldRegionId;
  regionName: string;
  regionSubtitle: string;
  nearbyStation: WorldStationDef | null;
  minimap: MinimapData | null;
  enemiesRemaining: number;
  enemiesTotal: number;
  shardsRun: number;
  score: number;
  killsRun: number;
  dashCooldownRatio: number; // 0 = ready, 1 = cooling down
  skill2CooldownRatio: number;
  skill3CooldownRatio: number;
  skill4CooldownRatio: number;
  skill5CooldownRatio: number;
  skill2Cost: number;
  skill3Cost: number;
  skill4Cost: number;
  skill5Cost: number;
  elixirCount: number;
  recentPickup: PickupToast | null;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  waveBanner: string | null;
  damageNumbers: DamageNumber[];
  webglError: string | null;
}

export const BLADE_SKINS: BladeSkin[] = [
  {
    id: 'sakura',
    name: 'Sakuros rožinė',
    description: 'Klasikinis šventyklos ašmuo su žiedlapių pėdsaku.',
    cost: 0,
    bladeColor: '#ffd4e6',
    emissive: '#f472b6',
    arcColor: '#fb7185',
    scarfColor: '#e11d48',
  },
  {
    id: 'storm',
    name: 'Audros žydra',
    description: 'Žaibiška kalnų vėjo energija ir mėlynas švytėjimas.',
    cost: 80,
    bladeColor: '#cffafe',
    emissive: '#22d3ee',
    arcColor: '#38bdf8',
    scarfColor: '#0284c7',
  },
  {
    id: 'solar',
    name: 'Saulės auksinė',
    description: 'Saulėlydžio šilumos ašmuo su ryškia auksine aura.',
    cost: 150,
    bladeColor: '#fef3c7',
    emissive: '#f59e0b',
    arcColor: '#fbbf24',
    scarfColor: '#d97706',
  },
  {
    id: 'void',
    name: 'Nakties violetinė',
    description: 'Paslaptinga sutemų dvasia ir gilus ametisto spindesys.',
    cost: 240,
    bladeColor: '#ede9fe',
    emissive: '#a855f7',
    arcColor: '#c084fc',
    scarfColor: '#7e22ce',
  },
];

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'damageLvl',
    name: 'Katanos jėga',
    description: 'Padidina kiekvieno katanos kirčio daromą žalą.',
    maxLevel: 8,
    baseCost: 25,
    costStep: 20,
    formatValue: (lvl) => `${24 + lvl * 8} žala`,
  },
  {
    key: 'speedLvl',
    name: 'Puolimo greitis',
    description: 'Pagreitina 3 kirčių kombinaciją ir atsigavimą.',
    maxLevel: 6,
    baseCost: 30,
    costStep: 25,
    formatValue: (lvl) => `+${lvl * 10}% greičio`,
  },
  {
    key: 'hpLvl',
    name: 'Gyvybių talpa',
    description: 'Padidina maksimalią gyvybę ir atstato dalį jėgų.',
    maxLevel: 8,
    baseCost: 25,
    costStep: 20,
    formatValue: (lvl) => `${100 + lvl * 25} HP`,
  },
  {
    key: 'dashLvl',
    name: 'Šuolio atsigavimas',
    description: 'Sutrumpina šuolio laukimo laiką ir padidina nuotolį.',
    maxLevel: 6,
    baseCost: 30,
    costStep: 25,
    formatValue: (lvl) => `${(1.1 - lvl * 0.1).toFixed(1)} s`,
  },
  {
    key: 'critLvl',
    name: 'Kritinis smūgis',
    description: 'Padidina tikimybę suduoti 1.5× kritinę žalą.',
    maxLevel: 8,
    baseCost: 30,
    costStep: 25,
    formatValue: (lvl) => `+${lvl * 3}% krit.`,
  },
  {
    key: 'vampLvl',
    name: 'Gyvybės siurbimas',
    description: 'Kiekvienas nugalėtas priešas atstato dalį tavo gyvybių.',
    maxLevel: 6,
    baseCost: 40,
    costStep: 32,
    formatValue: (lvl) => `+${lvl * 4} HP / priešą`,
  },
  {
    key: 'spiritLvl',
    name: 'Dvasios banga',
    description: 'Sustiprina Dvasios kirčio žalą ir smūgio spindulį.',
    maxLevel: 8,
    baseCost: 35,
    costStep: 30,
    formatValue: (lvl) => `${60 + lvl * 22} žala`,
  },
  {
    key: 'manaRegenLvl',
    name: 'Dvasios atsigavimas',
    description: 'Greičiau kaupiasi Dvasios energija magijoms leisti.',
    maxLevel: 8,
    baseCost: 30,
    costStep: 24,
    formatValue: (lvl) => `${(2.4 + lvl * 0.9).toFixed(1)} dv./s`,
  },
  {
    key: 'magicPowerLvl',
    name: 'Magijos galia',
    description: 'Stiprina visas 4 magijas (žalą bei gydymą) ir trumpina laukimo laiką.',
    maxLevel: 10,
    baseCost: 45,
    costStep: 35,
    formatValue: (lvl) => `+${lvl * 12}% galia`,
  },
  {
    key: 'luckLvl',
    name: 'Sėkmė (Luck)',
    description: 'Padidina šansą, kad iš monstrų kris ginklai, šarvai, eleksirai ir retesni daiktai.',
    maxLevel: 10,
    baseCost: 25,
    costStep: 22,
    formatValue: (lvl) => `Lygis ${lvl} (+${lvl * 4}% drop)`,
  },
];

export const STORAGE_KEY = 'sakura_blade_save_v1';

export const DEFAULT_SAVE: SaveData = {
  totalShards: 0,
  bestWave: 0,
  bestScore: 0,
  upgrades: {
    damageLvl: 0,
    speedLvl: 0,
    hpLvl: 0,
    dashLvl: 0,
    critLvl: 0,
    vampLvl: 0,
    spiritLvl: 0,
    manaRegenLvl: 0,
    magicPowerLvl: 0,
    luckLvl: 0,
  },
  selectedBlade: 'sakura',
  unlockedBlades: ['sakura'],
  inventory: [],
  equippedWeaponId: null,
  equippedHelmetId: null,
  equippedArmorId: null,
  equippedGlovesId: null,
  equippedBootsId: null,
  equippedAmuletId: null,
  musicEnabled: true,
  sfxEnabled: true,
  musicTheme: 'cheerful',
  checkpointWave: 1,
  towerCleared: false,
};

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number {
  return Math.round(def.baseCost + currentLevel * def.costStep * (1 + currentLevel * 0.12));
}

export function getBladeSkin(id: BladeId): BladeSkin {
  return BLADE_SKINS.find((b) => b.id === id) ?? BLADE_SKINS[0];
}

export function stackElixirsInInventory(items: InventoryItem[]): InventoryItem[] {
  const result: InventoryItem[] = [];
  for (const it of items) {
    if (it.type !== 'elixir') {
      result.push(it);
      continue;
    }
    const rawHeal = it.healAmount ?? 50;
    const normalized: InventoryItem =
      rawHeal >= 150
        ? { ...it, name: 'Didelis eleksiras', rarity: 'legendary', healAmount: 200, sellValue: 20 }
        : rawHeal >= 85
        ? { ...it, name: 'Vidutinis eleksiras', rarity: 'rare', healAmount: 100, sellValue: 10 }
        : { ...it, name: 'Mažas eleksiras', rarity: 'common', healAmount: 50, sellValue: 5 };

    let remaining = Math.max(1, Math.floor(Number(it.quantity) || 1));
    for (const existing of result) {
      if (remaining <= 0) break;
      if (existing.type === 'elixir' && existing.healAmount === normalized.healAmount) {
        const curQty = existing.quantity ?? 1;
        const space = MAX_ELIXIR_STACK - curQty;
        if (space > 0) {
          const add = Math.min(space, remaining);
          existing.quantity = curQty + add;
          remaining -= add;
        }
      }
    }
    while (remaining > 0) {
      const chunk = Math.min(MAX_ELIXIR_STACK, remaining);
      result.push({
        ...normalized,
        id: remaining === (it.quantity ?? 1) ? normalized.id : `${normalized.id}_s${remaining}`,
        quantity: chunk,
      });
      remaining -= chunk;
    }
  }
  return result;
}

function createStarterInventory(): InventoryItem[] {
  return [
    {
      id: 'starter_elixir_small',
      name: 'Mažas eleksiras',
      type: 'elixir',
      rarity: 'common',
      healAmount: 50,
      quantity: 2,
      sellValue: 5,
    },
  ];
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        upgrades: { ...DEFAULT_SAVE.upgrades },
        unlockedBlades: ['sakura'],
        inventory: createStarterInventory(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const upgrades: UpgradeLevels = {
      damageLvl: Number(parsed.upgrades?.damageLvl) || 0,
      speedLvl: Number(parsed.upgrades?.speedLvl) || 0,
      hpLvl: Number(parsed.upgrades?.hpLvl) || 0,
      dashLvl: Number(parsed.upgrades?.dashLvl) || 0,
      critLvl: Number(parsed.upgrades?.critLvl) || 0,
      vampLvl: Number(parsed.upgrades?.vampLvl) || 0,
      spiritLvl: Number(parsed.upgrades?.spiritLvl) || 0,
      manaRegenLvl: Number(parsed.upgrades?.manaRegenLvl) || 0,
      magicPowerLvl: Number(parsed.upgrades?.magicPowerLvl) || 0,
      luckLvl: Number(parsed.upgrades?.luckLvl) || 0,
    };
    const unlocked: BladeId[] = Array.isArray(parsed.unlockedBlades)
      ? Array.from(new Set(['sakura', ...parsed.unlockedBlades.filter((b): b is BladeId => BLADE_SKINS.some((s) => s.id === b))]))
      : ['sakura'];
    const selectedBlade: BladeId =
      parsed.selectedBlade && unlocked.includes(parsed.selectedBlade)
        ? parsed.selectedBlade
        : 'sakura';
    const inventory: InventoryItem[] = Array.isArray(parsed.inventory)
      ? stackElixirsInInventory(
          parsed.inventory.filter((it): it is InventoryItem =>
            Boolean(it && it.id && it.name && it.type && it.rarity)
          )
        )
      : createStarterInventory();
    const equippedWeaponId =
      parsed.equippedWeaponId && inventory.some((i) => i.id === parsed.equippedWeaponId && i.type === 'weapon')
        ? parsed.equippedWeaponId
        : null;
    const equippedHelmetId =
      parsed.equippedHelmetId && inventory.some((i) => i.id === parsed.equippedHelmetId && i.type === 'helmet')
        ? parsed.equippedHelmetId
        : null;
    const equippedArmorId =
      parsed.equippedArmorId && inventory.some((i) => i.id === parsed.equippedArmorId && i.type === 'armor')
        ? parsed.equippedArmorId
        : null;
    const equippedGlovesId =
      parsed.equippedGlovesId && inventory.some((i) => i.id === parsed.equippedGlovesId && i.type === 'gloves')
        ? parsed.equippedGlovesId
        : null;
    const equippedBootsId =
      parsed.equippedBootsId && inventory.some((i) => i.id === parsed.equippedBootsId && i.type === 'boots')
        ? parsed.equippedBootsId
        : null;
    const equippedAmuletId =
      parsed.equippedAmuletId && inventory.some((i) => i.id === parsed.equippedAmuletId && i.type === 'amulet')
        ? parsed.equippedAmuletId
        : null;
    const musicTheme: MusicTheme =
      parsed.musicTheme === 'heroic' || parsed.musicTheme === 'calm' || parsed.musicTheme === 'cheerful'
        ? parsed.musicTheme
        : 'cheerful';
    return {
      totalShards: Math.max(0, Math.floor(Number(parsed.totalShards) || 0)),
      bestWave: Math.max(0, Math.floor(Number(parsed.bestWave) || 0)),
      bestScore: Math.max(0, Math.floor(Number(parsed.bestScore) || 0)),
      upgrades,
      selectedBlade,
      unlockedBlades: unlocked,
      inventory,
      equippedWeaponId,
      equippedHelmetId,
      equippedArmorId,
      equippedGlovesId,
      equippedBootsId,
      equippedAmuletId,
      musicEnabled: parsed.musicEnabled !== false,
      sfxEnabled: parsed.sfxEnabled !== false,
      musicTheme,
      checkpointWave: getCheckpointForWave(Math.max(1, Math.floor(Number(parsed.checkpointWave) || 1))),
      towerCleared: Boolean(parsed.towerCleared),
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      upgrades: { ...DEFAULT_SAVE.upgrades },
      unlockedBlades: ['sakura'],
      inventory: createStarterInventory(),
    };
  }
}

export function saveSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or storage restriction errors
  }
}
