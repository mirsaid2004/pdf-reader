import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BookTextIndex } from "./book-text-index.ts";
import {
  FLUSH_EVERY_PAGES,
  missingPages,
  runIndexing,
  type IndexCache,
  type PageText,
} from "./index-run.ts";

function memoryCache(initial: [number, string][] = []) {
  const saved: PageText[][] = [];
  const cache: IndexCache = {
    load: async () => new Map(initial),
    save: async (batch) => {
      saved.push(batch);
    },
  };
  return { cache, saved };
}

/** Reads pages synchronously, optionally aborting or throwing after `stopAfter` pages. */
function fakeReader(
  opts: { stopAfter?: number; abort?: AbortController; fail?: boolean } = {},
) {
  const read: number[] = [];
  const readPages = async (
    pages: number[],
    signal: AbortSignal,
    onPage: (page: number, text: string) => void,
  ) => {
    for (const page of pages) {
      if (signal.aborted) return;
      if (opts.stopAfter !== undefined && read.length === opts.stopAfter) {
        if (opts.fail) throw new Error("page failed");
        opts.abort?.abort();
        return;
      }
      read.push(page);
      onPage(page, `text of page ${page}`);
    }
  };
  return { readPages, read };
}

function run(
  overrides: Partial<Parameters<typeof runIndexing>[0]> & {
    pageCount: number;
  },
) {
  const events: string[] = [];
  const index = overrides.index ?? new BookTextIndex();
  const promise = runIndexing({
    index,
    nearPage: () => 1,
    cache: null,
    readPages: fakeReader().readPages,
    signal: new AbortController().signal,
    onCacheLoaded: () => events.push("cacheLoaded"),
    onReading: () => events.push("reading"),
    onPage: () => events.push("page"),
    ...overrides,
  });
  return { promise, events, index };
}

describe("missingPages", () => {
  it("orders missing pages nearest to the reader first, lower page on ties", () => {
    assert.deepEqual(
      missingPages(7, (page) => page === 4, 4),
      [3, 5, 2, 6, 1, 7],
    );
  });

  it("is empty when every page is indexed", () => {
    assert.deepEqual(
      missingPages(3, () => true, 2),
      [],
    );
  });
});

describe("runIndexing", () => {
  it("reads every page when nothing is cached and ends ready", async () => {
    const reader = fakeReader();
    const { promise, events, index } = run({
      pageCount: 3,
      nearPage: () => 2,
      readPages: reader.readPages,
    });
    assert.equal(await promise, "ready");
    assert.deepEqual(reader.read, [2, 1, 3]);
    assert.equal(index.size, 3);
    assert.deepEqual(events, [
      "cacheLoaded",
      "reading",
      "page",
      "page",
      "page",
    ]);
  });

  it("uses cached pages and only reads the missing ones", async () => {
    const { cache, saved } = memoryCache([
      [1, "one"],
      [2, "two"],
    ]);
    const reader = fakeReader();
    const { promise, index } = run({
      pageCount: 3,
      cache,
      readPages: reader.readPages,
    });
    assert.equal(await promise, "ready");
    assert.deepEqual(reader.read, [3]);
    assert.equal(index.size, 3);
    assert.deepEqual(saved, [[{ page: 3, text: "text of page 3" }]]);
  });

  it("ends ready without reading when the cache has the whole book", async () => {
    const { cache } = memoryCache([[1, "one"]]);
    const { promise, events } = run({ pageCount: 1, cache });
    assert.equal(await promise, "ready");
    assert.deepEqual(events, ["cacheLoaded"]);
  });

  it("saves in batches while reading, then the remainder", async () => {
    const { cache, saved } = memoryCache();
    const pageCount = FLUSH_EVERY_PAGES + 3;
    const { promise } = run({ pageCount, cache });
    assert.equal(await promise, "ready");
    assert.deepEqual(
      saved.map((batch) => batch.length),
      [FLUSH_EVERY_PAGES, 3],
    );
  });

  it("re-reads the book when the cache fails to load", async () => {
    const reader = fakeReader();
    const cache: IndexCache = {
      load: async () => {
        throw new Error("broken");
      },
      save: async () => {},
    };
    const { promise } = run({
      pageCount: 2,
      cache,
      readPages: reader.readPages,
    });
    assert.equal(await promise, "ready");
    assert.deepEqual(reader.read, [1, 2]);
  });

  it("returns aborted, before reading, when stopped while loading the cache", async () => {
    const abort = new AbortController();
    const cache: IndexCache = {
      load: async () => {
        abort.abort();
        return new Map();
      },
      save: async () => {},
    };
    const reader = fakeReader();
    const { promise, events } = run({
      pageCount: 2,
      cache,
      signal: abort.signal,
      readPages: reader.readPages,
    });
    assert.equal(await promise, "aborted");
    assert.deepEqual(reader.read, []);
    assert.deepEqual(events, []);
  });

  it("returns paused when stopped while reading, keeping what it read", async () => {
    const abort = new AbortController();
    const { cache, saved } = memoryCache();
    const reader = fakeReader({ stopAfter: 2, abort });
    const { promise, index } = run({
      pageCount: 5,
      cache,
      signal: abort.signal,
      readPages: reader.readPages,
    });
    assert.equal(await promise, "paused");
    assert.equal(index.size, 2);
    assert.equal(saved.flat().length, 2);
  });

  it("returns error when a page fails, after saving what it read", async () => {
    const { cache, saved } = memoryCache();
    const reader = fakeReader({ stopAfter: 1, fail: true });
    const { promise } = run({
      pageCount: 3,
      cache,
      readPages: reader.readPages,
    });
    assert.equal(await promise, "error");
    assert.equal(saved.flat().length, 1);
  });

  it("resumes where a paused run stopped", async () => {
    const index = new BookTextIndex();
    const abort = new AbortController();
    await run({
      index,
      pageCount: 4,
      signal: abort.signal,
      readPages: fakeReader({ stopAfter: 2, abort }).readPages,
    }).promise;
    const reader = fakeReader();
    const { promise } = run({
      index,
      pageCount: 4,
      readPages: reader.readPages,
    });
    assert.equal(await promise, "ready");
    assert.deepEqual(reader.read, [3, 4]);
  });
});
