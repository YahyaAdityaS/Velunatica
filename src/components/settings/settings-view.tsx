"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowsClockwise,
  ArrowCounterClockwise,
  Broom,
  Check,
  CloudArrowUp,
  CloudCheck,
  CloudSlash,
  HardDrives,
  Heart,
  Key,
  MoonStars,
  Sun,
  Timer,
} from "@phosphor-icons/react";
import { SyncDialog } from "@/components/sync-dialog";
import {
  clearLocalCache,
  readLocalStorageInfo,
  useLibrary,
  type ClearCacheResult,
  type LocalStorageInfo,
  type SyncStatus,
} from "@/lib/store";
import type { AppTheme, ReadingReminderMinutes } from "@/lib/types";

const REMINDER_OPTIONS: { value: ReadingReminderMinutes; label: string }[] = [
  { value: 0, label: "Mati" },
  { value: 15, label: "15m" },
  { value: 25, label: "25m" },
  { value: 30, label: "30m" },
  { value: 45, label: "45m" },
  { value: 60, label: "60m" },
];

const THEME_OPTIONS: {
  id: AppTheme;
  label: string;
  description: string;
}[] = [
  {
    id: "dark",
    label: "Gelap",
    description:
      "Latar gelap hangat dengan aksen #f05a34, nyaman di ruang minim cahaya.",
  },
  {
    id: "light",
    label: "Terang",
    description:
      "Latar kertas terang dengan tinta gelap untuk pencahayaan terang.",
  },
];

const GRATITUDE_ITEMS = [
  {
    title: "Tuhan Yang Maha Esa",
    body: "Atas segala nikmat, ketenangan, dan waktu untuk membaca pelan-pelan.",
  },
  {
    title: "Penulis, penerbit & penyedia berkas",
    body: "Atas karya, cerita, dan arsip yang membuat ruang baca ini hidup.",
  },
  {
    title: "Pembuat Velunatica",
    body: "Dibangun dan dirawat perlahan sebagai ruang baca pribadi by noolinee.",
  },
] as const;

/* Shared surface + action styles so every card keeps the same rhythm. */
const CARD = "panel p-5 sm:p-7";
const SUBPANEL =
  "rounded-[18px] border border-line bg-surface-2/40 p-4 sm:p-5";
const ACTION_PRIMARY =
  "btn btn-primary h-11 w-full px-5 text-[13.5px] disabled:opacity-50 sm:w-auto";
const ACTION_SECONDARY =
  "btn btn-ghost h-11 w-full px-5 text-[13.5px] disabled:opacity-40 sm:w-auto";

function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours} jam ${minutes} menit`;
  if (minutes > 0) return `${minutes} menit`;
  if (totalSeconds > 0) return `${totalSeconds} detik`;
  return "0 menit";
}

function formatTime(value: number | null) {
  if (!value) return null;
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return new Date(value).toLocaleString();
  }
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} KB`;
  }
  return `${(bytes / (1024 * 1024)).toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  })} MB`;
}

