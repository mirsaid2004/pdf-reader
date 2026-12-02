import type { BookTextIndex } from "./book-text-index.ts";

/** Pages are written to the cache in batches of this size while indexing. */
export const FLUSH_EVERY_PAGES = 25;

export type PageText = { page: number; text: string };

export type IndexCache = {
  load: () => Promise<Map<number, string>>;
  save: (batch: PageText[]) => Promise<void>;
};

/**
 * How a run ended. `"paused"`: stopped (aborted) while reading, can resume.
 * `"aborted"`: stopped while loading the cache or by a failure after the abort;
 * the caller leaves its status as it was.
 */
export type IndexRunResult = "ready" | "paused" | "error" | "aborted";

/** Pages 1…pageCount not yet in the index, nearest to `nearPage` first (ties: lower first). */
export function missingPages(
  pageCount: number,
  has: (page: number) => boolean,
  nearPage: number,
): number[] {
  return Array.from({ length: pageCount }, (_, i) => i + 1)
    .filter((page) => !has(page))
    .sort((a, b) => Math.abs(a - nearPage) - Math.abs(b - nearPage) || a - b);
}

/**
 * One indexing run: fill the index from the cache, then read the missing pages
 * (nearest to the reader first) and cache them in batches. Plain TS so it can be
 * tested without pdf.js, IndexedDB or React; the hook supplies those.
 */
export async function runIndexing(params: {
  index: BookTextIndex;
  pageCount: number;
  /** Where the reader is when reading starts. */
  nearPage: () => number;
  /** null when there is no cache (e.g. IndexedDB unavailable). */
  cache: IndexCache | null;
  readPages: (
    pages: number[],
    signal: AbortSignal,
    onPage: (page: number, text: string) => void,
  ) => Promise<void>;
  signal: AbortSignal;
  /** The cached pages are in the index. */
  onCacheLoaded: () => void;
  /** Reading pages starts. */
  onReading: () => void;
  /** One more page is in the index. */
  onPage: () => void;
}): Promise<IndexRunResult> {
  const { index, pageCount, cache, signal } = params;

  try {
    const cached = await cache?.load();
    cached?.forEach((text, page) => index.addPage(page, text));
  } catch {
    // a broken cache just means we re-read the book
  }
  if (signal.aborted) return "aborted";
  params.onCacheLoaded();

  const missing = missingPages(
    pageCount,
    (page) => index.has(page),
    params.nearPage(),
  );
  if (missing.length === 0) return "ready";

  const buffer: PageText[] = [];
  const flush = async () => {
    if (!cache || buffer.length === 0) return;
    const batch = buffer.splice(0);
    try {
      await cache.save(batch);
    } catch {
      // caching is best-effort
    }
  };

  params.onReading();
  try {
    await params.readPages(missing, signal, (page, text) => {
      index.addPage(page, text);
      buffer.push({ page, text });
      if (buffer.length >= FLUSH_EVERY_PAGES) void flush();
      params.onPage();
    });
  } catch {
    // The document went away (reader closed/hidden) or a page failed to parse.
    if (signal.aborted) return "aborted";
    await flush();
    return "error";
  }

  await flush();
  return signal.aborted ? "paused" : "ready";
}
