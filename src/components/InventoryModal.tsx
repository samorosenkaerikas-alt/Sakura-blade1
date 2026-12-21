import { useState } from 'react';
import {
  Crown,
  FlaskConical,
  Footprints,
  Gem,
  Hand,
  Shield,
  Sparkles,
  Store,
  Swords,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  EQUIP_SLOT_META,
  formatItemStats,
  getEquippedStats,
  getRarityOdds,
  ITEM_TYPE_LABEL,
  MAX_INVENTORY_SIZE,
  RARITY_META,
} from '../game/loot';
import { EquipSlot, ItemType, SaveData } from '../game/types';
import { HeroPreview3D } from './HeroPreview3D';

interface InventoryModalProps {
  save: SaveData;
  currentHp: number;
  maxHp: number;
  onEquipSlot: (slot: EquipSlot, id: string | null) => void;
  onEquipBest: () => void;
  onUseElixir: (id: string) => void;
  onSellItem: (id: string) => void;
  onSellCommon: () => void;
  onOpenShop: () => void;
  onOpenUpgrades?: () => void;
  onClose: () => void;
}

type FilterKey = 'all' | ItemType;

const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'amulet'];

function renderItemIcon(type: ItemType, className = 'w-5 h-5') {
  switch (type) {
    case 'weapon':
      return <Swords className={className} />;
    case 'helmet':
      return <Crown className={className} />;
    case 'armor':
      return <Shield className={className} />;
    case 'gloves':
      return <Hand className={className} />;
    case 'boots':
      return <Footprints className={className} />;
    case 'amulet':
      return <Sparkles className={className} />;
    default:
      return <FlaskConical className={className} />;
  }
}

