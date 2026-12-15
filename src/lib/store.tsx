"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { legacyDemoBookIds } from "./books";
import type {
  AppTheme,
  BookHighlights,
  BookProgress,
  Highlight,
  HighlightType,
  LibraryState,
  PaperTheme,
  ReadingReminderMinutes,
  SyncMeta,
  SyncSnapshot,
} from "./types";
import { clamp } from "./utils";
import { clearPdfCache, getPdfCacheStats } from "./pdf";

export const STATE_KEY = "velunatica:state:v1";
export const SYNC_KEY = "velunatica:sync-key";

const LEGACY_LIBRARY_KEY = "velunatica:library:v1";
const LEGACY_APP_THEME_KEY = "velunatica:app-theme";
const LEGACY_PAPER_THEME_KEY = "velunatica:paper-theme";

/** Pre-v1 keys that are safe to drop once the v1 state exists. */
export const LEGACY_STORAGE_KEYS = [
  LEGACY_LIBRARY_KEY,
  LEGACY_APP_THEME_KEY,
  LEGACY_PAPER_THEME_KEY,
] as const;

const SYNC_DEBOUNCE_MS = 1500;
const MIN_SYNC_KEY_LENGTH = 16;

export type SyncStatus = "local" | "syncing" | "synced" | "error";

type NewHighlight = {
  bookId: string;
  page: number;
  type: HighlightType;
  text?: string;
  note?: string;
  color: string;
};

type LibraryContextValue = {
  hydrated: boolean;
  appTheme: AppTheme;
  paperTheme: PaperTheme;
  progress: Record<string, BookProgress>;
  bookmarks: Record<string, number[]>;
  saved: string[];
  highlights: BookHighlights;
  toggleAppTheme: () => void;
  setAppTheme: (theme: AppTheme) => void;
  setPaperTheme: (theme: PaperTheme) => void;
  readingTimerEnabled: boolean;
  readingReminderMinutes: ReadingReminderMinutes;
  readingTotalMs: number;
  setReadingTimerEnabled: (enabled: boolean) => void;
  setReadingReminderMinutes: (minutes: ReadingReminderMinutes) => void;
  addReadingMs: (deltaMs: number) => void;
  resetReadingTotal: () => void;
  /** Bumps when local reading time is reset so the reader restarts its reminder interval. */
  readingResetNonce: number;
  setProgress: (
    bookId: string,
    currentPage: number,
    totalPages: number,
  ) => void;
  toggleBookmark: (bookId: string, page: number) => void;
  toggleSaved: (bookId: string) => void;
  addHighlight: (input: NewHighlight) => void;
  removeHighlight: (bookId: string, id: string) => void;
  syncStatus: SyncStatus;
  syncKey: string | null;
  syncError: string | null;
  lastSyncedAt: number | null;
  createSyncKey: () => string | null;
  connectSync: (key: string) => Promise<boolean>;
  disconnectSync: () => void;
  syncNow: () => Promise<void>;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

function isPaperTheme(value: unknown): value is PaperTheme {
  return value === "original" || value === "sepia" || value === "malam";
}

const READING_REMINDER_CHOICES: readonly ReadingReminderMinutes[] = [
  0, 15, 25, 30, 45, 60,
];

function normalizeReadingReminder(value: unknown): ReadingReminderMinutes {
  if (
    typeof value === "number" &&
    (READING_REMINDER_CHOICES as readonly number[]).includes(value)
  ) {
    return value as ReadingReminderMinutes;
  }
  return 0;
}

function normalizeReadingTotal(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : 0;
}

function syncFailureMessage(error: unknown, fallback: string) {
  const raw = error instanceof Error ? error.message.trim() : "";
  if (
    !raw ||
    /failed to fetch|networkerror|load failed|network request failed/i.test(raw)
  ) {
    return "Tidak dapat terhubung ke server sinkron. Periksa koneksi lalu coba lagi.";
  }
  return raw;
}

/** Server timestamps arrive as ISO strings; tolerate numeric values too. */
function parseServerTimestamp(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return null;
}

/* --------------------------- local cache info --------------------------- */

export type LocalStorageEntry = { key: string; bytes: number };

export type LocalStorageInfo = {
  totalBytes: number;
  entries: LocalStorageEntry[];
  pdfDocuments: number;
  pdfPages: number;
};

export type ClearCacheResult = {
  removedLegacyKeys: string[];
  pdfDocumentsCleared: number;
  pdfPagesCleared: number;
  bytesBefore: number;
  bytesAfter: number;
};

function byteLength(value: string) {
  try {
    return new Blob([value]).size;
  } catch {
    return value.length * 2;
  }
}

function readVelunaticaEntries(): LocalStorageEntry[] {
  const entries: LocalStorageEntry[] = [];
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key || !key.startsWith("velunatica:")) continue;
      const value = window.localStorage.getItem(key) ?? "";
      entries.push({ key, bytes: byteLength(key) + byteLength(value) });
    }
  } catch {
    return [];
  }
  entries.sort((a, b) => a.key.localeCompare(b.key));
  return entries;
}

