"use client";

import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  ChangeEvent,
  CSSProperties,
  FormEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowsInSimple,
  ArrowsOutSimple,
  ArrowRight,
  BookmarkSimple,
  CaretLeft,
  CaretRight,
  Check,
  Eye,
  EyeSlash,
  Highlighter,
  ListBullets,
  MagnifyingGlassPlus,
  Minus,
  NotePencil,
  Plus,
  Trash,
  X,
} from "@phosphor-icons/react";
import { highlightColors, pageLabel } from "@/lib/books";
import { useLibrary } from "@/lib/store";
import { clamp, cn } from "@/lib/utils";
import { preloadPdfPages } from "@/lib/pdf";
import type { Book } from "@/lib/types";
import { BookCover } from "@/components/book-cover";
import { PaperPage } from "./paper-page";
import styles from "./reader.module.css";

type Flip = { dir: "next" | "prev"; from: number; to: number };
type DrawerId = "toc" | "penanda" | "catatan";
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
const MAG_MIN = 1.5;
const MAG_MAX = 2.5;
const MAG_STEP = 0.25;
const MARKS_KEY = "velunatica:reader:marks";
const MARKS_EVENT = "velunatica:reader:marks-change";

function zoomLabel(zoom: number) {
  return `${zoom.toFixed(2).replace(/\.?0+$/, "")}×`;
}

function clearTitleClip(el: HTMLElement | null) {
  if (!el) return;
  el.style.removeProperty("--title-clip-t");
  el.style.removeProperty("--title-clip-r");
  el.style.removeProperty("--title-clip-b");
  el.style.removeProperty("--title-clip-l");
}

function subscribeMarks(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(MARKS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(MARKS_EVENT, callback);
  };
}

