"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "./ui/button";

type ErrorScreenProps = {
  /** What Next passes to `error.tsx` (any thrown value). */
  error: unknown;
  retry: () => void;
  title?: string;
  description?: string;
  /** Where "go back" leads. */
  backHref?: string;
  backLabel?: string;
};

/** Friendly full-section error UI used by every `error.tsx`. */
export function ErrorScreen({
  error,
  retry,
  title = "Something went wrong",
  description = "An unexpected error occurred. You can try again, or head back and carry on.",
  backHref = "/library",
  backLabel = "Back to library",
}: ErrorScreenProps) {
  // Server errors arrive with a generic message and a digest that matches the server log.
  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-md text-foreground/70">{description}</p>
      {digest && (
        <p className="text-xs text-muted-foreground">Reference: {digest}</p>
      )}
      <div className="flex gap-2">
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href={backHref}>{backLabel}</Link>
        </Button>
      </div>
    </main>
  );
}
