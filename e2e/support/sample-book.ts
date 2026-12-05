import path from "node:path";

import type { BookOutlineItem } from "../../src/server/db/schema";

/** What `e2e/fixtures/make-sample-pdf.mjs` puts in `sample.pdf`. Keep the two in sync. */
export const SAMPLE_PDF = path.resolve(__dirname, "../fixtures/sample.pdf");

export const SAMPLE_BOOK = {
  title: "E2E Sample Book",
  author: "Test Author",
  pageCount: 6,
  /** Appears only on this page. */
  uniqueWord: "zephyrine",
  uniqueWordPage: 4,
  /** A full line of page 1, used to make a highlight. */
  page1Line: "This sample book exists for automated tests.",
} as const;

/** Same outline the PDF holds, as the upload would store it (raw title included). */
export const SAMPLE_OUTLINE: BookOutlineItem[] = [
  { title: "&#160;Introduction", page: 1, items: [] },
  {
    title: "Chapter One: Basics",
    page: 2,
    items: [
      { title: "Section 1.1", page: 3, items: [] },
      { title: "Section 1.2", page: 4, items: [] },
    ],
  },
  { title: "Chapter Two: Practice", page: 5, items: [] },
  { title: "The End", page: 6, items: [] },
];
