import {
  Pause,
  Volume2,
  VolumeX,
  Music,
  Gem,
  Smartphone,
  Maximize2,
  Minimize2,
  Swords,
  Waves,
  Flame,
  Backpack,
  Crown,
  FlaskConical,
  Footprints,
  Hand,
  Shield,
  Sparkles,
  Store,
  Compass,
  Zap,
  Heart,
  LogOut,
} from 'lucide-react';
import { RARITY_META } from '../game/loot';
import { HudSnapshot, ItemType, MusicTheme, SaveData, WORLD_REGIONS } from '../game/types';
import { Minimap } from './Minimap';

const THEME_LABELS: Record<MusicTheme, string> = {
  cheerful: 'Linksma',
  heroic: 'Kovos',
  calm: 'Rami',
};

function PickupIcon({ type }: { type: ItemType }) {
  switch (type) {
    case 'weapon':
      return <Swords className="w-4 h-4" />;
    case 'helmet':
      return <Crown className="w-4 h-4" />;
    case 'armor':
      return <Shield className="w-4 h-4" />;
    case 'gloves':
      return <Hand className="w-4 h-4" />;
    case 'boots':
      return <Footprints className="w-4 h-4" />;
    case 'amulet':
      return <Sparkles className="w-4 h-4" />;
    default:
      return <FlaskConical className="w-4 h-4" />;
  }
}

interface CombatHUDProps {
  hud: HudSnapshot;
  save: SaveData;
  showTouchToggle: boolean;
  touchEnabled: boolean;
  isFullscreen: boolean;
  onPause: () => void;
  onOpenInventory: () => void;
  onOpenShop: () => void;
  onUseElixir: () => void;
  onToggleMusic: () => void;
  onCycleMusicTheme: () => void;
  onToggleSfx: () => void;
  onToggleTouch: () => void;
  onToggleFullscreen: () => void;
  onSkill1: () => void;
  onSkill2: () => void;
  onSkill3: () => void;
  onSkill4: () => void;
  onSkill5: () => void;
  onInteractStation: () => void;
  onExitTower: () => void;
}

