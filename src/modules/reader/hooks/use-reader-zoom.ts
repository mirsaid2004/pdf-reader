"use client";

import { useCallback, useState } from "react";

import { useStoredState } from "@/lib/use-stored-state";

import {
  clamp,
  CSS_UNITS,
  MAX_FIT_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
  nextZoomStep,
  ZOOM_STEPS,
} from "../lib/zoom";
import { PAD_X } from "./use-virtual-pages";

type Params = {
  /** Width of the scroller in CSS px. */
  viewWidth: number;
  /** Width of page 1 in PDF points (used for "fit width"). */
  pageWidth: number;
};

/**
 * Reader zoom: "fit width" or a fixed level, remembered per device, plus a
 * temporary pinch level that is committed when the pinch ends.
 */
export function useReaderZoom({ viewWidth, pageWidth }: Params) {
  const [zoomValue, setZoomValue] = useStoredState("reader:zoom", "fit");
  const [pinchZoom, setPinchZoomState] = useState<number | null>(null);

  const fitZoom = clamp(
    (viewWidth - PAD_X * 2) / (pageWidth * CSS_UNITS),
    MIN_ZOOM,
    MAX_FIT_ZOOM,
  );
  const storedZoom = Number.parseFloat(zoomValue);
  const isFit =
    pinchZoom === null && !(storedZoom >= MIN_ZOOM && storedZoom <= MAX_ZOOM);
  const zoom = pinchZoom ?? (isFit ? fitZoom : storedZoom);

  const stepZoom = useCallback(
    (direction: 1 | -1) => {
      const next = nextZoomStep(zoom, direction);
      if (next) setZoomValue(String(next));
    },
    [zoom, setZoomValue],
  );

  const fitWidth = useCallback(() => setZoomValue("fit"), [setZoomValue]);

  const setPinchZoom = useCallback(
    (value: number) => setPinchZoomState(clamp(value, MIN_ZOOM, MAX_ZOOM)),
    [],
  );

  /** Commit the pinched zoom as the preference (rounded to avoid noisy values). */
  const endPinch = useCallback(() => {
    setPinchZoomState((value) => {
      if (value !== null) setZoomValue(String(Math.round(value * 100) / 100));
      return null;
    });
  }, [setZoomValue]);

  return {
    zoom,
    cssScale: zoom * CSS_UNITS,
    isFit,
    canZoomIn: zoom < MAX_ZOOM - 0.001,
    canZoomOut: zoom > ZOOM_STEPS[0]! + 0.001,
    stepZoom,
    fitWidth,
    setPinchZoom,
    endPinch,
  };
}
