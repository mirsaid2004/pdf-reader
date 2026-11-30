import type { Metadata } from "next";

import { StatsPage } from "@/modules/stats/server";

export const metadata: Metadata = { title: "Reading stats" };

export default function Page() {
  return <StatsPage />;
}
