import { MinusIcon, PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import { ToolbarIconButton } from "./toolbar-icon-button";

type ZoomControlsProps = {
  zoomPercent: number;
  isFit: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
};

/** Zoom out / level / zoom in (hidden on small screens) and "Fit". */
export function ZoomControls({
  zoomPercent,
  isFit,
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onFitWidth,
}: ZoomControlsProps) {
  return (
    <div className="ml-1 flex items-center gap-0.5">
      <ToolbarIconButton
        className="hidden sm:inline-flex"
        aria-label="Zoom out"
        disabled={!canZoomOut}
        onClick={onZoomOut}
      >
        <MinusIcon aria-hidden />
      </ToolbarIconButton>
      <span
        className="hidden w-11 text-center text-xs text-muted-foreground tabular-nums sm:inline"
        aria-live="polite"
      >
        {zoomPercent}%
      </span>
      <ToolbarIconButton
        className="hidden sm:inline-flex"
        aria-label="Zoom in"
        disabled={!canZoomIn}
        onClick={onZoomIn}
      >
        <PlusIcon aria-hidden />
      </ToolbarIconButton>
      <Button
        type="button"
        variant="ghost"
        onClick={onFitWidth}
        aria-pressed={isFit}
        className="px-2 text-xs aria-pressed:bg-accent"
      >
        Fit
      </Button>
    </div>
  );
}
