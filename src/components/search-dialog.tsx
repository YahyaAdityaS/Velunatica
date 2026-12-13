"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "@/components/catalog-provider";
import { statusOf } from "@/lib/books";
import { genreShortLabel } from "@/lib/genres";
import { useLibrary } from "@/lib/store";
import { BookCover } from "./book-cover";

export function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { progress } = useLibrary();
  const { books } = useCatalog();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    setQuery("");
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
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari judul, penulis, atau genre"
                className="h-14 w-full bg-transparent text-[15px] text-fg outline-none placeholder:text-muted focus-visible:outline-none"
                aria-label="Kata kunci pencarian"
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
                <ul>
                  {results.map((book) => {
                    const entry = progress[book.id];
                    const page = entry?.currentPage ?? 0;
                    const total = entry?.totalPages ?? book.pages.length;
                    const status = statusOf(book, page, total);
                    return (
                      <li key={book.id}>
                        <Link
                          href={`/buku/${book.id}`}
                          onClick={close}
                          className="flex items-center gap-4 rounded-[16px] px-3 py-2.5 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2"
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

            <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11px] text-muted">
              <span>
                {results.length} dari {books.length} buku
              </span>
              <span className="flex items-center gap-2">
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
