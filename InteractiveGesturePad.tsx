import React, { useRef, useState } from 'react';
import { HandActivityPose } from '../../types/game';
import { ExtendedVeggieId } from '../../three/models/VeggiesAndNpcModels';
import { VoxelVeggiePicture } from './VoxelVisualGuide';

interface InteractiveGesturePadProps {
  mode: 'scrub' | 'chop' | 'stir' | 'dig' | 'pour' | 'ladle' | 'cover';
  progress: number; // 0..100
  label: string;
  veggieId?: ExtendedVeggieId;
  accentClass?: string;
  handPoseRef: React.MutableRefObject<HandActivityPose>;
  onProgressDelta: (deltaPct: number) => void;
  onSliceStroke?: () => void;
}

export const InteractiveGesturePad: React.FC<InteractiveGesturePadProps> = ({
  mode,
  progress,
  label,
  veggieId = 'wortel',
  accentClass = 'border-sky-400 bg-sky-50/90',
  handPoseRef,
  onProgressDelta,
  onSliceStroke,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastAngleRef = useRef<number | null>(null);
  const chopDirRef = useRef<'up' | 'down'>('up');
  const chopStrokeAccumRef = useRef(0);
  const [cursorDot, setCursorDot] = useState<{ x: number; y: number } | null>(null);

  const updatePointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
    const clampedX = Math.max(-1, Math.min(1, nx));
    const clampedY = Math.max(-1, Math.min(1, ny));

    handPoseRef.current = { active: true, x: clampedX, y: clampedY };
    setCursorDot({
      x: ((clampedX + 1) / 2) * 100,
      y: ((clampedY + 1) / 2) * 100,
    });

    if (!lastPosRef.current) {
      lastPosRef.current = { x: clientX, y: clientY };
      lastAngleRef.current = Math.atan2(ny, nx);
      return;
    }

    const dx = clientX - lastPosRef.current.x;
    const dy = clientY - lastPosRef.current.y;
    const dist = Math.hypot(dx, dy);
    lastPosRef.current = { x: clientX, y: clientY };

    if (mode === 'scrub' || mode === 'dig' || mode === 'pour' || mode === 'ladle' || mode === 'cover') {
      if (dist > 2) {
        onProgressDelta(dist * 0.16);
      }
    } else if (mode === 'chop') {
      if (dy < -3) {
        chopDirRef.current = 'up';
      } else if (dy > 3 && chopDirRef.current === 'up') {
        chopStrokeAccumRef.current += dy;
        if (chopStrokeAccumRef.current >= 24) {
          chopStrokeAccumRef.current = 0;
          chopDirRef.current = 'down';
          onSliceStroke?.();
        }
      }
    } else if (mode === 'stir') {
      const ang = Math.atan2(ny, nx);
      const prevAng = lastAngleRef.current ?? ang;
      let dAng = ang - prevAng;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      lastAngleRef.current = ang;
      if (Math.abs(dAng) < 1.2 && Math.hypot(nx, ny) > 0.12) {
        onProgressDelta((Math.abs(dAng) / (Math.PI * 2)) * 34);
      }
    }
  };

  const endDrag = () => {
    draggingRef.current = false;
    lastPosRef.current = null;
    lastAngleRef.current = null;
    handPoseRef.current = { active: false, x: 0, y: 0 };
    setCursorDot(null);
  };

  const clampedPct = Math.min(100, Math.round(progress));

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs font-display font-bold text-slate-700 mb-1 px-1">
        <span>{label}</span>
        <span className="tabular-nums text-emerald-700">{clampedPct}%</span>
      </div>

      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          updatePointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          updatePointer(e.clientX, e.clientY);
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={`relative w-full h-24 sm:h-28 rounded-2xl border-4 border-dashed ${accentClass} flex items-center justify-center gap-4 select-none touch-none cursor-grab active:cursor-grabbing overflow-hidden px-3`}
      >
        {/* Visual Voxel Scene Inside Pad */}
        {mode === 'scrub' && (
          <div className="pointer-events-none flex items-center gap-3">
            <div className="flex flex-col items-center">
              <div className="w-10 h-3 bg-slate-400 border-2 border-slate-600 rounded-sm" />
              <div className="w-3 h-7 bg-sky-400 animate-pulse" />
            </div>
            <div className="relative">
              <VoxelVeggiePicture
                id={veggieId}
                dirty={clampedPct < 80}
                className="w-14 h-14"
              />
              {clampedPct > 15 && clampedPct < 98 && (
                <>
                  <div className="absolute -top-1 -left-1 w-3.5 h-3.5 bg-white border-2 border-sky-300 rounded-sm" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white border-2 border-sky-300 rounded-sm" />
                </>
              )}
            </div>
            <span className="font-display font-bold text-xs sm:text-sm text-sky-900">
              ← Gosok kiri & kanan →
            </span>
          </div>
        )}

        {mode === 'chop' && (
          <div className="pointer-events-none flex items-center gap-3">
            <div className="px-3 py-1 rounded-lg bg-amber-200 border-2 border-amber-500 flex items-center gap-2">
              <VoxelVeggiePicture
                id={veggieId}
                sliced={clampedPct > 0}
                className="w-12 h-12"
              />
            </div>
            <span className="font-display font-bold text-xs sm:text-sm text-orange-950">
              ↑↓ Geser pisau naik & turun!
            </span>
          </div>
        )}

        {mode === 'stir' && (
          <div className="pointer-events-none flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-slate-300 border-4 border-slate-500 flex items-center justify-center">
              <div className="w-10 h-10 rounded-lg bg-orange-400 flex items-center justify-center">
                <div className="w-2.5 h-2.5 bg-white/80 rounded-sm animate-ping" />
              </div>
            </div>
            <span className="font-display font-bold text-xs sm:text-sm text-amber-950">
              ↻ Putar melingkar untuk mengaduk!
            </span>
          </div>
        )}

        {mode === 'dig' && (
          <div className="pointer-events-none flex items-center gap-3">
            <div className="w-16 h-10 rounded-lg bg-amber-900 border-2 border-amber-950 flex items-center justify-center">
              <div
                style={{ width: `${Math.max(20, clampedPct * 0.75)}%` }}
                className="h-5 bg-stone-950 rounded-sm"
              />
            </div>
            <span className="font-display font-bold text-xs sm:text-sm text-amber-950">
              ↓↑ Gali tanah dengan sekop!
            </span>
          </div>
        )}

        {mode === 'pour' && (
          <div className="pointer-events-none flex items-center gap-3">
            <div className="flex items-center gap-1">
              <div className="w-8 h-7 bg-sky-500 border-2 border-sky-800 rounded-sm" />
              <div className="w-4 h-2.5 bg-sky-400 border border-sky-800 -mt-2" />
              <div className="w-2.5 h-2.5 bg-sky-300 mt-4 animate-bounce" />
            </div>
            <span className="font-display font-bold text-xs sm:text-sm text-sky-950">
              → Geser untuk menuang!
            </span>
          </div>
        )}

        {mode === 'ladle' && (
          <div className="pointer-events-none flex items-center gap-3">
            <div className="w-10 h-9 rounded-lg bg-slate-300 border-2 border-slate-600 flex items-center justify-center">
              <div className="w-6 h-5 bg-orange-500 rounded-sm" />
            </div>
            <span className="font-display font-bold text-lg text-orange-600">→</span>
            <div className="w-11 h-8 rounded-b-xl bg-white border-2 border-amber-500 flex items-end justify-center overflow-hidden">
              <div style={{ height: `${clampedPct}%` }} className="w-full bg-orange-400" />
            </div>
            <span className="font-display font-bold text-xs sm:text-sm text-orange-950">
              ←→ Sendok & tuang sup ke mangkuk!
            </span>
          </div>
        )}

        {mode === 'cover' && (
          <div className="pointer-events-none flex items-center gap-3">
            <div className="w-16 h-10 rounded-lg bg-amber-900 border-2 border-amber-950 flex items-center justify-center overflow-hidden">
              <div
                style={{ width: `${Math.max(15, clampedPct)}%` }}
                className="h-full bg-amber-700"
              />
            </div>
            <span className="font-display font-bold text-xs sm:text-sm text-amber-950">
              ←→ Sapu tanah menutupi benih!
            </span>
          </div>
        )}

        {/* Custom Voxel Tool Cursor Following Child's Finger/Mouse */}
        {cursorDot && (
          <div
            style={{ left: `${cursorDot.x}%`, top: `${cursorDot.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          >
            {mode === 'scrub' && (
              <div className="w-10 h-6 bg-yellow-300 border-2 border-amber-700 rounded-sm shadow-lg" />
            )}
            {mode === 'chop' && (
              <div className="flex items-center shadow-lg">
                <div className="w-4 h-3 bg-amber-500 border border-amber-900" />
                <div className="w-7 h-4 bg-slate-100 border border-slate-700" />
              </div>
            )}
            {mode === 'stir' && (
              <div className="w-5 h-10 bg-amber-700 border-2 border-amber-950 rounded-sm shadow-lg" />
            )}
            {(mode === 'dig' || mode === 'cover') && (
              <div className="w-7 h-7 bg-slate-300 border-2 border-slate-700 rounded-sm shadow-lg" />
            )}
            {mode === 'pour' && (
              <div className="w-6 h-6 bg-sky-400 border-2 border-white rounded-sm shadow-lg" />
            )}
            {mode === 'ladle' && (
              <div className="flex items-center shadow-lg">
                <div className="w-6 h-5 bg-slate-200 border-2 border-slate-700 rounded-md" />
                <div className="w-4 h-2 bg-orange-400 border border-slate-700" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
        <div
          style={{ width: `${clampedPct}%` }}
          className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-75"
        />
      </div>
    </div>
  );
};
