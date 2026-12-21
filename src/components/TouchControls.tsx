import React, { useRef, useState } from 'react';
import { Swords, Wind, Flame, ArrowUp, Waves, FlaskConical, Zap, Heart } from 'lucide-react';

interface TouchControlsProps {
  skill2Ready: boolean;
  skill2CooldownRatio: number;
  skill3Ready: boolean;
  skill3CooldownRatio: number;
  skill4Ready: boolean;
  skill4CooldownRatio: number;
  skill5Ready: boolean;
  skill5CooldownRatio: number;
  dashCooldownRatio: number;
  elixirCount: number;
  onMove: (x: number, y: number) => void;
  onAttack: () => void;
  onSkill2: () => void;
  onSkill3: () => void;
  onSkill4: () => void;
  onSkill5: () => void;
  onUseElixir: () => void;
  onDash: () => void;
  onJump: () => void;
}

export function TouchControls({
  skill2Ready,
  skill2CooldownRatio,
  skill3Ready,
  skill3CooldownRatio,
  skill4Ready,
  skill4CooldownRatio,
  skill5Ready,
  skill5CooldownRatio,
  dashCooldownRatio,
  elixirCount,
  onMove,
  onAttack,
  onSkill2,
  onSkill3,
  onSkill4,
  onSkill5,
  onUseElixir,
  onDash,
  onJump,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between p-5 pb-7 sm:p-7">
      {/* Virtual Thumbstick (Left) */}
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#161826]/65 border border-white/20 flex items-center justify-center touch-none"
      >
        <div
          className="w-12 h-12 rounded-full bg-white/85 shadow-md pointer-events-none"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Action Buttons (Right) */}
      <div className="pointer-events-auto flex items-end gap-2">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onSkill5();
            }}
            className={`relative w-12 h-12 rounded-full border flex flex-col items-center justify-center gap-0.5 font-medium text-[9px] transition-colors touch-none overflow-hidden ${
              skill5Ready
                ? 'bg-[#059669]/92 border-[#6ee7b7] text-white shadow-[0_4px_14px_rgba(5,150,105,0.45)]'
                : 'bg-[#161826]/75 border-white/15 text-white/50'
            }`}
          >
            {skill5CooldownRatio > 0.01 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                style={{ height: `${skill5CooldownRatio * 100}%` }}
              />
            )}
            <Heart className="relative z-10 w-3.5 h-3.5" />
            <span className="relative z-10">Gydymas</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onSkill4();
            }}
            className={`relative w-12 h-12 rounded-full border flex flex-col items-center justify-center gap-0.5 font-medium text-[9px] transition-colors touch-none overflow-hidden ${
              skill4Ready
                ? 'bg-[#0369a1]/92 border-[#7dd3fc] text-white shadow-[0_4px_14px_rgba(56,189,248,0.45)]'
                : 'bg-[#161826]/75 border-white/15 text-white/50'
            }`}
          >
            {skill4CooldownRatio > 0.01 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                style={{ height: `${skill4CooldownRatio * 100}%` }}
              />
            )}
            <Zap className="relative z-10 w-3.5 h-3.5 text-[#fde047]" />
            <span className="relative z-10">Žaibas</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onSkill3();
            }}
            className={`relative w-14 h-14 rounded-full border flex flex-col items-center justify-center gap-0.5 font-medium text-[10px] transition-colors touch-none overflow-hidden ${
              skill3Ready
                ? 'bg-[#f59e0b]/92 border-[#fde68a] text-[#1a1308] shadow-[0_6px_18px_rgba(245,158,11,0.45)]'
                : 'bg-[#161826]/75 border-white/15 text-white/50'
            }`}
          >
            {skill3CooldownRatio > 0.01 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                style={{ height: `${skill3CooldownRatio * 100}%` }}
              />
            )}
            <Flame className="relative z-10 w-4 h-4" />
            <span className="relative z-10">Audra</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onSkill2();
            }}
            className={`relative w-14 h-14 rounded-full border flex flex-col items-center justify-center gap-0.5 font-medium text-[10px] transition-colors touch-none overflow-hidden ${
              skill2Ready
                ? 'bg-[#0284c7]/90 border-[#7dd3fc] text-white shadow-[0_6px_18px_rgba(2,132,199,0.4)]'
                : 'bg-[#161826]/75 border-white/15 text-white/50'
            }`}
          >
            {skill2CooldownRatio > 0.01 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                style={{ height: `${skill2CooldownRatio * 100}%` }}
              />
            )}
            <Waves className="relative z-10 w-4 h-4" />
            <span className="relative z-10">Banga</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="w-14 h-14 rounded-full bg-[#3b3f6b]/90 active:bg-[#4e5389] border border-white/30 text-white flex flex-col items-center justify-center gap-0.5 font-medium text-[10px] shadow-md touch-none"
          >
            <ArrowUp className="w-4 h-4" />
            <span>Šokti</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onDash();
            }}
            className={`w-14 h-14 rounded-full border flex flex-col items-center justify-center gap-0.5 font-medium text-[10px] transition-colors touch-none ${
              dashCooldownRatio <= 0.05
                ? 'bg-[#2b325b]/88 border-white/25 text-white'
                : 'bg-[#161826]/65 border-white/10 text-white/45'
            }`}
          >
            <Wind className="w-4 h-4" />
            <span>Puolimas</span>
          </button>
        </div>

        <div className="flex flex-col gap-2 items-center">
          <button
            type="button"
            disabled={elixirCount <= 0}
            onPointerDown={(e) => {
              e.stopPropagation();
              onUseElixir();
            }}
            className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center font-semibold text-[10px] tabular-nums touch-none ${
              elixirCount > 0
                ? 'bg-[#059669]/92 border-[#6ee7b7] text-white shadow-[0_4px_14px_rgba(5,150,105,0.45)]'
                : 'bg-[#161826]/65 border-white/10 text-white/40'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            <span>{elixirCount}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAttack();
            }}
            className="w-18 h-18 rounded-full bg-[#e11d48]/92 active:bg-[#be123c] border-2 border-[#fecdd3]/60 text-white flex flex-col items-center justify-center gap-0.5 font-semibold text-xs shadow-[0_8px_24px_rgba(225,29,72,0.5)] touch-none"
          >
            <Swords className="w-6 h-6" />
            <span>Kirtis</span>
          </button>
        </div>
      </div>
    </div>
  );
}
