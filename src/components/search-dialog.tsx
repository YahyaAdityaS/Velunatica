"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useCatalog } from "@/components/catalog-provider";
import { statusOf } from "@/lib/books";
import { genreShortLabel } from "@/lib/genres";
import { useLibrary } from "@/lib/store";
import { BookCover } from "./book-cover";

const SEARCH_RESULT_LIMIT = 10;

export function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { progress } = useLibrary();
  const { books } = useCatalog();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  // Reset the highlighted row whenever the dialog is opened again. This is
  // the render-phase state adjustment pattern: the previous `open` value is
  // tracked so no effect-driven reset (or theme-dependent remount) is needed.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setActiveIndex(0);
  }

  const close = useCallback(() => {
    setQuery("");
    setActiveIndex(0);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return books;
    return books.filter((book) =>
      `${book.title} ${book.author} ${book.genre} ${genreShortLabel(book.genre)}`
        .toLowerCase()
        .includes(term),
    );
  }, [query, books]);

  // Only the dropdown is capped; `results`/`books` stay complete for counts
  // and the main catalog/shelf keeps using the full data set untouched.
  const visibleResults = useMemo(
    () => results.slice(0, SEARCH_RESULT_LIMIT),
    [results],
  );
  const isTruncated = results.length > SEARCH_RESULT_LIMIT;
  const clampedActiveIndex =
    visibleResults.length === 0
      ? 0
      : Math.min(activeIndex, visibleResults.length - 1);
  const activeBook = visibleResults[clampedActiveIndex];

  // Keep the highlighted row visible inside the scrollable list when it is
  // moved with the keyboard (focus itself stays in the input).
  useEffect(() => {
    if (!open || visibleResults.length === 0) return;
    itemRefs.current[clampedActiveIndex]?.scrollIntoView({
      block: "nearest",
    });
  }, [open, clampedActiveIndex, visibleResults.length]);

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (visibleResults.length === 0) return;
      setActiveIndex((prev) =>
        Math.min(
          Math.min(prev, visibleResults.length - 1) + 1,
          visibleResults.length - 1,
        ),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (visibleResults.length === 0) return;
      setActiveIndex((prev) =>
        Math.max(Math.min(prev, visibleResults.length - 1) - 1, 0),
      );
    } else if (event.key === "Enter") {
      // This handler lives on the input only. When focus is on a result
      // <Link>, Enter keeps its native activation and never reaches this
      // branch, so navigation cannot fire twice. Activating the active link
      // reuses its normal click navigation (which also closes the dialog).
      event.preventDefault();
      if (!activeBook) return;
      const activeLink = itemRefs.current[clampedActiveIndex];
      if (activeLink) {
        activeLink.click();
      } else {
        router.push(`/buku/${activeBook.id}`);
        close();
      }
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[13vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            aria-label="Tutup pencarian"
            onClick={close}
            className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[3px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Cari buku"
            initial={{ opacity: 0, y: -12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="relative w-full max-w-[580px] overflow-hidden rounded-[24px] border border-line-strong bg-surface shadow-[0_40px_100px_-48px_var(--shadow-ink)]"
          >
            <div className="group flex items-center gap-3 border-b border-line px-5 transition-colors focus-within:border-line-strong focus-within:bg-surface-2/30">
              <MagnifyingGlass
                size={19}
                className="text-muted transition-colors group-focus-within:text-fg"
              />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Cari judul, penulis, atau genre"
                className="h-14 w-full bg-transparent text-[15px] text-fg outline-none placeholder:text-muted focus-visible:outline-none"
                aria-label="Kata kunci pencarian"
                role="combobox"
                aria-expanded="true"
                aria-controls="search-results-list"
                aria-activedescendant={
                  activeBook ? `search-result-${activeBook.id}` : undefined
                }
              />
              <button
                type="button"
                onClick={close}
                className="icon-btn -mr-2 size-8"
                aria-label="Tutup pencarian"
              >
                <X size={16} />
              </button>
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <p className="font-display text-lg text-fg">
                    Tidak ada yang cocok
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Coba kata lain, atau lihat rak dari awal.
                  </p>
                </div>
              ) : (
                <ul id="search-results-list">
                  {visibleResults.map((book, index) => {
                    const entry = progress[book.id];
                    const page = entry?.currentPage ?? 0;
                    const total = entry?.totalPages ?? book.pages.length;
                    const status = statusOf(book, page, total);
                    const isActive = index === clampedActiveIndex;
                    return (
                      <li key={book.id}>
                        <Link
                          ref={(el) => {
                            itemRefs.current[index] = el;
                          }}
                          id={`search-result-${book.id}`}
                          href={`/buku/${book.id}`}
                          onClick={close}
                          onMouseEnter={() => setActiveIndex(index)}
                          onFocus={() => setActiveIndex(index)}
                          aria-current={isActive ? "true" : undefined}
                          className={`flex items-center gap-4 rounded-[16px] px-3 py-2.5 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 ${
                            isActive ? "bg-surface-2" : ""
                          }`}
                        >
                          <div className="h-[58px] w-[40px] shrink-0">
                            <BookCover book={book} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-[15px] font-semibold tracking-[-0.02em] text-fg">
                              {book.title}
                            </p>
                            <p className="truncate text-[13px] text-muted">
                              {book.author}
                            </p>
                          </div>
                          <span className="shrink-0 text-[11px] font-medium text-muted">
                            {status === "finished"
                              ? "Selesai"
                              : status === "reading"
                                ? `Hlm. ${page}`
                                : "Belum dibaca"}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-[11px] leading-relaxed text-muted">
              <span className="min-w-0 flex-1">
                {isTruncated
                  ? `Menampilkan ${visibleResults.length} dari ${results.length} hasil — ketik lebih spesifik untuk menyaring`
                  : `${results.length} dari ${books.length} buku`}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="kbd">Esc</span>
                untuk menutup
              </span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
