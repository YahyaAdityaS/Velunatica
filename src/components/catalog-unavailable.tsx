"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowsClockwise, Books } from "@phosphor-icons/react";

/**
 * Shown when the catalog cannot be loaded and this server instance has no
 * previous copy. It replaces the old demo-library fallback.
 */
export function CatalogUnavailable() {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await fetch("/api/catalog/refresh", { method: "POST" });
      router.refresh();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-5 py-16">
      <div className="w-full max-w-[460px] rounded-[26px] border border-line bg-surface p-8 text-center shadow-[0_36px_80px_-58px_var(--shadow-ink)] sm:p-10">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-line text-muted">
          <Books size={22} />
        </span>

        <h1 className="display mt-6 text-[clamp(1.7rem,3vw,2.16rem)]">
          Katalog belum bisa dimuat
        </h1>
        <p className="mx-auto mt-3 max-w-[38ch] text-sm leading-relaxed text-muted">
          Koneksi ke spreadsheet katalog sedang lambat atau terputus. Rak buku
          akan muncul lagi setelah katalog berhasil diambil.
        </p>

        <button
          type="button"
          onClick={retry}
          disabled={retrying}
          className="btn btn-primary mt-7 disabled:opacity-70"
        >
          <ArrowsClockwise
            size={16}
            weight="bold"
            className={retrying ? "animate-spin" : undefined}
          />
          {retrying ? "Mencoba lagi…" : "Coba lagi"}
        </button>
      </div>
    </main>
  );
}
