import { X, Gem, Check, Swords, Waves, Flame, Zap, Heart } from 'lucide-react';
import { getRarityOdds } from '../game/loot';
import {
  BLADE_SKINS,
  BladeId,
  getUpgradeCost,
  SaveData,
  UPGRADE_DEFS,
  UpgradeKey,
} from '../game/types';

const MAGIC_KEYS: UpgradeKey[] = ['spiritLvl', 'manaRegenLvl', 'magicPowerLvl'];

interface UpgradeShrineProps {
  save: SaveData;
  isBetweenWaves: boolean;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectBlade: (id: BladeId) => void;
  onClose: () => void;
  onContinueWave?: () => void;
}

export function UpgradeShrine({
  save,
  isBetweenWaves,
  onBuyUpgrade,
  onSelectBlade,
  onClose,
  onContinueWave,
}: UpgradeShrineProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-[#110e1d]/72">
      <div className="relative w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#181626]/95 border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Tobulinimo šventykla
            </h2>
            <p className="text-xs sm:text-sm text-[#cbd5e1] mt-0.5">
              Sustiprink kovotoją ir pasirink katanos elementą
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27223a] border border-[#f59e0b]/35 text-[#fde68a] font-semibold text-sm tabular-nums">
              <Gem className="w-4 h-4 text-[#f59e0b]" />
              <span>{save.totalShards}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Uždaryti"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-6">
          {/* Active magic spells overview */}
          <section>
            <h3 className="font-display text-base font-semibold text-[#7dd3fc] mb-3">
              Turimos magijos (4)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {(() => {
                const mMult = 1 + save.upgrades.magicPowerLvl * 0.12;
                const cdMult = Math.max(0.7, 1 - save.upgrades.magicPowerLvl * 0.03);
                const waveDmg = Math.round(((24 + save.upgrades.damageLvl * 8) * 2.4 + save.upgrades.spiritLvl * 10) * mMult);
                const stormDmg = Math.round((60 + save.upgrades.spiritLvl * 22) * mMult * 1.38);
                const boltDmg = Math.round((85 + save.upgrades.spiritLvl * 26) * mMult);
                const healPct = Math.round(Math.min(65, 30 + save.upgrades.magicPowerLvl * 3));
                const spells = [
                  {
                    key: '2 / E',
                    name: 'Mėnulio banga',
                    stat: `${waveDmg} žala · ${(3.5 * cdMult).toFixed(1)} s`,
                    cost: '25 dv.',
                    border: 'border-[#38bdf8]/45',
                    icon: <Waves className="w-4 h-4 text-[#38bdf8]" />,
                  },
                  {
                    key: '3 / Q',
                    name: 'Sakuros audra',
                    stat: `${stormDmg} žala · ${(9 * cdMult).toFixed(1)} s`,
                    cost: '60 dv.',
                    border: 'border-[#fbbf24]/50',
                    icon: <Flame className="w-4 h-4 text-[#fbbf24]" />,
                  },
                  {
                    key: '4 / Z',
                    name: 'Žaibo smūgis',
                    stat: `${boltDmg} ×4 · ${(5.5 * cdMult).toFixed(1)} s`,
                    cost: '35 dv.',
                    border: 'border-[#7dd3fc]/55',
                    icon: <Zap className="w-4 h-4 text-[#fde047]" />,
                  },
                  {
                    key: '5 / X',
                    name: 'Gydymo žiedas',
                    stat: `+${healPct}% HP · ${(11 * cdMult).toFixed(1)} s`,
                    cost: '40 dv.',
                    border: 'border-[#34d399]/55',
                    icon: <Heart className="w-4 h-4 text-[#34d399]" />,
                  },
                ];
                return spells.map((sp) => (
                  <div
                    key={sp.key}
                    className={`rounded-xl bg-[#221e33]/90 border ${sp.border} p-3 flex flex-col gap-1.5`}
                  >
                    <div className="flex items-center justify-between">
                      {sp.icon}
                      <span className="text-[10px] font-bold text-white/80 tabular-nums">
                        {sp.key}
                      </span>
                    </div>
                    <p className="font-display font-semibold text-white text-xs leading-tight">
                      {sp.name}
                    </p>
                    <p className="text-[10px] text-[#cbd5e1] tabular-nums">{sp.stat}</p>
                    <p className="text-[10px] text-[#fde68a] font-semibold tabular-nums">
                      {sp.cost}
                    </p>
                  </div>
                ));
              })()}
            </div>
          </section>

          {/* Magic upgrades */}
          <section>
            <h3 className="font-display text-base font-semibold text-[#d8b4fe] mb-3">
              Magijos ir dvasios tobulinimai
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {UPGRADE_DEFS.filter((d) => MAGIC_KEYS.includes(d.key)).map((def) => {
                const level = save.upgrades[def.key];
                const isMax = level >= def.maxLevel;
                const cost = getUpgradeCost(def, level);
                const canAfford = save.totalShards >= cost && !isMax;

                return (
                  <div
                    key={def.key}
                    className="rounded-xl bg-[#261f3d]/90 border border-[#c084fc]/30 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-semibold text-white text-sm">
                          {def.name}
                        </span>
                        <span className="text-xs font-medium text-[#d8b4fe] tabular-nums">
                          {def.formatValue(level)}
                        </span>
                      </div>
                      <p className="text-xs text-[#cbd5e1]/85 mt-1 leading-relaxed">
                        {def.description}
                      </p>
                      <div className="flex gap-1 mt-3">
                        {Array.from({ length: def.maxLevel }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-1.5 flex-1 rounded-full ${
                              idx < level ? 'bg-[#a855f7]' : 'bg-white/12'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(def.key)}
                      className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors tabular-nums whitespace-nowrap ${
                        isMax
                          ? 'bg-white/8 text-[#94a3b8] cursor-default'
                          : canAfford
                          ? 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white cursor-pointer'
                          : 'bg-white/10 text-white/45 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Maksimalus lygis
                        </>
                      ) : (
                        <>
                          <Gem className="w-3.5 h-3.5" />
                          Tobulinti · {cost}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Character & weapon upgrades */}
          <section>
            <h3 className="font-display text-base font-semibold text-[#fecdd3] mb-3">
              Veikėjo ir ginklų tobulinimai
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {UPGRADE_DEFS.filter((d) => !MAGIC_KEYS.includes(d.key)).map((def) => {
                const level = save.upgrades[def.key];
                const isMax = level >= def.maxLevel;
                const cost = getUpgradeCost(def, level);
                const canAfford = save.totalShards >= cost && !isMax;

                return (
                  <div
                    key={def.key}
                    className="rounded-xl bg-[#221e33]/90 border border-white/10 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-semibold text-white text-base">
                          {def.name}
                        </span>
                        <span className="text-xs font-medium text-[#fbbf24] tabular-nums">
                          {def.formatValue(level)}
                        </span>
                      </div>
                      <p className="text-xs text-[#cbd5e1]/85 mt-1 leading-relaxed">
                        {def.description}
                      </p>

                      {def.key === 'luckLvl' && (() => {
                        const odds = getRarityOdds(level);
                        return (
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] mt-2 tabular-nums">
                            <span className="text-[#7dd3fc]">Reti: {odds.rare}%</span>
                            <span className="text-[#d8b4fe]">Epiniai: {odds.epic}%</span>
                            <span className="text-[#fde047]">Legend.: {odds.legendary}%</span>
                            <span className="rainbow-text font-semibold">Vaiv.: {odds.rainbow}%</span>
                          </div>
                        );
                      })()}

                      {/* Level bar */}
                      <div className="flex gap-1 mt-3">
                        {Array.from({ length: def.maxLevel }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-1.5 flex-1 rounded-full ${
                              idx < level ? 'bg-[#f472b6]' : 'bg-white/12'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(def.key)}
                      className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors tabular-nums whitespace-nowrap ${
                        isMax
                          ? 'bg-white/8 text-[#94a3b8] cursor-default'
                          : canAfford
                          ? 'bg-[#e11d48] hover:bg-[#be123c] text-white cursor-pointer'
                          : 'bg-white/10 text-white/45 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Maksimalus lygis
                        </>
                      ) : (
                        <>
                          <Gem className="w-3.5 h-3.5" />
                          Tobulinti · {cost}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Elemental blade skins */}
          <section>
            <h3 className="font-display text-base font-semibold text-[#fecdd3] mb-3">
              Katanos elementai
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BLADE_SKINS.map((skin) => {
                const unlocked = save.unlockedBlades.includes(skin.id);
                const selected = save.selectedBlade === skin.id;
                const canAfford = save.totalShards >= skin.cost;

                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => onSelectBlade(skin.id)}
                    disabled={!unlocked && !canAfford}
                    className={`text-left rounded-xl p-3.5 border flex items-center gap-3.5 transition-colors ${
                      selected
                        ? 'bg-[#2e2645] border-[#f472b6]'
                        : unlocked || canAfford
                        ? 'bg-[#221e33]/90 border-white/10 hover:border-white/25 cursor-pointer'
                        : 'bg-[#1c192b]/70 border-white/5 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div
                      className="w-11 h-11 rounded-lg shrink-0 flex items-center justify-center border border-white/20"
                      style={{
                        background: `linear-gradient(135deg, ${skin.bladeColor}, ${skin.emissive})`,
                      }}
                    >
                      <Swords className="w-5 h-5 text-[#181326]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-semibold text-white text-sm truncate">
                          {skin.name}
                        </span>
                        <span className="text-xs font-medium shrink-0 tabular-nums text-[#fde68a]">
                          {selected ? 'Pasirinkta' : unlocked ? 'Turima' : `${skin.cost} šukių`}
                        </span>
                      </div>
                      <p className="text-xs text-[#cbd5e1]/80 mt-0.5 truncate">
                        {skin.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 sm:px-7 py-4 border-t border-white/10 bg-[#141220]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Grįžti
          </button>
          {isBetweenWaves && onContinueWave && (
            <button
              type="button"
              onClick={onContinueWave}
              className="px-6 py-2.5 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Kita banga
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
