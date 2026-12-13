"use client";

import { useEffect, useRef, useState } from "react";
import { getPdfPageCanvas } from "@/lib/pdf";
import type { Book } from "@/lib/types";

type Status = "loading" | "ready" | "error";

/**
 * Small, read-only preview of one book page.
 *
 * Scanned books reuse the shared PDF canvas cache, so hovering a bookmark that
 * was already rendered in the reader is instant. Text books fall back to the
 * first paragraph of the page.
 */
export function PagePreview({
  book,
  pageNumber,
}: {
  book: Book;
  pageNumber: number;
}) {
  const fileId = book.drive_file_id.trim();

  if (book.is_scanned && fileId.length > 0) {
    return <ScannedPreview book={book} pageNumber={pageNumber} />;
  }

  const page = book.pages[pageNumber - 1];
  const excerpt =
    page?.paragraphs.find((text) => text.trim().length > 0)?.trim() ?? "";

  return (
    <div className="relative flex min-h-[320px] max-h-[440px] flex-col overflow-hidden rounded-[16px] border border-line bg-[#f7f1e5] p-6 text-[#221b14] shadow-[0_24px_60px_-40px_var(--shadow-ink)]">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#75695b]">
        {book.title}
      </p>
      {page?.chapterTitle ? (
        <p className="mt-3 font-serif text-[19px] leading-tight">
          {page.chapterTitle}
        </p>
      ) : null}
      {excerpt ? (
        <p className="mt-3 overflow-hidden font-serif text-[13.5px] leading-[1.75]">
          {excerpt}
        </p>
      ) : (
        <p className="mt-3 text-[12.5px] leading-relaxed text-[#75695b]">
          Halaman ini tidak punya lapisan teks. Buka halaman untuk melihat
          tampilannya.
        </p>
      )}
      <span className="mt-auto pt-4 text-[10.5px] tabular-nums text-[#75695b]">
        {pageNumber}
      </span>
    </div>
  );
}

function ScannedPreview({
  book,
  pageNumber,
}: {
  book: Book;
  pageNumber: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; status: Status }>({
    key: "",
    status: "loading",
  });

  const fileId = book.drive_file_id.trim();
  const requestKey = `${fileId}:${pageNumber}:${attempt}`;
  const status: Status = result.key === requestKey ? result.status : "loading";

  useEffect(() => {
    if (!fileId) return;

    let cancelled = false;

    getPdfPageCanvas(fileId, pageNumber)
      .then((source) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = source.width;
        canvas.height = source.height;
        const context = canvas.getContext("2d");
        if (!context) {
          setResult({ key: requestKey, status: "error" });
          return;
        }
        context.drawImage(source, 0, 0);
        setResult({ key: requestKey, status: "ready" });
      })
      .catch(() => {
        if (!cancelled) setResult({ key: requestKey, status: "error" });
      });

    return () => {
      cancelled = true;
    };
  }, [fileId, pageNumber, requestKey]);

  return (
    <div
      className="relative min-h-[320px] overflow-hidden rounded-[16px] border border-line bg-surface-2 shadow-[0_24px_60px_-40px_var(--shadow-ink)]"
      aria-busy={status === "loading"}
    >
      <canvas
        ref={canvasRef}
        role={status === "ready" ? "img" : undefined}
        aria-label={
          status === "ready"
            ? `Pratinjau halaman ${pageNumber} dari ${book.title}`
            : undefined
        }
        className={`block h-auto w-full transition-opacity duration-300 ${
          status === "ready" ? "opacity-100" : "opacity-0"
        }`}
      />

      {status === "loading" ? (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-2"
          role="status"
        >
          <span className="size-7 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
          <p className="text-[11px] text-muted">Memuat halaman {pageNumber}</p>
        </div>
      ) : null}

      {status === "error" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-2 px-5 text-center">
          <p className="text-[12.5px] font-semibold text-fg">
            Pratinjau belum bisa dimuat
          </p>
          <p className="text-[11.5px] leading-relaxed text-muted">
            Halaman tetap bisa dibuka di reader.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-1 rounded-full border border-line px-3 py-1.5 text-[11px] font-medium text-fg transition-colors hover:border-line-strong"
          >
            Coba lagi
          </button>
        </div>
      ) : null}
    </div>
  );
}