function sumBytes(entries: LocalStorageEntry[]) {
  return entries.reduce((total, entry) => total + entry.bytes, 0);
}

/** Storage footprint of the active device plus the in-memory PDF cache sizes. */
export function readLocalStorageInfo(): LocalStorageInfo {
  const entries = readVelunaticaEntries();
  const pdf = getPdfCacheStats();
  return {
    totalBytes: sumBytes(entries),
    entries,
    pdfDocuments: pdf.documents,
    pdfPages: pdf.pages,
  };
}

/**
 * Safe cleanup: drop pre-v1 duplicate keys (only once the v1 state exists, so
 * a not-yet-migrated device never loses legacy data) and empty the in-memory
 * PDF cache. Reading data, sync key, and preferences are never touched.
 */
export function clearLocalCache(): ClearCacheResult {
  const bytesBefore = sumBytes(readVelunaticaEntries());
  const removedLegacyKeys: string[] = [];

  try {
    const hasV1State = window.localStorage.getItem(STATE_KEY) !== null;
    if (hasV1State) {
      for (const key of LEGACY_STORAGE_KEYS) {
        if (window.localStorage.getItem(key) !== null) {
          window.localStorage.removeItem(key);
          removedLegacyKeys.push(key);
        }
      }
    }
  } catch {
    // Storage unavailable: nothing to remove.
  }

  const pdf = clearPdfCache();
  const bytesAfter = sumBytes(readVelunaticaEntries());

  return {
    removedLegacyKeys,
    pdfDocumentsCleared: pdf.documents,
    pdfPagesCleared: pdf.pages,
    bytesBefore,
    bytesAfter,
  };
}

function systemAppTheme(): AppTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

function emptySyncMeta(): SyncMeta {
  return {
    progress: {},
    bookmarks: {},
    highlightTombstones: {},
    bookmarkTombstones: {},
  };
}

function newSyncKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  const random = () => Math.random().toString(36).slice(2);
  return `vlsync_${Date.now().toString(36)}_${random()}${random()}`;
}

function bookmarkKey(bookId: string, page: number) {
  return `${bookId}:${page}`;
}

function highlightKey(bookId: string, id: string) {
  return `${bookId}:${id}`;
}

function splitKey(key: string): [string, string] | null {
  const separator = key.lastIndexOf(":");
  if (separator < 1) return null;
  return [key.slice(0, separator), key.slice(separator + 1)];
}

/* ------------------------- legacy shape migration ------------------------- */

function normalizeProgress(raw: unknown): Record<string, BookProgress> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, BookProgress> = {};

  for (const [bookId, value] of Object.entries(raw)) {
    // Old state stored a plain number per book.
    if (typeof value === "number") {
      out[bookId] = {
        currentPage: Math.max(0, value),
        totalPages: Math.max(value, 1),
      };
      continue;
    }

    if (value && typeof value === "object") {
      const entry = value as Partial<BookProgress>;
      out[bookId] = {
        currentPage:
          typeof entry.currentPage === "number"
            ? Math.max(0, entry.currentPage)
            : 0,
        totalPages:
          typeof entry.totalPages === "number"
            ? Math.max(0, entry.totalPages)
            : 1,
        ...(typeof entry.updatedAt === "number"
          ? { updatedAt: entry.updatedAt }
          : {}),
      };
    }
  }

  return out;
}

function normalizeBookmarks(raw: unknown): Record<string, number[]> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number[]> = {};

  for (const [bookId, value] of Object.entries(raw)) {
    if (!Array.isArray(value)) continue;
    out[bookId] = [...new Set(value.filter((page) => Number.isFinite(page)))]
      .map((page) => Math.max(1, Math.round(page as number)))
      .sort((a, b) => a - b);
  }

  return out;
}

