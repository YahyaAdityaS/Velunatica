import type { BookGenre } from "./genres";

export type AppTheme = "light" | "dark";
export type PaperTheme = "original" | "sepia" | "malam";

/** 0 means the break reminder is off. */
export type ReadingReminderMinutes = 0 | 15 | 25 | 30 | 45 | 60;

export type CoverMotif =
  | "sun"
  | "wave"
  | "arc"
  | "grid"
  | "fold"
  | "orbit"
  | "seed"
  | "stack";

export type BookPalette = {
  from: string;
  to: string;
  ink: string;
  accent: string;
};

/** A manual table-of-contents entry. `pdf_page` is 1-based inside the PDF. */
export type TocEntry = {
  title: string;
  pdf_page: number;
};

export type BookPage = {
  chapter?: string;
  chapterTitle?: string;
  epigraph?: string;
  paragraphs: string[];
};

export type Book = {
  id: string;
  title: string;
  author: string;
  year: number;
  genre: BookGenre;
  synopsis: string;
  palette: BookPalette;
  motif: CoverMotif;
  /** Public cover image (full artwork). Falls back to the generated cover. */
  thumbnail_url?: string;
  /** Google Drive file id for the source PDF. */
  drive_file_id: string;
  /** True when the PDF is a scan without a text layer. */
  is_scanned: boolean;
  /** Printed book page = PDF page - page_offset. */
  page_offset: number;
  toc: TocEntry[];
  pages: BookPage[];
  /** Highlight this book in the home hero. */
  featured?: boolean;
};

export type HighlightType = "text" | "page_pin";

/**
 * Highlights are stored per book and always reference a PDF page.
 * - `text` keeps the quoted passage in `text`.
 * - `page_pin` keeps the short note in `note`.
 */
export type Highlight = {
  id: string;
  page: number;
  type: HighlightType;
  text?: string;
  note?: string;
  color: string;
  /** Milliseconds since epoch, used when merging devices. */
  updatedAt?: number;
};

export type BookHighlights = Record<string, Highlight[]>;

export type BookProgress = {
  currentPage: number;
  totalPages: number;
  /** Milliseconds since epoch, used when merging devices. */
  updatedAt?: number;
};

export type LibrarySeed = {
  progress: Record<string, BookProgress>;
  bookmarks: Record<string, number[]>;
  saved: string[];
  highlights: BookHighlights;
};

export type LibraryData = LibrarySeed;

/**
 * Local-only sync bookkeeping. Bookmarks need per-page timestamps because a
 * deleted page has to be remembered as a tombstone.
 *
 * Keys for the maps are `${bookId}:${page}` or `${bookId}:${highlightId}`.
 */
export type SyncMeta = {
  /** bookId -> timestamp of the last progress change. */
  progress: Record<string, number>;
  /** `${bookId}:${page}` -> timestamp of the last bookmark change. */
  bookmarks: Record<string, number>;
  /** `${bookId}:${highlightId}` -> timestamp of the deletion. */
  highlightTombstones: Record<string, number>;
  /** `${bookId}:${page}` -> timestamp of the deletion. */
  bookmarkTombstones: Record<string, number>;
};

export type LibraryState = LibraryData & {
  appTheme: AppTheme;
  paperTheme: PaperTheme;
  /** Local-only reading timer preferences and total (never synced). */
  readingTimerEnabled?: boolean;
  readingReminderMinutes?: ReadingReminderMinutes;
  readingTotalMs?: number;
  sync?: SyncMeta;
};

/** Payload exchanged with the sync endpoint. */
export type SyncSnapshot = {
  progress: Record<string, BookProgress>;
  bookmarks: Record<string, number[]>;
  /** `${bookId}:${page}` -> timestamp of the change. */
  bookmarkUpdatedAt: Record<string, number>;
  /** `${bookId}:${page}` -> timestamp of the deletion. */
  bookmarkTombstones: Record<string, number>;
  highlights: BookHighlights;
  /** `${bookId}:${highlightId}` -> timestamp of the deletion. */
  highlightTombstones: Record<string, number>;
};
