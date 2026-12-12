"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  ArrowsInSimple,
  ArrowsOutSimple,
  ArrowRight,
  BookmarkSimple,
  CaretLeft,
  CaretRight,
  Check,
  Highlighter,
  Trash,
  X,
} from "@phosphor-icons/react";
import { highlightColors } from "@/lib/books";
import { useLibrary } from "@/lib/store";
import { clamp, cn } from "@/lib/utils";
import type { Book } from "@/lib/types";
import { BookCover } from "@/components/book-cover";
import { PaperPage } from "./paper-page";
import styles from "./reader.module.css";

type Flip = { dir: "next" | "prev"; from: number; to: number };
type DrawerId = "penanda" | "stabilo";
type SelectionMenu = {
  x: number;
  y: number;
  below: boolean;
  text: string;
  pageIndex: number;
};

const paperOptions = [
  { id: "original", label: "Kertas asli", color: "#f7f1e5" },
  { id: "sepia", label: "Sepia", color: "#ead8b6" },
  { id: "malam", label: "Malam", color: "#171310" },
] as const;

const CHROME_DELAY = 3200;

function pageElementOf(node: Node): HTMLElement | null {
  const element =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as HTMLElement)
      : node.parentElement;
  return element?.closest<HTMLElement>("[data-page-index]") ?? null;
}

