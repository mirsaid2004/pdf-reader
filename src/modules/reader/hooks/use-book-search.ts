"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  BookTextIndex,
  EMPTY_RESULTS,
  type SearchHit,
} from "../lib/search/book-text-index";
import { foldQuery, MIN_QUERY_LENGTH } from "../lib/search/fold";
import { SearchIndexStore } from "../lib/search/index-store";
import { runIndexing } from "../lib/search/index-run";
import { indexPages } from "../lib/search/indexer";

export type IndexStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "indexing"; done: number; total: number }
  | { kind: "paused"; done: number; total: number }
  | { kind: "ready" }
  | { kind: "error" };

/** What the page views need to draw search highlights. */
export type SearchHighlight = {
  /** Folded query. */
  query: string;
  activePage: number | null;
  activeOrdinal: number | null;
  /** Changes on every navigation, so re-clicking the same hit scrolls again. */
  focusToken: number;
};

const UI_UPDATE_MS = 400;

type Params = {
  bookId: string;
  doc: PDFDocumentProxy;
  pageCount: number;
  currentPage: number;
  enabled: boolean;
  /** Jump the reader to a page. */
  onGoToPage: (page: number) => void;
};

/**
 * In-book search. Page text is read with pdf.js on first use (nearest pages
 * first), cached in IndexedDB, and searched in memory. Results update while
 * indexing is still running. The run itself is `runIndexing` (plain TS, tested);
 * this hook owns the React state, the abort controller and the cache handle.
 */
export function useBookSearch({
  bookId,
  doc,
  pageCount,
  currentPage,
  enabled,
  onGoToPage,
}: Params) {
  const [index] = useState(() => new BookTextIndex());
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState<IndexStatus>({ kind: "idle" });
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [focusToken, setFocusToken] = useState(0);

  const controller = useRef<AbortController | null>(null);
  const started = useRef(false);
  const store = useRef<SearchIndexStore | null>(null);
  const uiTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const currentPageRef = useRef(currentPage);
  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  const run = useCallback(async () => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    const { signal } = abort;

    setStatus({ kind: "loading" });
    store.current ??= await SearchIndexStore.open();
    const cache = store.current;

    const refreshUi = () => {
      if (uiTimer.current) return;
      uiTimer.current = setTimeout(() => {
        uiTimer.current = undefined;
        setVersion((v) => v + 1);
        setStatus({ kind: "indexing", done: index.size, total: pageCount });
      }, UI_UPDATE_MS);
    };

    const result = await runIndexing({
      index,
      pageCount,
      nearPage: () => currentPageRef.current,
      cache: cache && {
        load: () => cache.load(bookId),
        save: (batch) => cache.save(bookId, batch),
      },
      readPages: (pages, runSignal, onPage) =>
        indexPages({ doc, pages, signal: runSignal, onPage }),
      signal,
      onCacheLoaded: () => setVersion((v) => v + 1),
      onReading: () =>
        setStatus({ kind: "indexing", done: index.size, total: pageCount }),
      onPage: refreshUi,
    });
    if (result === "aborted") return;

    clearTimeout(uiTimer.current);
    uiTimer.current = undefined;
    setVersion((v) => v + 1);
    setStatus(
      result === "paused"
        ? { kind: "paused", done: index.size, total: pageCount }
        : { kind: result },
    );
  }, [bookId, doc, index, pageCount]);

  /** Starts indexing the first time search is used. Safe to call repeatedly. */
  const start = useCallback(() => {
    if (!enabled || started.current) return;
    started.current = true;
    void run();
  }, [enabled, run]);

  const pause = useCallback(() => {
    controller.current?.abort();
    setStatus({ kind: "paused", done: index.size, total: pageCount });
  }, [index, pageCount]);

  const resume = useCallback(() => void run(), [run]);

  useEffect(
    () => () => {
      controller.current?.abort();
      clearTimeout(uiTimer.current);
      uiTimer.current = undefined;
      // The aborted run never reaches a final status (it can stop while still "loading"),
      // so let the next start() run again. The effect that calls start() re-runs when the
      // reader is shown again (hidden routes keep state but re-run effects) and in Strict Mode.
      started.current = false;
    },
    [],
  );

  const foldedQuery = useMemo(() => foldQuery(query), [query]);
  const results = useMemo(() => {
    void version; // recompute whenever more pages have been indexed
    return foldedQuery.length < MIN_QUERY_LENGTH
      ? EMPTY_RESULTS
      : index.search(foldedQuery, pageCount);
  }, [index, version, foldedQuery, pageCount]);

  const goToHit = useCallback(
    (position: number) => {
      const hit = results.hits[position];
      if (!hit) return;
      setActiveIndex(position);
      setFocusToken((token) => token + 1);
      onGoToPage(hit.page);
    },
    [results.hits, onGoToPage],
  );

  const step = useCallback(
    (direction: 1 | -1) => {
      const count = results.hits.length;
      if (count === 0) return;
      const next =
        activeIndex === null
          ? direction === 1
            ? 0
            : count - 1
          : (activeIndex + direction + count) % count;
      goToHit(next);
    },
    [results.hits.length, activeIndex, goToHit],
  );

  const changeQuery = useCallback((next: string) => {
    setQuery(next);
    setActiveIndex(null);
  }, []);

  const activeHit: SearchHit | null =
    activeIndex === null ? null : (results.hits[activeIndex] ?? null);
  const highlight: SearchHighlight | null =
    foldedQuery.length < MIN_QUERY_LENGTH
      ? null
      : {
          query: foldedQuery,
          activePage: activeHit?.page ?? null,
          activeOrdinal: activeHit?.ordinal ?? null,
          focusToken,
        };

  return {
    enabled,
    query,
    setQuery: changeQuery,
    status,
    results,
    activeIndex,
    highlight,
    start,
    pause,
    resume,
    goToHit,
    next: () => step(1),
    previous: () => step(-1),
  };
}

export type BookSearch = ReturnType<typeof useBookSearch>;
