"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookmarkSimple,
  Highlighter,
  Play,
  ArrowCounterClockwise,
  Trash,
} from "@phosphor-icons/react";
import { useCatalog } from "@/components/catalog-provider";
import { pageLabel } from "@/lib/books";
import { useLibrary } from "@/lib/store";
import { clamp, percent } from "@/lib/utils";
import type { Book } from "@/lib/types";
import { Book3D } from "@/components/book-3d";
import { PagePreview } from "@/components/book/page-preview";

type TabId = "ringkasan" | "penanda" | "stabilo";

const POINTER_QUERY = "(hover: hover) and (pointer: fine)";

function subscribePointerFine(callback: () => void) {
  const query = window.matchMedia(POINTER_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function pointerFineSnapshot() {
  return window.matchMedia(POINTER_QUERY).matches;
}

const tabs: { id: TabId; label: string }[] = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "penanda", label: "Penanda" },
  { id: "stabilo", label: "Stabilo" },
];

function readingMinutes(book: Book) {
  const words = book.pages.reduce(
    (total, page) =>
      total +
      page.paragraphs.join(" ").split(/\s+/).filter(Boolean).length +
      (page.epigraph ? page.epigraph.split(/\s+/).length : 0),
    0,
  );
  if (words === 0) {
    // Scanned PDFs have no text layer: estimate from the page count instead.
    return Math.max(1, Math.round(book.pages.length * 0.6));
  }
  return Math.max(1, Math.round(words / 180));
}

