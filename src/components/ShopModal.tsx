import { useState } from 'react';
import {
  Backpack,
  Crown,
  FlaskConical,
  Footprints,
  Gem,
  Hand,
  RefreshCw,
  Shield,
  Sparkles,
  Store,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import {
  canAddItemToInventory,
  formatItemStats,
  getElixirCountByHeal,
  ITEM_TYPE_LABEL,
  MAX_INVENTORY_SIZE,
  RARITY_META,
  ShopListing,
} from '../game/loot';
import { ItemType, SaveData } from '../game/types';

interface ShopModalProps {
  save: SaveData;
  listings: ShopListing[];
  refreshCost: number;
  onBuy: (listing: ShopListing) => void;
  onRefresh: () => void;
  onSellItem: (id: string) => void;
  onSellCommon: () => void;
  onOpenInventory: () => void;
  onClose: () => void;
}

type ShopTab = 'buy' | 'sell';
type ShopFilter = 'all' | ItemType;

const CATEGORY_ORDER: Record<ItemType, number> = {
  armor: 1,
  helmet: 2,
  gloves: 3,
  weapon: 4,
  boots: 5,
  amulet: 6,
  elixir: 7,
};

const SHOP_FILTERS: Array<[ShopFilter, string]> = [
  ['all', 'Visi'],
  ['armor', 'Šarvai'],
  ['helmet', 'Šalmai'],
  ['gloves', 'Pirštinės'],
  ['weapon', 'Ginklai'],
  ['boots', 'Batai'],
  ['amulet', 'Amuletai'],
  ['elixir', 'Eleksirai'],
];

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

export function ShopModal({
  save,
  listings,
  refreshCost,
  onBuy,
  onRefresh,
  onSellItem,
  onSellCommon,
  onOpenInventory,
  onClose,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('buy');
  const [filter, setFilter] = useState<ShopFilter>('all');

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

  const rarityRank = { rainbow: 5, legendary: 4, epic: 3, rare: 2, common: 1 };

  const sortedListings = [...listings]
    .filter((l) => (filter === 'all' ? true : l.item.type === filter))
    .sort((a, b) => {
      if (CATEGORY_ORDER[a.item.type] !== CATEGORY_ORDER[b.item.type]) {
        return CATEGORY_ORDER[a.item.type] - CATEGORY_ORDER[b.item.type];
      }
      return rarityRank[b.item.rarity] - rarityRank[a.item.rarity];
    });

  const sellableItems = [...save.inventory]
    .filter((it) => !equippedIds.has(it.id))
    .filter((it) => (filter === 'all' ? true : it.type === filter))
    .sort((a, b) => {
      if (CATEGORY_ORDER[a.type] !== CATEGORY_ORDER[b.type]) {
        return CATEGORY_ORDER[a.type] - CATEGORY_ORDER[b.type];
      }
      return rarityRank[a.rarity] - rarityRank[b.rarity];
    });

  const commonSellableCount = save.inventory.filter(
    (it) => !equippedIds.has(it.id) && it.rarity === 'common' && it.type !== 'elixir'
  ).length;

  const isBagFull = save.inventory.length >= MAX_INVENTORY_SIZE;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#110e1d]/78">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#181626] border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-white/10 bg-[#1c192c]">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/assets/aistudio/asdasdasda_8b69ef00.webp"
              alt="Veikėjo portretas"
              className="w-11 h-11 rounded-xl object-contain object-top bg-[#2b2640] border border-white/20 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-[#fbbf24] shrink-0" />
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                  Parduotuvė
                </h2>
              </div>
              <p className="text-xs text-[#cbd5e1] mt-0.5 tabular-nums">
                Kuprinė: {save.inventory.length} / {MAX_INVENTORY_SIZE} · Paspausk B uždaryti
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27223a] border border-[#f59e0b]/40 text-[#fde68a] font-semibold text-sm tabular-nums">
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

        {/* Tabs & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 sm:px-7 py-3 border-b border-white/10 bg-[#151322]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('buy')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'buy'
                  ? 'bg-[#e11d48] text-white'
                  : 'bg-white/8 text-[#cbd5e1] hover:bg-white/15'
              }`}
            >
              Pirkti įrangą ({listings.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('sell')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'sell'
                  ? 'bg-[#e11d48] text-white'
                  : 'bg-white/8 text-[#cbd5e1] hover:bg-white/15'
              }`}
            >
              Parduoti daiktus ({sellableItems.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            {tab === 'buy' && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={save.totalShards < refreshCost}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                  save.totalShards >= refreshCost
                    ? 'bg-[#27223a] hover:bg-[#352d4f] border-[#fbbf24]/45 text-[#fde68a] cursor-pointer'
                    : 'bg-[#1e1b2d] border-white/10 text-[#64748b] cursor-not-allowed'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Atnaujinti prekes ({refreshCost})
              </button>
            )}
            {tab === 'sell' && commonSellableCount > 0 && (
              <button
                type="button"
                onClick={onSellCommon}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27223a] hover:bg-[#352d4f] border border-[#fbbf24]/35 text-xs font-semibold text-[#fde68a] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Parduoti paprastus ({commonSellableCount})
              </button>
            )}
            <button
              type="button"
              onClick={onOpenInventory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              <Backpack className="w-3.5 h-3.5 text-[#38bdf8]" />
              Inventorius
            </button>
          </div>
        </div>

        {/* Category filter row (Šarvai, Šalmai, Pirštinės, Ginklai, Batai, Amuletai, Eleksirai) */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 sm:px-7 py-2.5 border-b border-white/10 bg-[#181526]">
          {SHOP_FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === key
                  ? 'bg-[#e11d48] text-white'
                  : 'bg-white/8 text-[#cbd5e1] hover:bg-white/15'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'buy' ? (
            <>
              {isBagFull && (
                <div className="mb-4 rounded-xl border border-[#fb7185]/45 bg-[#311722] px-4 py-2.5 text-xs text-[#fecdd3]">
                  Kuprinė pilna ({MAX_INVENTORY_SIZE}/{MAX_INVENTORY_SIZE}). Parduok nereikalingus daiktus, kad galėtum pirkti naujus.
                </div>
              )}
              {sortedListings.length === 0 ? (
                <div className="min-h-[240px] rounded-xl border border-dashed border-white/15 bg-[#1f1c2e]/60 flex flex-col items-center justify-center p-6 text-center gap-3">
                  <p className="text-sm font-semibold text-[#e2e8f0]">
                    {filter === 'all'
                      ? 'Visos šios prekės jau nupirktos!'
                      : 'Šioje kategorijoje dabar prekių nėra.'}
                  </p>
                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={save.totalShards < refreshCost}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold tabular-nums ${
                      save.totalShards >= refreshCost
                        ? 'bg-[#e11d48] hover:bg-[#be123c] text-white cursor-pointer'
                        : 'bg-white/10 text-[#64748b] cursor-not-allowed'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Atnaujinti prekes ({refreshCost} šukių)
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {sortedListings.map((listing) => {
                    const { item, price } = listing;
                    const meta = RARITY_META[item.rarity];
                    const canAfford =
                      save.totalShards >= price &&
                      canAddItemToInventory(save.inventory, item, MAX_INVENTORY_SIZE);
                    const ownedElixirCount =
                      item.type === 'elixir'
                        ? getElixirCountByHeal(save.inventory, item.healAmount ?? 50)
                        : 0;

                    return (
                      <div
                        key={listing.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${meta.bgClass} ${meta.borderClass}`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center bg-black/35 border border-white/10"
                            style={{ color: meta.color }}
                          >
                            {renderItemIcon(item.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <p className={`text-xs font-bold truncate ${meta.textClass}`}>
                                {item.name}
                              </p>
                              {item.type === 'elixir' && (
                                <span className="text-[10px] font-semibold text-[#a7f3d0] tabular-nums shrink-0">
                                  Turi: ×{ownedElixirCount}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-white/60 mt-0.5">
                              {ITEM_TYPE_LABEL[item.type]} · {meta.label}
                            </p>
                            <p className="text-[11px] text-white/95 font-medium mt-1.5 tabular-nums leading-snug">
                              {formatItemStats(item)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onBuy(listing)}
                          disabled={!canAfford}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 tabular-nums transition-colors ${
                            canAfford
                              ? 'bg-[#e11d48] hover:bg-[#be123c] text-white cursor-pointer'
                              : 'bg-black/30 text-[#94a3b8] border border-white/10 cursor-not-allowed'
                          }`}
                        >
                          <Gem className="w-3.5 h-3.5 text-[#fde047]" />
                          Pirkti · {price} šukių
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : sellableItems.length === 0 ? (
            <div className="min-h-[240px] rounded-xl border border-dashed border-white/15 bg-[#1f1c2e]/60 flex flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-semibold text-[#e2e8f0]">
                Nėra nepanaudotų daiktų pardavimui
              </p>
              <p className="text-xs text-[#94a3b8] mt-1">
                Uždėta įranga yra apsaugota nuo netyčinio pardavimo.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sellableItems.map((item) => {
                const meta = RARITY_META[item.rarity];
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${meta.bgClass} ${meta.borderClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="relative w-10 h-10 rounded-lg shrink-0 flex items-center justify-center bg-black/35 border border-white/10"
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
                          <p className={`text-xs font-bold truncate ${meta.textClass}`}>
                            {item.name}
                          </p>
                          {item.type === 'elixir' && (
                            <span className="text-[11px] font-bold text-[#a7f3d0] tabular-nums shrink-0">
                              ×{item.quantity ?? 1}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-white/60 mt-0.5">
                          {ITEM_TYPE_LABEL[item.type]} · {meta.label}
                        </p>
                        <p className="text-[11px] text-white/95 font-medium mt-1.5 tabular-nums leading-snug">
                          {formatItemStats(item)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSellItem(item.id)}
                      className="w-full py-2 px-3 rounded-lg bg-[#2a243d] hover:bg-[#3a3154] border border-[#fbbf24]/40 text-[#fde68a] text-xs font-semibold flex items-center justify-center gap-1.5 tabular-nums transition-colors cursor-pointer"
                    >
                      <Gem className="w-3.5 h-3.5 text-[#f59e0b]" />
                      {item.type === 'elixir' ? `Parduoti 1 · +${item.sellValue}` : `Parduoti · +${item.sellValue}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-7 py-3.5 border-t border-white/10 bg-[#141220]">
          <p className="text-xs text-[#94a3b8] hidden sm:block">
            Uždėta įranga automatiškai apsaugota nuo pardavimo.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-6 py-2.5 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Grįžti
          </button>
        </div>
      </div>
    </div>
  );
}