export function ReaderView({
  book,
  initialPage,
}: {
  book: Book;
  initialPage: number | null;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const {
    hydrated,
    progress,
    bookmarks,
    highlights,
    paperTheme,
    setPaperTheme,
    setProgress,
    toggleBookmark,
    addHighlight,
    removeHighlight,
  } = useLibrary();

  const total = book.pages.length;
  const resumePage = clamp(
    initialPage ?? Math.max(progress[book.id] ?? 0, 1),
    1,
    total,
  );
  const startPageRef = useRef(resumePage);

  const [spread, setSpread] = useState(() =>
    clamp(
      Math.floor((resumePage - 1) / 2) * 2,
      0,
      Math.max(total - 2, 0),
    ),
  );
  const [mobile, setMobile] = useState(false);
  const [flip, setFlip] = useState<Flip | null>(null);
  const [closing, setClosing] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [drawer, setDrawer] = useState<DrawerId | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerId>("penanda");
  const [selMenu, setSelMenu] = useState<SelectionMenu | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(true);

  const flipLock = useRef(false);
  const appliedLayout = useRef(false);
  const didHydrate = useRef(false);
  const mountedAt = useRef(0);
  const hideTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  const pinned = Boolean(drawer) || Boolean(selMenu) || endOpen || closing;
  const pinnedRef = useRef(pinned);
  const chromeShown = chromeVisible || pinned;

  const currentPage = spread + 1;
  const endPage = mobile ? spread + 1 : Math.min(spread + 2, total);
  const bookBookmarks = [...(bookmarks[book.id] ?? [])].sort((a, b) => a - b);
  const bookHighlights = highlights
    .filter((highlight) => highlight.bookId === book.id)
    .sort((a, b) => a.pageNumber - b.pageNumber);
  const isBookmarked = bookBookmarks.includes(currentPage);

  /* ---------------------------- body lock ---------------------------- */

  useEffect(() => {
    mountedAt.current = performance.now();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  /* ---------------------------- timers ------------------------------- */

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (!pinnedRef.current) setChromeVisible(false);
    }, CHROME_DELAY);
  }, []);

  const wakeChrome = useCallback(() => {
    setChromeVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    pinnedRef.current = pinned;
    if (pinned) {
      if (hideTimer.current) {
        window.clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
      return;
    }
    scheduleHide();
  }, [pinned, scheduleHide]);

  useEffect(
    () => () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  /* ------------------------ cached route reset ----------------------- */

  // Activity keeps this route mounted (hidden) after leaving it. Mirror the
  // values the hide cleanup needs so a restored reader can start clean.
  const closingRef = useRef(closing);
  const mobileRef = useRef(mobile);
  const initialPageRef = useRef(initialPage);
  const progressRef = useRef(progress[book.id] ?? 0);

  useEffect(() => {
    closingRef.current = closing;
    mobileRef.current = mobile;
    initialPageRef.current = initialPage;
    progressRef.current = progress[book.id] ?? 0;
  });

  // When Next hides this route (Activity), React runs effect cleanups. If the
  // book was being closed, the cached instance would otherwise stay in the
  // closing state: reopening it would instantly close again and bounce back
  // to the overview. Reset the closing session on hide instead.
  useLayoutEffect(() => {
    return () => {
      const wasClosing = closingRef.current;
      setClosing(false);
      setEndOpen(false);
      setFlip(null);
      setSelMenu(null);
      setDrawer(null);
      setToast(null);
      if (!wasClosing) return;
      const target = clamp(
        initialPageRef.current ?? Math.max(progressRef.current, 1),
        1,
        total,
      );
      setSpread(
        mobileRef.current
          ? clamp(target - 1, 0, total - 1)
          : clamp(
              Math.floor((target - 1) / 2) * 2,
              0,
              Math.max(total - 2, 0),
            ),
      );
    };
  }, [total]);

  /* ---------------------------- layout ------------------------------- */

  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const apply = (isMobile: boolean) => {
      setMobile(isMobile);
      if (!appliedLayout.current) {
        appliedLayout.current = true;
        const start = startPageRef.current;
        setSpread(
          isMobile
            ? clamp(start - 1, 0, total - 1)
            : clamp(
                Math.floor((start - 1) / 2) * 2,
                0,
                Math.max(total - 2, 0),
              ),
        );
        return;
      }
      setSpread((current) => {
        if (isMobile) return clamp(current, 0, total - 1);
        const max = Math.max(total - 2, 0);
        const next = clamp(current, 0, max);
        return next - (next % 2);
      });
    };
    apply(query.matches);
    const onChange = (event: MediaQueryListEvent) => apply(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [total]);

  // If the reader was opened without an explicit page, re-sync once the
  // stored library is hydrated so we resume where the reader really left off.
  useEffect(() => {
    if (!hydrated || didHydrate.current) return;
    didHydrate.current = true;
    if (initialPage !== null) return;
    const stored = progress[book.id] ?? 0;
    if (stored <= 0) return;
    const page = clamp(stored, 1, total);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync with the hydrated library
    setSpread(
      mobile
        ? clamp(page - 1, 0, total - 1)
        : clamp(
            Math.floor((page - 1) / 2) * 2,
            0,
            Math.max(total - 2, 0),
          ),
    );
  }, [hydrated, initialPage, progress, book.id, total, mobile]);

  useEffect(() => {
    if (closing) return;
    setProgress(book.id, clamp(endPage, 1, total));
  }, [book.id, closing, endPage, setProgress, total]);

  /* ---------------------------- fullscreen --------------------------- */

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen can be blocked by browser policy; ignore.
    }
  }, []);

  /* ---------------------------- closing ------------------------------ */

  const closeBook = useCallback(() => {
    if (closing) return;
    flipLock.current = false;
    setFlip(null);
    setSelMenu(null);
    setDrawer(null);
    setEndOpen(false);
    setClosing(true);
  }, [closing]);

  useEffect(() => {
    if (!closing) return;
    const delay = reduceMotion ? 130 : 470;
    const timer = window.setTimeout(() => {
      router.push(`/buku/${book.id}`);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [closing, reduceMotion, router, book.id]);

  /* ---------------------------- turning ------------------------------ */

  const beginFlip = useCallback(
    (dir: "next" | "prev", to: number) => {
      if (flipLock.current || closing) return;
      if (reduceMotion) {
        setSpread(clamp(to, 0, total - 1));
        return;
      }
      flipLock.current = true;
      setSelMenu(null);
      setFlip({ dir, from: spread, to });
    },
    [closing, reduceMotion, spread, total],
  );

  const handleNext = useCallback(() => {
    wakeChrome();
    if (flipLock.current || closing) return;
    // The click that opened the reader can be followed by a second click of
    // the same double click. Ignore page controls briefly so that leftover
    // click never lands on the invisible edge zones.
    if (performance.now() - mountedAt.current < 700) return;
    if (drawer) {
      setDrawer(null);
      return;
    }
    if (endOpen) return;
    if (mobile) {
      if (spread >= total - 1) {
        setEndOpen(true);
        return;
      }
      beginFlip("next", spread + 1);
      return;
    }
    if (spread >= Math.max(total - 2, 0)) {
      setEndOpen(true);
      return;
    }
    beginFlip("next", spread + 2);
  }, [wakeChrome, closing, drawer, endOpen, mobile, spread, total, beginFlip]);

  const handlePrev = useCallback(() => {
    wakeChrome();
    if (flipLock.current || closing) return;
    // See handleNext: swallow the tail of a double click that opened the book.
    if (performance.now() - mountedAt.current < 700) return;
    if (drawer) {
      setDrawer(null);
      return;
    }
    if (endOpen) {
      setEndOpen(false);
      return;
    }
    if (spread <= 0) {
      closeBook();
      return;
    }
    beginFlip("prev", mobile ? spread - 1 : spread - 2);
  }, [
    wakeChrome,
    closing,
    drawer,
    endOpen,
    spread,
    closeBook,
    mobile,
    beginFlip,
  ]);

  const completeFlip = useCallback(() => {
    if (!flip) return;
    flipLock.current = false;
    setSpread(flip.to);
    setFlip(null);
  }, [flip]);

  useEffect(() => {
    if (!endOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setEndOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [endOpen]);

  /* ---------------------------- highlight ---------------------------- */

  const handleSelection = useCallback(() => {
    if (flipLock.current || closing || drawer) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      return;
    }
    const range = selection.getRangeAt(0);
    const startPage = pageElementOf(range.startContainer);
    const endPageElement = pageElementOf(range.endContainer);
    if (!startPage || !endPageElement || startPage !== endPageElement) return;
    const text = selection.toString().replace(/\s+/g, " ").trim();
    if (text.length < 3) return;
    const index = Number(startPage.dataset.pageIndex);
    if (Number.isNaN(index)) return;
    const rect = range.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const below = rect.top < 116;
    setSelMenu({
      x: clamp(rect.left + rect.width / 2, 112, window.innerWidth - 112),
      y: below ? rect.bottom + 14 : rect.top - 12,
      below,
      text: text.slice(0, 900),
      pageIndex: index,
    });
  }, [closing, drawer]);

  const applyHighlight = useCallback(
    (color: string) => {
      if (!selMenu) return;
      addHighlight({
        bookId: book.id,
        pageNumber: selMenu.pageIndex + 1,
        text: selMenu.text,
        color,
      });
      setSelMenu(null);
      window.getSelection()?.removeAllRanges();
      showToast("Stabilo disimpan");
    },
    [addHighlight, book.id, selMenu, showToast],
  );

  /* ---------------------------- drawer ------------------------------- */

  const openDrawer = useCallback((tab: DrawerId) => {
    setDrawerTab(tab);
    setDrawer(tab);
    setSelMenu(null);
    wakeChrome();
  }, [wakeChrome]);

  const jumpToPage = useCallback(
    (pageNumber: number) => {
      const target = clamp(pageNumber, 1, total);
      flipLock.current = false;
      setFlip(null);
      setEndOpen(false);
      setSelMenu(null);
      setDrawer(null);
      setSpread(
        mobile
          ? clamp(target - 1, 0, total - 1)
          : clamp(
              Math.floor((target - 1) / 2) * 2,
              0,
              Math.max(total - 2, 0),
            ),
      );
    },
    [mobile, total],
  );

  const onScrub = (event: ChangeEvent<HTMLInputElement>) => {
    jumpToPage(Number(event.target.value));
  };

  const toggleBookmarkCurrent = () => {
    toggleBookmark(book.id, currentPage);
    showToast(isBookmarked ? "Penanda dihapus" : "Penanda ditambahkan");
  };

  /* ---------------------------- keyboard ----------------------------- */

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowRight" || event.key === " ") {
        event.preventDefault();
        handleNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrev();
      } else if (event.key === "Escape") {
        if (selMenu) setSelMenu(null);
        else if (drawer) setDrawer(null);
        else if (endOpen) setEndOpen(false);
        else closeBook();
      }
      wakeChrome();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    handleNext,
    handlePrev,
    selMenu,
    drawer,
    endOpen,
    closeBook,
    wakeChrome,
  ]);

  /* ---------------------------- derived render ----------------------- */

  let leftIndex = spread;
  let rightIndex = mobile ? -1 : spread + 1;
  let leafFrontIndex = 0;
  let leafBackIndex = 0;
  let leafFrontSide: "left" | "right" | "single" = "single";
  let leafBackSide: "left" | "right" | "single" = "single";

  if (flip) {
    if (mobile) {
      leftIndex = flip.to;
      rightIndex = -1;
      leafFrontIndex = flip.from;
      leafBackIndex = flip.to;
    } else if (flip.dir === "next") {
      leftIndex = flip.from;
      rightIndex = flip.to + 1;
      leafFrontIndex = flip.from + 1;
      leafBackIndex = flip.to;
      leafFrontSide = "right";
      leafBackSide = "left";
    } else {
      leftIndex = flip.to;
      rightIndex = flip.from + 1;
      leafFrontIndex = flip.from;
      leafBackIndex = flip.to + 1;
      leafFrontSide = "left";
      leafBackSide = "right";
    }
  }

  const thicknessRatio =
    total > 2 ? clamp(spread / Math.max(total - 2, 1), 0, 1) : 0;
  const leftThickness = Math.round(thicknessRatio * 18);
  const rightThickness = 18 - leftThickness;

  const highlightsFor = (index: number) =>
    highlights.filter(
      (highlight) =>
        highlight.bookId === book.id && highlight.pageNumber === index + 1,
    );

  const isMarked = (index: number) =>
    (bookmarks[book.id] ?? []).includes(index + 1);

  const renderPage = (index: number, side: "left" | "right" | "single") => {
    if (index < 0 || index >= total) {
      return <div className={cn(styles.page, styles.pageRight)} />;
    }
    return (
      <div
        className={cn(
          styles.page,
          side === "left" ? styles.pageLeft : styles.pageRight,
        )}
      >
        <PaperPage
          book={book}
          pageIndex={index}
          side={side}
          paperTheme={paperTheme}
          highlights={highlightsFor(index)}
          bookmarked={isMarked(index)}
        />
      </div>
    );
  };

  return (
    <div
      className={styles.reader}
      data-paper={paperTheme}
      onPointerMove={wakeChrome}
      onPointerDown={wakeChrome}
    >
      <div className={styles.desk} aria-hidden />

      {/* top chrome */}
      <div
        className={cn(
          "fixed inset-x-0 top-0 z-40 px-3 pt-3 transition-[opacity,transform] duration-300 sm:px-5 sm:pt-4",
          chromeShown
            ? "opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0",
        )}
      >
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3">
          <button
            type="button"
            onClick={closeBook}
            className="glass flex h-11 items-center gap-2 rounded-full pl-3 pr-4 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
          >
            <CaretLeft size={15} weight="bold" />
            Tutup Buku
          </button>

          <div className="hidden min-w-0 text-center sm:block">
            <p className="truncate font-display text-[15px] font-semibold tracking-[-0.02em]">
              {book.title}
            </p>
            <p className="truncate text-[11px] text-muted">{book.author}</p>
          </div>

          <div className="flex items-center gap-1">
            <div className="glass flex h-11 items-center gap-1.5 rounded-full px-2.5">
              {paperOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPaperTheme(option.id)}
                  aria-pressed={paperTheme === option.id}
                  aria-label={`Tema kertas ${option.label}`}
                  title={option.label}
                  className={cn(
                    "size-[18px] rounded-full border shadow-[inset_0_0_0_1px_rgba(0,0,0,0.14)] transition-transform",
                    paperTheme === option.id
                      ? "scale-110 border-fg/50 ring-2 ring-accent/45"
                      : "border-black/20 hover:scale-110",
                  )}
                  style={{ background: option.color }}
                />
              ))}

              <span className="mx-0.5 h-5 w-px bg-line" aria-hidden />

              <button
                type="button"
                onClick={() => openDrawer("penanda")}
                className="icon-btn size-9"
                aria-label="Daftar penanda"
                title="Daftar penanda"
              >
                <BookmarkSimple size={17} />
              </button>
              <button
                type="button"
                onClick={() => openDrawer("stabilo")}
                className="icon-btn size-9"
                aria-label="Daftar stabilo"
                title="Daftar stabilo"
              >
                <Highlighter size={17} />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="icon-btn size-9"
                aria-label={
                  fullscreen ? "Keluar dari layar penuh" : "Layar penuh"
                }
                title={
                  fullscreen ? "Keluar dari layar penuh" : "Layar penuh"
                }
              >
                {fullscreen ? (
                  <ArrowsInSimple size={17} />
                ) : (
                  <ArrowsOutSimple size={17} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* book */}
      <div
        className={styles.stage}
        onPointerDown={() => setSelMenu(null)}
        onPointerUp={handleSelection}
      >
        <motion.div
          className={styles.bookWrap}
          data-mobile={mobile}
          animate={
            closing
              ? { scale: 0.88, opacity: 0, y: 22, rotateX: 7 }
              : { scale: 1, opacity: 1, y: 0, rotateX: 0 }
          }
          transition={{
            duration: reduceMotion ? 0.12 : 0.5,
            ease: [0.4, 0, 0.2, 1],
          }}
        >
          <div className={styles.book}>
            <div className={styles.spread}>
              {mobile ? (
                renderPage(leftIndex, "single")
              ) : (
                <>
                  {renderPage(leftIndex, "left")}
                  {renderPage(rightIndex, "right")}
                </>
              )}
              {!mobile ? <div className={styles.gutter} aria-hidden /> : null}
            </div>

            {flip ? (
              <motion.div
                className={cn(
                  styles.leaf,
                  flip.dir === "next" ? styles.leafNext : styles.leafPrev,
                )}
                initial={{ rotateY: 0 }}
                animate={{ rotateY: flip.dir === "next" ? -180 : 180 }}
                transition={{
                  duration: 0.82,
                  ease: [0.35, 0.08, 0.3, 1],
                }}
                onAnimationComplete={completeFlip}
              >
                <div className={styles.leafInner}>
                  <div
                    className={cn(styles.leafFace, styles.leafFront)}
                    data-paper={paperTheme}
                  >
                    <PaperPage
                      book={book}
                      pageIndex={leafFrontIndex}
                      side={leafFrontSide}
                      paperTheme={paperTheme}
                      highlights={highlightsFor(leafFrontIndex)}
                      bookmarked={isMarked(leafFrontIndex)}
                    />
                  </div>
                  <div
                    className={cn(styles.leafFace, styles.leafBack)}
                    data-paper={paperTheme}
                  >
                    <PaperPage
                      book={book}
                      pageIndex={leafBackIndex}
                      side={leafBackSide}
                      paperTheme={paperTheme}
                      highlights={highlightsFor(leafBackIndex)}
                      bookmarked={isMarked(leafBackIndex)}
                    />
                  </div>
                </div>
              </motion.div>
            ) : null}

            {!mobile ? (
              <>
                <div
                  className={cn(styles.stack, styles.stackLeft)}
                  style={{ width: `${leftThickness}px` }}
                  aria-hidden
                />
                <div
                  className={cn(styles.stack, styles.stackRight)}
                  style={{ width: `${rightThickness}px` }}
                  aria-hidden
                />
              </>
            ) : null}
          </div>

          <div className={styles.topEdge} aria-hidden />
          <div className={styles.bottomEdge} aria-hidden />
          <div className={styles.bookShadow} aria-hidden />

          {closing ? (
            <motion.div
              className={styles.closingCover}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: reduceMotion ? 0.1 : 0.4,
                ease: [0.4, 0, 0.2, 1],
              }}
            >
              <BookCover book={book} />
            </motion.div>
          ) : null}
        </motion.div>
      </div>

      <button
        type="button"
        className={cn(styles.zone, styles.zoneLeft)}
        onClick={handlePrev}
        aria-label="Halaman sebelumnya"
      />
      <button
        type="button"
        className={cn(styles.zone, styles.zoneRight)}
        onClick={handleNext}
        aria-label="Halaman berikutnya"
      />

      {/* bottom chrome */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 px-3 pb-3 transition-[opacity,transform] duration-300 sm:px-5 sm:pb-4",
          chromeShown
            ? "opacity-100"
            : "pointer-events-none translate-y-2 opacity-0",
        )}
      >
        <div className="glass mx-auto flex max-w-[760px] items-center gap-1 rounded-full p-2 sm:gap-2 sm:px-3">
          <button
            type="button"
            onClick={handlePrev}
            className="icon-btn size-10 shrink-0"
            aria-label="Halaman sebelumnya"
          >
            <CaretLeft size={18} weight="bold" />
          </button>

          <input
            type="range"
            min={1}
            max={total}
            step={1}
            value={currentPage}
            onChange={onScrub}
            className={cn(styles.slider, "min-w-0 flex-1")}
            aria-label="Pindah halaman"
          />

          <span className="shrink-0 px-1 text-[10.5px] font-medium tabular-nums text-muted sm:text-[11px]">
            Hlm. {endPage}/{total}
          </span>

          <button
            type="button"
            onClick={handleNext}
            className="icon-btn size-10 shrink-0"
            aria-label="Halaman berikutnya"
          >
            <CaretRight size={18} weight="bold" />
          </button>

          <span className="mx-0.5 h-6 w-px bg-line" aria-hidden />

          <button
            type="button"
            onClick={toggleBookmarkCurrent}
            aria-pressed={isBookmarked}
            className={cn(
              "icon-btn size-10 shrink-0",
              isBookmarked && "bg-accent-soft text-accent",
            )}
            aria-label={
              isBookmarked ? "Hapus penanda halaman" : "Tandai halaman ini"
            }
            title={isBookmarked ? "Hapus penanda" : "Tandai halaman"}
          >
            <BookmarkSimple
              size={18}
              weight={isBookmarked ? "fill" : "regular"}
            />
          </button>
        </div>
      </div>

      {/* selection toolbar */}
      {selMenu ? (
        <div
          className={styles.highlightMenu}
          style={{
            left: selMenu.x,
            top: selMenu.y,
            transform: selMenu.below
              ? "translate(-50%, 0)"
              : "translate(-50%, -100%)",
          }}
          role="toolbar"
          aria-label="Pilih warna stabilo"
        >
          {highlightColors.map((color) => (
            <button
              key={color.value}
              type="button"
              className={styles.swatch}
              style={{ background: color.value }}
              onClick={() => applyHighlight(color.value)}
              title={color.name}
              aria-label={`Stabilo ${color.name}`}
            />
          ))}
          <span className={styles.menuDivider} aria-hidden />
          <button
            type="button"
            className={styles.menuClose}
            aria-label="Batal menandai"
            onClick={() => {
              setSelMenu(null);
              window.getSelection()?.removeAllRanges();
            }}
          >
            <X size={13} weight="bold" />
          </button>
        </div>
      ) : null}

      {/* toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-none fixed bottom-24 left-1/2 z-[47] -translate-x-1/2 rounded-full border border-line-strong bg-surface px-4 py-2 text-[12.5px] font-medium text-fg shadow-[0_16px_36px_-22px_var(--shadow-ink)]"
            role="status"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* drawer */}
      <AnimatePresence>
        {drawer ? (
          <motion.div
            key="scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[44] bg-black/45 backdrop-blur-[2px]"
            onClick={() => setDrawer(null)}
            aria-hidden
          />
        ) : null}
        {drawer ? (
          <motion.aside
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-label={drawer === "penanda" ? "Daftar penanda" : "Daftar stabilo"}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{
              type: "spring",
              stiffness: 320,
              damping: 34,
            }}
            className="glass fixed inset-y-0 right-0 z-[45] flex w-[min(420px,100vw)] flex-col border-l border-line-strong"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 pb-4 pt-5">
              <div className="min-w-0">
                <p className="meta">Buku ini</p>
                <p className="mt-1 truncate font-display text-[19px] font-semibold tracking-[-0.025em]">
                  {book.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="icon-btn size-9 shrink-0"
                aria-label="Tutup panel"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex gap-1 border-b border-line px-4 py-2.5">
              <button
                type="button"
                onClick={() => setDrawerTab("penanda")}
                aria-pressed={drawerTab === "penanda"}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  drawerTab === "penanda"
                    ? "bg-fg text-bg"
                    : "text-muted hover:text-fg",
                )}
              >
                Penanda
                <span className="text-[10px] tabular-nums opacity-70">
                  {bookBookmarks.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("stabilo")}
                aria-pressed={drawerTab === "stabilo"}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  drawerTab === "stabilo"
                    ? "bg-fg text-bg"
                    : "text-muted hover:text-fg",
                )}
              >
                Stabilo
                <span className="text-[10px] tabular-nums opacity-70">
                  {bookHighlights.length}
                </span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3">
              {drawerTab === "penanda" ? (
                bookBookmarks.length === 0 ? (
                  <div className="mx-2 mt-6 rounded-[18px] border border-dashed border-line-strong px-5 py-10 text-center">
                    <p className="font-display text-lg">Belum ada penanda</p>
                    <p className="mx-auto mt-2 max-w-[32ch] text-[13px] leading-relaxed text-muted">
                      Tekan ikon penanda di bilah bawah untuk menyimpan
                      halaman ini.
                    </p>
                  </div>
                ) : (
                  <ul>
                    {bookBookmarks.map((pageNumber) => {
                      const pageData = book.pages[pageNumber - 1];
                      const preview = pageData?.paragraphs[0] ?? "";
                      return (
                        <li
                          key={pageNumber}
                          className="flex items-start gap-1"
                        >
                          <button
                            type="button"
                            onClick={() => jumpToPage(pageNumber)}
                            className="flex min-w-0 flex-1 items-start gap-3 rounded-[14px] px-3 py-3 text-left transition-colors hover:bg-surface-2"
                          >
                            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                              <BookmarkSimple size={14} weight="fill" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="text-[12px] font-semibold tabular-nums text-fg">
                                Halaman {pageNumber}
                              </span>
                              <span className="mt-1 line-clamp-2 block text-[12.5px] leading-relaxed text-muted">
                                {preview}
                              </span>
                            </span>
                            <ArrowRight
                              size={13}
                              className="mt-1 shrink-0 text-muted"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleBookmark(book.id, pageNumber);
                              showToast("Penanda dihapus");
                            }}
                            className="icon-btn mt-2 size-7 shrink-0"
                            aria-label={`Hapus penanda halaman ${pageNumber}`}
                          >
                            <X size={12} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )
              ) : bookHighlights.length === 0 ? (
                <div className="mx-2 mt-6 rounded-[18px] border border-dashed border-line-strong px-5 py-10 text-center">
                  <p className="font-display text-lg">Belum ada stabilo</p>
                  <p className="mx-auto mt-2 max-w-[34ch] text-[13px] leading-relaxed text-muted">
                    Pilih teks di halaman, lalu pilih warna dari bilah yang
                    muncul.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {bookHighlights.map((highlight) => (
                    <li
                      key={highlight.id}
                      className="group flex items-start gap-3 rounded-[14px] px-3 py-3 transition-colors hover:bg-surface-2"
                    >
                      <span
                        aria-hidden
                        className="mt-1 w-[3px] shrink-0 self-stretch rounded-full"
                        style={{ backgroundColor: highlight.color }}
                      />
                      <button
                        type="button"
                        onClick={() => jumpToPage(highlight.pageNumber)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="block font-serif text-[15px] leading-[1.5] text-fg">
                          &ldquo;{highlight.text}&rdquo;
                        </span>
                        <span className="mt-2 block text-[11px] text-muted">
                          Halaman {highlight.pageNumber}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          removeHighlight(highlight.id);
                          showToast("Stabilo dihapus");
                        }}
                        className="icon-btn mt-0.5 size-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                        aria-label={`Hapus stabilo di halaman ${highlight.pageNumber}`}
                      >
                        <Trash size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-line px-5 py-3 text-[11px] text-muted">
              {drawerTab === "penanda"
                ? `${bookBookmarks.length} penanda tersimpan`
                : `${bookHighlights.length} kutipan distabilo`}
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      {/* end panel */}
      <AnimatePresence>
        {endOpen ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center px-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <button
              type="button"
              className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[3px]"
              onClick={() => setEndOpen(false)}
              aria-label="Tutup panel akhir"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Akhir buku"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.99 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="relative w-full max-w-[470px] rounded-[24px] border border-line-strong bg-surface p-8 text-center shadow-[0_40px_100px_-46px_var(--shadow-ink)]"
            >
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Check size={22} weight="bold" />
              </span>
              <p className="meta mt-6">Halaman terakhir</p>
              <h2 className="display mt-2 text-[clamp(1.9rem,4vw,2.5rem)]">
                Kamu sudah sampai di akhir {book.title}.
              </h2>
              <p className="mx-auto mt-3 max-w-[34ch] text-[13.5px] leading-relaxed text-muted">
                Semua penanda dan stabilo tetap tersimpan. Kamu bisa kembali
                kapan saja.
              </p>
              <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setEndOpen(false);
                    flipLock.current = false;
                    setFlip(null);
                    setSpread(0);
                  }}
                  className="btn btn-primary"
                >
                  Baca ulang
                </button>
                <button
                  type="button"
                  onClick={closeBook}
                  className="btn btn-ghost"
                >
                  Tutup buku
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
