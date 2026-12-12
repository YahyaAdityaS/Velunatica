export type AppTheme = "light" | "dark";
export type PaperTheme = "original" | "sepia" | "malam";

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
  genre: string;
  synopsis: string;
  palette: BookPalette;
  motif: CoverMotif;
  pages: BookPage[];
};

export type Highlight = {
  id: string;
  bookId: string;
  pageNumber: number;
  text: string;
  color: string;
  createdAt: string;
};

export type LibrarySeed = {
  progress: Record<string, number>;
  bookmarks: Record<string, number[]>;
  saved: string[];
  highlights: Highlight[];
};

export type LibraryData = LibrarySeed;
