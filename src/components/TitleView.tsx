import {
  Backpack,
  Compass,
  Maximize2,
  Minimize2,
  Music,
  Play,
  Sparkles,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHECKPOINT_WAVES, MusicTheme, SaveData } from '../game/types';

const THEME_LABELS: Record<MusicTheme, string> = {
  cheerful: 'Linksma',
  heroic: 'Kovos',
  calm: 'Rami',
};

interface TitleViewProps {
  save: SaveData;
  isFullscreen: boolean;
  onStartOpenWorld: () => void;
  onStart: (startWave?: number) => void;
  onOpenUpgrades: () => void;
  onOpenInventory: () => void;
  onOpenShop: () => void;
  onToggleMusic: () => void;
  onCycleMusicTheme: () => void;
  onToggleSfx: () => void;
  onToggleFullscreen: () => void;
}

export function TitleView({
  save,
  isFullscreen,
  onStartOpenWorld,
  onStart,
  onOpenUpgrades,
  onOpenInventory,
  onOpenShop,
  onToggleMusic,
  onCycleMusicTheme,
  onToggleSfx,
  onToggleFullscreen,
}: TitleViewProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-6 md:p-10">
      {/* Subtle scrim at top and bottom so text stays crisp against the sunset */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#1a162b]/65 via-transparent to-[#161224]/80 -z-10" />

      {/* Top row: subtle audio & fullscreen controls on right */}
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-medium text-[#ffe4ec]/90 tracking-wide">
          {save.bestWave > 0 ? (
            <div className="flex items-center gap-2 tabular-nums">
              <span>Geriausia banga {save.bestWave}</span>
              <span aria-hidden="true">·</span>
              <span>Rekordas {save.bestScore}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#fbbf24]">{save.totalShards} šukių</span>
            </div>
          ) : (
            <span>3D anime veiksmo arena</span>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={save.musicEnabled ? 'Išjungti muziką' : 'Įjungti muziką'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161826]/75 border border-white/15 text-xs font-medium text-[#f8f5f0] hover:bg-[#23263a]/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Music className={`w-4 h-4 ${save.musicEnabled ? 'text-[#f472b6]' : 'text-[#64748b]'}`} />
            <span className="hidden sm:inline">{save.musicEnabled ? 'Muzika' : 'Be muzikos'}</span>
          </button>
          <button
            type="button"
            onClick={onCycleMusicTheme}
            title="Pakeisti muzikos melodiją"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161826]/75 border border-[#f472b6]/35 text-xs font-medium text-[#fecdd3] hover:bg-[#23263a]/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Melodija: {THEME_LABELS[save.musicTheme]}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={save.sfxEnabled ? 'Išjungti efektus' : 'Įjungti efektus'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161826]/75 border border-white/15 text-xs font-medium text-[#f8f5f0] hover:bg-[#23263a]/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {save.sfxEnabled ? (
              <Volume2 className="w-4 h-4 text-[#fbbf24]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#94a3b8]" />
            )}
            <span className="hidden sm:inline">{save.sfxEnabled ? 'Garsas' : 'Tylu'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Išeiti iš viso ekrano' : 'Visas ekranas'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161826]/75 border border-white/15 text-xs font-medium text-[#f8f5f0] hover:bg-[#23263a]/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-white" />
            ) : (
              <Maximize2 className="w-4 h-4 text-white" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Mažinti' : 'Visas ekranas'}</span>
          </button>
        </div>
      </div>

      {/* Bottom-left hero lockup keeping center 3D scene open */}
      <div className="pointer-events-auto max-w-xl flex flex-col gap-5 pb-2">
        <div className="space-y-2">
          <p className="text-sm font-medium text-[#fecdd3] tracking-wide">
            Sakuros Ašmenys
          </p>
          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white leading-[1.02] [text-wrap:balance] drop-shadow-[0_6px_24px_rgba(22,12,32,0.55)]">
            Sakura Blade
          </h1>
          <p className="text-base text-[#f5efe8]/90 max-w-md leading-relaxed drop-shadow-[0_2px_10px_rgba(22,12,32,0.65)]">
            Keliauk po atvirą 5 biomų pasaulį, atidaryk lobio skrynias, nugalėk regionų bosus arba lipk į 50 bangų Bokštą.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartOpenWorld}
            className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#e11d48] hover:bg-[#be123c] active:scale-[0.98] text-white font-display font-semibold text-base shadow-[0_10px_30px_rgba(225,29,72,0.42)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-5 h-5" />
            Atviras pasaulis
          </button>
          <button
            type="button"
            onClick={() => onStart(save.checkpointWave)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#161826]/86 hover:bg-[#23263b]/95 border border-[#f472b6]/45 text-white font-medium text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current text-[#f472b6]" />
            {save.checkpointWave > 1
              ? `Bokštas (${save.checkpointWave} b.)`
              : 'Bokštas (50 b.)'}
          </button>
          <button
            type="button"
            onClick={onOpenUpgrades}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#161826]/82 hover:bg-[#23263b]/95 border border-white/20 text-[#fef3c7] font-medium text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#f59e0b]" />
            Tobulinimai
          </button>
          <button
            type="button"
            onClick={onOpenInventory}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#161826]/82 hover:bg-[#23263b]/95 border border-white/20 text-white font-medium text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Backpack className="w-4 h-4 text-[#38bdf8]" />
            Inventorius
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#161826]/82 hover:bg-[#23263b]/95 border border-[#fbbf24]/35 text-[#fde68a] font-medium text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Store className="w-4 h-4 text-[#f59e0b]" />
            Parduotuvė
          </button>
        </div>

        {save.checkpointWave > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] font-medium text-[#fde68a] mr-1">
              Bokšto aukštai:
            </span>
            {CHECKPOINT_WAVES.filter((cp) => cp <= save.checkpointWave).map((cp) => (
              <button
                key={cp}
                type="button"
                onClick={() => onStart(cp)}
                className="px-2.5 py-1 rounded-lg bg-[#161826]/82 hover:bg-[#e11d48] border border-white/20 text-[11px] font-semibold text-white tabular-nums transition-colors cursor-pointer"
              >
                {cp === 50 ? '50 (Bosas)' : `${cp} b.`}
              </button>
            ))}
          </div>
        )}

        <div className="hidden sm:flex flex-wrap items-center gap-2.5 text-xs text-[#e2dce6]/85 pt-1">
          <span>WASD / Rodyklės — judėti</span>
          <span aria-hidden="true">·</span>
          <span>Space — šokti</span>
          <span aria-hidden="true">·</span>
          <span>Shift — šuolis pirmyn</span>
          <span aria-hidden="true">·</span>
          <span>Deš. pelės kl. — kamera</span>
          <span aria-hidden="true">·</span>
          <span>1/2/3 (Pelė/E/Q) — skilai</span>
          <span aria-hidden="true">·</span>
          <span>H — eleksiras</span>
          <span aria-hidden="true">·</span>
          <span>I — inventorius</span>
          <span aria-hidden="true">·</span>
          <span>B — parduotuvė</span>
          <span aria-hidden="true">·</span>
          <span>F — visas ekranas</span>
        </div>
      </div>
    </div>
  );
}