function normalizeHighlight(
  raw: Partial<Highlight> & { bookId?: string; pageNumber?: number },
): Highlight | null {
  const page = raw.page ?? raw.pageNumber;
  if (typeof page !== "number" || !Number.isFinite(page)) return null;

  const type: HighlightType = raw.type === "page_pin" ? "page_pin" : "text";

  return {
    id:
      typeof raw.id === "string" && raw.id.length > 0
        ? raw.id
        : `hl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    page: Math.max(1, Math.round(page)),
    type,
    ...(typeof raw.text === "string" && raw.text.length > 0
      ? { text: raw.text }
      : {}),
    ...(typeof raw.note === "string" && raw.note.length > 0
      ? { note: raw.note }
      : {}),
    color: typeof raw.color === "string" ? raw.color : "#f3dd76",
    ...(typeof raw.updatedAt === "number"
      ? { updatedAt: raw.updatedAt }
      : {}),
  };
}

function normalizeHighlights(raw: unknown): BookHighlights {
  const out: BookHighlights = {};

  // Old state stored a flat array where every highlight carried `bookId`.
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const legacy = item as Partial<Highlight> & {
        bookId?: string;
        pageNumber?: number;
      };
      if (!legacy.bookId) continue;
      const highlight = normalizeHighlight(legacy);
      if (!highlight) continue;
      (out[legacy.bookId] ??= []).push(highlight);
    }
    return out;
  }

  if (!raw || typeof raw !== "object") return out;

  for (const [bookId, value] of Object.entries(raw)) {
    if (!Array.isArray(value)) continue;
    out[bookId] = value
      .filter((item): item is Partial<Highlight> => Boolean(item))
      .map((item) => normalizeHighlight({ ...item, bookId }))
      .filter((item): item is Highlight => Boolean(item));
  }

  return out;
}

function normalizeTimestamps(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number> = {};

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      out[key] = value;
    }
  }

  return out;
}

function normalizeSyncMeta(raw: unknown): SyncMeta {
  const source =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  return {
    progress: normalizeTimestamps(source.progress),
    bookmarks: normalizeTimestamps(source.bookmarks),
    highlightTombstones: normalizeTimestamps(source.highlightTombstones),
    bookmarkTombstones: normalizeTimestamps(source.bookmarkTombstones),
  };
}

/* ----------------------------- demo data cleanup --------------------------- */

const LEGACY_DEMO_BOOKS = new Set(legacyDemoBookIds);

function isLegacyDemoKey(key: string) {
  return LEGACY_DEMO_BOOKS.has(key.split(":")[0] ?? key);
}

function withoutDemoEntries<T>(record: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => !isLegacyDemoKey(key)),
  );
}

/**
 * The bundled demo library is gone. Old device and sync snapshots still carry
 * progress, bookmarks, saved flags, and highlights for those fictional ids, so
 * strip them every time state is read or merged.
 */
function withoutLegacyDemo(state: LibraryState): LibraryState {
  return {
    ...state,
    progress: withoutDemoEntries(state.progress),
    bookmarks: withoutDemoEntries(state.bookmarks),
    saved: state.saved.filter((bookId) => !LEGACY_DEMO_BOOKS.has(bookId)),
    highlights: withoutDemoEntries(state.highlights),
    sync: state.sync
      ? {
          progress: withoutDemoEntries(state.sync.progress),
          bookmarks: withoutDemoEntries(state.sync.bookmarks),
          highlightTombstones: withoutDemoEntries(
            state.sync.highlightTombstones,
          ),
          bookmarkTombstones: withoutDemoEntries(state.sync.bookmarkTombstones),
        }
      : state.sync,
  };
}

function emptyLibrary(): LibraryState {
  return {
    appTheme: systemAppTheme(),
    paperTheme: "original",
    readingTimerEnabled: false,
    readingReminderMinutes: 0,
    readingTotalMs: 0,
    progress: {},
    bookmarks: {},
    saved: [],
    highlights: {},
    sync: emptySyncMeta(),
  };
}

function readInitialState(): LibraryState {
  try {
    const raw = window.localStorage.getItem(STATE_KEY);

    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LibraryState>;
      const sync = normalizeSyncMeta(parsed.sync);
      const progress = normalizeProgress(parsed.progress);

      for (const [bookId, timestamp] of Object.entries(sync.progress)) {
        const entry = progress[bookId];
        if (entry && !entry.updatedAt) {
          progress[bookId] = { ...entry, updatedAt: timestamp };
        }
      }

      return withoutLegacyDemo({
        appTheme: parsed.appTheme === "light" ? "light" : "dark",
        paperTheme: isPaperTheme(parsed.paperTheme)
          ? parsed.paperTheme
          : "original",
        readingTimerEnabled: parsed.readingTimerEnabled === true,
        readingReminderMinutes: normalizeReadingReminder(
          parsed.readingReminderMinutes,
        ),
        readingTotalMs: normalizeReadingTotal(parsed.readingTotalMs),
        progress,
        bookmarks: normalizeBookmarks(parsed.bookmarks),
        saved: Array.isArray(parsed.saved)
          ? parsed.saved.filter((id): id is string => typeof id === "string")
          : [],
        highlights: normalizeHighlights(parsed.highlights),
        sync,
      });
    }

    // No v1 state yet: migrate the three legacy keys in one pass.
    const legacyRaw = window.localStorage.getItem(LEGACY_LIBRARY_KEY);
    const legacy = legacyRaw
      ? (JSON.parse(legacyRaw) as {
          progress?: unknown;
          bookmarks?: unknown;
          saved?: unknown;
          highlights?: unknown;
        })
      : null;

    const storedApp = window.localStorage.getItem(LEGACY_APP_THEME_KEY);
    const storedPaper = window.localStorage.getItem(LEGACY_PAPER_THEME_KEY);

    return withoutLegacyDemo({
      appTheme:
        storedApp === "light" || storedApp === "dark"
          ? storedApp
          : systemAppTheme(),
      paperTheme: isPaperTheme(storedPaper) ? storedPaper : "original",
      readingTimerEnabled: false,
      readingReminderMinutes: 0,
      readingTotalMs: 0,
      progress: legacy ? normalizeProgress(legacy.progress) : {},
      bookmarks: legacy ? normalizeBookmarks(legacy.bookmarks) : {},
      saved:
        legacy && Array.isArray(legacy.saved)
          ? legacy.saved.filter((id): id is string => typeof id === "string")
          : [],
      highlights: legacy ? normalizeHighlights(legacy.highlights) : {},
      sync: emptySyncMeta(),
    });
  } catch {
    return emptyLibrary();
  }
}

/* ------------------------------- sync merge ------------------------------- */

function toSnapshot(state: LibraryState): SyncSnapshot {
  return {
    progress: state.progress,
    bookmarks: state.bookmarks,
    bookmarkUpdatedAt: state.sync?.bookmarks ?? {},
    bookmarkTombstones: state.sync?.bookmarkTombstones ?? {},
    highlights: state.highlights,
    highlightTombstones: state.sync?.highlightTombstones ?? {},
  };
}

function mergeLibraryState(
  local: LibraryState,
  remote: SyncSnapshot | null | undefined,
): LibraryState {
  if (!remote || typeof remote !== "object") return local;

  const localSync = local.sync ?? emptySyncMeta();

  /* ------------------------------- progress ------------------------------- */
  const progress: Record<string, BookProgress> = { ...local.progress };
  const progressMeta: Record<string, number> = { ...localSync.progress };

  for (const [bookId, entry] of Object.entries(
    normalizeProgress(remote.progress),
  )) {
    const localEntry = progress[bookId];
    const remoteTs = entry.updatedAt ?? remote.progress[bookId]?.updatedAt ?? 0;
    const localTs =
      localEntry?.updatedAt ?? progressMeta[bookId] ?? 0;

    if (!localEntry || remoteTs > localTs) {
      progress[bookId] = entry;
      if (remoteTs > 0) progressMeta[bookId] = remoteTs;
    }
  }

  for (const [bookId, entry] of Object.entries(progress)) {
    if (entry.updatedAt && !progressMeta[bookId]) {
      progressMeta[bookId] = entry.updatedAt;
    }
  }

  /* ------------------------------- bookmarks ------------------------------ */
  type Candidate = { ts: number; present: boolean };
  const bookmarkMap = new Map<string, Candidate>();

  const considerBookmark = (key: string, ts: number, present: boolean) => {
    const existing = bookmarkMap.get(key);
    if (
      !existing ||
      ts > existing.ts ||
      (ts === existing.ts && present && !existing.present)
    ) {
      bookmarkMap.set(key, { ts, present });
    }
  };

  for (const [bookId, pages] of Object.entries(
    normalizeBookmarks(local.bookmarks),
  )) {
    for (const page of pages) {
      const key = bookmarkKey(bookId, page);
      considerBookmark(key, localSync.bookmarks[key] ?? 0, true);
    }
  }
  for (const [key, ts] of Object.entries(localSync.bookmarkTombstones)) {
    considerBookmark(key, ts, false);
  }

  const remoteBookmarks = normalizeBookmarks(remote.bookmarks);
  const remoteBookmarkUpdatedAt = normalizeTimestamps(
    remote.bookmarkUpdatedAt,
  );
  const remoteBookmarkTombstones = normalizeTimestamps(
    remote.bookmarkTombstones,
  );

  for (const [bookId, pages] of Object.entries(remoteBookmarks)) {
    for (const page of pages) {
      const key = bookmarkKey(bookId, page);
      considerBookmark(key, remoteBookmarkUpdatedAt[key] ?? 0, true);
    }
  }
  for (const [key, ts] of Object.entries(remoteBookmarkTombstones)) {
    considerBookmark(key, ts, false);
  }

  const bookmarks: Record<string, number[]> = {};
  const bookmarkMeta: Record<string, number> = {};
  const bookmarkTombstones: Record<string, number> = {};

  for (const [key, candidate] of bookmarkMap) {
    const parts = splitKey(key);
    if (!parts) continue;
    const [bookId, rawPage] = parts;
    const page = Number(rawPage);
    if (!Number.isFinite(page)) continue;

    if (candidate.present) {
      (bookmarks[bookId] ??= []).push(page);
      if (candidate.ts > 0) bookmarkMeta[key] = candidate.ts;
    } else if (candidate.ts > 0) {
      bookmarkTombstones[key] = candidate.ts;
    }
  }

  for (const pages of Object.values(bookmarks)) {
    pages.sort((a, b) => a - b);
  }

  /* ------------------------------- highlights ------------------------------ */
  type HighlightCandidate = { ts: number; record: Highlight | null };
  const highlightMap = new Map<string, HighlightCandidate>();

  const considerHighlight = (
    key: string,
    ts: number,
    record: Highlight | null,
  ) => {
    const existing = highlightMap.get(key);
    if (
      !existing ||
      ts > existing.ts ||
      (ts === existing.ts && record && !existing.record)
    ) {
      highlightMap.set(key, { ts, record });
    }
  };

  for (const [bookId, items] of Object.entries(
    normalizeHighlights(local.highlights),
  )) {
    for (const item of items) {
      considerHighlight(
        highlightKey(bookId, item.id),
        item.updatedAt ?? 0,
        item,
      );
    }
  }
  for (const [key, ts] of Object.entries(localSync.highlightTombstones)) {
    considerHighlight(key, ts, null);
  }

  const remoteHighlights = normalizeHighlights(remote.highlights);
  const remoteHighlightTombstones = normalizeTimestamps(
    remote.highlightTombstones,
  );

  for (const [bookId, items] of Object.entries(remoteHighlights)) {
    for (const item of items) {
      considerHighlight(
        highlightKey(bookId, item.id),
        item.updatedAt ?? 0,
        item,
      );
    }
  }
  for (const [key, ts] of Object.entries(remoteHighlightTombstones)) {
    considerHighlight(key, ts, null);
  }

  const highlights: BookHighlights = {};
  const highlightTombstones: Record<string, number> = {};

  for (const [key, candidate] of highlightMap) {
    const parts = splitKey(key);
    if (!parts) continue;
    const [bookId] = parts;

    if (candidate.record) {
      (highlights[bookId] ??= []).push(candidate.record);
    } else if (candidate.ts > 0) {
      highlightTombstones[key] = candidate.ts;
    }
  }

  for (const items of Object.values(highlights)) {
    items.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  }

  return withoutLegacyDemo({
    ...local,
    progress,
    bookmarks,
    highlights,
    sync: {
      progress: progressMeta,
      bookmarks: bookmarkMeta,
      highlightTombstones,
      bookmarkTombstones,
    },
  });
}

/* -------------------------------- provider -------------------------------- */

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<LibraryState>(() => ({
    appTheme: "dark",
    paperTheme: "original",
    readingTimerEnabled: false,
    readingReminderMinutes: 0,
    readingTotalMs: 0,
    progress: {},
    bookmarks: {},
    saved: [],
    highlights: {},
    sync: emptySyncMeta(),
  }));

  const [syncKey, setSyncKeyState] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [readingResetNonce, setReadingResetNonce] = useState(0);

  const stateRef = useRef(state);
  const versionRef = useRef(0);
  const pushingRef = useRef(false);
  const pendingPushRef = useRef(false);
  const bootstrappedRef = useRef(false);
  const [pushNonce, setPushNonce] = useState(0);

  /* eslint-disable react-hooks/set-state-in-effect -- hydration reads localStorage after mount */
  useEffect(() => {
    setState(readInitialState());
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset.theme = state.appTheme;
    try {
      window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Private mode or blocked storage: keep the in-memory state.
    }
  }, [state, hydrated]);

  const pullFromServer = useCallback(async (key: string) => {
    setSyncStatus("syncing");
    try {
      const response = await fetch("/api/sync", {
        method: "GET",
        headers: { "x-sync-key": key },
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        version?: number;
        state?: SyncSnapshot | null;
        updatedAt?: string | null;
      } | null;

      if (!response.ok || !data?.ok) {
        throw new Error(data?.error ?? "Gagal mengambil data sinkron");
      }

      versionRef.current = Number(data.version ?? 0);
      if (data.state) {
        // Merge against the latest local state and mirror it into stateRef
        // right away so an immediate push (syncNow) sends the merged result,
        // never a stale snapshot. Local-only fields (reading time, themes)
        // are preserved by mergeLibraryState and stay untouched by remote data.
        const merged = mergeLibraryState(stateRef.current, data.state);
        stateRef.current = merged;
        setState(merged);
      }
      setLastSyncedAt(parseServerTimestamp(data.updatedAt) ?? Date.now());
      setSyncError(null);
      setSyncStatus("synced");
      return true;
    } catch (error) {
      setSyncStatus("error");
      setSyncError(syncFailureMessage(error, "Gagal sinkron"));
      return false;
    }
  }, []);

  const pushSnapshot = useCallback(async (key: string) => {
    if (pushingRef.current) {
      pendingPushRef.current = true;
      return false;
    }
    pushingRef.current = true;
    setSyncStatus("syncing");

    try {
      let snapshot = toSnapshot(stateRef.current);

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const response = await fetch("/api/sync", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-sync-key": key,
          },
          body: JSON.stringify({
            state: snapshot,
            expectedVersion: versionRef.current,
          }),
        });
        const data = (await response.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
          version?: number;
          state?: SyncSnapshot | null;
          updatedAt?: string | null;
        } | null;

        if (data?.ok) {
          versionRef.current = Number(data.version ?? versionRef.current);
          setLastSyncedAt(parseServerTimestamp(data.updatedAt) ?? Date.now());
          setSyncError(null);
          setSyncStatus("synced");
          return true;
        }

        if (data?.error === "conflict") {
          versionRef.current = Number(data.version ?? versionRef.current);
          const merged = mergeLibraryState(
            stateRef.current,
            data.state ?? null,
          );
          stateRef.current = merged;
          setState(merged);
          snapshot = toSnapshot(merged);
          continue;
        }

        throw new Error(data?.error ?? "Gagal menyimpan data sinkron");
      }

      setSyncStatus("error");
      setSyncError("Terlalu banyak konflik. Coba lagi sebentar.");
      return false;
    } catch (error) {
      setSyncStatus("error");
      setSyncError(syncFailureMessage(error, "Gagal sinkron"));
      return false;
    } finally {
      pushingRef.current = false;
      if (pendingPushRef.current) {
        pendingPushRef.current = false;
        window.setTimeout(() => setPushNonce((value) => value + 1), 250);
      }
    }
  }, []);

  const syncSnapshot = useMemo<SyncSnapshot>(
    () => ({
      progress: state.progress,
      bookmarks: state.bookmarks,
      highlights: state.highlights,
      bookmarkUpdatedAt: state.sync?.bookmarks ?? {},
      bookmarkTombstones: state.sync?.bookmarkTombstones ?? {},
      highlightTombstones: state.sync?.highlightTombstones ?? {},
    }),
    [state.progress, state.bookmarks, state.highlights, state.sync],
  );

  /* eslint-disable react-hooks/set-state-in-effect -- sync bootstrap reads localStorage after mount */
  useEffect(() => {
    if (!hydrated || bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(SYNC_KEY);
    } catch {
      stored = null;
    }

    if (stored && stored.length >= MIN_SYNC_KEY_LENGTH) {
      setSyncKeyState(stored);
      void pullFromServer(stored);
    }
  }, [hydrated, pullFromServer]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydrated || !syncKey) return;
    const timer = window.setTimeout(() => {
      void pushSnapshot(syncKey);
    }, SYNC_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [syncSnapshot, hydrated, syncKey, pushSnapshot, pushNonce]);

  const toggleAppTheme = useCallback(() => {
    setState((current) => ({
      ...current,
      appTheme: current.appTheme === "dark" ? "light" : "dark",
    }));
  }, []);

  const setAppTheme = useCallback((theme: AppTheme) => {
    setState((current) => ({ ...current, appTheme: theme }));
  }, []);

  const setPaperTheme = useCallback((theme: PaperTheme) => {
    setState((current) => ({ ...current, paperTheme: theme }));
  }, []);

  const setReadingTimerEnabled = useCallback((enabled: boolean) => {
    setState((current) => ({ ...current, readingTimerEnabled: enabled }));
  }, []);

  const setReadingReminderMinutes = useCallback(
    (minutes: ReadingReminderMinutes) => {
      setState((current) => ({
        ...current,
        readingReminderMinutes: normalizeReadingReminder(minutes),
      }));
    },
    [],
  );

  // Additive update: always applied to the current local total inside the
  // functional updater, so a concurrent sync merge can never overwrite or
  // roll back time accumulated on this device.
  const addReadingMs = useCallback((deltaMs: number) => {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;
    const amount = Math.round(deltaMs);
    if (amount <= 0) return;
    setState((current) => ({
      ...current,
      readingTotalMs: normalizeReadingTotal(current.readingTotalMs) + amount,
    }));
  }, []);

  const resetReadingTotal = useCallback(() => {
    setState((current) => ({ ...current, readingTotalMs: 0 }));
    setReadingResetNonce((value) => value + 1);
  }, []);

  const setProgress = useCallback(
    (bookId: string, currentPage: number, totalPages: number) => {
      const timestamp = Date.now();
      setState((current) => {
        const total = Math.max(1, Math.round(totalPages));
        const page = clamp(Math.round(currentPage), 0, total);

        // Always refresh `updatedAt`, even when the page itself did not
        // change. Opening a book again should move it to the top of
        // "Sedang dibaca" locally first; the debounced sync then pushes the
        // same timestamp to the database.
        return {
          ...current,
          progress: {
            ...current.progress,
            [bookId]: {
              currentPage: page,
              totalPages: total,
              updatedAt: timestamp,
            },
          },
          sync: {
            ...(current.sync ?? emptySyncMeta()),
            progress: {
              ...(current.sync?.progress ?? {}),
              [bookId]: timestamp,
            },
          },
        };
      });
    },
    [],
  );

  const toggleBookmark = useCallback((bookId: string, page: number) => {
    const timestamp = Date.now();
    setState((current) => {
      const sync = current.sync ?? emptySyncMeta();
      const key = bookmarkKey(bookId, page);
      const pages = current.bookmarks[bookId] ?? [];
      const present = pages.includes(page);
      const nextPages = present
        ? pages.filter((value) => value !== page)
        : [...pages, page].sort((a, b) => a - b);

      const bookmarkMeta = { ...sync.bookmarks };
      const tombstones = { ...sync.bookmarkTombstones };

      if (present) {
        delete bookmarkMeta[key];
        tombstones[key] = timestamp;
      } else {
        bookmarkMeta[key] = timestamp;
        delete tombstones[key];
      }

      return {
        ...current,
        bookmarks: { ...current.bookmarks, [bookId]: nextPages },
        sync: {
          ...sync,
          bookmarks: bookmarkMeta,
          bookmarkTombstones: tombstones,
        },
      };
    });
  }, []);

  const toggleSaved = useCallback((bookId: string) => {
    setState((current) => ({
      ...current,
      saved: current.saved.includes(bookId)
        ? current.saved.filter((value) => value !== bookId)
        : [...current.saved, bookId],
    }));
  }, []);

  const addHighlight = useCallback((input: NewHighlight) => {
    const timestamp = Date.now();
    const highlight: Highlight = {
      id: `hl_${timestamp.toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      page: input.page,
      type: input.type,
      color: input.color,
      updatedAt: timestamp,
      ...(input.text ? { text: input.text } : {}),
      ...(input.note ? { note: input.note } : {}),
    };

    setState((current) => ({
      ...current,
      highlights: {
        ...current.highlights,
        [input.bookId]: [
          highlight,
          ...(current.highlights[input.bookId] ?? []),
        ],
      },
    }));
  }, []);

  const removeHighlight = useCallback((bookId: string, id: string) => {
    const timestamp = Date.now();
    setState((current) => {
      const existing = current.highlights[bookId] ?? [];
      if (!existing.some((item) => item.id === id)) return current;

      const sync = current.sync ?? emptySyncMeta();
      return {
        ...current,
        highlights: {
          ...current.highlights,
          [bookId]: existing.filter((item) => item.id !== id),
        },
        sync: {
          ...sync,
          highlightTombstones: {
            ...sync.highlightTombstones,
            [highlightKey(bookId, id)]: timestamp,
          },
        },
      };
    });
  }, []);

  const createSyncKey = useCallback((): string | null => {
    if (!hydrated) return null;
    const key = newSyncKey();
    try {
      window.localStorage.setItem(SYNC_KEY, key);
    } catch {
      // Ignore storage errors; the key still lives in memory.
    }
    versionRef.current = 0;
    setSyncKeyState(key);
    setSyncError(null);
    setSyncStatus("syncing");
    void pushSnapshot(key);
    return key;
  }, [hydrated, pushSnapshot]);

  const connectSync = useCallback(
    async (raw: string) => {
      const key = raw.trim();
      if (key.length < MIN_SYNC_KEY_LENGTH) {
        setSyncStatus("error");
        setSyncError(
          `Kunci sinkron minimal ${MIN_SYNC_KEY_LENGTH} karakter.`,
        );
        return false;
      }

      try {
        window.localStorage.setItem(SYNC_KEY, key);
      } catch {
        // Ignore storage errors.
      }

      versionRef.current = 0;
      setSyncKeyState(key);
      return pullFromServer(key);
    },
    [pullFromServer],
  );

  const disconnectSync = useCallback(() => {
    try {
      window.localStorage.removeItem(SYNC_KEY);
    } catch {
      // Ignore storage errors.
    }
    versionRef.current = 0;
    setSyncKeyState(null);
    setSyncStatus("local");
    setSyncError(null);
    setLastSyncedAt(null);
  }, []);

  const syncNow = useCallback(async () => {
    if (!syncKey) return;
    // Pull first (merging remote into the freshest local state), then push
    // the merged result back immediately instead of waiting for the debounce.
    const pulled = await pullFromServer(syncKey);
    if (!pulled) return;
    await pushSnapshot(syncKey);
  }, [syncKey, pullFromServer, pushSnapshot]);

  const value = useMemo<LibraryContextValue>(
    () => ({
      hydrated,
      appTheme: state.appTheme,
      paperTheme: state.paperTheme,
      readingTimerEnabled: state.readingTimerEnabled === true,
      readingReminderMinutes: normalizeReadingReminder(
        state.readingReminderMinutes,
      ),
      readingTotalMs: normalizeReadingTotal(state.readingTotalMs),
      readingResetNonce,
      progress: state.progress,
      bookmarks: state.bookmarks,
      saved: state.saved,
      highlights: state.highlights,
      toggleAppTheme,
      setAppTheme,
      setPaperTheme,
      setReadingTimerEnabled,
      setReadingReminderMinutes,
      addReadingMs,
      resetReadingTotal,
      setProgress,
      toggleBookmark,
      toggleSaved,
      addHighlight,
      removeHighlight,
      syncStatus,
      syncKey,
      syncError,
      lastSyncedAt,
      createSyncKey,
      connectSync,
      disconnectSync,
      syncNow,
    }),
    [
      hydrated,
      state.appTheme,
      state.paperTheme,
      state.readingTimerEnabled,
      state.readingReminderMinutes,
      state.readingTotalMs,
      readingResetNonce,
      state.progress,
      state.bookmarks,
      state.saved,
      state.highlights,
      toggleAppTheme,
      setAppTheme,
      setPaperTheme,
      setReadingTimerEnabled,
      setReadingReminderMinutes,
      addReadingMs,
      resetReadingTotal,
      setProgress,
      toggleBookmark,
      toggleSaved,
      addHighlight,
      removeHighlight,
      syncStatus,
      syncKey,
      syncError,
      lastSyncedAt,
      createSyncKey,
      connectSync,
      disconnectSync,
      syncNow,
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
