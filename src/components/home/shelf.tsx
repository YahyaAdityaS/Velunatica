"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import {
  ArrowsClockwise,
  CaretLeft,
  CaretRight,
} from "@phosphor-icons/react";
import { statusOf } from "@/lib/books";
import { GENRE_OPTIONS } from "@/lib/genres";
import { useCatalog } from "@/components/catalog-provider";
import { useLibrary } from "@/lib/store";
import { percent } from "@/lib/utils";
import { Book3D } from "@/components/book-3d";

/** Two shelves of four books on desktop; the grid stays responsive below. */
const SHELF_PAGE_SIZE = 8;

const filters = [
  { id: "all", label: "Semua" },
  { id: "reading", label: "Sedang Dibaca" },
  { id: "finished", label: "Selesai" },
  { id: "saved", label: "Disimpan" },
] as const;

type FilterId = (typeof filters)[number]["id"];

export function Shelf() {
  const router = useRouter();
  const { progress, saved } = useLibrary();
  const { books } = useCatalog();
  const [filter, setFilter] = useState<FilterId>("all");
  const [genre, setGenre] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const genreOptions = useMemo(() => {
    const present = new Set(books.map((book) => book.genre));
    return GENRE_OPTIONS.filter((item) => present.has(item));
  }, [books]);

  const visible = useMemo(() => {
    const matches = books.filter((book) => {
      if (genre !== "all" && book.genre !== genre) return false;
      const entry = progress[book.id];
      const currentPage = entry?.currentPage ?? 0;
      const total = entry?.totalPages ?? book.pages.length;
      const status = statusOf(book, currentPage, total);
      if (filter === "reading") return status === "reading";
      if (filter === "finished") return status === "finished";
      if (filter === "saved") return saved.includes(book.id);
      return true;
    });

    if (filter === "reading") {
      // Most recently opened book first, matching the hero.
      return [...matches].sort(
        (a, b) =>
          (progress[b.id]?.updatedAt ?? 0) - (progress[a.id]?.updatedAt ?? 0),
      );
    }

    return matches;
  }, [books, filter, genre, progress, saved]);

  const pageCount = Math.max(1, Math.ceil(visible.length / SHELF_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * SHELF_PAGE_SIZE;
  const paged = visible.slice(start, start + SHELF_PAGE_SIZE);

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(next, 1), pageCount);
    setPage(target);
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const changeFilter = (next: FilterId) => {
    setFilter(next);
    setPage(1);
  };

  const changeGenre = (next: string) => {
    setGenre(next);
    setPage(1);
  };

  const refreshCatalog = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshError(null);
    try {
      const response = await fetch("/api/catalog/refresh", { method: "POST" });
      if (!response.ok) throw new Error("refresh failed");
      router.refresh();
    } catch {
      setRefreshError("Gagal memuat katalog baru.");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-[1400px] px-5 sm:px-8">
      <div className="flex flex-col gap-5 border-t border-line pt-9 pb-9 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="display text-[clamp(1.9rem,3vw,2.6rem)]">Rak kamu</h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
            <p>
              {books.length} buku, {visible.length} ditampilkan
            </p>
            <span className="hidden h-3 w-px bg-line-strong sm:block" aria-hidden />
            <button
              type="button"
              onClick={refreshCatalog}
              disabled={refreshing}
              title="Ambil katalog terbaru dari Google Sheets"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted transition-colors hover:text-fg disabled:opacity-60"
            >
              <ArrowsClockwise
                size={12}
                weight="bold"
                className={refreshing ? "animate-spin" : undefined}
              />
              {refreshing ? "Memuat katalog…" : "Muat ulang katalog"}
            </button>
            {refreshError ? (
              <span className="text-[11.5px] font-medium text-accent">
                {refreshError}
              </span>
            ) : null}
          </div>
        </div>

        <div
          className="flex w-full overflow-x-auto rounded-full border border-line bg-surface p-1 sm:w-auto"
          role="group"
          aria-label="Saring rak buku"
        >
          {filters.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => changeFilter(item.id)}
                aria-pressed={active}
                className={`shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
                  active
                    ? "bg-fg text-bg"
                    : "text-muted hover:text-fg"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {genreOptions.length > 1 ? (
        <div
          className="-mt-2 flex items-center gap-2 overflow-x-auto pb-8"
          role="group"
          aria-label="Saring genre"
        >
          <span className="shrink-0 pr-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Genre
          </span>
          <button
            type="button"
            onClick={() => changeGenre("all")}
            aria-pressed={genre === "all"}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
              genre === "all"
                ? "border-fg bg-fg text-bg"
                : "border-line text-muted hover:border-line-strong hover:text-fg"
            }`}
          >
            Semua
          </button>
          {genreOptions.map((item) => {
            const active = genre === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => changeGenre(active ? "all" : item)}
                aria-pressed={active}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  active
                    ? "border-fg bg-fg text-bg"
                    : "border-line text-muted hover:border-line-strong hover:text-fg"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="mt-14 rounded-[24px] border border-dashed border-line-strong px-6 py-16 text-center">
          <p className="font-display text-xl">Rak ini masih kosong</p>
          <p className="mx-auto mt-2 max-w-[42ch] text-sm text-muted">
            Belum ada buku di bagian ini. Coba saringan lain, atau mulai
            membaca satu buku dari rak utama.
          </p>
        </div>
      ) : (
        <>
          <div
            ref={gridRef}
            className="mt-10 grid scroll-mt-24 grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-10"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {paged.map((book, index) => {
                const entry = progress[book.id];
                const currentBookPage = entry?.currentPage ?? 0;
                const total = entry?.totalPages ?? book.pages.length;
                const pct = percent(currentBookPage, total);
                const status = statusOf(book, currentBookPage, total);
                return (
                  <motion.article
                    key={book.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{
                      duration: 0.45,
                      delay: Math.min(index * 0.035, 0.24),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group"
                  >
                    <Link
                      href={`/buku/${book.id}`}
                      className="block rounded-[8px]"
                      aria-label={`${book.title} oleh ${book.author}`}
                    >
                      <div className="[perspective:1600px]">
                        <Book3D
                          book={book}
                          progress={currentBookPage / total}
                          className="drop-shadow-none"
                        />
                      </div>

                      <div className="mt-5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-[17px] font-semibold tracking-[-0.025em] text-fg transition-colors group-hover:text-accent">
                            {book.title}
                          </h3>
                          <p className="mt-0.5 truncate text-[13px] text-muted">
                            {book.author}
                          </p>
                        </div>
                        <span className="shrink-0 pt-0.5 text-[11px] font-medium tabular-nums text-muted">
                          {status === "finished"
                            ? "Selesai"
                            : status === "reading"
                              ? `${pct}%`
                              : "Baru"}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="h-px flex-1 bg-line">
                          <div
                            className="h-px bg-accent transition-[width] duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10.5px] tabular-nums text-muted">
                          {currentBookPage}/{total}
                        </span>
                      </div>
                    </Link>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>

          {visible.length > SHELF_PAGE_SIZE ? (
            <nav
              aria-label="Halaman rak buku"
              className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6"
            >
              <p className="text-[12px] tabular-nums text-muted">
                Menampilkan {start + 1}–{start + paged.length} dari{" "}
                {visible.length} buku
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  aria-label="Halaman sebelumnya"
                  className="icon-btn size-9 border border-line text-muted transition-colors hover:border-line-strong hover:text-fg disabled:pointer-events-none disabled:opacity-40"
                >
                  <CaretLeft size={14} weight="bold" />
                </button>

                {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                  (number) => {
                    const active = number === currentPage;
                    return (
                      <button
                        key={number}
                        type="button"
                        onClick={() => goToPage(number)}
                        aria-current={active ? "page" : undefined}
                        aria-label={`Halaman ${number}`}
                        className={`size-9 rounded-full text-[12px] font-semibold tabular-nums transition-colors ${
                          active
                            ? "bg-fg text-bg"
                            : "text-muted hover:bg-surface-2 hover:text-fg"
                        }`}
                      >
                        {number}
                      </button>
                    );
                  },
                )}

                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= pageCount}
                  aria-label="Halaman berikutnya"
                  className="icon-btn size-9 border border-line text-muted transition-colors hover:border-line-strong hover:text-fg disabled:pointer-events-none disabled:opacity-40"
                >
                  <CaretRight size={14} weight="bold" />
                </button>
              </div>
            </nav>
          ) : null}
        </>
      )}
    </section>
  );
}
