"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { books, statusOf } from "@/lib/books";
import { useLibrary } from "@/lib/store";
import { percent } from "@/lib/utils";
import { Book3D } from "@/components/book-3d";

const filters = [
  { id: "all", label: "Semua" },
  { id: "reading", label: "Sedang Dibaca" },
  { id: "finished", label: "Selesai" },
  { id: "saved", label: "Disimpan" },
] as const;

type FilterId = (typeof filters)[number]["id"];

export function Shelf() {
  const { progress, saved } = useLibrary();
  const [filter, setFilter] = useState<FilterId>("all");

  const visible = books.filter((book) => {
    const page = progress[book.id] ?? 0;
    const status = statusOf(book, page);
    if (filter === "reading") return status === "reading";
    if (filter === "finished") return status === "finished";
    if (filter === "saved") return saved.includes(book.id);
    return true;
  });

  return (
    <section className="mx-auto w-full max-w-[1400px] px-5 sm:px-8">
      <div className="flex flex-col gap-5 border-t border-line pt-9 pb-9 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="display text-[clamp(1.9rem,3vw,2.6rem)]">Rak kamu</h2>
          <p className="mt-2 text-sm text-muted">
            {books.length} buku, {visible.length} ditampilkan
          </p>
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
                onClick={() => setFilter(item.id)}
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

      {visible.length === 0 ? (
        <div className="mt-14 rounded-[24px] border border-dashed border-line-strong px-6 py-16 text-center">
          <p className="font-display text-xl">Rak ini masih kosong</p>
          <p className="mx-auto mt-2 max-w-[42ch] text-sm text-muted">
            Belum ada buku di bagian ini. Coba saringan lain, atau mulai
            membaca satu buku dari rak utama.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-10">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((book, index) => {
              const page = progress[book.id] ?? 0;
              const total = book.pages.length;
              const pct = percent(page, total);
              const status = statusOf(book, page);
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
                        progress={page / total}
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
                        {page}/{total}
                      </span>
                    </div>
                  </Link>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
