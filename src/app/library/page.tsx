import type { Metadata } from "next";

import { LibraryPage } from "@/modules/library/server";

export const metadata: Metadata = { title: "Library" };

export default function Page({ searchParams }: PageProps<"/library">) {
  return <LibraryPage searchParams={searchParams} />;
}