export function CombatHUD({
  hud,
  save,
  showTouchToggle,
  touchEnabled,
  isFullscreen,
  onPause,
  onOpenInventory,
  onOpenShop,
  onUseElixir,
  onToggleMusic,
  onCycleMusicTheme,
  onToggleSfx,
  onToggleTouch,
  onToggleFullscreen,
  onSkill1,
  onSkill2,
  onSkill3,
  onSkill4,
  onSkill5,
  onInteractStation,
  onExitTower,
}: CombatHUDProps) {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const spiritPct = Math.max(0, Math.min(100, (hud.spirit / Math.max(1, hud.maxSpirit)) * 100));
  const bossPct = hud.bossName
    ? Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))
    : 0;
  const skill2Ready = hud.skill2CooldownRatio <= 0.01 && hud.spirit >= hud.skill2Cost;
  const skill3Ready = hud.skill3CooldownRatio <= 0.01 && hud.spirit >= hud.skill3Cost;
  const skill4Ready = hud.skill4CooldownRatio <= 0.01 && hud.spirit >= hud.skill4Cost;
  const skill5Ready = hud.skill5CooldownRatio <= 0.01 && hud.spirit >= hud.skill5Cost;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Floating projected anime damage numbers */}
      {hud.damageNumbers.map((d) => (
        <div
          key={d.id}
          style={{ left: `${d.x}%`, top: `${d.y}%` }}
          className={`dmg-pop absolute font-display font-bold tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] ${
            d.isPlayer
              ? 'text-xl text-[#fb7185]'
              : d.isCrit
              ? 'text-2xl text-[#fde047]'
              : 'text-lg text-white'
          }`}
        >
          {d.value}
        </div>
      ))}

      {/* Top bar HUD */}
      <div className="flex items-start justify-between gap-3 p-3.5 sm:p-5">
        {/* Top-left: HP, Spirit, Wave & Combo */}
        <div className="flex flex-col gap-2 w-[210px] sm:w-[250px]">
          <div className="rounded-xl bg-[#161826]/78 border border-white/15 px-3.5 py-2.5 shadow-lg">
            {/* HP bar */}
            <div className="flex items-center justify-between text-xs font-medium mb-1">
              <span className="text-[#ffe4ec]">Gyvybės</span>
              <span className="tabular-nums text-white font-semibold">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-black/45 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#e11d48] to-[#fb7185] transition-[width] duration-150"
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {/* Spirit bar */}
            <div className="flex items-center justify-between text-xs font-medium mt-2 mb-1">
              <span className="text-[#fde68a]">Dvasia</span>
              <span className="tabular-nums text-[#fef3c7] font-semibold">
                {hud.spirit}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-black/45 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d97706] to-[#fde047] transition-[width] duration-150"
                style={{ width: `${spiritPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-0.5 text-xs font-medium text-white/95 pl-1 tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
            {hud.mode === 'openWorld' ? (
              <>
                <div
                  className="flex items-center gap-1.5 font-semibold"
                  style={{ color: WORLD_REGIONS[hud.regionId].mapColor }}
                >
                  <Compass className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{hud.regionName}</span>
                </div>
                <div className="flex items-center gap-2 text-white/85">
                  <span>Atviras pasaulis</span>
                  <span aria-hidden="true">·</span>
                  <span>Priešai: {hud.enemiesRemaining}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-[#fde68a]">
                  <span className="font-semibold">{hud.floorNumber} aukštas</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{hud.floorName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>Banga {hud.wave} / 50</span>
                  <span aria-hidden="true">·</span>
                  <span>Priešai: {hud.enemiesRemaining}</span>
                </div>
              </>
            )}
          </div>

          {hud.comboCount >= 2 && (
            <div className="pl-1 pt-0.5 font-display">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#fde047] tabular-nums drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)]">
                {hud.comboCount}×
              </span>
              <span className="ml-1.5 text-xs font-semibold text-[#ffe4ec] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                kombo
              </span>
            </div>
          )}
        </div>

        {/* Top-center: Boss HP bar when active */}
        {hud.bossName && (
          <div className="hidden md:flex flex-col items-center w-[340px] rounded-xl bg-[#161826]/82 border border-[#f43f5e]/45 px-4 py-2.5 shadow-xl">
            <div className="flex items-center justify-between w-full text-xs font-semibold mb-1.5">
              <span className="font-display text-[#fecdd3] text-sm">{hud.bossName}</span>
              <span className="tabular-nums text-white">
                {hud.bossHp} / {hud.bossMaxHp}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-black/55 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#b91c1c] via-[#f43f5e] to-[#fbbf24] transition-[width] duration-150"
                style={{ width: `${bossPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Top-right: Shards, Score & Action buttons */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-3 rounded-xl bg-[#161826]/78 border border-white/15 px-3.5 py-2 text-xs sm:text-sm tabular-nums shadow-lg">
            <div className="flex items-center gap-1.5 text-[#fde68a] font-semibold">
              <Gem className="w-4 h-4 text-[#f59e0b]" />
              <span>{save.totalShards}</span>
            </div>
            <span className="text-white/25" aria-hidden="true">|</span>
            <div className="text-white font-semibold">{hud.score}</div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {showTouchToggle && (
              <button
                type="button"
                onClick={onToggleTouch}
                aria-label="Perjungti lietimo valdymą"
                className={`p-2.5 rounded-lg border text-white transition-colors cursor-pointer ${
                  touchEnabled
                    ? 'bg-[#e11d48]/85 border-white/25'
                    : 'bg-[#161826]/78 border-white/15 hover:bg-[#23263a]/90'
                }`}
              >
                <Smartphone className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={save.musicEnabled ? 'Išjungti muziką' : 'Įjungti muziką'}
              className="p-2.5 rounded-lg bg-[#161826]/78 border border-white/15 text-white hover:bg-[#23263a]/90 transition-colors cursor-pointer"
            >
              <Music className={`w-4 h-4 ${save.musicEnabled ? 'text-[#f472b6]' : 'text-[#64748b]'}`} />
            </button>
            <button
              type="button"
              onClick={onCycleMusicTheme}
              title="Pakeisti muzikos melodiją"
              className="hidden sm:inline-flex items-center px-2.5 py-2 rounded-lg bg-[#161826]/78 border border-white/15 text-[11px] font-medium text-[#fecdd3] hover:bg-[#23263a]/90 transition-colors cursor-pointer whitespace-nowrap"
            >
              {THEME_LABELS[save.musicTheme]}
            </button>
            <button
              type="button"
              onClick={onToggleSfx}
              aria-label={save.sfxEnabled ? 'Išjungti efektus' : 'Įjungti efektus'}
              className="p-2.5 rounded-lg bg-[#161826]/78 border border-white/15 text-white hover:bg-[#23263a]/90 transition-colors cursor-pointer"
            >
              {save.sfxEnabled ? (
                <Volume2 className="w-4 h-4 text-[#fbbf24]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#64748b]" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Išeiti iš viso ekrano' : 'Visas ekranas'}
              className="p-2.5 rounded-lg bg-[#161826]/78 border border-white/15 text-white hover:bg-[#23263a]/90 transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              aria-label="Parduotuvė"
              className="p-2.5 rounded-lg bg-[#161826]/78 border border-[#fbbf24]/35 text-[#fde68a] hover:bg-[#23263a]/90 transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenInventory}
              aria-label="Inventorius"
              className="p-2.5 rounded-lg bg-[#161826]/78 border border-white/15 text-[#38bdf8] hover:bg-[#23263a]/90 transition-colors cursor-pointer"
            >
              <Backpack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pauzė"
              className="p-2.5 rounded-lg bg-[#161826]/78 border border-white/15 text-white hover:bg-[#23263a]/90 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {hud.mode === 'tower' && (
            <button
              type="button"
              onClick={onExitTower}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161826]/86 hover:bg-[#2c1f35] border border-[#f472b6]/45 text-xs font-semibold text-[#fecdd3] shadow-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Išeiti iš bokšto
            </button>
          )}

          {hud.mode === 'openWorld' && hud.minimap && (
            <div className="mt-1">
              <Minimap data={hud.minimap} />
            </div>
          )}
        </div>
      </div>

      {/* Mobile Boss Bar */}
      {hud.bossName && (
        <div className="md:hidden mx-4 mt-1 rounded-xl bg-[#161826]/82 border border-[#f43f5e]/45 px-3.5 py-2">
          <div className="flex items-center justify-between text-xs font-semibold mb-1">
            <span className="font-display text-[#fecdd3]">{hud.bossName}</span>
            <span className="tabular-nums text-white">{hud.bossHp}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-black/55 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#b91c1c] via-[#f43f5e] to-[#fbbf24]"
              style={{ width: `${bossPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Wave / Region announcement banner */}
      {hud.waveBanner && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 text-center pointer-events-none">
          <p className="font-display text-2xl sm:text-3xl font-bold text-white drop-shadow-[0_4px_18px_rgba(22,12,32,0.85)]">
            {hud.waveBanner}
          </p>
        </div>
      )}

      {/* Contextual interactive village station prompt */}
      {hud.mode === 'openWorld' && hud.nearbyStation && (
        <div className="pointer-events-auto fixed bottom-28 sm:bottom-28 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={onInteractStation}
            className="flex items-center gap-3 rounded-xl bg-[#161826]/92 hover:bg-[#252840] border-2 border-[#fbbf24]/75 px-4 py-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#fbbf24] text-[#1a1426] font-display font-extrabold text-sm">
              G
            </span>
            <div className="text-left">
              <p className="text-sm font-bold text-white leading-tight">
                {hud.nearbyStation.label}
              </p>
              <p className="text-[11px] text-[#fde68a] leading-tight">
                {hud.nearbyStation.hint}
              </p>
            </div>
          </button>
        </div>
      )}

      {/* Loot pickup toast notification */}
      {hud.recentPickup && (
        <div
          key={hud.recentPickup.id}
          className={`fixed top-40 right-4 sm:right-6 rounded-xl border px-3.5 py-2.5 shadow-xl flex items-center gap-3 pointer-events-none ${RARITY_META[hud.recentPickup.rarity].bgClass} ${RARITY_META[hud.recentPickup.rarity].borderClass}`}
        >
          <div
            className="w-8 h-8 rounded-lg bg-black/35 flex items-center justify-center shrink-0"
            style={{ color: RARITY_META[hud.recentPickup.rarity].color }}
          >
            <PickupIcon type={hud.recentPickup.type} />
          </div>
          <div className="min-w-0">
            <p className={`text-xs font-semibold ${RARITY_META[hud.recentPickup.rarity].textClass}`}>
              + {hud.recentPickup.name}
            </p>
            <p className="text-[11px] text-white/85 tabular-nums">
              {hud.recentPickup.statText}
            </p>
          </div>
        </div>
      )}

      {/* Desktop bottom-center 3-skill bar + keybind hints */}
      {!touchEnabled && (
        <div className="hidden sm:flex fixed bottom-4 left-1/2 -translate-x-1/2 flex-col items-center gap-2">
          <div className="pointer-events-auto flex items-center gap-2.5">
            {/* Skill 1: Rapid basic combo */}
            <button
              type="button"
              onClick={onSkill1}
              className="relative w-[132px] rounded-xl bg-[#161826]/86 border border-[#fb7185]/45 hover:border-[#fda4af] px-3 py-2 text-left transition-colors shadow-lg overflow-hidden cursor-pointer"
            >
              <div className="flex items-center justify-between mb-0.5">
                <Swords className="w-4 h-4 text-[#fb7185]" />
                <span className="text-[11px] font-bold text-white/80 tabular-nums">1 / J</span>
              </div>
              <div className="text-xs font-semibold text-white leading-tight">Kirtis</div>
              <div className="text-[10px] text-[#fecdd3]/80">Paprastas</div>
            </button>

            {/* Skill 2: Heavy piercing wave */}
            <button
              type="button"
              onClick={onSkill2}
              className={`relative w-[138px] rounded-xl px-3 py-2 text-left transition-colors shadow-lg overflow-hidden border cursor-pointer ${
                skill2Ready
                  ? 'bg-[#1a2238]/90 border-[#38bdf8]/70 hover:border-[#7dd3fc]'
                  : 'bg-[#161826]/78 border-white/15 opacity-75'
              }`}
            >
              {hud.skill2CooldownRatio > 0.01 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                  style={{ height: `${hud.skill2CooldownRatio * 100}%` }}
                />
              )}
              <div className="relative z-10 flex items-center justify-between mb-0.5">
                <Waves className={`w-4 h-4 ${skill2Ready ? 'text-[#38bdf8]' : 'text-[#64748b]'}`} />
                <span className="text-[11px] font-bold text-white/85 tabular-nums">2 / E</span>
              </div>
              <div className="relative z-10 text-xs font-semibold text-white leading-tight">Mėnulio banga</div>
              <div className="relative z-10 flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-[#bae6fd]/85">Stiprus</span>
                <span className={hud.spirit >= hud.skill2Cost ? 'text-[#fde68a]' : 'text-[#fb7185]'}>
                  {hud.skill2Cost} dv.
                </span>
              </div>
            </button>

            {/* Skill 3: Full-arena ultimate */}
            <button
              type="button"
              onClick={onSkill3}
              className={`relative w-[124px] rounded-xl px-2.5 py-2 text-left transition-colors shadow-lg overflow-hidden border cursor-pointer ${
                skill3Ready
                  ? 'bg-[#2c1b29]/92 border-[#fbbf24]/85 hover:border-[#fde047]'
                  : 'bg-[#161826]/78 border-white/15 opacity-75'
              }`}
            >
              {hud.skill3CooldownRatio > 0.01 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                  style={{ height: `${hud.skill3CooldownRatio * 100}%` }}
                />
              )}
              <div className="relative z-10 flex items-center justify-between mb-0.5">
                <Flame className={`w-4 h-4 ${skill3Ready ? 'text-[#fbbf24]' : 'text-[#64748b]'}`} />
                <span className="text-[11px] font-bold text-white/85 tabular-nums">3 / Q</span>
              </div>
              <div className="relative z-10 text-xs font-semibold text-white leading-tight truncate">Sakuros audra</div>
              <div className="relative z-10 flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-[#fde68a]/90">AoE</span>
                <span className={hud.spirit >= hud.skill3Cost ? 'text-[#fde047]' : 'text-[#fb7185]'}>
                  {hud.skill3Cost} dv.
                </span>
              </div>
            </button>

            {/* Skill 4: Lightning Strike */}
            <button
              type="button"
              onClick={onSkill4}
              className={`relative w-[124px] rounded-xl px-2.5 py-2 text-left transition-colors shadow-lg overflow-hidden border cursor-pointer ${
                skill4Ready
                  ? 'bg-[#18293b]/92 border-[#7dd3fc]/80 hover:border-[#bae6fd]'
                  : 'bg-[#161826]/78 border-white/15 opacity-75'
              }`}
            >
              {hud.skill4CooldownRatio > 0.01 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                  style={{ height: `${hud.skill4CooldownRatio * 100}%` }}
                />
              )}
              <div className="relative z-10 flex items-center justify-between mb-0.5">
                <Zap className={`w-4 h-4 ${skill4Ready ? 'text-[#fde047]' : 'text-[#64748b]'}`} />
                <span className="text-[11px] font-bold text-white/85 tabular-nums">4 / Z</span>
              </div>
              <div className="relative z-10 text-xs font-semibold text-white leading-tight truncate">Žaibo smūgis</div>
              <div className="relative z-10 flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-[#bae6fd]/90">×4 taik.</span>
                <span className={hud.spirit >= hud.skill4Cost ? 'text-[#fde047]' : 'text-[#fb7185]'}>
                  {hud.skill4Cost} dv.
                </span>
              </div>
            </button>

            {/* Skill 5: Healing Blossom */}
            <button
              type="button"
              onClick={onSkill5}
              className={`relative w-[126px] rounded-xl px-2.5 py-2 text-left transition-colors shadow-lg overflow-hidden border cursor-pointer ${
                skill5Ready
                  ? 'bg-[#162d26]/92 border-[#34d399]/80 hover:border-[#6ee7b7]'
                  : 'bg-[#161826]/78 border-white/15 opacity-75'
              }`}
            >
              {hud.skill5CooldownRatio > 0.01 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                  style={{ height: `${hud.skill5CooldownRatio * 100}%` }}
                />
              )}
              <div className="relative z-10 flex items-center justify-between mb-0.5">
                <Heart className={`w-4 h-4 ${skill5Ready ? 'text-[#34d399]' : 'text-[#64748b]'}`} />
                <span className="text-[11px] font-bold text-white/85 tabular-nums">5 / X</span>
              </div>
              <div className="relative z-10 text-xs font-semibold text-white leading-tight truncate">Gydymo žiedas</div>
              <div className="relative z-10 flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-[#a7f3d0]/90">Gydo</span>
                <span className={hud.spirit >= hud.skill5Cost ? 'text-[#fde047]' : 'text-[#fb7185]'}>
                  {hud.skill5Cost} dv.
                </span>
              </div>
            </button>

            {/* Quick Elixir drink slot */}
            <button
              type="button"
              onClick={onUseElixir}
              disabled={hud.elixirCount <= 0}
              className={`relative w-[98px] rounded-xl px-2.5 py-2 text-left transition-colors shadow-lg overflow-hidden border ${
                hud.elixirCount > 0
                  ? 'bg-[#132925]/92 border-[#34d399]/65 hover:border-[#6ee7b7] cursor-pointer'
                  : 'bg-[#161826]/72 border-white/10 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between mb-0.5">
                <FlaskConical className={`w-4 h-4 ${hud.elixirCount > 0 ? 'text-[#34d399]' : 'text-[#64748b]'}`} />
                <span className="text-[11px] font-bold text-white/85 tabular-nums">H</span>
              </div>
              <div className="text-xs font-semibold text-white leading-tight">Eleksiras</div>
              <div className="text-[10px] text-[#a7f3d0] tabular-nums">
                ×{hud.elixirCount}
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2.5 text-[11px] text-white/82 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
            <span>WASD — judėti</span>
            <span aria-hidden="true">·</span>
            <span>Space — šokti</span>
            <span aria-hidden="true">·</span>
            <span>
              Shift — šuolis pirmyn
              {hud.dashCooldownRatio > 0.05 ? ` (${Math.ceil(hud.dashCooldownRatio * 100)}%)` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>Deš. pelės kl. — kamera</span>
            <span aria-hidden="true">·</span>
            <span>H — eleksiras</span>
            <span aria-hidden="true">·</span>
            <span>I — inventorius</span>
            <span aria-hidden="true">·</span>
            <span>B — parduotuvė</span>
            {hud.mode === 'openWorld' && (
              <>
                <span aria-hidden="true">·</span>
                <span>G — sąveika</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>F — visas ekranas</span>
            <span aria-hidden="true">·</span>
            <span>P — pauzė</span>
          </div>
        </div>
      )}
    </div>
  );
}
