import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cleanTitle, decodeHtmlEntities } from "./clean-title.ts";

describe("decodeHtmlEntities", () => {
  it("decodes decimal, hex and named references", () => {
    assert.equal(decodeHtmlEntities("a&#160;b"), "a b");
    assert.equal(decodeHtmlEntities("&#x41;&#X42;"), "AB");
    assert.equal(
      decodeHtmlEntities("Q&amp;A &lt;3 &quot;x&quot;"),
      'Q&A <3 "x"',
    );
    assert.equal(decodeHtmlEntities("&#128214;"), "📖");
  });

  it("keeps unknown or invalid references and plain ampersands", () => {
    assert.equal(decodeHtmlEntities("&bogus; &#0; R&D"), "&bogus; &#0; R&D");
    assert.equal(decodeHtmlEntities("&#99999999;"), "&#99999999;");
  });
});

describe("cleanTitle", () => {
  it("collapses whitespace, including decoded non-breaking spaces", () => {
    assert.equal(
      cleanTitle("  Chapter&#160;1:\n  Introduction "),
      "Chapter 1: Introduction",
    );
  });

  it("leaves a normal title unchanged", () => {
    assert.equal(cleanTitle("Part II — Design"), "Part II — Design");
  });
});
