"use client";

import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useMemo } from "react";
import { ArrowRight, BookOpen } from "@phosphor-icons/react";
import { useCatalog } from "@/components/catalog-provider";
import { useLibrary } from "@/lib/store";
import { percent } from "@/lib/utils";
import { Book3D } from "@/components/book-3d";

export function Hero() {
  const { books, featuredBookId } = useCatalog();
  const { progress } = useLibrary();

  // The hero doubles as a "continue reading" card, so it follows the newest
  // progress timestamp instead of the fixed featured flag. The featured book
  // remains the fallback for a brand-new library.
  const lastReadId = useMemo(() => {
    let bestId: string | null = null;
    let bestAt = 0;
    for (const [id, entry] of Object.entries(progress)) {
      const at = entry?.updatedAt ?? 0;
      if (at <= bestAt) continue;
      if (!books.some((item) => item.id === id)) continue;
      bestAt = at;
      bestId = id;
    }
    return bestId;
  }, [books, progress]);

  const book =
    books.find((item) => item.id === (lastReadId ?? featuredBookId)) ?? books[0];
  const entry = progress[book.id];
  const total = entry?.totalPages ?? book.pages.length;
  const page = entry?.currentPage ?? 0;
  const pct = percent(page, total);
  const finished = page >= total;

  // The side covers rotate from the active book's catalog position. A plain
  // `filter` pins the first catalog book in the left slot forever, which looks
  // like the cover never updates. Rotating makes both sides change whenever
  // the last-read book changes.
  const fanIndex = books.findIndex((item) => item.id === book.id);
  const fan =
    fanIndex < 0
      ? books.filter((item) => item.id !== book.id).slice(0, 2)
      : [...books.slice(fanIndex + 1), ...books.slice(0, fanIndex)].slice(0, 2);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5, -5]), {
    stiffness: 120,
    damping: 18,
  });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-7, 7]), {
    stiffness: 120,
    damping: 18,
  });
  const reduceMotion = useReducedMotion();

  const ctaLabel = finished ? "Baca Ulang" : page > 0 ? "Lanjut Baca" : "Mulai Baca";

  return (
    <section className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-center gap-10 px-5 pb-14 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-6 lg:pb-20">
      <div className="relative z-10 max-w-[560px]">
        <motion.p
          initial={false}
          className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-muted"
        >
          <BookOpen size={14} className="text-accent" weight="fill" />
          Sedang dibaca
        </motion.p>

        <motion.h1
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="display mt-4 text-[clamp(3.75rem,7.2vw,6.5rem)]"
        >
          {book.title}
        </motion.h1>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-muted"
        >
          <span className="font-medium text-fg">{book.author}</span>
          <span className="h-3.5 w-px bg-line-strong" aria-hidden />
          <span>
            {book.genre}, {book.year}
          </span>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="mt-9 max-w-[420px]"
        >
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="text-muted">
              Halaman <span className="font-semibold text-fg">{page}</span> dari{" "}
              {total}
            </span>
            <span className="font-semibold tabular-nums text-fg">{pct}%</span>
          </div>
          <div className="mt-2.5 h-[5px] overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: `${Math.max(pct, 2)}%` }}
            />
          </div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 flex flex-wrap items-center gap-3"
        >
          <Link
            href={
              finished ? `/baca/${book.id}?page=1` : `/baca/${book.id}`
            }
            className="btn btn-primary group"
          >
            {ctaLabel}
            <ArrowRight
              size={17}
              weight="bold"
              className="transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </Link>
          <Link href={`/buku/${book.id}`} className="btn btn-ghost">
            Lihat Detail
          </Link>
        </motion.div>
      </div>

      <div
        className="relative"
        onPointerMove={(event) => {
          if (reduceMotion) return;
          const rect = event.currentTarget.getBoundingClientRect();
          pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
          pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
        }}
        onPointerLeave={() => {
          pointerX.set(0);
          pointerY.set(0);
        }}
      >
        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 h-[78%] w-[92%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-3xl"
          style={{
            background:
              "radial-gradient(closest-side, var(--accent-soft), transparent 72%)",
          }}
        />
        <motion.div
          style={{
            rotateX,
            rotateY,
            transformStyle: "preserve-3d",
          }}
          className="relative mx-auto aspect-[1.06/1] w-full max-w-[520px]"
        >
          <motion.div
            key={`fan-left-${fan[0]?.id ?? book.id}`}
            initial={reduceMotion ? false : { opacity: 0, y: 26, rotate: -10 }}
            animate={{ opacity: 1, y: 0, rotate: -7 }}
            transition={{ duration: 0.9, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-[1%] top-[15%] z-10 w-[40%] origin-bottom"
          >
            <Book3D
              book={fan[0] ?? book}
              yaw={-18}
              progress={
                (progress[fan[0]?.id ?? book.id]?.currentPage ?? 0) /
                (progress[fan[0]?.id ?? book.id]?.totalPages ??
                  fan[0]?.pages.length ??
                  book.pages.length)
              }
            />
          </motion.div>

          <motion.div
            key={`fan-right-${fan[1]?.id ?? book.id}`}
            initial={reduceMotion ? false : { opacity: 0, y: 20, rotate: 9 }}
            animate={{ opacity: 1, y: 0, rotate: 7 }}
            transition={{ duration: 0.9, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-[1%] top-[17%] z-10 w-[40%] origin-bottom"
          >
            <Book3D
              book={fan[1] ?? book}
              yaw={-14}
              progress={
                (progress[fan[1]?.id ?? book.id]?.currentPage ?? 0) /
                (progress[fan[1]?.id ?? book.id]?.totalPages ??
                  fan[1]?.pages.length ??
                  book.pages.length)
              }
            />
          </motion.div>

          <motion.div
            key={`main-${book.id}`}
            initial={reduceMotion ? false : { opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-[27%] top-[2%] z-20 w-[46%]"
          >
            <Book3D
              book={book}
              yaw={-12}
              depthExtra={8}
              progress={page / total}
            />
          </motion.div>
        </motion.div>

        <div
          aria-hidden
          className="mx-auto mt-2 h-10 w-[64%] rounded-[50%] blur-2xl"
          style={{ backgroundColor: "var(--shadow-ink)" }}
        />
      </div>
    </section>
  );
}
