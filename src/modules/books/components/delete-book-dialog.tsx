"use client";

import { useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/toast";

import { deleteBook } from "../actions/delete";

type DeleteBookDialogProps = {
  bookId: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Confirmation before deleting a book. Controlled, so it can be opened from a menu item:
 * the dialog must live outside the menu, which unmounts its content when it closes.
 */
export function DeleteBookDialog({
  bookId,
  title,
  open,
  onOpenChange,
}: DeleteBookDialogProps) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this book?</AlertDialogTitle>
          <AlertDialogDescription>
            “{title}” will be deleted permanently, with its reading progress,
            bookmarks and highlights. This can’t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              // Keep the dialog open until the server answers.
              event.preventDefault();
              startTransition(async () => {
                const result = await deleteBook(bookId);
                if (result.ok) {
                  onOpenChange(false);
                  toast({
                    kind: "success",
                    title: "Book deleted",
                    description: title,
                  });
                } else {
                  toast({
                    kind: "error",
                    title: "Couldn’t delete the book",
                    description: result.error,
                  });
                }
              });
            }}
          >
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
