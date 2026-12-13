import { cacheLife, cacheTag } from "next/cache";
import { books as localBooks, featuredBookId as localFeaturedBookId } from "./books";
import { normalizeGenre } from "./genres";
import type {
  Book,
  BookPage,
  BookPalette,
  CoverMotif,
  TocEntry,
} from "./types";

export type CatalogSource = "sheets" | "local";

export type Catalog = {
  books: Book[];
  featuredBookId: string;
  source: CatalogSource;
  generatedAt: string | null;
};

const MOTIFS: CoverMotif[] = [
  "sun",
  "wave",
  "arc",
  "grid",
  "fold",
  "orbit",
  "seed",
  "stack",
];

const DEFAULT_PALETTE: BookPalette = {
  from: "#f26a3d",
  to: "#a81f2a",
  ink: "#fff2e6",
  accent: "#ffc98f",
};

const REQUEST_TIMEOUT_MS = 5000;

const MISSING_CONTENT =
  "Isi buku ini belum tersedia di Velunatica. Teks lengkapnya akan dimuat dari spreadsheet katalog pada tahap berikutnya.";

/**
 * Last successfully parsed catalog for this server instance. Used when Apps
 * Script times out during a manual refresh: readers keep the previous books
 * instead of dropping to the local demo library.
 */
let lastGoodCatalog: Catalog | null = null;

/**
 * Server-only catalog adapter.
 *
 * The browser never talks to Apps Script directly (no CORS headers there).
 * This module fetches the public JSON catalog, validates it, then falls back
 * to the last good catalog (or the local mock library) so the app keeps
 * working when the API is down or the environment is not configured yet.
 */
export async function getCatalog(): Promise<Catalog> {
  const url = process.env.BOOKS_API_URL?.trim();
  const token = process.env.BOOKS_API_TOKEN?.trim() ?? "";

  if (!url) return localCatalog();

  try {
    const catalog = await fetchCatalogFromSheets(url, token);
    lastGoodCatalog = catalog;
    return catalog;
  } catch {
    return lastGoodCatalog ?? localCatalog();
  }
}

export async function getBook(id: string): Promise<Book | undefined> {
  const catalog = await getCatalog();
  return catalog.books.find((book) => book.id === id);
}

function localCatalog(): Catalog {
  return {
    books: localBooks,
    featuredBookId:
      localBooks.find((book) => book.id === localFeaturedBookId)?.id ??
      localBooks[0]?.id ??
      localFeaturedBookId,
    source: "local",
    generatedAt: null,
  };
}

