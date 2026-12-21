import { Play, RotateCcw, Sparkles, Home, Gem, Backpack, Store, LogOut } from 'lucide-react';
import { HudSnapshot, SaveData } from '../game/types';

interface PauseModalProps {
  isTower?: boolean;
  onResume: () => void;
  onOpenInventory: () => void;
  onOpenShop: () => void;
  onExitTower?: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({
  isTower,
  onResume,
  onOpenInventory,
  onOpenShop,
  onExitTower,
  onRestart,
  onTitle,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#110e1d]/68">
      <div className="w-full max-w-sm rounded-2xl bg-[#181626]/95 border border-white/15 p-6 shadow-2xl text-center space-y-5">
        <h2 className="font-display text-3xl font-bold text-white">Pauzė</h2>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Tęsti kovą
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onOpenInventory}
              className="flex-1 py-2.5 rounded-xl bg-[#27223a] hover:bg-[#352e4f] border border-white/15 text-[#e0f2fe] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Backpack className="w-4 h-4 text-[#38bdf8]" />
              Inventorius
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="flex-1 py-2.5 rounded-xl bg-[#27223a] hover:bg-[#352e4f] border border-[#fbbf24]/35 text-[#fde68a] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4 text-[#f59e0b]" />
              Parduotuvė
            </button>
          </div>
          {isTower && onExitTower && (
            <button
              type="button"
              onClick={onExitTower}
              className="w-full py-2.5 rounded-xl bg-[#2d1f3a] hover:bg-[#3d2a4f] border border-[#f472b6]/45 text-[#fecdd3] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Išeiti iš bokšto
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/18 text-white font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Pradėti iš naujo
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/12 text-[#cbd5e1] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Į pradžią
          </button>
        </div>
      </div>
    </div>
  );
}

interface WaveClearModalProps {
  hud: HudSnapshot;
  save: SaveData;
  onOpenUpgrades: () => void;
  onOpenInventory: () => void;
  onOpenShop: () => void;
  onExitTower: () => void;
  onNextWave: () => void;
}

export function WaveClearModal({
  hud,
  save,
  onOpenUpgrades,
  onOpenInventory,
  onOpenShop,
  onExitTower,
  onNextWave,
}: WaveClearModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#110e1d]/62">
      <div className="w-full max-w-md rounded-2xl bg-[#181626]/95 border border-white/15 p-6 shadow-2xl text-center space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#fbbf24] tracking-wide">
            Banga įveikta
          </p>
          <h2 className="font-display text-3xl font-bold text-white">
            Banga {hud.wave} baigta
          </h2>
          <p className="text-sm text-[#cbd5e1] pt-1">
            Šventykla atstatė dalį tavo gyvybių. Gali sustiprinti kataną, peržiūrėti inventorių arba tęsti toliau.
          </p>
        </div>

        <div className="flex items-center justify-center gap-5 py-3 border-y border-white/10 text-sm tabular-nums">
          <div className="flex items-center gap-1.5 text-[#fde68a] font-semibold">
            <Gem className="w-4 h-4 text-[#f59e0b]" />
            <span>{save.totalShards} šukių</span>
          </div>
          <span className="text-white/25" aria-hidden="true">|</span>
          <div className="text-white font-semibold">Taškai: {hud.score}</div>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="py-2.5 px-2 rounded-xl bg-[#27223a] hover:bg-[#332c4d] border border-[#f59e0b]/40 text-[#fef3c7] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#f59e0b] shrink-0" />
              <span className="truncate">Tobulinti</span>
            </button>
            <button
              type="button"
              onClick={onOpenInventory}
              className="py-2.5 px-2 rounded-xl bg-[#27223a] hover:bg-[#332c4d] border border-[#38bdf8]/40 text-[#e0f2fe] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Backpack className="w-4 h-4 text-[#38bdf8] shrink-0" />
              <span className="truncate">Invent.</span>
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="py-2.5 px-2 rounded-xl bg-[#27223a] hover:bg-[#332c4d] border border-[#fbbf24]/40 text-[#fde68a] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4 text-[#f59e0b] shrink-0" />
              <span className="truncate">Parduot.</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onNextWave}
            className="w-full py-3 px-4 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Banga {hud.wave + 1}
          </button>
          <button
            type="button"
            onClick={onExitTower}
            className="w-full py-2.5 px-4 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-[#fecdd3] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Išeiti iš bokšto (į Sakuros Kaimelį)
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  save: SaveData;
  onRestartCheckpoint: () => void;
  onRestartFresh: () => void;
  onExitTower: () => void;
  onOpenUpgrades: () => void;
  onTitle: () => void;
}

export function GameOverModal({
  hud,
  save,
  onRestartCheckpoint,
  onRestartFresh,
  onExitTower,
  onOpenUpgrades,
  onTitle,
}: GameOverModalProps) {
  const cp = save.checkpointWave;
  const isOpenWorld = hud.mode === 'openWorld';
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#110e1d]/75">
      <div className="w-full max-w-md rounded-2xl bg-[#181626]/95 border border-[#f43f5e]/35 p-6 shadow-2xl text-center space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#fb7185] tracking-wide">
            {isOpenWorld ? hud.regionName : `${hud.floorNumber} aukštas · ${hud.floorName}`}
          </p>
          <h2 className="font-display text-3xl font-bold text-white">
            Dvasia nugalėta
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 text-left rounded-xl bg-[#221e33] p-4 tabular-nums">
          <div>
            <p className="text-xs text-[#94a3b8]">
              {isOpenWorld ? 'Regionas' : 'Pasiekta banga'}
            </p>
            <p className="font-display text-xl sm:text-2xl font-bold text-white truncate">
              {isOpenWorld ? hud.regionName : `${hud.wave} / 50`}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#94a3b8]">Surinkti taškai</p>
            <p className="font-display text-2xl font-bold text-white">{hud.score}</p>
          </div>
          <div>
            <p className="text-xs text-[#94a3b8]">Nugalėta priešų</p>
            <p className="font-display text-xl font-semibold text-[#fecdd3]">{hud.killsRun}</p>
          </div>
          <div>
            <p className="text-xs text-[#94a3b8]">Gautos šukės</p>
            <p className="font-display text-xl font-semibold text-[#fde68a]">+{hud.shardsRun}</p>
          </div>
        </div>

        <p className="text-xs text-[#cbd5e1] tabular-nums">
          {isOpenWorld
            ? `Iš viso šukių: ${save.totalShards} · Rekordas: ${save.bestScore}`
            : `Patikros taškas: ${cp} banga · Rekordas: ${save.bestScore} · Iš viso šukių: ${save.totalShards}`}
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestartCheckpoint}
            className="w-full py-3 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {isOpenWorld
              ? 'Atgimti Sakuros Kaimelyje'
              : cp > 1
              ? `Pradėti nuo ${cp} bangos`
              : 'Žaisti dar kartą'}
          </button>
          {!isOpenWorld && (
            <button
              type="button"
              onClick={onExitTower}
              className="w-full py-2.5 rounded-xl bg-[#2d1f3a] hover:bg-[#3d2a4f] border border-[#f472b6]/40 text-[#fecdd3] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Išeiti iš bokšto (į Sakuros Kaimelį)
            </button>
          )}
          {!isOpenWorld && cp > 1 && (
            <button
              type="button"
              onClick={onRestartFresh}
              className="w-full py-2 rounded-xl bg-white/8 hover:bg-white/15 text-[#cbd5e1] text-xs font-medium transition-colors cursor-pointer"
            >
              Pradėti iš naujo (nuo 1 bangos)
            </button>
          )}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="flex-1 py-2.5 rounded-xl bg-[#27223a] hover:bg-[#332c4d] border border-[#f59e0b]/35 text-[#fef3c7] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#f59e0b]" />
              Tobulinimai
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="flex-1 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-[#cbd5e1] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Į pradžią
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  hud: HudSnapshot;
  save: SaveData;
  onReplayFinal: () => void;
  onRestartFresh: () => void;
  onExitTower: () => void;
  onTitle: () => void;
}

export function VictoryModal({
  hud,
  save,
  onReplayFinal,
  onRestartFresh,
  onExitTower,
  onTitle,
}: VictoryModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#110e1d]/80">
      <div className="w-full max-w-md rounded-2xl bg-[#181626] border border-[#fbbf24]/60 p-6 shadow-2xl text-center space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#fbbf24] tracking-wide uppercase">
            50 / 50 bangų įveikta!
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Bokštas užkariautas!
          </h2>
          <p className="text-sm text-[#fde68a] pt-1">
            Nugalėjai pagrindinį bosą — Bokšto Valdovą — ir gavai +250 premijos šukių!
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-left rounded-xl bg-[#221e33] p-4 tabular-nums">
          <div>
            <p className="text-xs text-[#94a3b8]">Taškai</p>
            <p className="font-display text-2xl font-bold text-white">{hud.score}</p>
          </div>
          <div>
            <p className="text-xs text-[#94a3b8]">Iš viso šukių</p>
            <p className="font-display text-2xl font-bold text-[#fde047]">{save.totalShards}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onReplayFinal}
            className="w-full py-3 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Dar kartą kovoti su Bosu (50 b.)
          </button>
          <button
            type="button"
            onClick={onExitTower}
            className="w-full py-2.5 rounded-xl bg-[#2d1f3a] hover:bg-[#3d2a4f] border border-[#f472b6]/45 text-[#fecdd3] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Grįžti į Sakuros Kaimelį
          </button>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onRestartFresh}
              className="flex-1 py-2.5 rounded-xl bg-[#27223a] hover:bg-[#352e4f] border border-white/15 text-white text-sm font-medium cursor-pointer"
            >
              Nuo 1 bangos
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="flex-1 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-[#cbd5e1] text-sm font-medium cursor-pointer"
            >
              Į pradžią
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