function marksSnapshot() {
  try {
    return window.localStorage.getItem(MARKS_KEY) !== "hidden";
  } catch {
    return true;
  }
}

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
  const pathname = usePathname();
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
    readingTimerEnabled,
    readingReminderMinutes,
    readingResetNonce,
    addReadingMs,
  } = useLibrary();

  const total = book.pages.length;
  const pageOffset = book.page_offset;
  const storedPage = progress[book.id]?.currentPage ?? 0;
  const resumePage = clamp(
    initialPage ?? Math.max(storedPage, 1),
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
  const [drawerTab, setDrawerTab] = useState<DrawerId>("toc");
  const [selMenu, setSelMenu] = useState<SelectionMenu | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinNote, setPinNote] = useState("");
  const [pinColor, setPinColor] = useState<string>(highlightColors[0].value);
  const [jumpValue, setJumpValue] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [magnify, setMagnify] = useState(false);
  const [magnifyZoom, setMagnifyZoom] = useState(2);
  // Marks visibility is a per-device reading preference, so it deliberately
  // stays out of the synced library and is read through an external store.
  const showMarks = useSyncExternalStore(
    subscribeMarks,
    marksSnapshot,
    () => true,
  );

  const flipLock = useRef(false);
  const appliedLayout = useRef(false);
  const didHydrate = useRef(false);
  const mountedAt = useRef(0);
  const hideTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const bookWrapRef = useRef<HTMLDivElement>(null);
  const bookTitleRef = useRef<HTMLDivElement>(null);
  const magnifyFrame = useRef<DOMRect | null>(null);
  const magnifyPoint = useRef({ x: 50, y: 50 });
  const magnifyRaf = useRef<number | null>(null);

  const pinned =
    Boolean(drawer) || Boolean(selMenu) || pinOpen || endOpen || closing;
  const pinnedRef = useRef(pinned);
  const chromeShown = chromeVisible || pinned;

  const currentPage = spread + 1;
  const endPage = mobile ? spread + 1 : Math.min(spread + 2, total);
  const bookBookmarks = [...(bookmarks[book.id] ?? [])].sort((a, b) => a - b);
  const bookHighlights = [...(highlights[book.id] ?? [])].sort(
    (a, b) => a.page - b.page,
  );
  const textHighlights = bookHighlights.filter(
    (highlight) => highlight.type === "text",
  );
  const pagePins = bookHighlights.filter(
    (highlight) => highlight.type === "page_pin",
  );
  const isBookmarked = bookBookmarks.includes(currentPage);
  const hasToc = book.toc.length > 0;

  const printedEnd =
    endPage - pageOffset >= 1 ? endPage - pageOffset : null;
  const printedTotal = Math.max(total - pageOffset, 1);
  const pageCounter =
    pageOffset === 0
      ? `Hlm. ${endPage}/${total}`
      : printedEnd
        ? `Hlm. ${printedEnd}/${printedTotal} — Page ${endPage}`
        : `Page ${endPage}/${total}`;

  /* ---------------------------- body lock ---------------------------- */

  useEffect(() => {
    mountedAt.current = performance.now();
    const previous = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = previous;
      document.body.style.overscrollBehavior = previousOverscroll;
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

  const showToast = useCallback((message: string, duration = 2200) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), duration);
  }, []);

  /* --------------------------- reading timer ------------------------- */

  const isReaderRoute = pathname === `/baca/${book.id}`;
  const [pageAttention, setPageAttention] = useState(true);
  // Active reading milliseconds since the last reminder/reset. Only ticks
  // while the reader counts, so paused time never eats into the interval.
  const reminderElapsedRef = useRef(0);

  useEffect(() => {
    const sync = () => {
      setPageAttention(
        document.visibilityState === "visible" && document.hasFocus(),
      );
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    window.addEventListener("blur", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("pagehide", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("blur", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("pagehide", sync);
    };
  }, []);

  // Changing the reminder interval (or toggling/resetting the timer) starts
  // the interval count from zero, so leftover time from an older interval can
  // never fire an unexpected toast right away.
  useEffect(() => {
    reminderElapsedRef.current = 0;
  }, [readingReminderMinutes, readingTimerEnabled, readingResetNonce]);

  useEffect(() => {
    if (!readingTimerEnabled || !pageAttention || !isReaderRoute) return;

    const intervalMs = readingReminderMinutes * 60_000;
    let last = performance.now();
    let pendingMs = 0;

    // Cap each slice so a sleeping laptop that never fired blur/visibility
    // can't credit minutes of sleep as reading time on the next tick.
    const accrue = () => {
      const now = performance.now();
      const delta = Math.min(Math.max(now - last, 0), 2000);
      last = now;
      pendingMs += delta;
      reminderElapsedRef.current += delta;
    };

    const flush = () => {
      if (pendingMs <= 0) return;
      addReadingMs(pendingMs);
      pendingMs = 0;
    };

    const onTick = () => {
      accrue();
      if (intervalMs > 0 && reminderElapsedRef.current >= intervalMs) {
        reminderElapsedRef.current = 0;
        showToast(
          `Sudah ${readingReminderMinutes} menit membaca — istirahatkan mata sejenak.`,
          4500,
        );
      }
      if (pendingMs >= 15_000) flush();
    };

    const onPageHide = () => {
      accrue();
      flush();
    };

    const timer = window.setInterval(onTick, 1000);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onPageHide);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onPageHide);
      // Flush the tail when pausing (tab hidden, blur) or leaving the book.
      accrue();
      flush();
    };
  }, [
    readingTimerEnabled,
    pageAttention,
    isReaderRoute,
    readingReminderMinutes,
    addReadingMs,
    showToast,
  ]);

  const resetMagnify = useCallback(() => {
    setMagnify(false);
    setMagnifyZoom(2);
    magnifyFrame.current = null;
    clearTitleClip(bookTitleRef.current);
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
  const progressRef = useRef(progress[book.id]?.currentPage ?? 0);

  useEffect(() => {
    closingRef.current = closing;
    mobileRef.current = mobile;
    initialPageRef.current = initialPage;
    progressRef.current = progress[book.id]?.currentPage ?? 0;
  });

  // When Next hides this route (Activity), React runs effect cleanups. If the
  // book was being closed, the cached instance would otherwise stay in the
  // closing state: reopening it would instantly close again and bounce back
  // to the overview. Reset the closing session on hide instead.
  useLayoutEffect(() => {
    const titleEl = bookTitleRef.current;
    return () => {
      const wasClosing = closingRef.current;
      setClosing(false);
      setEndOpen(false);
      setFlip(null);
      setSelMenu(null);
      setDrawer(null);
      setPinOpen(false);
      setPinNote("");
      setJumpValue("");
      setToast(null);
      setMagnify(false);
      setMagnifyZoom(2);
      magnifyFrame.current = null;
      clearTitleClip(titleEl);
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
    const stored = progress[book.id]?.currentPage ?? 0;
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
    if (!hydrated || closing) return;
    setProgress(book.id, clamp(endPage, 1, total), total);
  }, [book.id, closing, endPage, hydrated, setProgress, total]);

  /* ------------------------ scanned pdf preload --------------------- */

  useEffect(() => {
    if (!book.is_scanned) return;
    const fileId = book.drive_file_id.trim();
    if (!fileId) return;
    preloadPdfPages(fileId, [
      spread,
      spread + 1,
      spread + 2,
      spread + 3,
      spread + 4,
    ]);
  }, [book.is_scanned, book.drive_file_id, spread]);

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

  /* ---------------------------- magnify ------------------------------ */

  const applyMagnifyOrigin = useCallback(() => {
    const el = bookRef.current;
    if (!el) return;
    el.style.setProperty("--mag-x", `${magnifyPoint.current.x}%`);
    el.style.setProperty("--mag-y", `${magnifyPoint.current.y}%`);
  }, []);

  // Clip the paper-ink title layer to the part of the title block covered
  // by the scaled book, so text over paper uses paper ink while the part
  // still over the desk keeps the normal chrome color.
  const applyMagnifyTitleClip = useCallback(() => {
    const titleEl = bookTitleRef.current;
    const bookEl = bookRef.current;
    if (!titleEl || !bookEl) return;
    const t = titleEl.getBoundingClientRect();
    const b = bookEl.getBoundingClientRect();
    if (t.width === 0 || t.height === 0) return;
    const pct = (value: number, size: number) =>
      `${clamp((value / size) * 100, 0, 100)}%`;
    titleEl.style.setProperty("--title-clip-t", pct(b.top - t.top, t.height));
    titleEl.style.setProperty(
      "--title-clip-r",
      pct(t.right - b.right, t.width),
    );
    titleEl.style.setProperty(
      "--title-clip-b",
      pct(t.bottom - b.bottom, t.height),
    );
    titleEl.style.setProperty("--title-clip-l", pct(b.left - t.left, t.width));
  }, []);

  // Release stage pointer capture on up/cancel, guarded so system
  // interruptions (notifications, gesture takeover) can't strand it.
  const releaseStageCapture = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const el = event.currentTarget;
      if (!el.hasPointerCapture(event.pointerId)) return;
      try {
        el.releasePointerCapture(event.pointerId);
      } catch {
        // Pointer already released by the browser.
      }
    },
    [],
  );

  const trackMagnifyFocus = useCallback(
    (clientX: number, clientY: number) => {
      const frame =
        magnifyFrame.current ?? bookWrapRef.current?.getBoundingClientRect();
      if (!frame) return;
      magnifyFrame.current = frame;
      magnifyPoint.current = {
        x: clamp(((clientX - frame.left) / frame.width) * 100, 0, 100),
        y: clamp(((clientY - frame.top) / frame.height) * 100, 0, 100),
      };
      if (magnifyRaf.current !== null) return;
      magnifyRaf.current = requestAnimationFrame(() => {
        magnifyRaf.current = null;
        applyMagnifyOrigin();
      });
    },
    [applyMagnifyOrigin],
  );

  const toggleMagnify = useCallback(() => {
    wakeChrome();
    const next = !magnify;
    if (next) {
      magnifyPoint.current = { x: 50, y: 50 };
      magnifyFrame.current =
        bookWrapRef.current?.getBoundingClientRect() ?? null;
      // The book is still at scale 1 here, so recentring the origin is
      // invisible and the zoom-in transition starts from the middle.
      applyMagnifyOrigin();
      setSelMenu(null);
      window.getSelection()?.removeAllRanges();
      showToast("Mode perbesar — geser untuk menjelajah");
    } else {
      magnifyFrame.current = null;
      clearTitleClip(bookTitleRef.current);
    }
    setMagnify(next);
  }, [applyMagnifyOrigin, magnify, showToast, wakeChrome]);

  const stepMagnifyZoom = useCallback((delta: number) => {
    setMagnifyZoom((zoom) =>
      clamp(Number((zoom + delta).toFixed(2)), MAG_MIN, MAG_MAX),
    );
  }, []);

  // The focal frame is measured from the untransformed wrapper, so it must be
  // refreshed whenever the stage changes size (rotation, resize, fullscreen).
  // While magnified, a rAF loop also keeps the title clip in sync with the
  // scaled book — including during the zoom transition and chrome slide —
  // and re-measures the frame each frame so address-bar show/hide (dvh
  // changes on touch devices) never leaves the focal mapping stale.
  useEffect(() => {
    if (!magnify) return;
    const measure = () => {
      magnifyFrame.current =
        bookWrapRef.current?.getBoundingClientRect() ?? null;
    };
    measure();
    window.addEventListener("resize", measure);
    // iOS Safari pinch gestures are not covered by touch-action; block
    // them at the source while magnified so the page itself never zooms.
    const preventGesture = (event: Event) => event.preventDefault();
    window.addEventListener("gesturestart", preventGesture, {
      passive: false,
    });
    window.addEventListener("gesturechange", preventGesture, {
      passive: false,
    });
    window.addEventListener("gestureend", preventGesture, { passive: false });
    let raf = 0;
    const loop = () => {
      measure();
      applyMagnifyTitleClip();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("gesturestart", preventGesture);
      window.removeEventListener("gesturechange", preventGesture);
      window.removeEventListener("gestureend", preventGesture);
      cancelAnimationFrame(raf);
      if (magnifyRaf.current !== null) {
        cancelAnimationFrame(magnifyRaf.current);
        magnifyRaf.current = null;
      }
    };
  }, [magnify, mobile, applyMagnifyTitleClip]);

  /* ---------------------------- closing ------------------------------ */

  const closeBook = useCallback(() => {
    if (closing) return;
    flipLock.current = false;
    setFlip(null);
    setSelMenu(null);
    setDrawer(null);
    setPinOpen(false);
    setEndOpen(false);
    resetMagnify();
    setClosing(true);
  }, [closing, resetMagnify]);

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
    if (pinOpen) return;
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
  }, [
    wakeChrome,
    closing,
    drawer,
    pinOpen,
    endOpen,
    mobile,
    spread,
    total,
    beginFlip,
  ]);

  const handlePrev = useCallback(() => {
    wakeChrome();
    if (flipLock.current || closing) return;
    // See handleNext: swallow the tail of a double click that opened the book.
    if (performance.now() - mountedAt.current < 700) return;
    if (drawer) {
      setDrawer(null);
      return;
    }
    if (pinOpen) return;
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
    pinOpen,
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
    // Scanned pages have no text layer: leave gestures alone.
    if (book.is_scanned) return;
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
  }, [book.is_scanned, closing, drawer]);

  const applyHighlight = useCallback(
    (color: string) => {
      if (!selMenu) return;
      addHighlight({
        bookId: book.id,
        page: selMenu.pageIndex + 1,
        type: "text",
        text: selMenu.text,
        color,
      });
      setSelMenu(null);
      window.getSelection()?.removeAllRanges();
      showToast("Catatan disimpan");
    },
    [addHighlight, book.id, selMenu, showToast],
  );

  /* ---------------------------- page pin ----------------------------- */

  const openPin = useCallback(() => {
    setSelMenu(null);
    setDrawer(null);
    setPinNote("");
    setPinOpen(true);
    resetMagnify();
    wakeChrome();
  }, [resetMagnify, wakeChrome]);

  const savePin = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const note = pinNote.trim();
      addHighlight({
        bookId: book.id,
        page: currentPage,
        type: "page_pin",
        note: note || undefined,
        color: pinColor,
      });
      setPinOpen(false);
      setPinNote("");
      showToast(note ? "Catatan halaman disimpan" : "Halaman ditandai");
    },
    [addHighlight, book.id, currentPage, pinColor, pinNote, showToast],
  );

  /* ---------------------------- drawer ------------------------------- */

  const openDrawer = useCallback(
    (tab: DrawerId) => {
      setDrawerTab(tab);
      setDrawer(tab);
      setSelMenu(null);
      setPinOpen(false);
      resetMagnify();
      wakeChrome();
    },
    [resetMagnify, wakeChrome],
  );

  const jumpToPage = useCallback(
    (pageNumber: number) => {
      const target = clamp(pageNumber, 1, total);
      flipLock.current = false;
      setFlip(null);
      setEndOpen(false);
      setSelMenu(null);
      setDrawer(null);
      setPinOpen(false);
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

  const submitJump = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = Number.parseInt(jumpValue, 10);
    if (!Number.isFinite(parsed)) {
      showToast("Masukkan nomor halaman PDF");
      return;
    }
    jumpToPage(parsed);
    setJumpValue("");
  };

  const onScrub = (event: ChangeEvent<HTMLInputElement>) => {
    jumpToPage(Number(event.target.value));
  };

  const toggleBookmarkCurrent = () => {
    toggleBookmark(book.id, currentPage);
    showToast(isBookmarked ? "Penanda dihapus" : "Penanda ditambahkan");
  };

  const toggleMarks = () => {
    const next = !showMarks;
    try {
      window.localStorage.setItem(MARKS_KEY, next ? "shown" : "hidden");
    } catch {
      // Ignore storage errors; the preference still applies this session.
    }
    window.dispatchEvent(new Event(MARKS_EVENT));
    showToast(
      next
        ? "Catatan ditampilkan di halaman"
        : "Catatan disembunyikan dari halaman",
    );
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
        if (pinOpen) setPinOpen(false);
        else if (selMenu) setSelMenu(null);
        else if (drawer) setDrawer(null);
        else if (endOpen) setEndOpen(false);
        else if (magnify) resetMagnify();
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
    pinOpen,
    endOpen,
    magnify,
    resetMagnify,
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

  const textHighlightsFor = (index: number) =>
    showMarks
      ? textHighlights.filter((highlight) => highlight.page === index + 1)
      : [];

  const pinsFor = (index: number) =>
    showMarks ? pagePins.filter((pin) => pin.page === index + 1) : [];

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
          highlights={textHighlightsFor(index)}
          pins={pinsFor(index)}
          bookmarked={isMarked(index)}
        />
      </div>
    );
  };

  const drawerLabel =
    drawer === "toc"
      ? "Daftar isi"
      : drawer === "penanda"
        ? "Daftar penanda"
        : "Daftar catatan";

  return (
    <div
      className={styles.reader}
      data-paper={paperTheme}
      data-magnify={magnify}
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

          <div
            ref={bookTitleRef}
            className={cn(
              styles.bookTitle,
              "hidden min-w-0 text-center sm:block",
            )}
          >
            <p className="truncate font-display text-[15px] font-semibold tracking-[-0.02em]">
              {book.title}
            </p>
            <p className="truncate text-[11px] text-muted">
              {book.author}
            </p>
            <div className={styles.bookTitleInk} aria-hidden="true">
              <p
                className={cn(
                  styles.bookTitleInkMain,
                  "truncate font-display text-[15px] font-semibold tracking-[-0.02em]",
                )}
              >
                {book.title}
              </p>
              <p
                className={cn(styles.bookTitleInkSub, "truncate text-[11px]")}
              >
                {book.author}
              </p>
            </div>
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
                onClick={() => openDrawer("toc")}
                className="icon-btn size-9"
                aria-label="Daftar isi"
                title="Daftar isi"
              >
                <ListBullets size={17} />
              </button>
              <button
                type="button"
                onClick={toggleMagnify}
                aria-pressed={magnify}
                className={cn(
                  "icon-btn size-9",
                  magnify && "bg-accent-soft text-accent",
                )}
                aria-label={
                  magnify ? "Matikan mode perbesar" : "Perbesar buku"
                }
                title={magnify ? "Matikan perbesar" : "Perbesar buku"}
              >
                <MagnifyingGlassPlus size={17} />
              </button>
              {book.is_scanned ? (
                <button
                  type="button"
                  onClick={openPin}
                  className="icon-btn size-9"
                  aria-label="Tandai bagian / catatan halaman"
                  title="Tandai bagian / catatan halaman"
                >
                  <NotePencil size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openDrawer("catatan")}
                  className="icon-btn size-9"
                  aria-label="Daftar catatan"
                  title="Daftar catatan"
                >
                  <Highlighter size={17} />
                </button>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="icon-btn hidden size-9 sm:inline-flex"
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

      {/* magnify zoom controls — aligned to the toolbar container above */}
      <div className="pointer-events-none fixed inset-x-0 top-[62px] z-40 px-3 sm:top-[70px] sm:px-5">
        <div className="mx-auto flex max-w-[1400px] justify-end">
          <AnimatePresence>
            {magnify ? (
              <motion.div
                key="magnify-controls"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                role="group"
                aria-label="Kontrol perbesar"
                className="glass pointer-events-auto flex items-center gap-1 rounded-full p-1"
              >
                <button
                  type="button"
                  onClick={() => stepMagnifyZoom(-MAG_STEP)}
                  disabled={magnifyZoom <= MAG_MIN}
                  className="icon-btn size-8 disabled:opacity-35"
                  aria-label="Perkecil"
                  title="Perkecil"
                >
                  <Minus size={14} weight="bold" />
                </button>
                <span className="min-w-[42px] text-center text-[12px] font-semibold tabular-nums text-fg">
                  {zoomLabel(magnifyZoom)}
                </span>
                <button
                  type="button"
                  onClick={() => stepMagnifyZoom(MAG_STEP)}
                  disabled={magnifyZoom >= MAG_MAX}
                  className="icon-btn size-8 disabled:opacity-35"
                  aria-label="Perbesar"
                  title="Perbesar"
                >
                  <Plus size={14} weight="bold" />
                </button>
                <span className="mx-0.5 h-5 w-px bg-line" aria-hidden />
                <button
                  type="button"
                  onClick={toggleMagnify}
                  className="icon-btn size-8"
                  aria-label="Keluar mode perbesar"
                  title="Keluar mode perbesar"
                >
                  <X size={14} weight="bold" />
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      {/* book */}
      <div
        className={styles.stage}
        onPointerDown={(event) => {
          setSelMenu(null);
          if (magnify) {
            // Fresh frame for this gesture (address bar may have moved
            // the stage since the last measurement).
            magnifyFrame.current =
              bookWrapRef.current?.getBoundingClientRect() ?? null;
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // Capture is best-effort; tracking still works without it.
            }
            trackMagnifyFocus(event.clientX, event.clientY);
          }
        }}
        onPointerMove={(event) => {
          if (magnify) trackMagnifyFocus(event.clientX, event.clientY);
        }}
        onPointerUp={(event) => {
          releaseStageCapture(event);
          handleSelection();
        }}
        onPointerCancel={releaseStageCapture}
        onContextMenu={(event) => {
          if (magnify) event.preventDefault();
        }}
      >
        <motion.div
          ref={bookWrapRef}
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
          <div
            ref={bookRef}
            className={styles.book}
            data-magnify={magnify}
            style={
              magnify
                ? ({
                    "--mag-scale": magnifyZoom,
                  } as CSSProperties)
                : undefined
            }
          >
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
                      highlights={textHighlightsFor(leafFrontIndex)}
                      pins={pinsFor(leafFrontIndex)}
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
                      highlights={textHighlightsFor(leafBackIndex)}
                      pins={pinsFor(leafBackIndex)}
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
        className={cn(
          styles.zone,
          styles.zoneLeft,
          magnify && "pointer-events-none",
        )}
        onClick={handlePrev}
        aria-label="Halaman sebelumnya"
      />
      <button
        type="button"
        className={cn(
          styles.zone,
          styles.zoneRight,
          magnify && "pointer-events-none",
        )}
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
            {pageCounter}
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
          aria-label="Pilih warna catatan"
        >
          {highlightColors.map((color) => (
            <button
              key={color.value}
              type="button"
              className={styles.swatch}
              style={{ background: color.value }}
              onClick={() => applyHighlight(color.value)}
              title={color.name}
              aria-label={`Catatan ${color.name}`}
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
            className="pointer-events-none fixed inset-x-0 bottom-24 z-[47] mx-auto w-fit max-w-[86vw] rounded-2xl border border-line-strong bg-surface px-4 py-2.5 text-center text-[12.5px] font-medium leading-snug text-fg shadow-[0_16px_36px_-22px_var(--shadow-ink)]"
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
            aria-label={drawerLabel}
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
              {(
                [
                  { id: "toc", label: "Daftar Isi" },
                  { id: "penanda", label: "Penanda" },
                  {
                    id: "catatan",
                    label: "Catatan",
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDrawerTab(item.id)}
                  aria-pressed={drawerTab === item.id}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                    drawerTab === item.id
                      ? "bg-fg text-bg"
                      : "text-muted hover:text-fg",
                  )}
                >
                  {item.label}
                  <span className="text-[10px] tabular-nums opacity-70">
                    {item.id === "toc"
                      ? book.toc.length
                      : item.id === "penanda"
                        ? bookBookmarks.length
                        : bookHighlights.length}
                  </span>
                </button>
              ))}
            </div>

            {drawerTab === "catatan" ? (
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5">
                <p className="text-[11.5px] text-muted">
                  Catatan di halaman buku
                </p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showMarks}
                  onClick={toggleMarks}
                  aria-label={
                    showMarks
                      ? "Sembunyikan catatan dari halaman"
                      : "Tampilkan catatan di halaman"
                  }
                  title={
                    showMarks
                      ? "Sembunyikan dari halaman"
                      : "Tampilkan di halaman"
                  }
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[10.5px] font-medium transition-colors",
                    showMarks
                      ? "border-line-strong bg-surface-2 text-fg"
                      : "border-line text-muted hover:text-fg",
                  )}
                >
                  {showMarks ? <Eye size={13} /> : <EyeSlash size={13} />}
                  {showMarks ? "Tampil" : "Sembunyi"}
                </button>
              </div>
            ) : null}

            <div className="flex-1 overflow-y-auto px-3 py-3">
              {drawerTab === "toc" ? (
                <div className="px-1">
                  {hasToc ? (
                    <ul>
                      {book.toc.map((entry) => (
                        <li key={`${entry.pdf_page}-${entry.title}`}>
                          <button
                            type="button"
                            onClick={() => jumpToPage(entry.pdf_page)}
                            className="flex w-full items-start gap-3 rounded-[14px] px-3 py-3 text-left transition-colors hover:bg-surface-2"
                          >
                            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                              <ListBullets size={14} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13px] font-semibold leading-snug text-fg">
                                {entry.title}
                              </span>
                              <span className="mt-0.5 block text-[11px] text-muted">
                                {pageLabel(entry.pdf_page, pageOffset)}
                              </span>
                            </span>
                            <ArrowRight
                              size={13}
                              className="mt-1 shrink-0 text-muted"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="mt-4 rounded-[18px] border border-dashed border-line-strong px-5 py-8 text-center">
                      <p className="font-display text-[19px] leading-snug">
                        Daftar isi belum tersedia untuk buku ini
                      </p>
                      <p className="mx-auto mt-2 max-w-[34ch] text-[13px] leading-relaxed text-muted">
                        Kamu tetap bisa melompat langsung ke halaman, atau
                        membuka penanda yang sudah tersimpan.
                      </p>
                    </div>
                  )}

                  <form
                    onSubmit={submitJump}
                    className="mt-4 rounded-[16px] border border-line bg-surface-2/40 p-3"
                  >
                    <label
                      htmlFor="reader-jump"
                      className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted"
                    >
                      Lompat ke halaman...
                    </label>
                    <div className="mt-2 flex gap-2">
                      <input
                        id="reader-jump"
                        type="number"
                        min={1}
                        max={total}
                        value={jumpValue}
                        onChange={(event) => setJumpValue(event.target.value)}
                        placeholder={`1–${total}`}
                        className="h-10 w-full rounded-full border border-line bg-surface px-3 text-[13px] tabular-nums text-fg outline-none transition-colors focus:border-line-strong"
                      />
                      <button
                        type="submit"
                        className="btn btn-primary h-10 shrink-0 px-4 text-[12px]"
                      >
                        Buka
                      </button>
                    </div>
                    <p className="mt-2 text-[10.5px] text-muted">
                      Nomor halaman (1–{total})
                      {pageOffset > 0
                        ? ` · halaman buku = nomor − ${pageOffset}`
                        : ""}
                    </p>
                  </form>

                  {!hasToc ? (
                    <button
                      type="button"
                      onClick={() => setDrawerTab("penanda")}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-line px-4 py-2.5 text-[12.5px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface-2"
                    >
                      <BookmarkSimple size={15} />
                      Buka Penanda
                    </button>
                  ) : null}
                </div>
              ) : drawerTab === "penanda" ? (
                bookBookmarks.length === 0 ? (
                  <div className="mx-2 mt-6 rounded-[18px] border border-dashed border-line-strong px-5 py-10 text-center">
                    <p className="font-display text-lg">Belum ada penanda</p>
                    <p className="mx-auto mt-2 max-w-[32ch] text-[13px] leading-relaxed text-muted">
                      Tekan ikon penanda di bilah bawah untuk menyimpan halaman
                      ini.
                    </p>
                  </div>
                ) : (
                  <ul>
                    {bookBookmarks.map((pageNumber) => {
                      const pageData = book.pages[pageNumber - 1];
                      const preview =
                        pageData?.paragraphs[0] ??
                        (book.is_scanned ? "Halaman hasil pindai." : "");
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
                                {pageLabel(pageNumber, pageOffset)}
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
                  <p className="font-display text-lg">Belum ada catatan</p>
                  <p className="mx-auto mt-2 max-w-[34ch] text-[13px] leading-relaxed text-muted">
                    {book.is_scanned
                      ? "Tekan ikon catatan di bilah atas untuk menandai halaman dan menyimpan catatan singkat."
                      : "Pilih teks di halaman, lalu pilih warna dari bilah yang muncul."}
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
                        onClick={() => jumpToPage(highlight.page)}
                        className="min-w-0 flex-1 text-left"
                      >
                        {highlight.type === "page_pin" ? (
                          <>
                            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-accent">
                              <NotePencil size={12} />
                              Catatan halaman
                            </span>
                            <span className="mt-1.5 block text-[13.5px] leading-[1.55] text-fg">
                              {highlight.note || "Tanpa catatan."}
                            </span>
                          </>
                        ) : (
                          <span className="block font-serif text-[15px] leading-[1.5] text-fg">
                            &ldquo;{highlight.text}&rdquo;
                          </span>
                        )}
                        <span className="mt-2 block text-[11px] text-muted">
                          {pageLabel(highlight.page, pageOffset)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          removeHighlight(book.id, highlight.id);
                          showToast("Catatan dihapus");
                        }}
                        className="icon-btn mt-0.5 size-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                        aria-label={`Hapus catatan di halaman ${highlight.page}`}
                      >
                        <Trash size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-line px-5 py-3 text-[11px] text-muted">
              {drawerTab === "toc"
                ? hasToc
                  ? `${book.toc.length} bab tersedia`
                  : "Daftar isi belum tersedia"
                : drawerTab === "penanda"
                  ? `${bookBookmarks.length} penanda tersimpan`
                  : `${bookHighlights.length} catatan`}
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      {/* page pin composer */}
      <AnimatePresence>
        {pinOpen ? (
          <motion.div
            className="fixed inset-0 z-[48] flex items-center justify-center px-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <button
              type="button"
              className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[3px]"
              onClick={() => setPinOpen(false)}
              aria-label="Tutup catatan halaman"
            />
            <motion.form
              onSubmit={savePin}
              role="dialog"
              aria-modal="true"
              aria-label="Tandai bagian / catatan halaman"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.99 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="relative w-full max-w-[440px] rounded-[24px] border border-line-strong bg-surface p-6 shadow-[0_40px_100px_-46px_var(--shadow-ink)]"
            >
              <p className="meta">Halaman pindai</p>
              <h2 className="display mt-2 text-[1.55rem] leading-tight">
                Tandai bagian / catatan halaman
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                {pageLabel(currentPage, pageOffset)} · pilih warna penanda dan
                tulis catatan singkat.
              </p>
              <textarea
                value={pinNote}
                onChange={(event) => setPinNote(event.target.value)}
                rows={4}
                maxLength={400}
                placeholder="Catatan singkat untuk halaman ini..."
                className="mt-4 w-full resize-none rounded-[14px] border border-line bg-surface-2/50 p-3 text-[13.5px] leading-relaxed text-fg outline-none transition-colors placeholder:text-muted focus:border-line-strong"
              />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {highlightColors.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setPinColor(color.value)}
                    aria-pressed={pinColor === color.value}
                    aria-label={`Warna penanda ${color.name}`}
                    title={color.name}
                    className={cn(
                      "size-7 rounded-full border shadow-[inset_0_0_0_1px_rgba(0,0,0,0.14)] transition-transform",
                      pinColor === color.value
                        ? "scale-110 border-black/30 ring-2 ring-accent/50"
                        : "border-black/15 hover:scale-110",
                    )}
                    style={{ background: color.value }}
                  />
                ))}
                <span className="ml-auto text-[10.5px] tabular-nums text-muted">
                  {pinNote.length}/400
                </span>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPinOpen(false)}
                  className="btn btn-ghost"
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  Simpan catatan
                </button>
              </div>
            </motion.form>
          </motion.div>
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
                {book.is_scanned
                  ? "Semua penanda dan catatan halaman tetap tersimpan. Kamu bisa kembali kapan saja."
                  : "Semua penanda dan catatan tetap tersimpan. Kamu bisa kembali kapan saja."}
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