export function BookDetailView({
  book,
  initialTab,
}: {
  book: Book;
  initialTab: TabId;
}) {
  const { books } = useCatalog();
  const {
    progress,
    bookmarks,
    highlights,
    saved,
    toggleSaved,
    removeHighlight,
  } = useLibrary();
  const [tab, setTab] = useState<TabId>(initialTab);
  const [previewPage, setPreviewPage] = useState<number | null>(null);
  const [stabiloPreviewPage, setStabiloPreviewPage] = useState<number | null>(
    null,
  );
  const pointerFine = useSyncExternalStore(
    subscribePointerFine,
    pointerFineSnapshot,
    () => false,
  );

  const total = book.pages.length;
  const entry = progress[book.id];
  const totalPages = Math.max(entry?.totalPages ?? total, 1);
  const page = clamp(entry?.currentPage ?? 0, 0, totalPages);
  const pct = percent(page, totalPages);
  const finished = page >= totalPages;
  const bookBookmarks = bookmarks[book.id] ?? [];
  const bookHighlights = highlights[book.id] ?? [];
  const derivedChapters = book.pages
    .map((item, index) => ({ ...item, index }))
    .filter((item) => item.chapterTitle)
    .map((item) => ({
      key: `page-${item.index}`,
      label: item.chapter ?? "",
      title: item.chapterTitle ?? "",
      pdfPage: item.index + 1,
    }));
  const chapterItems =
    book.toc.length > 0
      ? book.toc.map((item, index) => ({
          key: `toc-${index}-${item.pdf_page}`,
          label: "",
          title: item.title,
          pdfPage: item.pdf_page,
        }))
      : derivedChapters;
  const chapterCount = book.toc.length || derivedChapters.length;
  const firstEpigraph = book.pages.find((item) => item.epigraph)?.epigraph;
  const openingLead = firstEpigraph ? `“${firstEpigraph}”` : book.synopsis;
  const firstParagraph = book.pages[0]?.paragraphs[0]?.trim() ?? "";
  // Scanned books have empty paragraphs and used to fall back to the synopsis,
  // which duplicated the lead right above it. Only render a real opening line.
  const openingParagraph =
    firstParagraph && firstParagraph !== openingLead ? firstParagraph : null;
  const previewTarget = previewPage ?? bookBookmarks[0] ?? null;
  const stabiloPreviewTarget =
    stabiloPreviewPage ?? bookHighlights[0]?.page ?? null;
  const isSaved = saved.includes(book.id);
  const related = books.filter((item) => item.id !== book.id).slice(0, 4);

  const primaryHref = finished
    ? `/baca/${book.id}?page=1`
    : page > 0
      ? `/baca/${book.id}`
      : `/baca/${book.id}?page=1`;
  const primaryLabel = finished
    ? "Baca Ulang"
    : page > 0
      ? "Lanjut Baca"
      : "Mulai Baca";

  return (
    <div className="mx-auto w-full max-w-[1400px] px-5 pb-4 sm:px-8">
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-muted transition-colors hover:text-fg"
      >
        <ArrowLeft size={15} />
        Kembali ke Pustaka
      </Link>

      <section className="mt-6 grid grid-cols-1 items-center gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
        <div className="relative flex justify-center py-6 sm:py-10">
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 h-[72%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-80 blur-3xl"
            style={{
              background:
                "radial-gradient(closest-side, var(--accent-soft), transparent 70%)",
            }}
          />
          <div className="relative w-full max-w-[300px] sm:max-w-[340px]">
            <Book3D
              book={book}
              yaw={-22}
              pitch={3.5}
              depthExtra={10}
              progress={page / totalPages}
            />
          </div>
        </div>

        <div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
            <span>{book.genre}</span>
            <span className="h-3 w-px bg-line-strong" aria-hidden />
            <span className="tabular-nums">{book.year}</span>
            <span className="h-3 w-px bg-line-strong" aria-hidden />
            <span className="tabular-nums">{total} halaman</span>
          </p>

          <h1
            className="display mt-4 text-[clamp(2.75rem,5.4vw,4.6rem)]"
            style={{ lineHeight: 0.96 }}
          >
            {book.title}
          </h1>

          <p className="mt-4 text-[16px] text-fg">{book.author}</p>

          <p className="mt-6 max-w-[54ch] text-[15px] leading-[1.7] text-muted">
            {book.synopsis}
          </p>

          <div className="mt-8 max-w-[440px]">
            <div className="flex items-baseline justify-between text-[12.5px]">
              <span className="text-muted">
                {page > 0 ? (
                  <>
                    Kamu berhenti di halaman —{" "}
                    <span className="font-semibold text-fg">{page}</span>
                  </>
                ) : (
                  "Belum dimulai"
                )}
              </span>
              <span className="font-semibold tabular-nums text-fg">{pct}%</span>
            </div>
            <div className="mt-2.5 h-[5px] overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-500"
                style={{ width: `${Math.max(pct, 1.5)}%` }}
              />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href={primaryHref} className="btn btn-primary group">
              <Play size={15} weight="fill" />
              {primaryLabel}
              <ArrowRight
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-0.5"
              />
            </Link>
            {page > 0 && !finished ? (
              <Link
                href={`/baca/${book.id}?page=1`}
                className="btn btn-ghost"
              >
                <ArrowCounterClockwise size={15} />
                Mulai dari Awal
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => toggleSaved(book.id)}
              aria-pressed={isSaved}
              className={`icon-btn size-12 border ${
                isSaved
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-line text-muted hover:text-fg"
              }`}
              title={isSaved ? "Hapus dari simpanan" : "Simpan buku"}
              aria-label={isSaved ? "Hapus dari simpanan" : "Simpan buku"}
            >
              <BookmarkSimple
                size={19}
                weight={isSaved ? "fill" : "regular"}
              />
            </button>
          </div>

          <div className="mt-10 grid max-w-[440px] grid-cols-3 gap-6 border-t border-line pt-6">
            {[
              { label: "Halaman", value: total },
              { label: "Bab", value: chapterCount },
              { label: "Estimasi", value: `${readingMinutes(book)} mnt` },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-[26px] font-semibold tracking-[-0.03em] text-fg">
                  {stat.value}
                </p>
                <p className="mt-1 text-[11.5px] text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10 sm:mt-20">
        <div
          role="tablist"
          aria-label="Detail buku"
          className="flex items-center gap-7 border-b border-line"
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            const count =
              item.id === "penanda"
                ? bookBookmarks.length
                : item.id === "stabilo"
                  ? bookHighlights.length
                  : null;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`relative -mb-px flex items-center gap-2 py-3.5 text-[13.5px] font-medium transition-colors ${
                  active ? "text-fg" : "text-muted hover:text-fg"
                }`}
              >
                {item.label}
                {count ? (
                  <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px] tabular-nums">
                    {count}
                  </span>
                ) : null}
                {active ? (
                  <motion.span
                    layoutId="tab-underline"
                    className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-accent"
                    transition={{ type: "spring", stiffness: 320, damping: 32 }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <div id={`panel-${tab}`} role="tabpanel" className="pt-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              {tab === "ringkasan" ? (
                <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Pembuka
                    </p>
                    <p className="mt-4 max-w-[30ch] font-serif text-[clamp(1.4rem,2.3vw,1.9rem)] leading-[1.4] tracking-[-0.01em] text-fg">
                      {openingLead}
                    </p>
                    {openingParagraph ? (
                      <p className="mt-5 max-w-[52ch] text-[14.5px] leading-[1.75] text-muted">
                        {openingParagraph}
                      </p>
                    ) : null}
                    <Link
                      href={`/baca/${book.id}?page=1`}
                      className="group mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-fg"
                    >
                      Baca pembuka
                      <ArrowUpRight
                        size={15}
                        className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </Link>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Daftar bab
                    </p>
                    <ol className="mt-4">
                      {chapterItems.map((chapter) => (
                        <li key={chapter.key}>
                          <Link
                            href={`/baca/${book.id}?page=${chapter.pdfPage}`}
                            className="group flex items-baseline justify-between gap-4 border-b border-line py-3.5 transition-colors hover:border-line-strong"
                          >
                            <span className="flex items-baseline gap-3">
                              {chapter.label ? (
                                <span className="w-12 shrink-0 text-[11px] uppercase tracking-[0.12em] text-muted">
                                  {chapter.label}
                                </span>
                              ) : null}
                              <span className="font-serif text-[16px] text-fg">
                                {chapter.title}
                              </span>
                            </span>
                            <span className="flex shrink-0 items-center gap-2 text-[11px] tabular-nums text-muted">
                              {pageLabel(chapter.pdfPage, book.page_offset)}
                              <ArrowRight size={12} />
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ol>
                    {book.toc.length === 0 ? (
                      <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                        Daftar isi belum tersedia untuk buku ini.
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {tab === "penanda" ? (
                bookBookmarks.length === 0 ? (
                  <div className="rounded-[20px] border border-dashed border-line-strong px-6 py-12 text-center">
                    <p className="font-display text-lg">Belum ada penanda</p>
                    <p className="mx-auto mt-2 max-w-[42ch] text-sm text-muted">
                      Saat membaca, tekan ikon penanda di bilah bawah untuk
                      menyimpan halaman.
                    </p>
                    <Link href={`/baca/${book.id}`} className="btn btn-ghost mt-5">
                      Buka buku
                    </Link>
                  </div>
                ) : (
                  <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
                    <div className="min-w-0">
                      <ul className="space-y-2">
                        {bookBookmarks.map((pageNumber) => {
                          const pageData = book.pages[pageNumber - 1];
                          const preview =
                            pageData?.paragraphs.find(
                              (text) => text.trim().length > 0,
                            ) ??
                            (book.is_scanned ? "Halaman hasil pindai." : "");
                          const active =
                            pointerFine && previewTarget === pageNumber;
                          return (
                            <li key={pageNumber}>
                              <Link
                                href={`/baca/${book.id}?page=${pageNumber}`}
                                onMouseEnter={() => setPreviewPage(pageNumber)}
                                onFocus={() => setPreviewPage(pageNumber)}
                                className={`group flex items-start gap-4 rounded-[16px] border px-4 py-3.5 transition-colors ${
                                  active
                                    ? "border-line-strong bg-surface-2/70"
                                    : "border-line hover:border-line-strong hover:bg-surface-2/40"
                                }`}
                              >
                                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                                  <BookmarkSimple size={15} weight="fill" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="text-[12px] font-semibold tabular-nums text-fg">
                                    {pageLabel(pageNumber, book.page_offset)}
                                  </span>
                                  <span className="mt-1 line-clamp-2 block text-[13.5px] leading-relaxed text-muted">
                                    {preview}
                                  </span>
                                </span>
                                <span className="mt-1 flex shrink-0 items-center gap-1 text-[11.5px] text-muted transition-colors group-hover:text-accent">
                                  Buka halaman
                                  <ArrowRight size={12} />
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    {pointerFine ? (
                    <aside
                      className="hidden lg:block"
                      aria-label="Pratinjau halaman penanda"
                    >
                      <div className="sticky top-28">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                            Pratinjau
                          </p>
                          {previewTarget ? (
                            <p className="text-[11.5px] tabular-nums text-muted">
                              {pageLabel(previewTarget, book.page_offset)}
                            </p>
                          ) : null}
                        </div>
                        <div className="mt-3">
                          {previewTarget ? (
                            <PagePreview book={book} pageNumber={previewTarget} />
                          ) : null}
                        </div>
                        {previewTarget ? (
                          <Link
                            href={`/baca/${book.id}?page=${previewTarget}`}
                            className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-fg transition-colors hover:text-accent"
                          >
                            Buka halaman
                            <ArrowRight size={12} />
                          </Link>
                        ) : null}
                      </div>
                    </aside>
                    ) : null}
                  </div>
                )
              ) : null}

              {tab === "stabilo" ? (
                bookHighlights.length === 0 ? (
                  <div className="rounded-[20px] border border-dashed border-line-strong px-6 py-12 text-center">
                    <p className="font-display text-lg">
                      Belum ada catatan
                    </p>
                    <p className="mx-auto mt-2 max-w-[42ch] text-sm text-muted">
                      {book.is_scanned
                        ? "Tandai halaman pada buku pindai untuk menyimpan catatan singkat. Semua catatan akan muncul di sini."
                        : "Pilih teks di halaman baca, lalu tentukan warna. Semua stabilo akan muncul di sini."}
                    </p>
                    <Link
                      href={`/baca/${book.id}`}
                      className="btn btn-ghost mt-5"
                    >
                      <Highlighter size={16} />
                      Mulai menandai
                    </Link>
                  </div>
                ) : (
                  <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
                    <div className="min-w-0">
                      <ul className="grid gap-4 md:grid-cols-2">
                        {bookHighlights.map((highlight) => {
                          const isPin = highlight.type === "page_pin";
                          const active =
                            pointerFine &&
                            stabiloPreviewTarget === highlight.page;
                          return (
                            <li
                              key={highlight.id}
                              onMouseEnter={() =>
                                setStabiloPreviewPage(highlight.page)
                              }
                              onFocus={() =>
                                setStabiloPreviewPage(highlight.page)
                              }
                              className={`group relative flex gap-4 rounded-[20px] border bg-surface p-5 transition-colors ${
                                active
                                  ? "border-line-strong bg-surface-2/70"
                                  : "border-line hover:border-line-strong"
                              }`}
                            >
                            <span
                              aria-hidden
                              className="w-[3px] shrink-0 self-stretch rounded-full"
                              style={{ backgroundColor: highlight.color }}
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className={
                                  isPin
                                    ? "text-[10.5px] font-semibold uppercase tracking-[0.12em] text-accent"
                                    : "text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted"
                                }
                              >
                                {isPin ? "Catatan halaman" : "Stabilo"}
                              </p>
                              <p
                                className={
                                  isPin
                                    ? "mt-2 text-[14px] leading-[1.6] text-fg"
                                    : "mt-2 font-serif text-[17px] leading-[1.5] text-fg"
                                }
                              >
                                {isPin
                                  ? highlight.note || "Tanpa catatan."
                                  : `“${highlight.text}”`}
                              </p>
                              <div className="-mr-2 mt-3 flex items-center justify-between gap-3">
                                <span className="text-[11.5px] tabular-nums text-muted">
                                  {pageLabel(highlight.page, book.page_offset)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-fg transition-colors group-hover:text-accent">
                                  Buka halaman
                                  <ArrowRight
                                    size={12}
                                    className="transition-transform duration-300 group-hover:translate-x-0.5"
                                  />
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                removeHighlight(book.id, highlight.id)
                              }
                              className="icon-btn absolute right-3 top-3 z-10 size-8 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                              aria-label={`Hapus ${
                                isPin ? "catatan" : "stabilo"
                              } di halaman ${highlight.page}`}
                            >
                              <Trash size={13} />
                            </button>
                            <Link
                              href={`/baca/${book.id}?page=${highlight.page}`}
                              className="absolute inset-0 rounded-[20px]"
                              aria-label={`Buka ${book.title} di ${pageLabel(
                                highlight.page,
                                book.page_offset,
                              )}`}
                            />
                          </li>
                        );
                        })}
                      </ul>
                    </div>

                    {pointerFine ? (
                      <aside
                        className="hidden lg:block"
                        aria-label="Pratinjau halaman stabilo"
                      >
                        <div className="sticky top-28">
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                              Pratinjau
                            </p>
                            {stabiloPreviewTarget ? (
                              <p className="text-[11.5px] tabular-nums text-muted">
                                {pageLabel(
                                  stabiloPreviewTarget,
                                  book.page_offset,
                                )}
                              </p>
                            ) : null}
                          </div>
                          <div className="mt-3">
                            {stabiloPreviewTarget ? (
                              <PagePreview
                                book={book}
                                pageNumber={stabiloPreviewTarget}
                              />
                            ) : null}
                          </div>
                          {stabiloPreviewTarget ? (
                            <Link
                              href={`/baca/${book.id}?page=${stabiloPreviewTarget}`}
                              className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-fg transition-colors hover:text-accent"
                            >
                              Buka halaman
                              <ArrowRight size={12} />
                            </Link>
                          ) : null}
                        </div>
                      </aside>
                    ) : null}
                  </div>
                  )
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <section className="mt-20 border-t border-line pt-10">
        <div className="flex items-end justify-between gap-6">
          <h2 className="display text-[clamp(1.7rem,2.6vw,2.2rem)]">
            Di rak yang sama
          </h2>
          <Link
            href="/"
            className="group flex items-center gap-2 pb-1 text-[13px] font-medium text-muted transition-colors hover:text-fg"
          >
            Semua buku
            <ArrowRight
              size={14}
              className="transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-4 sm:gap-x-7">
          {related.map((item) => {
            const itemEntry = progress[item.id];
            const itemPage = itemEntry?.currentPage ?? 0;
            const itemTotal = Math.max(
              itemEntry?.totalPages ?? item.pages.length,
              1,
            );
            return (
              <Link
                key={item.id}
                href={`/buku/${item.id}`}
                className="group block"
              >
                <Book3D book={item} progress={itemPage / itemTotal} />
                <h3 className="mt-4 truncate font-display text-[15.5px] font-semibold tracking-[-0.02em] transition-colors group-hover:text-accent">
                  {item.title}
                </h3>
                <p className="mt-0.5 truncate text-[12.5px] text-muted">
                  {item.author}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
