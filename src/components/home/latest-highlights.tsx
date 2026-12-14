"use client";

import Link from "next/link";
import { ArrowUpRight, Highlighter, NotePencil } from "@phosphor-icons/react";
import { useCatalog } from "@/components/catalog-provider";
import { pageLabel } from "@/lib/books";
import { useLibrary } from "@/lib/store";
import type { Highlight } from "@/lib/types";

type FeedItem = Highlight & { bookId: string };

function QuoteMark({
  color,
  children,
}: {
  color: string;
  children: React.ReactNode;
}) {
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

function TypeTag({ type }: { type: Highlight["type"] }) {
  const isPin = type === "page_pin";
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.13em]">
      {isPin ? <NotePencil size={11} /> : <Highlighter size={11} />}
      {isPin ? "Catatan halaman" : "Catatan"}
    </span>
  );
}

function BigHighlight({ item }: { item: FeedItem }) {
  const { getBook } = useCatalog();
  const book = getBook(item.bookId);
  if (!book) return null;
  const isPin = item.type === "page_pin";
  const body = isPin
    ? item.note || "Penanda halaman"
    : item.text || "Kutipan tersimpan";

  return (
    <article className="group relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[24px] bg-paper p-7 text-[#241c13] shadow-[0_30px_64px_-46px_var(--shadow-ink)] sm:p-9">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#241c13]/55">
          {book.title}
        </p>
        <span className="text-[11px] tabular-nums text-[#241c13]/45">
          {pageLabel(item.page, book.page_offset)}
        </span>
      </div>

      <p className="mt-8 max-w-[26ch] font-serif text-[clamp(1.55rem,2.5vw,2.1rem)] leading-[1.32] tracking-[-0.01em]">
        <QuoteMark color={item.color}>{body}</QuoteMark>
      </p>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium">{book.author}</p>
          <p className="mt-1 text-[10.5px] uppercase tracking-[0.13em] text-[#241c13]/50">
            <TypeTag type={item.type} />
          </p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-full border border-[#241c13]/15 transition-colors group-hover:border-[#241c13]/40">
          <ArrowUpRight size={16} weight="bold" />
        </span>
      </div>

      <Link
        href={`/baca/${book.id}?page=${item.page}`}
        className="absolute inset-0 rounded-[24px]"
        aria-label={`Buka ${book.title} di halaman ${item.page}`}
      />
    </article>
  );
}

function SmallHighlight({ item }: { item: FeedItem }) {
  const { getBook } = useCatalog();
  const book = getBook(item.bookId);
  if (!book) return null;
  const isPin = item.type === "page_pin";
  const body = isPin
    ? item.note || "Penanda halaman"
    : item.text || "Kutipan tersimpan";

  return (
    <article className="group relative flex flex-1 gap-4 rounded-[20px] border border-line bg-surface p-5 transition-colors hover:border-line-strong">
      <span
        aria-hidden
        className="mt-1 w-[3px] shrink-0 self-stretch rounded-full"
        style={{ backgroundColor: item.color }}
      />
      <div className="min-w-0">
        <p className="line-clamp-3 font-serif text-[16.5px] leading-[1.45] text-fg">
          “{body}”
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
          <span>
            {book.title}, {pageLabel(item.page, book.page_offset)}
          </span>
          <span className="text-[10px] uppercase tracking-[0.12em] text-muted/80">
            <TypeTag type={item.type} />
          </span>
        </p>
      </div>
      <ArrowUpRight
        size={15}
        className="mt-0.5 shrink-0 text-muted transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      />
      <Link
        href={`/baca/${book.id}?page=${item.page}`}
        className="absolute inset-0 rounded-[20px]"
        aria-label={`Buka ${book.title} di halaman ${item.page}`}
      />
    </article>
  );
}

export function LatestHighlights() {
  const { highlights } = useLibrary();
  const { getBook } = useCatalog();
  const latest = Object.entries(highlights)
    .flatMap(([bookId, items]) => items.map((item) => ({ ...item, bookId })))
    // Drop highlights that belong to books outside the live catalog.
    .filter((item) => Boolean(getBook(item.bookId)))
    .sort((a, b) => b.id.localeCompare(a.id))
    .slice(0, 3);

  if (latest.length === 0) return null;

  const notesHref = `/buku/${latest[0].bookId}?tab=catatan`;

  return (
    <section
      id="catatan"
      className="mx-auto mt-24 w-full max-w-[1400px] scroll-mt-28 px-5 sm:px-8"
    >
      <div className="flex items-end justify-between gap-6">
        <div>
          <h2 className="display text-[clamp(1.9rem,3vw,2.6rem)]">
            Catatan terakhir
          </h2>
          <p className="mt-2 text-sm text-muted">
            Kutipan dan catatan halaman yang kamu tandai, tersimpan rapi.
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
        <BigHighlight item={latest[0]} />
        <div className="flex flex-col gap-4 lg:gap-5">
          {latest.slice(1).map((item) => (
            <SmallHighlight key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
