import type { Book } from "./types";

export const highlightColors = [
  { name: "Kuning", value: "#f3dd76" },
  { name: "Mint", value: "#a9e3c4" },
  { name: "Merah muda", value: "#f4b8c9" },
  { name: "Biru", value: "#b9d3f2" },
] as const;

/** Printed book page for a 1-based PDF page. */
export function bookPageOf(pdfPage: number, pageOffset: number) {
  return pdfPage - pageOffset;
}

/** Human-readable page label that respects `page_offset`. */
export function pageLabel(pdfPage: number, pageOffset: number) {
  const printed = bookPageOf(pdfPage, pageOffset);
  if (printed < 1) return `Page ${pdfPage}`;
  return pageOffset === 0
    ? `Hlm. ${printed}`
    : `Hlm. ${printed} — Page ${pdfPage}`;
}

/** Compact page number for counters and lists. */
export function pageNumberLabel(pdfPage: number, pageOffset: number) {
  const printed = bookPageOf(pdfPage, pageOffset);
  return printed < 1 ? `P${pdfPage}` : String(printed);
}

/**
 * Books that only ever existed in the old bundled demo library. They are not
 * part of the Sheets catalog, so any progress, bookmark, saved flag, or
 * highlight that still references one of these ids is pruned from stored state.
 */
export const legacyDemoBookIds: readonly string[] = [
  "nyala",
  "peta-pulang",
  "orkestra-hujan",
  "kamar-07",
  "tanah-sebelum-kabut",
  "garis-lintang",
  "buku-harian-angin",
  "sesudah-senja",
  "laut-menyimpan-nama",
];

export type BookStatus = "new" | "reading" | "finished";

export function statusOf(
  book: Book,
  page: number,
  total = book.pages.length,
): BookStatus {
  if (page <= 0) return "new";
  if (page >= total) return "finished";
  return "reading";
}
