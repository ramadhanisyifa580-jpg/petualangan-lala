import { useCallback, useEffect, useRef, useState } from 'react';
import { HandActivityPose } from '../../types/game';

export interface ActiveDragState<T> {
  payload: T;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
}

export function usePointerDrag<T>(
  handPoseRef: React.MutableRefObject<HandActivityPose>,
  dropTargetRef: React.RefObject<HTMLElement | null>,
  onDropSuccess: (payload: T) => void,
  onDropOutside?: (payload: T, wasTap: boolean) => void
) {
  const [dragState, setDragState] = useState<ActiveDragState<T> | null>(null);
  const [isOverDrop, setIsOverDrop] = useState(false);

  const dragRef = useRef<ActiveDragState<T> | null>(null);
  const callbacksRef = useRef({ onDropSuccess, onDropOutside });
  callbacksRef.current = { onDropSuccess, onDropOutside };

  const updateHandPoseFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const nx = Math.max(-1, Math.min(1, (clientX / vw) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, (clientY / vh) * 2 - 1));
      handPoseRef.current = { active: true, x: nx, y: ny };
    },
    [handPoseRef]
  );

  const checkHit = useCallback(
    (clientX: number, clientY: number) => {
      const el = dropTargetRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const pad = 18;
      return (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      );
    },
    [dropTargetRef]
  );

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      const updated = { ...dragRef.current, clientX: e.clientX, clientY: e.clientY };
      dragRef.current = updated;
      setDragState(updated);
      setIsOverDrop(checkHit(e.clientX, e.clientY));
      updateHandPoseFromClient(e.clientX, e.clientY);
    };

    const handleEnd = (e: PointerEvent) => {
      const current = dragRef.current;
      dragRef.current = null;
      setDragState(null);
      setIsOverDrop(false);
      handPoseRef.current = { active: false, x: 0, y: 0 };
      if (!current) return;

      const hit = checkHit(e.clientX, e.clientY);
      const dist = Math.hypot(e.clientX - current.startX, e.clientY - current.startY);
      if (hit) {
        callbacksRef.current.onDropSuccess(current.payload);
      } else {
        callbacksRef.current.onDropOutside?.(current.payload, dist < 10);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [Boolean(dragState), checkHit, handPoseRef, updateHandPoseFromClient]);

  const startDrag = useCallback(
    (payload: T, e: React.PointerEvent) => {
      e.preventDefault();
      const init: ActiveDragState<T> = {
        payload,
        clientX: e.clientX,
        clientY: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
      };
      dragRef.current = init;
      setDragState(init);
      setIsOverDrop(checkHit(e.clientX, e.clientY));
      updateHandPoseFromClient(e.clientX, e.clientY);
    },
    [checkHit, updateHandPoseFromClient]
  );

  return { dragState, isOverDrop, startDrag };
}
