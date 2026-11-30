"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { createShelf } from "../actions/shelves";

export function NewShelfForm({
  onCreated,
}: {
  onCreated: (shelfId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="justify-start font-normal text-foreground/70 hover:bg-muted"
      >
        + New shelf
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        const name = String(
          new FormData(event.currentTarget).get("name") ?? "",
        );
        startTransition(async () => {
          const result = await createShelf(name);
          if (!result.ok) return setError(result.error);
          setOpen(false);
          setError(null);
          onCreated(result.data.id);
        });
      }}
    >
      <Input
        name="name"
        autoFocus
        required
        maxLength={40}
        placeholder="Shelf name"
        aria-label="New shelf name"
        disabled={pending}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            setError(null);
          }
        }}
        className="h-8 md:text-sm"
      />
      <div className="flex gap-2 text-xs">
        <Button type="submit" size="xs" disabled={pending}>
          {pending ? "Creating…" : "Create"}
        </Button>
        <Button
          type="button"
          variant="link"
          size="xs"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
          className="text-muted-foreground"
        >
          Cancel
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