export function InventoryModal({
  save,
  currentHp,
  maxHp,
  onEquipSlot,
  onEquipBest,
  onUseElixir,
  onSellItem,
  onSellCommon,
  onOpenShop,
  onOpenUpgrades,
  onClose,
}: InventoryModalProps) {
  const [filter, setFilter] = useState<FilterKey>('all');

  const eq = getEquippedStats(save);
  const totalLuck = save.upgrades.luckLvl + eq.luckBonus;
  const odds = getRarityOdds(totalLuck);
  const baseDmg = 24 + save.upgrades.damageLvl * 8 + eq.damageBonus;
  const critPct = Math.round(Math.min(85, (0.16 + eq.critBonus) * 100));
  const defPct = Math.round(eq.armorDef * 100);
  const totalSpeedPct = save.upgrades.speedLvl * 10 + eq.speedBonus;

  const equippedIds = new Set<string>(
    [
      save.equippedWeaponId,
      save.equippedHelmetId,
      save.equippedArmorId,
      save.equippedGlovesId,
      save.equippedBootsId,
      save.equippedAmuletId,
    ].filter((id): id is string => Boolean(id))
  );

  const filteredItems = save.inventory.filter((it) =>
    filter === 'all' ? true : it.type === filter
  );

  const rarityRank = { rainbow: 5, legendary: 4, epic: 3, rare: 2, common: 1 };
  const sortedItems = [...filteredItems].sort((a, b) => {
    const aEq = equippedIds.has(a.id) ? 1 : 0;
    const bEq = equippedIds.has(b.id) ? 1 : 0;
    if (aEq !== bEq) return bEq - aEq;
    if (rarityRank[a.rarity] !== rarityRank[b.rarity]) {
      return rarityRank[b.rarity] - rarityRank[a.rarity];
    }
    return a.type.localeCompare(b.type);
  });

  const commonSellableCount = save.inventory.filter(
    (it) => it.rarity === 'common' && it.type !== 'elixir' && !equippedIds.has(it.id)
  ).length;

  const hasAnyEquippable = save.inventory.some((it) => it.type !== 'elixir');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#110e1d]/78">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-[#181626] border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-4 border-b border-white/10 bg-[#1c192c]">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Inventorius</h2>
            <p className="text-xs sm:text-sm text-[#cbd5e1] mt-0.5 tabular-nums">
              {save.inventory.length} / {MAX_INVENTORY_SIZE} vietų · Paspausk I arba Tab uždaryti
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEquipBest}
              disabled={!hasAnyEquippable}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                hasAnyEquippable
                  ? 'bg-[#e11d48] hover:bg-[#be123c] text-white cursor-pointer'
                  : 'bg-white/10 text-[#64748b] cursor-not-allowed'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              Uždėti geriausią
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#27223a] hover:bg-[#352e4f] border border-[#fbbf24]/40 text-[#fde68a] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Store className="w-3.5 h-3.5 text-[#f59e0b]" />
              Parduotuvė
            </button>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27223a] border border-[#f59e0b]/35 text-[#fde68a] font-semibold text-sm tabular-nums">
              <Gem className="w-4 h-4 text-[#f59e0b]" />
              <span>{save.totalShards}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Uždaryti"
              className="p-2 rounded-lg bg-white/6 hover:bg-white/15 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-5 p-5 sm:p-6">
          {/* Left column: Warrior Portrait, 6 Equipment Slots & Stats */}
          <div className="space-y-4">
            {/* Live interactive 3D Warrior Preview */}
            <div className="relative rounded-xl overflow-hidden border border-white/15 bg-gradient-to-b from-[#2f2848] via-[#211d36] to-[#13111f]">
              <HeroPreview3D save={save} className="w-full h-60" />
              <div className="pointer-events-none absolute top-2.5 right-2.5 text-[10px] font-medium text-white/70 bg-black/35 px-2 py-0.5 rounded-md">
                Tempk 360°
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#12101d] via-[#12101d]/75 to-transparent px-3.5 pt-8 pb-3">
                <p className="font-display text-sm font-bold text-white leading-tight">
                  Sakuros Karys
                </p>
                <p className="text-[11px] text-[#fde68a] tabular-nums">
                  Ataka {baseDmg} · Gyn. {defPct}% · Krit. {critPct}%
                </p>
              </div>
            </div>

            {/* 6 Equipped Slots */}
            <div className="rounded-xl bg-[#221e33] border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#fecdd3]">
                  Uždėta įranga (6 vietos)
                </h3>
                <button
                  type="button"
                  onClick={onEquipBest}
                  disabled={!hasAnyEquippable}
                  className="text-[11px] font-semibold text-[#fbbf24] hover:text-[#fde047] disabled:text-[#64748b] cursor-pointer disabled:cursor-not-allowed"
                >
                  Geriausia
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {EQUIP_SLOTS.map((slot) => {
                  const item = eq[slot];
                  const meta = item ? RARITY_META[item.rarity] : null;
                  return (
                    <div
                      key={slot}
                      className={`rounded-lg border p-2.5 flex flex-col justify-between min-h-[76px] ${
                        item && meta
                          ? `${meta.bgClass} ${meta.borderClass}`
                          : 'bg-[#171424] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] text-[#94a3b8]">
                        <span className="font-medium truncate">{EQUIP_SLOT_META[slot].label}</span>
                        {item && (
                          <button
                            type="button"
                            onClick={() => onEquipSlot(slot, null)}
                            className="text-[#fecdd3] hover:text-white underline shrink-0 cursor-pointer"
                          >
                            Nuimti
                          </button>
                        )}
                      </div>
                      {item && meta ? (
                        <div className="flex items-center gap-1.5 mt-1">
                          <span style={{ color: meta.color }} className="shrink-0">
                            {renderItemIcon(slot, 'w-4 h-4')}
                          </span>
                          <div className="min-w-0">
                            <p className={`text-[11px] font-semibold truncate ${meta.textClass}`}>
                              {item.name}
                            </p>
                            <p className="text-[9px] text-white/75 truncate tabular-nums">
                              {formatItemStats(item)}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 mt-1 text-[#64748b]">
                          {renderItemIcon(slot, 'w-3.5 h-3.5')}
                          <span className="text-[11px]">Tuščia</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hero Total Stats */}
            <div className="rounded-xl bg-[#221e33] border border-white/10 p-3.5 space-y-1.5 text-xs tabular-nums">
              <h3 className="font-display text-sm font-semibold text-[#fecdd3] mb-1">Statistika</h3>
              <div className="flex justify-between text-[#e2e8f0]">
                <span className="text-[#94a3b8]">Gyvybės</span>
                <span className="font-semibold">
                  {currentHp} / {maxHp}
                </span>
              </div>
              <div className="flex justify-between text-[#e2e8f0]">
                <span className="text-[#94a3b8]">Ataka</span>
                <span className="font-semibold">{baseDmg}</span>
              </div>
              <div className="flex justify-between text-[#e2e8f0]">
                <span className="text-[#94a3b8]">Krit. šansas</span>
                <span className="font-semibold">{critPct}%</span>
              </div>
              <div className="flex justify-between text-[#e2e8f0]">
                <span className="text-[#94a3b8]">Gynyba</span>
                <span className="font-semibold">{defPct}%</span>
              </div>
              <div className="flex justify-between text-[#e2e8f0]">
                <span className="text-[#94a3b8]">Greitis</span>
                <span className="font-semibold">+{totalSpeedPct}%</span>
              </div>
              <div className="flex justify-between text-[#fde68a]">
                <span>Sėkmė (Luck)</span>
                <span className="font-semibold">
                  {totalLuck}
                  {eq.luckBonus > 0 ? ` (+${eq.luckBonus} įr.)` : ''}
                </span>
              </div>
            </div>

            {/* Luck Rarity Odds */}
            <div className="rounded-xl bg-[#221e33] border border-[#f59e0b]/25 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold text-[#fde68a]">
                  Kritimo tikimybės
                </h3>
                {onOpenUpgrades && (
                  <button
                    type="button"
                    onClick={onOpenUpgrades}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#f472b6] hover:text-[#fecdd3] cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    Kelti Luck
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] tabular-nums">
                <div className="flex justify-between text-[#e2e8f0]">
                  <span>Paprasti</span>
                  <span>{odds.common}%</span>
                </div>
                <div className="flex justify-between text-[#7dd3fc]">
                  <span>Reti</span>
                  <span>{odds.rare}%</span>
                </div>
                <div className="flex justify-between text-[#d8b4fe]">
                  <span>Epiniai</span>
                  <span>{odds.epic}%</span>
                </div>
                <div className="flex justify-between text-[#fde047]">
                  <span>Legend.</span>
                  <span>{odds.legendary}%</span>
                </div>
                <div className="col-span-2 flex justify-between pt-0.5 border-t border-white/10">
                  <span className="rainbow-text font-semibold">Vaivorykštinis</span>
                  <span className="rainbow-text font-semibold">{odds.rainbow}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Filters & Item list */}
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'Visi'],
                    ['weapon', 'Ginklai'],
                    ['helmet', 'Šalmai'],
                    ['armor', 'Šarvai'],
                    ['gloves', 'Pirštinės'],
                    ['boots', 'Batai'],
                    ['amulet', 'Amuletai'],
                    ['elixir', `Eleksirai (${eq.elixirCount})`],
                  ] as Array<[FilterKey, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      filter === key
                        ? 'bg-[#e11d48] text-white'
                        : 'bg-white/8 text-[#cbd5e1] hover:bg-white/15'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {commonSellableCount > 0 && (
                <button
                  type="button"
                  onClick={onSellCommon}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27223a] hover:bg-[#352e4d] border border-white/12 text-xs font-medium text-[#fde68a] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Parduoti paprastus ({commonSellableCount})
                </button>
              )}
            </div>

            {sortedItems.length === 0 ? (
              <div className="flex-1 min-h-[240px] rounded-xl border border-dashed border-white/15 bg-[#1f1c2e]/60 flex flex-col items-center justify-center p-6 text-center gap-2">
                <p className="text-sm font-medium text-[#cbd5e1]">Čia dar nėra daiktų</p>
                <p className="text-xs text-[#94a3b8]">
                  Nugalėk monstrus arenoje arba apsilankyk Parduotuvėje, kad gautum naujos įrangos.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sortedItems.map((item) => {
                  const meta = RARITY_META[item.rarity];
                  const isEquipped = equippedIds.has(item.id);

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${meta.bgClass} ${meta.borderClass}`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="relative w-10 h-10 rounded-lg shrink-0 flex items-center justify-center bg-black/30 border border-white/10"
                          style={{ color: meta.color }}
                        >
                          {renderItemIcon(item.type)}
                          {item.type === 'elixir' && (
                            <span className="absolute -bottom-1 -right-1 px-1 rounded bg-[#059669] text-white text-[10px] font-bold leading-tight tabular-nums border border-black/40">
                              ×{item.quantity ?? 1}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5">
                            <p className={`text-xs font-semibold truncate ${meta.textClass}`}>
                              {item.name}
                            </p>
                            {isEquipped && (
                              <span className="text-[10px] font-semibold text-[#34d399] shrink-0">
                                Uždėta
                              </span>
                            )}
                            {item.type === 'elixir' && (
                              <span className="text-[11px] font-bold text-[#a7f3d0] tabular-nums shrink-0">
                                ×{item.quantity ?? 1}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-white/60 mt-0.5">
                            {ITEM_TYPE_LABEL[item.type]} · {meta.label}
                          </p>
                          <p className="text-[11px] text-white/90 font-medium mt-1 tabular-nums">
                            {formatItemStats(item)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.type === 'elixir' ? (
                          <button
                            type="button"
                            onClick={() => onUseElixir(item.id)}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Gerti
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onEquipSlot(item.type as EquipSlot, isEquipped ? null : item.id)}
                            className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              isEquipped
                                ? 'bg-white/12 hover:bg-white/20 text-white'
                                : 'bg-[#e11d48] hover:bg-[#be123c] text-white'
                            }`}
                          >
                            {isEquipped ? 'Nuimti' : 'Uždėti'}
                          </button>
                        )}
                        {!isEquipped && (
                          <button
                            type="button"
                            onClick={() => onSellItem(item.id)}
                            className="py-1.5 px-2.5 rounded-lg bg-black/30 hover:bg-black/50 border border-white/10 text-[#fde68a] text-xs font-medium inline-flex items-center gap-1 tabular-nums transition-colors cursor-pointer"
                          >
                            <Gem className="w-3 h-3" />+{item.sellValue}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-7 py-3.5 border-t border-white/10 bg-[#141220]">
          <button
            type="button"
            onClick={onOpenShop}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#27223a] hover:bg-[#352e4f] border border-[#fbbf24]/35 text-[#fde68a] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Store className="w-4 h-4 text-[#f59e0b]" />
            Eiti į Parduotuvę
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Grįžti
          </button>
        </div>
      </div>
    </div>
  );
}
