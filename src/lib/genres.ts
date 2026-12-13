/**
 * Canonical genre taxonomy. Every book shown in the UI should use one of
 * these labels; anything else falls back to `Lainnya` so filters never break.
 */
export const GENRES = [
  "Novel",
  "Cerpen & Antologi",
  "Fantasi & Sci-Fi",
  "Misteri & Thriller",
  "Komik & Manga",
  "Self-Improvement",
  "Filsafat & Pemikiran",
  "Teknologi & Desain",
  "Bisnis & Keuangan",
  "Sejarah & Biografi",
  "Sains & Pengetahuan",
  "Akademik & Bahasa",
] as const;

export type Genre = (typeof GENRES)[number];

export const FALLBACK_GENRE = "Lainnya";

export type BookGenre = Genre | typeof FALLBACK_GENRE;

export const GENRE_OPTIONS: BookGenre[] = [...GENRES, FALLBACK_GENRE];

function keyOf(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Aliases cover the old mock labels plus common English/spelling variants.
 * Keys are lowercased and whitespace-normalized.
 */
const ALIASES: Record<string, BookGenre> = {
  // Old mock data in `books.ts`.
  "novel pendek": "Novel",
  "cerita pendek": "Cerpen & Antologi",
  "naskah pindai": "Sejarah & Biografi",
  // Novel / fiction.
  novel: "Novel",
  fiksi: "Novel",
  fiction: "Novel",
  roman: "Novel",
  // Short stories.
  cerpen: "Cerpen & Antologi",
  antologi: "Cerpen & Antologi",
  "cerpen & antologi": "Cerpen & Antologi",
  "short story": "Cerpen & Antologi",
  "short stories": "Cerpen & Antologi",
  // Fantasy / sci-fi.
  fantasi: "Fantasi & Sci-Fi",
  "sci-fi": "Fantasi & Sci-Fi",
  scifi: "Fantasi & Sci-Fi",
  "science fiction": "Fantasi & Sci-Fi",
  "fantasy": "Fantasi & Sci-Fi",
  // Mystery / thriller.
  misteri: "Misteri & Thriller",
  thriller: "Misteri & Thriller",
  detektif: "Misteri & Thriller",
  horor: "Misteri & Thriller",
  horror: "Misteri & Thriller",
  // Comics.
  komik: "Komik & Manga",
  manga: "Komik & Manga",
  comic: "Komik & Manga",
  comics: "Komik & Manga",
  // Self improvement.
  "self improvement": "Self-Improvement",
  "self-improvement": "Self-Improvement",
  "pengembangan diri": "Self-Improvement",
  motivasi: "Self-Improvement",
  // Philosophy.
  filsafat: "Filsafat & Pemikiran",
  pemikiran: "Filsafat & Pemikiran",
  philosophy: "Filsafat & Pemikiran",
  esai: "Filsafat & Pemikiran",
  // Technology / design.
  teknologi: "Teknologi & Desain",
  desain: "Teknologi & Desain",
  design: "Teknologi & Desain",
  "tech": "Teknologi & Desain",
  programming: "Teknologi & Desain",
  pemrograman: "Teknologi & Desain",
  // Business.
  bisnis: "Bisnis & Keuangan",
  keuangan: "Bisnis & Keuangan",
  business: "Bisnis & Keuangan",
  finance: "Bisnis & Keuangan",
  ekonomi: "Bisnis & Keuangan",
  // History / biography.
  sejarah: "Sejarah & Biografi",
  biografi: "Sejarah & Biografi",
  history: "Sejarah & Biografi",
  biography: "Sejarah & Biografi",
  memoir: "Sejarah & Biografi",
  // Science.
  sains: "Sains & Pengetahuan",
  science: "Sains & Pengetahuan",
  pengetahuan: "Sains & Pengetahuan",
  "non-fiksi": "Sains & Pengetahuan",
  "nonfiksi": "Sains & Pengetahuan",
  // Academic.
  akademik: "Akademik & Bahasa",
  bahasa: "Akademik & Bahasa",
  academic: "Akademik & Bahasa",
  language: "Akademik & Bahasa",
  // Fallback.
  lainnya: FALLBACK_GENRE,
  lain: FALLBACK_GENRE,
  other: FALLBACK_GENRE,
  others: FALLBACK_GENRE,
};

/** Normalize any free-form label into the canonical taxonomy. */
export function normalizeGenre(value: unknown): BookGenre {
  const raw = typeof value === "string" ? value : "";
  const key = keyOf(raw);
  if (!key) return FALLBACK_GENRE;

  const direct = GENRE_OPTIONS.find((genre) => keyOf(genre) === key);
  if (direct) return direct;

  return ALIASES[key] ?? FALLBACK_GENRE;
}

/** Compact label for narrow surfaces such as book covers. */
const SHORT_LABELS: Partial<Record<BookGenre, string>> = {
  "Cerpen & Antologi": "Cerpen",
  "Fantasi & Sci-Fi": "Fantasi",
  "Misteri & Thriller": "Misteri",
  "Komik & Manga": "Komik",
  "Self-Improvement": "Diri",
  "Filsafat & Pemikiran": "Filsafat",
  "Teknologi & Desain": "Teknologi",
  "Bisnis & Keuangan": "Bisnis",
  "Sejarah & Biografi": "Sejarah",
  "Sains & Pengetahuan": "Sains",
  "Akademik & Bahasa": "Akademik",
};

export function genreShortLabel(value: string): string {
  return SHORT_LABELS[value as BookGenre] ?? value;
}

export function isCanonicalGenre(value: unknown): value is BookGenre {
  return (
    typeof value === "string" &&
    GENRE_OPTIONS.includes(value as BookGenre)
  );
}
