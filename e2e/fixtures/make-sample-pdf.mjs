// Writes e2e/fixtures/sample.pdf: a small, real PDF for the end-to-end tests.
// No dependencies, so the fixture can be rebuilt anywhere: `node e2e/fixtures/make-sample-pdf.mjs`.
//
// What the tests rely on (keep e2e/support/sample-book.ts in sync):
// - 6 Letter-size pages with a selectable text layer (Helvetica, one Tj per line).
// - Info: Title "E2E Sample Book", Author "Test Author".
// - The unique word "zephyrine" appears only on page 4.
// - An outline whose first title is literally "&#160;Introduction" (some tools write
//   entities into bookmarks; the reader must show "Introduction").
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PAGES = [
  [
    "Introduction",
    "This sample book exists for automated tests.",
    "It has six pages of plain, selectable text.",
    "Readers can bookmark, highlight and search it.",
  ],
  [
    "Chapter One: Basics",
    "Software design is about managing complexity.",
    "Small modules with simple interfaces help.",
    "Every page here has a few short lines.",
  ],
  [
    "Section 1.1",
    "Deep modules hide a lot behind a small surface.",
    "Shallow modules add interface without value.",
    "This line is only here to make the page longer.",
  ],
  [
    "Section 1.2",
    "The rare word zephyrine appears on this page only.",
    "Search for it to jump straight here.",
    "Highlights are stored per page.",
  ],
  [
    "Chapter Two: Practice",
    "Write the interface comment before the code.",
    "Names should be precise and consistent.",
    "Reading progress is saved as you go.",
  ],
  [
    "The End",
    "This is the last page of the sample book.",
    "Reaching it moves the book to Finished.",
    "Thank you for reading.",
  ],
];

const OUTLINE = [
  { title: "&#160;Introduction", page: 1 },
  {
    title: "Chapter One: Basics",
    page: 2,
    children: [
      { title: "Section 1.1", page: 3 },
      { title: "Section 1.2", page: 4 },
    ],
  },
  { title: "Chapter Two: Practice", page: 5 },
  { title: "The End", page: 6 },
];

const esc = (s) => s.replace(/[\\()]/g, (c) => `\\${c}`);

// Object numbers: 1 catalog, 2 pages, 3 font, 4 info, 5 outlines root, then pages/contents, then outline items.
const objects = new Map();
const pageObj = (i) => 6 + i * 2;
const contentObj = (i) => 7 + i * 2;
let next = 6 + PAGES.length * 2;

objects.set(
  1,
  "<< /Type /Catalog /Pages 2 0 R /Outlines 5 0 R /PageMode /UseOutlines >>",
);
objects.set(
  2,
  `<< /Type /Pages /Kids [${PAGES.map((_, i) => `${pageObj(i)} 0 R`).join(" ")}] /Count ${PAGES.length} >>`,
);
objects.set(
  3,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
);
objects.set(
  4,
  "<< /Title (E2E Sample Book) /Author (Test Author) /Producer (make-sample-pdf.mjs) >>",
);

PAGES.forEach(([heading, ...lines], i) => {
  const ops = [`BT /F1 24 Tf 72 700 Td (${esc(heading)}) Tj ET`];
  lines.forEach((line, n) =>
    ops.push(`BT /F1 14 Tf 72 ${650 - n * 28} Td (${esc(line)}) Tj ET`),
  );
  ops.push(`BT /F1 10 Tf 300 40 Td (${i + 1}) Tj ET`);
  const stream = ops.join("\n");
  objects.set(
    contentObj(i),
    `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`,
  );
  objects.set(
    pageObj(i),
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObj(i)} 0 R >>`,
  );
});

// Outline items: allocate numbers depth-first, then write each with its links.
function allocate(items, parent) {
  const nodes = items.map((item) => ({ ...item, num: next++, parent }));
  nodes.forEach((node) => {
    node.kids = node.children ? allocate(node.children, node.num) : [];
  });
  return nodes;
}
function countAll(nodes) {
  return nodes.reduce((n, node) => n + 1 + countAll(node.kids), 0);
}
function write(nodes) {
  nodes.forEach((node, i) => {
    const parts = [
      `/Title (${esc(node.title)})`,
      `/Parent ${node.parent} 0 R`,
      `/Dest [${pageObj(node.page - 1)} 0 R /Fit]`,
    ];
    if (i > 0) parts.push(`/Prev ${nodes[i - 1].num} 0 R`);
    if (i < nodes.length - 1) parts.push(`/Next ${nodes[i + 1].num} 0 R`);
    if (node.kids.length)
      parts.push(
        `/First ${node.kids[0].num} 0 R /Last ${node.kids.at(-1).num} 0 R /Count ${countAll(node.kids)}`,
      );
    objects.set(node.num, `<< ${parts.join(" ")} >>`);
    write(node.kids);
  });
}
const top = allocate(OUTLINE, 5);
write(top);
objects.set(
  5,
  `<< /Type /Outlines /First ${top[0].num} 0 R /Last ${top.at(-1).num} 0 R /Count ${countAll(top)} >>`,
);

let pdf = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
const offsets = [];
for (let num = 1; num < next; num++) {
  offsets[num] = Buffer.byteLength(pdf, "latin1");
  pdf += `${num} 0 obj\n${objects.get(num)}\nendobj\n`;
}
const xref = Buffer.byteLength(pdf, "latin1");
pdf += `xref\n0 ${next}\n0000000000 65535 f \n`;
for (let num = 1; num < next; num++)
  pdf += `${String(offsets[num]).padStart(10, "0")} 00000 n \n`;
pdf += `trailer\n<< /Size ${next} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

const out = fileURLToPath(new URL("./sample.pdf", import.meta.url));
writeFileSync(out, Buffer.from(pdf, "latin1"));
console.log(
  `wrote ${out} (${Buffer.byteLength(pdf, "latin1")} bytes, ${PAGES.length} pages)`,
);
