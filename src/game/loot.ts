import { EnemyKind } from './models';
import {
  EquipSlot,
  InventoryItem,
  ItemRarity,
  ItemType,
  MAX_ELIXIR_STACK,
  SaveData,
} from './types';

export const MAX_INVENTORY_SIZE = 100;

export const EQUIP_SLOT_META: Record<EquipSlot, { label: string; saveKey: keyof SaveData }> = {
  weapon: { label: 'Ginklas', saveKey: 'equippedWeaponId' },
  helmet: { label: 'Šalmas', saveKey: 'equippedHelmetId' },
  armor: { label: 'Šarvai', saveKey: 'equippedArmorId' },
  gloves: { label: 'Pirštinės', saveKey: 'equippedGlovesId' },
  boots: { label: 'Batai', saveKey: 'equippedBootsId' },
  amulet: { label: 'Amuletas', saveKey: 'equippedAmuletId' },
};

export const ITEM_TYPE_LABEL: Record<ItemType, string> = {
  weapon: 'Ginklas',
  helmet: 'Šalmas',
  armor: 'Šarvai',
  gloves: 'Pirštinės',
  boots: 'Batai',
  amulet: 'Amuletas',
  elixir: 'Eleksiras',
};

export interface RarityMeta {
  id: ItemRarity;
  label: string;
  color: string;
  hex: number;
  borderClass: string;
  textClass: string;
  bgClass: string;
  powerMult: number;
}

export const RARITY_META: Record<ItemRarity, RarityMeta> = {
  common: {
    id: 'common',
    label: 'Paprastas',
    color: '#cbd5e1',
    hex: 0xcbd5e1,
    borderClass: 'border-white/20',
    textClass: 'text-[#e2e8f0]',
    bgClass: 'bg-[#252336]',
    powerMult: 1.0,
  },
  rare: {
    id: 'rare',
    label: 'Retas',
    color: '#38bdf8',
    hex: 0x38bdf8,
    borderClass: 'border-[#38bdf8]/65',
    textClass: 'text-[#7dd3fc]',
    bgClass: 'bg-[#1a293d]',
    powerMult: 1.55,
  },
  epic: {
    id: 'epic',
    label: 'Epinis',
    color: '#c084fc',
    hex: 0xc084fc,
    borderClass: 'border-[#c084fc]/75',
    textClass: 'text-[#d8b4fe]',
    bgClass: 'bg-[#291d3b]',
    powerMult: 2.25,
  },
  legendary: {
    id: 'legendary',
    label: 'Legendinis',
    color: '#fbbf24',
    hex: 0xfbbf24,
    borderClass: 'border-[#fbbf24]/85',
    textClass: 'text-[#fde047]',
    bgClass: 'bg-[#332717]',
    powerMult: 3.25,
  },
  rainbow: {
    id: 'rainbow',
    label: 'Vaivorykštinis',
    color: '#f472b6',
    hex: 0x38f9d7,
    borderClass: 'rainbow-card',
    textClass: 'rainbow-text font-bold',
    bgClass: 'bg-[#211738]',
    powerMult: 4.85,
  },
};

export interface RarityOdds {
  common: number;
  rare: number;
  epic: number;
  legendary: number;
  rainbow: number;
}

export function getRarityOdds(luckLvl: number): RarityOdds {
  const l = Math.max(0, Math.min(20, luckLvl));
  const rainbow = Math.round(0.4 + Math.min(10, l * 0.55));
  const legendary = Math.round(2 + Math.min(22, l * 1.45));
  const epic = Math.round(7 + Math.min(28, l * 2.0));
  const rare = Math.round(24 + Math.min(20, l * 1.0));
  const common = Math.max(5, 100 - rainbow - legendary - epic - rare);
  const total = common + rare + epic + legendary + rainbow;
  const cPct = Math.round((common / total) * 100);
  const rPct = Math.round((rare / total) * 100);
  const ePct = Math.round((epic / total) * 100);
  const lPct = Math.round((legendary / total) * 100);
  return {
    common: cPct,
    rare: rPct,
    epic: ePct,
    legendary: lPct,
    rainbow: Math.max(1, 100 - cPct - rPct - ePct - lPct),
  };
}

