"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  ArrowsClockwise,
  Check,
  CloudArrowUp,
  CloudCheck,
  CloudSlash,
  Copy,
  Key,
  X,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { useLibrary, type SyncStatus } from "@/lib/store";

const statusLabels: Record<SyncStatus, string> = {
  local: "Hanya di perangkat ini",
  syncing: "Menyinkronkan…",
  synced: "Tersinkron",
  error: "Gagal menyinkronkan",
};

function StatusIcon({ status }: { status: SyncStatus }) {
  if (status === "synced") return <CloudCheck size={18} weight="fill" />;
  if (status === "syncing") return <CloudArrowUp size={18} />;
  if (status === "error") return <CloudSlash size={18} />;
  return <CloudSlash size={18} />;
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

export function SyncDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    syncStatus,
    syncKey,
    syncError,
    lastSyncedAt,
    createSyncKey,
    connectSync,
    disconnectSync,
    syncNow,
  } = useLibrary();

  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Reset the paste field whenever the dialog opens, without an effect.
  const [lastOpen, setLastOpen] = useState(open);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) {
      setDraft("");
      setCopied(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const copyKey = async () => {
    if (!syncKey) return;
    try {
      await navigator.clipboard.writeText(syncKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleCreate = () => {
    createSyncKey();
    setCopied(false);
  };

  const handleConnect = async () => {
    if (!draft.trim() || busy) return;
    setBusy(true);
    const ok = await connectSync(draft);
    setBusy(false);
    if (ok) onClose();
  };

  const lastSynced = formatTime(lastSyncedAt);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[13vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            aria-label="Tutup dialog sinkron"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[3px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Sinkronisasi antar perangkat"
            initial={{ opacity: 0, y: -12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="relative w-full max-w-[540px] overflow-hidden rounded-[24px] border border-line-strong bg-surface shadow-[0_40px_100px_-48px_var(--shadow-ink)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <CloudArrowUp size={18} weight="bold" />
                </span>
                <div>
                  <p className="font-display text-[16px] font-semibold tracking-[-0.02em] text-fg">
                    Sinkron antar perangkat
                  </p>
                  <p className="text-[12px] text-muted">
                    Progres, penanda, dan catatan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="icon-btn size-8"
                aria-label="Tutup"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="flex items-center justify-between gap-3 rounded-[16px] border border-line bg-surface-2/40 px-4 py-3">
                <span className="flex items-center gap-2.5 text-[13px] font-medium text-fg">
                  <span
                    className={
                      syncStatus === "error"
                        ? "text-[#e06a5a]"
                        : syncStatus === "synced"
                          ? "text-accent"
                          : "text-muted"
                    }
                  >
                    <StatusIcon status={syncStatus} />
                  </span>
                  {statusLabels[syncStatus]}
                </span>
                {syncKey ? (
                  <button
                    type="button"
                    onClick={() => void syncNow()}
                    disabled={syncStatus === "syncing"}
                    className="icon-btn size-8 disabled:opacity-40"
                    aria-label="Sinkronkan sekarang"
                    title="Sinkronkan sekarang"
                  >
                    <ArrowsClockwise size={15} />
                  </button>
                ) : null}
              </div>

              {!syncKey ? (
                <>
                  <div className="space-y-2">
                    <p className="text-[13px] leading-relaxed text-muted">
                      Buat satu kunci sinkron, lalu masukkan kunci yang sama di
                      perangkat lain. Kunci ini adalah rahasia — siapa pun yang
                      memilikinya bisa membaca dan mengubah catatanmu.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreate}
                    className="btn btn-primary w-full"
                  >
                    <Key size={16} weight="bold" />
                    Buat kunci sinkron
                  </button>

                  <div className="relative flex items-center gap-3">
                    <span className="h-px flex-1 bg-line" />
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                      atau
                    </span>
                    <span className="h-px flex-1 bg-line" />
                  </div>

                  <div>
                    <label
                      htmlFor="sync-key"
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
                    >
                      Punya kunci dari perangkat lain?
                    </label>
                    <div className="mt-2 flex gap-2">
                      <input
                        id="sync-key"
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        placeholder="Tempel kunci sinkron"
                        autoComplete="off"
                        spellCheck={false}
                        className="h-11 min-w-0 flex-1 rounded-full border border-line bg-surface-2/50 px-4 font-mono text-[12px] text-fg outline-none placeholder:font-sans placeholder:text-muted focus:border-line-strong"
                      />
                      <button
                        type="button"
                        onClick={() => void handleConnect()}
                        disabled={busy || draft.trim().length < 16}
                        className="btn btn-ghost shrink-0 disabled:opacity-40"
                      >
                        {busy ? "Menghubungkan…" : "Hubungkan"}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                      Kunci sinkron
                    </p>
                    <div className="mt-2 flex items-center gap-2 rounded-[14px] border border-line bg-surface-2/40 p-1.5 pl-3.5">
                      <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-fg">
                        {syncKey}
                      </code>
                      <button
                        type="button"
                        onClick={() => void copyKey()}
                        className="btn btn-ghost h-9 shrink-0 px-3 text-[12px]"
                      >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? "Tersalin" : "Salin"}
                      </button>
                    </div>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                      Masukkan kunci ini di perangkat lain untuk melanjutkan
                      bacaan yang sama.
                    </p>
                  </div>

                  {lastSynced ? (
                    <p className="text-[11.5px] text-muted">
                      Sinkron terakhir: {lastSynced}
                    </p>
                  ) : null}

                  <button
                    type="button"
                    onClick={disconnectSync}
                    className="text-[12.5px] font-medium text-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
                  >
                    Putuskan sinkron di perangkat ini
                  </button>
                </>
              )}

              {syncError ? (
                <p className="rounded-[12px] border border-[#e06a5a]/30 bg-[#e06a5a]/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-[#e06a5a]">
                  {syncError}
                </p>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
