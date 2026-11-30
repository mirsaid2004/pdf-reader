"use client";

import Link from "next/link";
import { useTransition } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOutAction, UserAvatar } from "@/modules/auth";

type UserMenuDropdownProps = {
  name: string | null;
  email: string | null;
  image: string | null;
};

export function UserMenuDropdown({
  name,
  email,
  image,
}: UserMenuDropdownProps) {
  const [signingOut, startSignOut] = useTransition();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label="Open user menu"
        className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <UserAvatar name={name} image={image} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="py-2 font-normal">
          <p className="truncate text-sm font-medium">{name ?? "Reader"}</p>
          {email && (
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="py-2">
          <Link href="/library">My library</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="py-2">
          <Link href="/stats">Reading stats</Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="py-2"
          disabled={signingOut}
          onSelect={() => startSignOut(() => signOutAction())}
        >
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