export function getLootDropChance(luckLvl: number, kind: EnemyKind): number {
  const l = Math.max(0, Math.min(20, luckLvl));
  if (kind === 'boss') return 1.0;
  if (kind === 'tengu') return Math.min(0.98, 0.58 + l * 0.04);
  return Math.min(0.75, 0.28 + l * 0.04);
}

const NAMES: Record<Exclude<ItemType, 'elixir'>, Record<ItemRarity, string[]>> = {
  weapon: {
    common: ['Geležinė katana', 'Šventyklos ašmuo', 'Plieninis wakizashi'],
    rare: ['Vėjo dvasios katana', 'Mėnulio ašmuo', 'Audros odachi'],
    epic: ['Sakuros žaibo katana', 'Drakono iltis', 'Sutemų ašmenys'],
    legendary: ['Amžinosios Sakuros katana', 'Dangaus valdovo odachi', 'Saulėlydžio šviesa'],
    rainbow: ['Vaivorykštės dievybės katana', 'Prizminis dangaus odachi', 'Visatos ašmenys'],
  },
  helmet: {
    common: ['Odinis kabuto', 'Kario kaukė', 'Geležinis šalmas'],
    rare: ['Sidabro pusmėnulio kabuto', 'Vėjo sargo šalmas', 'Bronzinė menpo kaukė'],
    epic: ['Oni ragų kabuto', 'Ametisto šalmas', 'Nakties medžiotojo šalmas'],
    legendary: ['Imperatoriaus karūnos kabuto', 'Auksinio drakono šalmas', 'Sakuros šventojo šalmas'],
    rainbow: ['Vaivorykštės dievo karūna', 'Prizminio drakono kabuto', 'Dangaus aureolės šalmas'],
  },
  armor: {
    common: ['Odiniai šarvai', 'Sargo krūtinėlė', 'Tvirtintas haori'],
    rare: ['Bronziniai o-yoroi šarvai', 'Sidabro lamelės šarvai', 'Vėjo kario šarvai'],
    epic: ['Demonų žudiko šarvai', 'Ametisto do-maru', 'Nakties plieno šarvai'],
    legendary: ['Imperatoriaus odos šarvai', 'Auksinio drakono šarvai', 'Sakuros šventoji mantija'],
    rainbow: ['Vaivorykštės dievybės šarvai', 'Prizminė dangaus mantija', 'Amžinoji vaivorykštės o-yoroi'],
  },
  gloves: {
    common: ['Odinės pirštinės', 'Medžiaginės kote', 'Kario riešinės'],
    rare: ['Šarvuotos kote pirštinės', 'Žalvarinės pirštinės', 'Greičio pirštinės'],
    epic: ['Žaibo nagų pirštinės', 'Tamsos odos kote', 'Sakuros rankovės'],
    legendary: ['Dangaus kalvio pirštinės', 'Drakono letenų kote', 'Amžinosios galios pirštinės'],
    rainbow: ['Vaivorykštės žvaigždžių kote', 'Prizminės galios pirštinės', 'Dangaus šviesos rankovės'],
  },
  boots: {
    common: ['Odiniai batai', 'Kelioniniai tabi', 'Sargo auliniai'],
    rare: ['Vėjo žingsnio batai', 'Bronziniai suneate', 'Žirgo greičio batai'],
    epic: ['Šešėlio šokėjo batai', 'Žaibo auliniai', 'Sakuros šuolio batai'],
    legendary: ['Dangaus vėjo batai', 'Auksiniai greičio batai', 'Amžinojo žingsnio tabi'],
    rainbow: ['Vaivorykštės žaibo batai', 'Prizminiai vėjo suneate', 'Dangaus skriejimo tabi'],
  },
  amulet: {
    common: ['Medinis talismanas', 'Šventyklos pakabukas', 'Sėkmės moneta'],
    rare: ['Krištolo amuletas', 'Mėnulio žiedas', 'Sakuros akmuo'],
    epic: ['Kitsunės uodegos talismanas', 'Drakono ašara', 'Dvasios medalionas'],
    legendary: ['Saulės deivės amuletas', 'Amžinosios sėkmės relikvija', 'Imperatoriaus sielos akmuo'],
    rainbow: ['Vaivorykštės sielos relikvija', 'Prizminė dangaus širdis', 'Visatos sėkmės amuletas'],
  },
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function rollRarity(luckLvl: number, guaranteedMin?: ItemRarity): ItemRarity {
  const odds = getRarityOdds(luckLvl);
  const r = Math.random() * 100;
  let result: ItemRarity = 'common';
  if (r < odds.rainbow) {
    result = 'rainbow';
  } else if (r < odds.rainbow + odds.legendary) {
    result = 'legendary';
  } else if (r < odds.rainbow + odds.legendary + odds.epic) {
    result = 'epic';
  } else if (r < odds.rainbow + odds.legendary + odds.epic + odds.rare) {
    result = 'rare';
  }

  if (guaranteedMin) {
    const order: ItemRarity[] = ['common', 'rare', 'epic', 'legendary', 'rainbow'];
    if (order.indexOf(result) < order.indexOf(guaranteedMin)) {
      return guaranteedMin;
    }
  }
  return result;
}

let lootSeq = 1;

export function generateLootItem(
  wave: number,
  luckLvl: number,
  enemyKind: EnemyKind,
  forcedType?: ItemType,
  forcedMinRarity?: ItemRarity
): InventoryItem {
  let rarity: ItemRarity;
  if (enemyKind === 'boss' && !forcedMinRarity) {
    // Bosses ALWAYS drop Legendary or even better Rainbow!
    const rainbowChance = Math.min(0.68, 0.3 + Math.max(0, luckLvl) * 0.03 + (wave >= 50 ? 0.35 : 0));
    rarity = Math.random() < rainbowChance ? 'rainbow' : 'legendary';
  } else if (forcedMinRarity === 'legendary' || forcedMinRarity === 'rainbow') {
    rarity = rollRarity(luckLvl + 3, forcedMinRarity);
  } else {
    rarity = rollRarity(
      luckLvl + (enemyKind === 'boss' ? 4 : enemyKind === 'tengu' ? 1 : 0),
      forcedMinRarity
    );
  }
  const meta = RARITY_META[rarity];

  let type: ItemType;
  if (forcedType) {
    type = forcedType;
  } else {
    // Reduced elixir drop chance: mostly equipment drops, occasional elixir
    const pool: ItemType[] = [
      'weapon',
      'helmet',
      'armor',
      'gloves',
      'boots',
      'amulet',
      'weapon',
      'armor',
      'helmet',
      'gloves',
      'boots',
      'amulet',
      'elixir',
    ];
    type = pick(pool);
  }

  const waveScale = 1 + Math.max(0, wave - 1) * 0.14;
  const id = `item_${Date.now().toString(36)}_${(lootSeq++).toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const sellValue = Math.round((8 + wave * 2) * meta.powerMult);

  if (type === 'weapon') {
    const damageBonus = Math.max(4, Math.round((7 + Math.random() * 5) * meta.powerMult * waveScale));
    const critBase =
      rarity === 'rainbow' ? 0.24 : rarity === 'legendary' ? 0.16 : rarity === 'epic' ? 0.11 : rarity === 'rare' ? 0.06 : 0.02;
    const critBonus = Math.round((critBase + Math.random() * 0.03) * 100) / 100;
    return { id, name: pick(NAMES.weapon[rarity]), type, rarity, damageBonus, critBonus, sellValue };
  }

  if (type === 'helmet') {
    const hpBonus = Math.max(10, Math.round((14 + Math.random() * 10) * meta.powerMult * waveScale));
    const defBase =
      rarity === 'rainbow' ? 0.16 : rarity === 'legendary' ? 0.12 : rarity === 'epic' ? 0.08 : rarity === 'rare' ? 0.05 : 0.02;
    const armorDef = Math.round((defBase + Math.random() * 0.02) * 100) / 100;
    const critBonus = rarity === 'rainbow' ? 0.08 : rarity === 'legendary' ? 0.05 : rarity === 'epic' ? 0.03 : 0;
    return { id, name: pick(NAMES.helmet[rarity]), type, rarity, hpBonus, armorDef, critBonus, sellValue };
  }

  if (type === 'armor') {
    const hpBonus = Math.max(18, Math.round((24 + Math.random() * 14) * meta.powerMult * waveScale));
    const defBase =
      rarity === 'rainbow' ? 0.26 : rarity === 'legendary' ? 0.2 : rarity === 'epic' ? 0.14 : rarity === 'rare' ? 0.08 : 0.04;
    const armorDef = Math.round((defBase + Math.random() * 0.03) * 100) / 100;
    return { id, name: pick(NAMES.armor[rarity]), type, rarity, hpBonus, armorDef, sellValue };
  }

  if (type === 'gloves') {
    const damageBonus = Math.max(2, Math.round((3 + Math.random() * 4) * meta.powerMult * waveScale));
    const speedBonus =
      rarity === 'rainbow' ? 22 : rarity === 'legendary' ? 14 : rarity === 'epic' ? 10 : rarity === 'rare' ? 6 : 3;
    const critBonus =
      rarity === 'rainbow' ? 0.1 : rarity === 'legendary' ? 0.06 : rarity === 'epic' ? 0.04 : rarity === 'rare' ? 0.02 : 0.01;
    return { id, name: pick(NAMES.gloves[rarity]), type, rarity, damageBonus, speedBonus, critBonus, sellValue };
  }

  if (type === 'boots') {
    const hpBonus = Math.max(8, Math.round((10 + Math.random() * 8) * meta.powerMult * waveScale));
    const speedBonus =
      rarity === 'rainbow' ? 26 : rarity === 'legendary' ? 18 : rarity === 'epic' ? 12 : rarity === 'rare' ? 7 : 4;
    const defBase =
      rarity === 'rainbow' ? 0.12 : rarity === 'legendary' ? 0.08 : rarity === 'epic' ? 0.05 : rarity === 'rare' ? 0.03 : 0.01;
    return { id, name: pick(NAMES.boots[rarity]), type, rarity, hpBonus, speedBonus, armorDef: defBase, sellValue };
  }

  if (type === 'amulet') {
    const luckBonus =
      rarity === 'rainbow' ? 6 : rarity === 'legendary' ? 4 : rarity === 'epic' ? 3 : rarity === 'rare' ? 2 : 1;
    const critBonus =
      rarity === 'rainbow' ? 0.12 : rarity === 'legendary' ? 0.08 : rarity === 'epic' ? 0.05 : rarity === 'rare' ? 0.03 : 0.01;
    const hpBonus = Math.round(12 * meta.powerMult * waveScale);
    return { id, name: pick(NAMES.amulet[rarity]), type, rarity, luckBonus, critBonus, hpBonus, sellValue };
  }

  // Exactly 3 elixir sizes: Small (50 HP), Medium (100 HP), Large (200 HP)
  const tier: { name: string; rarity: ItemRarity; healAmount: number; sellValue: number } =
    rarity === 'legendary' || rarity === 'rainbow'
      ? { name: 'Didelis eleksiras', rarity: 'legendary', healAmount: 200, sellValue: 20 }
      : rarity === 'rare' || rarity === 'epic'
      ? { name: 'Vidutinis eleksiras', rarity: 'rare', healAmount: 100, sellValue: 10 }
      : { name: 'Mažas eleksiras', rarity: 'common', healAmount: 50, sellValue: 5 };
  return {
    id,
    name: tier.name,
    type: 'elixir',
    rarity: tier.rarity,
    healAmount: tier.healAmount,
    quantity: 1,
    sellValue: tier.sellValue,
  };
}

export function getElixirTotalCount(inventory: InventoryItem[]): number {
  return inventory.reduce((sum, it) => (it.type === 'elixir' ? sum + (it.quantity ?? 1) : sum), 0);
}

export function getElixirCountByHeal(inventory: InventoryItem[], healAmount: number): number {
  return inventory.reduce(
    (sum, it) => (it.type === 'elixir' && (it.healAmount ?? 50) === healAmount ? sum + (it.quantity ?? 1) : sum),
    0
  );
}

export function canAddItemToInventory(
  inventory: InventoryItem[],
  item: InventoryItem,
  maxSlots = MAX_INVENTORY_SIZE
): boolean {
  if (item.type === 'elixir') {
    const heal = item.healAmount ?? 50;
    const hasRoomInStack = inventory.some(
      (it) => it.type === 'elixir' && (it.healAmount ?? 50) === heal && (it.quantity ?? 1) < MAX_ELIXIR_STACK
    );
    if (hasRoomInStack) return true;
  }
  return inventory.length < maxSlots;
}

export function addItemToInventory(
  inventory: InventoryItem[],
  item: InventoryItem,
  maxSlots = MAX_INVENTORY_SIZE
): { nextInventory: InventoryItem[]; added: boolean } {
  if (item.type === 'elixir') {
    const heal = item.healAmount ?? 50;
    let remaining = Math.max(1, item.quantity ?? 1);
    const next = inventory.map((it) => {
      if (remaining > 0 && it.type === 'elixir' && (it.healAmount ?? 50) === heal) {
        const curQty = it.quantity ?? 1;
        const space = MAX_ELIXIR_STACK - curQty;
        if (space > 0) {
          const add = Math.min(space, remaining);
          remaining -= add;
          return { ...it, quantity: curQty + add };
        }
      }
      return it;
    });
    if (remaining > 0) {
      if (next.length >= maxSlots) {
        return { nextInventory: next, added: remaining < (item.quantity ?? 1) };
      }
      next.push({ ...item, quantity: Math.min(MAX_ELIXIR_STACK, remaining) });
    }
    return { nextInventory: next, added: true };
  }

  if (inventory.length >= maxSlots) {
    return { nextInventory: inventory, added: false };
  }
  return { nextInventory: [...inventory, item], added: true };
}

export function consumeElixirFromInventory(
  inventory: InventoryItem[],
  elixirId: string
): InventoryItem[] {
  const idx = inventory.findIndex((it) => it.id === elixirId);
  if (idx < 0) return inventory;
  const target = inventory[idx];
  const qty = target.quantity ?? 1;
  if (target.type === 'elixir' && qty > 1) {
    const next = [...inventory];
    next[idx] = { ...target, quantity: qty - 1 };
    return next;
  }
  return inventory.filter((it) => it.id !== elixirId);
}

export function getItemPowerScore(item: InventoryItem): number {
  const rBoost =
    item.rarity === 'rainbow'
      ? 90
      : item.rarity === 'legendary'
      ? 40
      : item.rarity === 'epic'
      ? 24
      : item.rarity === 'rare'
      ? 12
      : 0;
  return (
    (item.damageBonus ?? 0) * 3.2 +
    (item.critBonus ?? 0) * 260 +
    (item.hpBonus ?? 0) * 0.75 +
    (item.armorDef ?? 0) * 320 +
    (item.speedBonus ?? 0) * 2.2 +
    (item.luckBonus ?? 0) * 20 +
    rBoost
  );
}

export function findBestEquipmentIds(inventory: InventoryItem[]): Record<EquipSlot, string | null> {
  const slots: EquipSlot[] = ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'amulet'];
  const result = {} as Record<EquipSlot, string | null>;
  for (const slot of slots) {
    const candidates = inventory.filter((it) => it.type === slot);
    if (candidates.length === 0) {
      result[slot] = null;
    } else {
      candidates.sort((a, b) => getItemPowerScore(b) - getItemPowerScore(a));
      result[slot] = candidates[0].id;
    }
  }
  return result;
}

export function formatItemStats(item: InventoryItem): string {
  if (item.type === 'elixir') return `Atstato +${item.healAmount ?? 45} HP`;
  const parts: string[] = [];
  if (item.damageBonus) parts.push(`+${item.damageBonus} jėga`);
  if (item.hpBonus) parts.push(`+${item.hpBonus} HP`);
  if (item.armorDef) parts.push(`${Math.round(item.armorDef * 100)}% gyn.`);
  if (item.critBonus) parts.push(`+${Math.round(item.critBonus * 100)}% krit.`);
  if (item.speedBonus) parts.push(`+${item.speedBonus}% greit.`);
  if (item.luckBonus) parts.push(`+${item.luckBonus} Luck`);
  return parts.join(' · ');
}

export interface EquippedStats {
  weapon: InventoryItem | null;
  helmet: InventoryItem | null;
  armor: InventoryItem | null;
  gloves: InventoryItem | null;
  boots: InventoryItem | null;
  amulet: InventoryItem | null;
  damageBonus: number;
  critBonus: number;
  hpBonus: number;
  armorDef: number;
  speedBonus: number;
  luckBonus: number;
  elixirCount: number;
}

export function getEquippedStats(save: SaveData): EquippedStats {
  const find = (id: string | null, type: EquipSlot) =>
    id ? save.inventory.find((i) => i.id === id && i.type === type) ?? null : null;

  const weapon = find(save.equippedWeaponId, 'weapon');
  const helmet = find(save.equippedHelmetId, 'helmet');
  const armor = find(save.equippedArmorId, 'armor');
  const gloves = find(save.equippedGlovesId, 'gloves');
  const boots = find(save.equippedBootsId, 'boots');
  const amulet = find(save.equippedAmuletId, 'amulet');

  const all = [weapon, helmet, armor, gloves, boots, amulet].filter(
    (x): x is InventoryItem => x !== null
  );

  return {
    weapon,
    helmet,
    armor,
    gloves,
    boots,
    amulet,
    damageBonus: all.reduce((s, i) => s + (i.damageBonus ?? 0), 0),
    critBonus: all.reduce((s, i) => s + (i.critBonus ?? 0), 0),
    hpBonus: all.reduce((s, i) => s + (i.hpBonus ?? 0), 0),
    armorDef: Math.min(0.65, all.reduce((s, i) => s + (i.armorDef ?? 0), 0)),
    speedBonus: all.reduce((s, i) => s + (i.speedBonus ?? 0), 0),
    luckBonus: all.reduce((s, i) => s + (i.luckBonus ?? 0), 0),
    elixirCount: getElixirTotalCount(save.inventory),
  };
}

export interface ShopListing {
  id: string;
  item: InventoryItem;
  price: number;
}

export function generateShopStock(wave: number, luckLvl: number): ShopListing[] {
  const safeWave = Math.max(1, wave);
  const ts = Date.now().toString(36);
  const items: InventoryItem[] = [
    generateLootItem(safeWave, luckLvl + 1, 'tengu', 'armor'),
    generateLootItem(safeWave, luckLvl + 1, 'tengu', 'helmet'),
    generateLootItem(safeWave, luckLvl + 1, 'tengu', 'gloves'),
    generateLootItem(safeWave, luckLvl + 1, 'tengu', 'weapon', 'rare'),
    generateLootItem(safeWave, luckLvl + 1, 'tengu', 'boots'),
    generateLootItem(safeWave, luckLvl + 1, 'tengu', 'amulet'),
    {
      id: `shop_elx_s_${ts}`,
      name: 'Mažas eleksiras',
      type: 'elixir',
      rarity: 'common',
      healAmount: 50,
      quantity: 1,
      sellValue: 5,
    },
    {
      id: `shop_elx_m_${ts}`,
      name: 'Vidutinis eleksiras',
      type: 'elixir',
      rarity: 'rare',
      healAmount: 100,
      quantity: 1,
      sellValue: 10,
    },
    {
      id: `shop_elx_l_${ts}`,
      name: 'Didelis eleksiras',
      type: 'elixir',
      rarity: 'legendary',
      healAmount: 200,
      quantity: 1,
      sellValue: 20,
    },
  ];
  return items.map((item, idx) => ({
    id: `shop_${idx}_${item.id}`,
    item,
    price:
      item.type === 'elixir'
        ? item.healAmount === 200
          ? 48
          : item.healAmount === 100
          ? 26
          : 14
        : Math.max(24, Math.round(item.sellValue * 2.8)),
  }));
}
