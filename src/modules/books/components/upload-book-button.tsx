"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { useUploadBook } from "../hooks/use-upload-book";
import { UploadBookPanel } from "./upload-book-panel";

export function UploadBookButton({ label = "Upload PDF" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  const upload = useUploadBook();
  const busy =
    upload.state.status === "uploading" || upload.state.status === "finalizing";

  const close = () => {
    // Closing always resets; mid-upload this aborts the in-flight PUTs.
    upload.reset();
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
    >
      <DialogTrigger asChild>
        <Button type="button">{label}</Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="gap-0 rounded-2xl p-0 shadow-xl sm:max-w-lg"
      >
        <div className="flex items-center justify-between border-b px-5 py-3">
          <DialogTitle className="text-base">Upload a book</DialogTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={close}
            className="font-normal text-muted-foreground hover:bg-muted"
          >
            {busy ? "Cancel upload" : "Close"}
          </Button>
        </div>
        <div className="p-5">
          <UploadBookPanel {...upload} onClose={close} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
