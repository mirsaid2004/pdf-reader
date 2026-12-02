"use client";

import { useEffect, useRef } from "react";

const TAP_MAX_MOVE_PX = 10;
const TAP_MAX_MS = 350;

type Params = {
  /** Current zoom, the starting point of a pinch. */
  zoom: number;
  onPinch: (zoom: number) => void;
  onPinchEnd: () => void;
  /** A short, still, single-finger tap (not while text is being selected). */
  onTap: (event: React.PointerEvent) => void;
};

/** Touch handlers for the scroller: taps and two-finger pinch zoom. */
export function useTouchGestures({ zoom, onPinch, onPinchEnd, onTap }: Params) {
  const tap = useRef<{ id: number; x: number; y: number; at: number } | null>(
    null,
  );
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const pinchFrame = useRef(0);
  const zoomRef = useRef(zoom);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const pinchDistance = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType !== "touch") return;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    if (pointers.current.size === 2) {
      tap.current = null;
      pinch.current = { distance: pinchDistance(), zoom: zoomRef.current };
    } else if (event.isPrimary) {
      tap.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        at: Date.now(),
      };
    }
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const start = pinch.current;
    if (!start || pointers.current.size !== 2 || start.distance === 0) return;
    cancelAnimationFrame(pinchFrame.current);
    pinchFrame.current = requestAnimationFrame(() => {
      onPinch(start.zoom * (pinchDistance() / start.distance));
    });
  };

  const endPointer = (event: React.PointerEvent, cancelled: boolean) => {
    if (event.pointerType !== "touch") return;
    pointers.current.delete(event.pointerId);

    if (pinch.current && pointers.current.size < 2) {
      cancelAnimationFrame(pinchFrame.current);
      pinch.current = null;
      onPinchEnd();
      return;
    }

    const start = tap.current;
    tap.current = null;
    if (cancelled || !start || start.id !== event.pointerId) return;
    if (
      Math.hypot(event.clientX - start.x, event.clientY - start.y) >
      TAP_MAX_MOVE_PX
    )
      return;
    if (Date.now() - start.at > TAP_MAX_MS) return;
    if (!window.getSelection()?.isCollapsed) return; // text selection in progress
    onTap(event);
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (event: React.PointerEvent) => endPointer(event, false),
    onPointerCancel: (event: React.PointerEvent) => endPointer(event, true),
  };
}
