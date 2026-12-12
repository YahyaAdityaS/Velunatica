"use client";

import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react";
import { getBook } from "@/lib/books";
import { useLibrary } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import type { Highlight } from "@/lib/types";

function QuoteMark({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span
      style={{
        backgroundColor: `${color}b8`,
        boxDecorationBreak: "clone",
        WebkitBoxDecorationBreak: "clone",
        paddingInline: "0.12em",
        paddingBlock: "0.02em",
      }}
    >
      {children}
    </span>
  );
}

function BigHighlight({ highlight }: { highlight: Highlight }) {
  const book = getBook(highlight.bookId);
  if (!book) return null;
  return (
    <article className="group relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[24px] bg-paper p-7 text-[#241c13] shadow-[0_30px_64px_-46px_var(--shadow-ink)] sm:p-9">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#241c13]/55">
          {book.title}
        </p>
        <span className="text-[11px] tabular-nums text-[#241c13]/45">
          Hlm. {highlight.pageNumber}
        </span>
      </div>

      <p className="mt-8 max-w-[26ch] font-serif text-[clamp(1.55rem,2.5vw,2.1rem)] leading-[1.32] tracking-[-0.01em]">
        <QuoteMark color={highlight.color}>
          {highlight.text}
        </QuoteMark>
      </p>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium">{book.author}</p>
          <p className="mt-0.5 text-[11.5px] text-[#241c13]/50">
            {formatDate(highlight.createdAt)}
          </p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-full border border-[#241c13]/15 transition-colors group-hover:border-[#241c13]/40">
          <ArrowUpRight size={16} weight="bold" />
        </span>
      </div>

      <Link
        href={`/baca/${book.id}?page=${highlight.pageNumber}`}
        className="absolute inset-0 rounded-[24px]"
        aria-label={`Buka ${book.title} di halaman ${highlight.pageNumber}`}
      />
    </article>
  );
}

function SmallHighlight({ highlight }: { highlight: Highlight }) {
  const book = getBook(highlight.bookId);
  if (!book) return null;
  return (
    <article className="group relative flex flex-1 gap-4 rounded-[20px] border border-line bg-surface p-5 transition-colors hover:border-line-strong">
      <span
        aria-hidden
        className="mt-1 w-[3px] shrink-0 self-stretch rounded-full"
        style={{ backgroundColor: highlight.color }}
      />
      <div className="min-w-0">
        <p className="line-clamp-3 font-serif text-[16.5px] leading-[1.45] text-fg">
          &ldquo;{highlight.text}&rdquo;
        </p>
        <p className="mt-3 text-[11.5px] text-muted">
          {book.title}, hlm. {highlight.pageNumber}
        </p>
      </div>
      <ArrowUpRight
        size={15}
        className="mt-0.5 shrink-0 text-muted transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      />
      <Link
        href={`/baca/${book.id}?page=${highlight.pageNumber}`}
        className="absolute inset-0 rounded-[20px]"
        aria-label={`Buka ${book.title} di halaman ${highlight.pageNumber}`}
      />
    </article>
  );
}

export function LatestHighlights() {
  const { highlights } = useLibrary();
  const latest = [...highlights]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 3);

  if (latest.length === 0) return null;

  const notesHref = `/buku/${latest[0].bookId}?tab=stabilo`;

  return (
    <section
      id="stabilo"
      className="mx-auto mt-24 w-full max-w-[1400px] scroll-mt-28 px-5 sm:px-8"
    >
      <div className="flex items-end justify-between gap-6">
        <div>
          <h2 className="display text-[clamp(1.9rem,3vw,2.6rem)]">
            Stabilo terakhir
          </h2>
          <p className="mt-2 text-sm text-muted">
            Kutipan yang kamu tandai, tersimpan rapi.
          </p>
        </div>
        <Link
          href={notesHref}
          className="group hidden items-center gap-2 pb-1 text-[13px] font-medium text-muted transition-colors hover:text-fg sm:flex"
        >
          Buka catatan
          <ArrowUpRight
            size={15}
            className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.32fr_1fr] lg:gap-5">
        <BigHighlight highlight={latest[0]} />
        <div className="flex flex-col gap-4 lg:gap-5">
          {latest.slice(1).map((highlight) => (
            <SmallHighlight key={highlight.id} highlight={highlight} />
          ))}
        </div>
      </div>
    </section>
  );
}
