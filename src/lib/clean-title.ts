// Plain TypeScript (no React, no path aliases) so it can be unit-tested with `node --test`.

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/**
 * Decodes HTML character references (`&#160;`, `&#xA0;`, `&amp;`, …). Some PDF
 * tools write them literally into bookmark titles. Unknown names are kept as is.
 */
export function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([a-zA-Z]+));/g,
    (match, dec?: string, hex?: string, name?: string) => {
      if (name !== undefined)
        return NAMED_ENTITIES[name.toLowerCase()] ?? match;
      const code = Number.parseInt(dec ?? hex ?? "", dec ? 10 : 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    },
  );
}

/** A title as people should see it: entities decoded, whitespace collapsed, trimmed. */
export function cleanTitle(raw: string): string {
  return decodeHtmlEntities(raw).replace(/\s+/g, " ").trim();
}
