import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Ghost icon button for the reader toolbar; `aria-pressed` toggles get the pressed surface. */
export function ToolbarIconButton({
  className,
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("aria-pressed:bg-accent", className)}
      {...props}
    />
  );
}