async function fetchCatalogFromSheets(
  url: string,
  token: string,
): Promise<Catalog> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const endpoint = new URL(url);
  endpoint.searchParams.set("action", "catalog");
  if (token) endpoint.searchParams.set("token", token);

  const response = await fetch(endpoint.toString(), {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Catalog request failed with ${response.status}`);
  }

  const payload = (await response.json()) as {
    ok?: boolean;
    books?: unknown;
    generatedAt?: unknown;
  };

  if (!payload || payload.ok === false || !Array.isArray(payload.books)) {
    throw new Error("Invalid catalog payload");
  }

  const parsed = payload.books
    .map((item) => parseBook(item))
    .filter((item): item is ParsedBook => item !== null)
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder || a.book.title.localeCompare(b.book.title),
    );

  if (parsed.length === 0) throw new Error("Empty catalog");

  const books = parsed.map((item) => item.book);
  const featured =
    parsed.find((item) => item.featured)?.book.id ??
    books.find((book) => book.id === localFeaturedBookId)?.id ??
    books[0].id;

  return {
    books,
    featuredBookId: featured,
    source: "sheets",
    generatedAt:
      typeof payload.generatedAt === "string" ? payload.generatedAt : null,
  };
}

type ParsedBook = {
  book: Book;
  sortOrder: number;
  featured: boolean;
};

function parseBook(value: unknown): ParsedBook | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;

  const id = text(raw.id);
  if (!id) return null;

  const local = localBooks.find((book) => book.id === id);
  const isScanned = has(raw, "is_scanned")
    ? bool(raw.is_scanned)
    : (local?.is_scanned ?? false);
  const remotePages = parsePages(raw.pages);
  const pageCount = number(raw.page_count);

  let pages: BookPage[];
  if (local && local.pages.length > 0) {
    // Phase 1: text content stays in code, Sheets only drives metadata.
    pages = local.pages;
  } else if (remotePages.length > 0) {
    pages = remotePages;
  } else if (isScanned) {
    pages = placeholderPages(Math.max(1, pageCount));
  } else {
    pages = [{ paragraphs: [MISSING_CONTENT] }];
  }

  const book: Book = {
    id,
    title: text(raw.title) || local?.title || id,
    author: text(raw.author) || local?.author || "Anonim",
    year: number(raw.year) || local?.year || new Date().getFullYear(),
    genre: normalizeGenre(raw.genre ?? local?.genre),
    synopsis:
      text(raw.synopsis) || local?.synopsis || "Sinopsis belum tersedia.",
    palette: parsePalette(raw, local?.palette),
    motif: parseMotif(raw.motif, local?.motif),
    thumbnail_url: thumbnailOf(raw) || undefined,
    drive_file_id: text(raw.drive_file_id) || local?.drive_file_id || "",
    is_scanned: isScanned,
    page_offset: has(raw, "page_offset")
      ? number(raw.page_offset)
      : (local?.page_offset ?? 0),
    toc: Array.isArray(raw.toc) ? parseToc(raw.toc) : (local?.toc ?? []),
    pages,
    featured: bool(raw.featured) || local?.featured || false,
  };

  return {
    book,
    sortOrder: has(raw, "sort_order") ? number(raw.sort_order) : 9999,
    featured: book.featured ?? false,
  };
}

function parsePalette(
  raw: Record<string, unknown>,
  fallback?: BookPalette,
): BookPalette {
  const source =
    raw.palette && typeof raw.palette === "object"
      ? (raw.palette as Record<string, unknown>)
      : raw;

  return {
    from: color(
      source.palette_from ?? source.from,
      fallback?.from ?? DEFAULT_PALETTE.from,
    ),
    to: color(
      source.palette_to ?? source.to,
      fallback?.to ?? DEFAULT_PALETTE.to,
    ),
    ink: color(
      source.palette_ink ?? source.ink,
      fallback?.ink ?? DEFAULT_PALETTE.ink,
    ),
    accent: color(
      source.palette_accent ?? source.accent,
      fallback?.accent ?? DEFAULT_PALETTE.accent,
    ),
  };
}

function parseMotif(value: unknown, fallback?: CoverMotif): CoverMotif {
  const raw = text(value) as CoverMotif;
  return MOTIFS.includes(raw) ? raw : (fallback ?? "sun");
}

function parseToc(value: unknown[]): TocEntry[] {
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const entry = item as Record<string, unknown>;
      const title = text(entry.title);
      const pdfPage = number(entry.pdf_page);
      if (!title || pdfPage < 1) return null;
      return { title, pdf_page: Math.round(pdfPage) };
    })
    .filter((item): item is TocEntry => item !== null);
}

function parsePages(value: unknown): BookPage[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const raw = item as Record<string, unknown>;
      const paragraphs = parseParagraphs(raw.paragraphs);
      if (paragraphs.length === 0 && !text(raw.epigraph)) return null;

      const page: BookPage = { paragraphs };
      if (text(raw.chapter)) page.chapter = text(raw.chapter);
      if (text(raw.chapter_title)) page.chapterTitle = text(raw.chapter_title);
      if (text(raw.epigraph)) page.epigraph = text(raw.epigraph);
      return page;
    })
    .filter((item): item is BookPage => item !== null);
}

function parseParagraphs(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  if (typeof value !== "string" || value.trim() === "") return [];

  const raw = value.trim();
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => String(item).trim())
        .filter(Boolean);
    }
  } catch {
    // Not JSON: treat blank-line separated blocks as paragraphs.
  }

  return raw
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function placeholderPages(total: number): BookPage[] {
  return Array.from({ length: total }, () => ({ paragraphs: [] }));
}

function thumbnailOf(raw: Record<string, unknown>): string {
  const direct = text(raw.thumbnail_url);
  if (direct) return direct;

  const driveId = text(raw.thumbnail_drive_id);
  return driveId
    ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1000`
    : "";
}

function has(raw: Record<string, unknown>, key: string) {
  return Object.prototype.hasOwnProperty.call(raw, key);
}

function text(value: unknown): string {
  return value === null || value === undefined ? "" : String(value).trim();
}

function number(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  if (value instanceof Date) return value.getTime();
  const parsed = Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function bool(value: unknown): boolean {
  if (value === true) return true;
  if (value === false) return false;
  const normalized = text(value).toLowerCase();
  return ["true", "1", "ya", "yes", "on"].includes(normalized);
}

function color(value: unknown, fallback?: string): string {
  const raw = text(value);
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw;
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    const [, r, g, b] = raw;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback ?? DEFAULT_PALETTE.from;
}
