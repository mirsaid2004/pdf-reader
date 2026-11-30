import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser, SIGN_IN_PATH } from "@/server/auth";

import { UserMenuDropdown } from "./user-menu-dropdown";

/** Reads the session — render inside <Suspense>. */
export async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link href={SIGN_IN_PATH} className={buttonVariants({ size: "sm" })}>
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/library"
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        Library
      </Link>
      <UserMenuDropdown
        name={user.name}
        email={user.email}
        image={user.image}
      />
    </div>
  );
}