function SectionHeader({
  index,
  icon,
  title,
  description,
}: {
  index: number;
  icon: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
            {String(index).padStart(2, "0")}
          </p>
          <h2 className="mt-0.5 font-display text-[20px] font-semibold leading-tight tracking-[-0.025em] text-fg sm:text-[22px]">
            {title}
          </h2>
        </div>
      </div>
      {description ? (
        <p className="mt-3 max-w-[60ch] text-[13px] leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}

/** Inline two-step confirmation shared by reset and cache cleanup. */
function ConfirmPanel({
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="mt-4 rounded-[16px] border border-line-strong bg-surface p-3.5 sm:p-4">
      <p className="text-[12.5px] leading-relaxed text-fg">{message}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <button
          type="button"
          onClick={onConfirm}
          className="btn btn-primary h-10 px-4 text-[12.5px]"
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-ghost h-10 px-4 text-[12.5px]"
        >
          {cancelLabel}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------ Waktu baca ------------------------------ */

function ReadingTimeSection() {
  const {
    hydrated,
    readingTimerEnabled,
    readingReminderMinutes,
    readingTotalMs,
    setReadingTimerEnabled,
    setReadingReminderMinutes,
    resetReadingTotal,
  } = useLibrary();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <section className={CARD} aria-label="Waktu baca">
      <SectionHeader
        index={1}
        icon={<Timer size={19} weight="bold" />}
        title="Waktu Baca"
        description="Catat durasi membaca secara lokal dan atur pengingat istirahat mata tanpa mengganggu alur baca."
      />

      <div className="mt-6 space-y-6">
        <div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-[14px] font-medium text-fg">Timer waktu baca</p>
            <button
              type="button"
              role="switch"
              aria-checked={readingTimerEnabled}
              aria-label="Aktifkan timer waktu baca"
              disabled={!hydrated}
              onClick={() => setReadingTimerEnabled(!readingTimerEnabled)}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                readingTimerEnabled
                  ? "border-accent bg-accent"
                  : "border-line-strong bg-surface-2"
              }`}
            >
              <span
                aria-hidden
                className={`inline-block size-6 rounded-full shadow-[0_2px_8px_-2px_var(--shadow-ink)] transition-transform ${
                  readingTimerEnabled
                    ? "translate-x-[24px] bg-[#fff8f2]"
                    : "translate-x-1 bg-muted"
                }`}
              />
            </button>
          </div>
          <p className="mt-1.5 max-w-[58ch] text-[12.5px] leading-relaxed text-muted">
            Menghitung durasi membaca di perangkat ini saat buku terbuka di
            reader. Otomatis berhenti saat keluar dari buku, pindah tab, atau
            layar tidak aktif.
          </p>
        </div>

        <div className="hairline" />

        <div>
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-3">
            <p className="text-[14px] font-medium text-fg">
              Interval pengingat jeda
            </p>
            <span className="text-[11.5px] text-muted">
              {!readingTimerEnabled
                ? "Aktif saat timer menyala"
                : readingReminderMinutes === 0
                  ? "Tanpa pengingat"
                  : `Setiap ${readingReminderMinutes} menit`}
            </span>
          </div>
          <p className="mt-1.5 max-w-[58ch] text-[12.5px] leading-relaxed text-muted">
            Tampilkan toast pengingat istirahat mata saat timer aktif. Mengubah
            interval memulai hitungan baru dari nol.
          </p>
          <div
            role="group"
            aria-label="Interval pengingat jeda"
            className="mt-4 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap"
          >
            {REMINDER_OPTIONS.map((option) => {
              const selected = readingReminderMinutes === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setReadingReminderMinutes(option.value)}
                  className={`inline-flex h-10 items-center justify-center rounded-full border px-3 text-[12.5px] font-medium transition-colors sm:h-9 sm:min-w-[56px] sm:px-3.5 ${
                    selected
                      ? "border-transparent bg-fg text-bg"
                      : "border-line text-muted hover:border-line-strong hover:text-fg"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hairline" />

        <div className={SUBPANEL}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Ringkasan waktu baca lokal
          </p>
          <p className="mt-2 font-display text-[clamp(1.8rem,4vw,2.4rem)] font-semibold leading-none tracking-[-0.035em] text-fg tabular-nums">
            {formatDuration(readingTotalMs)}
          </p>
          <p className="mt-2.5 max-w-[54ch] text-[12px] leading-relaxed text-muted">
            Total waktu membaca yang tercatat di perangkat ini saja — tidak ikut
            disinkronkan dan tidak mengubah data di Google Apps Script.
          </p>

          {confirmReset ? (
            <ConfirmPanel
              message="Reset total waktu baca di perangkat ini?"
              confirmLabel="Ya, reset"
              cancelLabel="Batal"
              onConfirm={() => {
                resetReadingTotal();
                setConfirmReset(false);
              }}
              onCancel={() => setConfirmReset(false)}
            />
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              disabled={!hydrated || readingTotalMs <= 0}
              className={`${ACTION_SECONDARY} mt-4`}
            >
              <ArrowCounterClockwise size={15} />
              Reset hitungan
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* --------------------------- Sinkron antar perangkat -------------------- */

function SyncStatusIndicator({ status }: { status: SyncStatus }) {
  const label =
    status === "synced"
      ? "Tersinkron"
      : status === "syncing"
        ? "Menyinkronkan…"
        : status === "error"
          ? "Perlu coba ulang"
          : "Hanya di perangkat ini";
  const tone =
    status === "synced"
      ? "bg-accent-soft text-accent"
      : status === "error"
        ? "bg-[#e06a5a]/10 text-[#e06a5a]"
        : "bg-surface-2 text-muted";
  const Icon =
    status === "synced"
      ? CloudCheck
      : status === "syncing"
        ? CloudArrowUp
        : CloudSlash;

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px] font-medium ${tone}`}
    >
      <Icon
        size={15}
        weight={status === "synced" ? "fill" : "regular"}
        className={status === "syncing" ? "animate-pulse" : ""}
      />
      {label}
    </span>
  );
}

function SyncSection() {
  const {
    hydrated,
    syncStatus,
    syncKey,
    syncError,
    lastSyncedAt,
    progress,
    bookmarks,
    highlights,
    saved,
    syncNow,
  } = useLibrary();
  const [syncOpen, setSyncOpen] = useState(false);
  const [storageInfo, setStorageInfo] = useState<LocalStorageInfo | null>(
    null,
  );
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearResult, setClearResult] = useState<ClearCacheResult | null>(null);

  useEffect(() => {
    // Storage footprint lives outside React state (localStorage + module
    // caches), so it is read after mount and refreshed after cleanup.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read browser storage after mount
    setStorageInfo(readLocalStorageInfo());
  }, [hydrated, syncStatus]);

  const counts = useMemo(() => {
    const bookProgress = Object.keys(progress).length;
    const bookmarkCount = Object.values(bookmarks).reduce(
      (total, pages) => total + pages.length,
      0,
    );
    const highlightCount = Object.values(highlights).reduce(
      (total, items) => total + items.length,
      0,
    );
    return {
      bookProgress,
      bookmarkCount,
      highlightCount,
      savedCount: saved.length,
    };
  }, [progress, bookmarks, highlights, saved]);

  const lastSynced = formatTime(lastSyncedAt);
  const syncing = syncStatus === "syncing";

  const handleClear = () => {
    const result = clearLocalCache();
    setClearResult(result);
    setStorageInfo(readLocalStorageInfo());
    setConfirmClear(false);
  };

  return (
    <section className={CARD} aria-label="Sinkron antar perangkat">
      <SectionHeader
        index={2}
        icon={<CloudArrowUp size={19} weight="bold" />}
        title="Sinkron Antar Perangkat"
        description="Selaraskan posisi bacaan, penanda, dan catatan antar perangkat lewat kunci sinkron yang sama."
      />

      <div className="mt-6 space-y-6">
        <div className={SUBPANEL}>
          <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Status sinkronisasi
              </p>
              <div className="mt-2">
                <SyncStatusIndicator status={syncStatus} />
              </div>
            </div>
            <div className="min-w-0 sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Waktu sinkron terakhir
              </p>
              <p className="mt-2 text-[13.5px] font-medium text-fg tabular-nums">
                {lastSynced ?? "Belum tersedia"}
              </p>
            </div>
          </div>

          {syncKey ? (
            <p className="mt-4 text-[12px] leading-relaxed text-muted">
              Terhubung dengan kunci sinkron yang tersimpan di perangkat ini.
              Perubahan bookmark, catatan, dan posisi bacaan diselaraskan
              otomatis.
            </p>
          ) : (
            <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
              Perangkat ini belum terhubung ke kunci sinkron. Buat kunci baru
              atau tempel kunci yang sama seperti di perangkat lain untuk mulai
              menyelaraskan bacaan.
            </p>
          )}

          {syncError ? (
            <p className="mt-3 rounded-[12px] border border-[#e06a5a]/30 bg-[#e06a5a]/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-[#e06a5a]">
              {syncError}
            </p>
          ) : null}

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            {syncKey ? (
              <button
                type="button"
                onClick={() => void syncNow()}
                disabled={syncing}
                className={ACTION_PRIMARY}
              >
                <ArrowsClockwise
                  size={16}
                  weight="bold"
                  className={syncing ? "animate-spin" : ""}
                />
                {syncing ? "Menyinkronkan…" : "Sinkronkan sekarang"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setSyncOpen(true)}
              className={syncKey ? ACTION_SECONDARY : ACTION_PRIMARY}
            >
              <Key size={15} />
              {syncKey ? "Kelola kunci sinkron" : "Hubungkan sinkron"}
            </button>
          </div>
        </div>

        <div className="hairline" />

        <div>
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted">
              <HardDrives size={19} />
            </span>
            <h3 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-fg">
              Kontrol data lokal
            </h3>
          </div>
          <p className="mt-3 max-w-[60ch] text-[12.5px] leading-relaxed text-muted">
            Data Velunatica di perangkat aktif ini disimpan di localStorage
            browser. Membersihkan cache hanya membuang key legacy duplikat dan
            cache PDF di memori — data bacaan, penanda, catatan, preferensi, dan
            kunci sinkron tetap aman.
          </p>

          <div className={`${SUBPANEL} mt-4`}>
            <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Penyimpanan lokal
              </p>
              <p className="font-display text-[22px] font-semibold leading-none tracking-[-0.02em] text-fg tabular-nums">
                {storageInfo ? formatBytes(storageInfo.totalBytes) : "…"}
              </p>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
              {counts.bookProgress} buku dengan posisi bacaan ·{" "}
              {counts.bookmarkCount} penanda · {counts.highlightCount} catatan ·{" "}
              {counts.savedCount} buku disimpan
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Cache PDF di memori: {storageInfo?.pdfPages ?? 0} halaman dari{" "}
              {storageInfo?.pdfDocuments ?? 0} dokumen.
            </p>
            {storageInfo && storageInfo.entries.length > 0 ? (
              <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                {storageInfo.entries.map((entry) => (
                  <li
                    key={entry.key}
                    className="flex items-center justify-between gap-3 text-[11.5px] text-muted"
                  >
                    <code className="min-w-0 truncate font-mono text-[11px] text-fg/85">
                      {entry.key}
                    </code>
                    <span className="shrink-0 tabular-nums">
                      {formatBytes(entry.bytes)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {clearResult ? (
            <div
              role="status"
              className="mt-4 rounded-[16px] border border-line-strong bg-surface p-4 text-[12.5px] leading-relaxed text-muted"
            >
              <p className="flex items-center gap-2 font-medium text-fg">
                <Check size={14} weight="bold" className="text-accent" />
                Cache lokal dibersihkan
              </p>
              <ul className="mt-2 space-y-1.5">
                <li>
                  {clearResult.removedLegacyKeys.length > 0 ? (
                    <>
                      Key legacy dihapus:{" "}
                      {clearResult.removedLegacyKeys.map((key, index) => (
                        <span key={key}>
                          {index > 0 ? ", " : ""}
                          <code className="font-mono text-[11.5px] text-fg">
                            {key}
                          </code>
                        </span>
                      ))}
                    </>
                  ) : (
                    "Key legacy: tidak ada yang perlu dihapus."
                  )}
                </li>
                <li>
                  Cache PDF dalam memori dikosongkan (
                  {clearResult.pdfPagesCleared} halaman,{" "}
                  {clearResult.pdfDocumentsCleared} dokumen).
                </li>
                <li>
                  Ukuran penyimpanan lokal:{" "}
                  <span className="text-fg tabular-nums">
                    {formatBytes(clearResult.bytesBefore)}
                  </span>{" "}
                  →{" "}
                  <span className="text-fg tabular-nums">
                    {formatBytes(clearResult.bytesAfter)}
                  </span>
                  .
                </li>
              </ul>
              <p className="mt-2 text-[11.5px]">
                Data bacaan, penanda, catatan, preferensi, dan kunci sinkron
                tidak dihapus.
              </p>
            </div>
          ) : null}

          {confirmClear ? (
            <ConfirmPanel
              message="Bersihkan cache lokal sekarang? Data bacaan tidak akan dihapus."
              confirmLabel="Ya, bersihkan"
              cancelLabel="Batal"
              onConfirm={handleClear}
              onCancel={() => setConfirmClear(false)}
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setClearResult(null);
                setConfirmClear(true);
              }}
              disabled={!hydrated}
              className={`${ACTION_SECONDARY} mt-4`}
            >
              <Broom size={16} />
              Bersihkan cache lokal
            </button>
          )}
        </div>
      </div>

      <SyncDialog open={syncOpen} onClose={() => setSyncOpen(false)} />
    </section>
  );
}

/* ----------------------------- Tema aplikasi ---------------------------- */

function ThemePreview({ theme }: { theme: AppTheme }) {
  const isDark = theme === "dark";
  return (
    <div
      aria-hidden
      className="relative h-[112px] overflow-hidden rounded-[14px] border"
      style={{
        background: isDark ? "#141210" : "#f1ece3",
        borderColor: isDark
          ? "rgba(243,238,229,0.12)"
          : "rgba(35,28,20,0.14)",
      }}
    >
      <div className="flex items-center gap-1.5 px-3 pt-3">
        <span
          className="size-1.5 rounded-full"
          style={{ background: isDark ? "#f05a34" : "#d9491f" }}
        />
        <span
          className="h-1.5 w-10 rounded-full"
          style={{
            background: isDark
              ? "rgba(243,238,229,0.44)"
              : "rgba(27,23,18,0.4)",
          }}
        />
      </div>
      <div
        className="mx-3 mt-3 rounded-[10px] px-3 py-2.5"
        style={{ background: isDark ? "#1d1916" : "#fbf7ef" }}
      >
        <span
          className="block h-1.5 w-16 rounded-full"
          style={{ background: isDark ? "#f3eee5" : "#1b1712" }}
        />
        <span
          className="mt-2 block h-1.5 w-full rounded-full"
          style={{
            background: isDark
              ? "rgba(243,238,229,0.2)"
              : "rgba(27,23,18,0.16)",
          }}
        />
        <span
          className="mt-1.5 block h-1.5 w-3/4 rounded-full"
          style={{
            background: isDark
              ? "rgba(243,238,229,0.2)"
              : "rgba(27,23,18,0.16)",
          }}
        />
        <span
          className="mt-2.5 block h-5 w-16 rounded-full"
          style={{ background: isDark ? "#f05a34" : "#d9491f" }}
        />
      </div>
    </div>
  );
}

function ThemeSection() {
  const { appTheme, setAppTheme } = useLibrary();

  return (
    <section className={`${CARD} xl:grow`} aria-label="Tema aplikasi">
      <SectionHeader
        index={3}
        icon={<MoonStars size={19} weight="bold" />}
        title="Tema Aplikasi"
        description="Pilih mode tampilan global untuk seluruh antarmuka ruang baca."
      />

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {THEME_OPTIONS.map((option) => {
          const active = appTheme === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => setAppTheme(option.id)}
              className={`rounded-[20px] border p-3 text-left transition-colors ${
                active
                  ? "border-accent/60 bg-surface-2/60"
                  : "border-line bg-surface-2/20 hover:border-line-strong hover:bg-surface-2/40"
              }`}
            >
              <ThemePreview theme={option.id} />
              <span className="mt-3 flex items-start justify-between gap-3 px-1 pb-1">
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-display text-[15px] font-semibold tracking-[-0.015em] text-fg">
                    {option.id === "dark" ? (
                      <MoonStars size={16} />
                    ) : (
                      <Sun size={16} />
                    )}
                    {option.label}
                  </span>
                  <span className="mt-1 block text-[12px] leading-relaxed text-muted">
                    {option.description}
                  </span>
                </span>
                <span
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    active
                      ? "border-accent bg-accent text-[#fff8f2]"
                      : "border-line-strong text-transparent"
                  }`}
                >
                  <Check size={13} weight="bold" />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-[12px] leading-relaxed text-muted">
        Tema ini berlaku untuk seluruh antarmuka. Tema kertas halaman buku
        (Original, Sepia, Malam) tetap diatur terpisah dari toolbar di reader.
      </p>
    </section>
  );
}

/* ------------------------------ Terima kasih ----------------------------- */

function GratitudeSection() {
  return (
    <section className={CARD} aria-label="Terima kasih">
      <SectionHeader
        index={4}
        icon={<Heart size={19} weight="bold" />}
        title="Terima Kasih"
      />

      <ul className="mt-3 max-w-[48ch] space-y-2.5">
        {GRATITUDE_ITEMS.map((item) => (
          <li
            key={item.title}
            className="text-[12px] leading-normal text-muted"
          >
            <strong className="font-display text-[12.5px] font-semibold tracking-[-0.01em] text-fg">
              {item.title}
            </strong>
            {" — "}
            {item.body}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* --------------------------------- page --------------------------------- */

export function SettingsView() {
  return (
    <section className="mx-auto w-full max-w-[1400px] px-5 pt-10 pb-6 sm:px-8 sm:pt-16">
      <header className="max-w-[780px]">
        <p className="meta">Pengaturan web</p>
        <h1 className="display mt-3 text-[clamp(2.3rem,5vw,3.6rem)]">
          Ruang baca, sesuai ritmemu.
        </h1>
        <p className="mt-4 max-w-[56ch] text-sm leading-relaxed text-muted sm:text-[15px]">
          Atur waktu baca, sinkronisasi antar perangkat, dan tema tampilan
          Velunatica dalam satu tempat.
        </p>
      </header>

      {/* Mobile/tablet keep 01 → 02 → 03 → 04 via flex order: both column
          wrappers are `display: contents` below xl, so their children become
          direct flex items of this stack. From xl (≥1280px) up each wrapper
          becomes an independent flex column (7fr left for 01 + 03, 5fr right
          for 02 + 04) with a fixed 24px gap and no spanning grid rows, so card
          04 follows card 02's real height. The grid keeps default stretch:
          when dynamic card 02 makes the right column taller, card 03 grows
          (via `grow`, not `flex-1`) to end flush with card 04; when the left
          column is taller, card 03 keeps its natural height and card 04 keeps
          its breathing room above. */}
      <div className="mt-9 flex flex-col gap-5 sm:gap-6 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:gap-6">
        <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-6">
          <div className="order-1 xl:min-w-0">
            <ReadingTimeSection />
          </div>
          <div className="order-3 xl:flex xl:min-w-0 xl:flex-col xl:grow">
            <ThemeSection />
          </div>
        </div>
        <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-6">
          <div className="order-2 xl:min-w-0">
            <SyncSection />
          </div>
          <div className="order-4 xl:min-w-0">
            <GratitudeSection />
          </div>
        </div>
      </div>
    </section>
  );
}
