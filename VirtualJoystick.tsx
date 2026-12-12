import React, { useRef, useState } from 'react';
import { ArrowUp, Hand } from 'lucide-react';
import { MissionZone, VillageHouse } from '../types/game';

interface VirtualJoystickProps {
  vectorRef: React.MutableRefObject<{ x: number; y: number }>;
  onJump: () => void;
  onInteract: () => void;
  nearZone: MissionZone | null;
  nearHouse?: VillageHouse | null;
  hasInteriorInteract?: boolean;
  hideJump?: boolean;
  disabled: boolean;
}

export const TouchControls: React.FC<VirtualJoystickProps> = ({
  vectorRef,
  onJump,
  onInteract,
  nearZone,
  nearHouse,
  hasInteriorInteract = false,
  hideJump = false,
  disabled,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);
  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobPos({ x: dx, y: dy });
    vectorRef.current = { x: dx / maxRadius, y: dy / maxRadius };
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobPos({ x: 0, y: 0 });
    vectorRef.current = { x: 0, y: 0 };
  };

  if (disabled) return null;

  return (
    <>
      {/* Left Bottom Virtual Joystick */}
      <div className="fixed bottom-5 left-5 z-20 flex flex-col items-center gap-1.5 pointer-events-auto">
        <div
          ref={padRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            activePointerId.current = e.pointerId;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={resetStick}
          onPointerCancel={resetStick}
          aria-label="Joystick Gerak Lala"
          className="relative w-28 h-28 rounded-full bg-white/85 border-4 border-emerald-600/40 shadow-[0_8px_20px_rgba(0,0,0,0.2)] flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
        >
          {/* Crosshair guide */}
          <div className="w-16 h-16 rounded-full border-2 border-dashed border-emerald-500/40 pointer-events-none" />
          {/* Movable Thumb Knob */}
          <div
            style={{
              transform: `translate3d(${knobPos.x}px, ${knobPos.y}px, 0)`,
            }}
            className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-amber-300 to-orange-500 border-4 border-white shadow-md pointer-events-none"
          />
        </div>
        <span className="px-2.5 py-0.5 rounded-xl bg-emerald-950/75 text-white font-display font-bold text-[11px] tracking-wide">
          WASD / Geser
        </span>
      </div>

      {/* Right Bottom Action Buttons (Lompat + Interaksi) */}
      <div className="fixed bottom-5 right-5 z-20 flex items-end gap-3 pointer-events-auto">
        {(nearZone || nearHouse || hasInteriorInteract) && (
          <button
            type="button"
            onClick={onInteract}
            className="flex flex-col items-center justify-center w-24 h-24 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 active:translate-y-1 text-white border-4 border-white shadow-[0_10px_22px_rgba(5,150,105,0.45)] cursor-pointer"
          >
            <Hand className="w-8 h-8 mb-0.5" />
            <span className="font-display font-bold text-xs leading-tight text-center px-1">
              {nearHouse ? 'MASUK (E)' : 'Interaksi (E)'}
            </span>
          </button>
        )}

        {!hideJump && (
          <button
            type="button"
            onClick={onJump}
            aria-label="Lompat"
            className="flex flex-col items-center justify-center w-20 h-20 rounded-full bg-gradient-to-b from-amber-300 to-orange-500 hover:from-amber-200 hover:to-orange-400 active:translate-y-1 text-amber-950 border-4 border-white shadow-[0_10px_22px_rgba(234,88,12,0.4)] cursor-pointer"
          >
            <ArrowUp className="w-8 h-8 stroke-[3]" />
            <span className="font-display font-bold text-xs">Lompat</span>
          </button>
        )}
      </div>
    </>
  );
};
