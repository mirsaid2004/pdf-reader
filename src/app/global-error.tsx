"use client";

// Replaces the root layout when it fails, so it brings its own <html>, <body> and styles.
import "./globals.css";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Something went wrong
        </h1>
        <p className="max-w-md text-foreground/70">
          The app hit an unexpected problem. Trying again usually fixes it.
        </p>
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
      </body>
    </html>
  );
}
