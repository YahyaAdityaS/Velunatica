"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { seedLibrary } from "./books";
import type {
  AppTheme,
  Highlight,
  LibraryData,
  PaperTheme,
} from "./types";

const APP_THEME_KEY = "velunatica:app-theme";
const PAPER_THEME_KEY = "velunatica:paper-theme";
const LIBRARY_KEY = "velunatica:library:v1";

type NewHighlight = {
  bookId: string;
  pageNumber: number;
  text: string;
  color: string;
};

type LibraryContextValue = {
  hydrated: boolean;
  appTheme: AppTheme;
  paperTheme: PaperTheme;
  progress: Record<string, number>;
  bookmarks: Record<string, number[]>;
  saved: string[];
  highlights: Highlight[];
  toggleAppTheme: () => void;
  setPaperTheme: (theme: PaperTheme) => void;
  setProgress: (bookId: string, page: number) => void;
  toggleBookmark: (bookId: string, page: number) => void;
  toggleSaved: (bookId: string) => void;
  addHighlight: (input: NewHighlight) => void;
  removeHighlight: (id: string) => void;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

function readLibrary(): LibraryData {
  try {
    const raw = window.localStorage.getItem(LIBRARY_KEY);
    if (!raw) return seedLibrary;
    const parsed = JSON.parse(raw) as Partial<LibraryData>;
    return {
      progress: { ...seedLibrary.progress, ...(parsed.progress ?? {}) },
      bookmarks: { ...seedLibrary.bookmarks, ...(parsed.bookmarks ?? {}) },
      saved: Array.isArray(parsed.saved) ? parsed.saved : seedLibrary.saved,
      highlights: Array.isArray(parsed.highlights)
        ? parsed.highlights
        : seedLibrary.highlights,
    };
  } catch {
    return seedLibrary;
  }
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [appTheme, setAppTheme] = useState<AppTheme>("dark");
  const [paperTheme, setPaperThemeState] = useState<PaperTheme>("original");
  const [data, setData] = useState<LibraryData>(seedLibrary);

  /* eslint-disable react-hooks/set-state-in-effect -- hydration reads localStorage after mount */
  useEffect(() => {
    try {
      const storedApp = window.localStorage.getItem(APP_THEME_KEY);
      const prefersLight = window.matchMedia(
        "(prefers-color-scheme: light)",
      ).matches;
      setAppTheme(
        storedApp === "light" || storedApp === "dark"
          ? storedApp
          : prefersLight
            ? "light"
            : "dark",
      );

      const storedPaper = window.localStorage.getItem(PAPER_THEME_KEY);
      if (
        storedPaper === "original" ||
        storedPaper === "sepia" ||
        storedPaper === "malam"
      ) {
        setPaperThemeState(storedPaper);
      }

      setData(readLibrary());
    } catch {
      // Private mode or blocked storage: keep the seeded demo library.
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset.theme = appTheme;
    try {
      window.localStorage.setItem(APP_THEME_KEY, appTheme);
    } catch {
      // Ignore storage failures.
    }
  }, [appTheme, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(PAPER_THEME_KEY, paperTheme);
    } catch {
      // Ignore storage failures.
    }
  }, [paperTheme, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage failures.
    }
  }, [data, hydrated]);

  const toggleAppTheme = useCallback(() => {
    setAppTheme((current) => (current === "dark" ? "light" : "dark"));
  }, []);

  const setPaperTheme = useCallback((theme: PaperTheme) => {
    setPaperThemeState(theme);
  }, []);

  const setProgress = useCallback((bookId: string, page: number) => {
    setData((current) => ({
      ...current,
      progress: {
        ...current.progress,
        [bookId]: Math.max(current.progress[bookId] ?? 0, page),
      },
    }));
  }, []);

  const toggleBookmark = useCallback((bookId: string, page: number) => {
    setData((current) => {
      const pages = current.bookmarks[bookId] ?? [];
      const nextPages = pages.includes(page)
        ? pages.filter((value) => value !== page)
        : [...pages, page].sort((a, b) => a - b);
      return {
        ...current,
        bookmarks: { ...current.bookmarks, [bookId]: nextPages },
      };
    });
  }, []);

  const toggleSaved = useCallback((bookId: string) => {
    setData((current) => ({
      ...current,
      saved: current.saved.includes(bookId)
        ? current.saved.filter((value) => value !== bookId)
        : [...current.saved, bookId],
    }));
  }, []);

  const addHighlight = useCallback((input: NewHighlight) => {
    setData((current) => ({
      ...current,
      highlights: [
        {
          id: `hl_${Date.now().toString(36)}`,
          createdAt: new Date().toISOString(),
          ...input,
        },
        ...current.highlights,
      ],
    }));
  }, []);

  const removeHighlight = useCallback((id: string) => {
    setData((current) => ({
      ...current,
      highlights: current.highlights.filter((item) => item.id !== id),
    }));
  }, []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      hydrated,
      appTheme,
      paperTheme,
      progress: data.progress,
      bookmarks: data.bookmarks,
      saved: data.saved,
      highlights: data.highlights,
      toggleAppTheme,
      setPaperTheme,
      setProgress,
      toggleBookmark,
      toggleSaved,
      addHighlight,
      removeHighlight,
    }),
    [
      hydrated,
      appTheme,
      paperTheme,
      data,
      toggleAppTheme,
      setPaperTheme,
      setProgress,
      toggleBookmark,
      toggleSaved,
      addHighlight,
      removeHighlight,
    ],
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error("useLibrary must be used inside LibraryProvider");
  }
  return context;
}
