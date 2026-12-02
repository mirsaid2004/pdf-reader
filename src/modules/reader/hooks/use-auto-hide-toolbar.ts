"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const HIDE_DELAY_MS = 3000;

/**
 * Toolbar visibility. With `autoHide` on (fullscreen or a touch device) the
 * toolbar hides after a few idle seconds; mouse movement or a key brings it back.
 */
export function useAutoHideToolbar(autoHide: boolean) {
  const [visible, setVisible] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const scheduleHide = useCallback(() => {
    clearTimeout(hideTimer.current);
    if (autoHide) {
      hideTimer.current = setTimeout(() => setVisible(false), HIDE_DELAY_MS);
    }
  }, [autoHide]);

  const show = useCallback(() => {
    setVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  const hide = useCallback(() => {
    clearTimeout(hideTimer.current);
    setVisible(false);
  }, []);

  // (Re)start the idle timer when auto-hide turns on.
  useEffect(() => {
    scheduleHide();
    return () => clearTimeout(hideTimer.current);
  }, [scheduleHide]);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") show();
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("keydown", show);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("keydown", show);
    };
  }, [show]);

  return { visible, show, hide };
}
