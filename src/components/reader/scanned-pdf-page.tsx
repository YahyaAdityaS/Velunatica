"use client";

import { useEffect, useRef, useState } from "react";
import { getPdfPageCanvas } from "@/lib/pdf";
import type { Book } from "@/lib/types";
import { driveFileUrl } from "@/lib/utils";
import styles from "./reader.module.css";

type Status = "loading" | "ready" | "error";

export function ScannedPdfPage({
  book,
  pageIndex,
}: {
  book: Book;
  pageIndex: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    status: Status;
  }>({ key: "", status: "loading" });

  const fileId = book.drive_file_id.trim();
  const pageNumber = pageIndex + 1;
  const requestKey = `${fileId}:${pageNumber}:${attempt}`;
  const status: Status = !fileId
    ? "error"
    : result.key === requestKey
      ? result.status
      : "loading";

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
      className={styles.scanCanvasWrap}
      role={status === "ready" ? "img" : undefined}
      aria-label={
        status === "ready"
          ? `Halaman ${pageNumber} dari ${book.title}`
          : undefined
      }
      aria-busy={status === "loading"}
    >
      <canvas
        ref={canvasRef}
        className={styles.pdfCanvas}
        data-state={status}
      />

      {status === "loading" ? (
        <div className={styles.scanLoading} role="status">
          <span className={styles.scanSpinner} aria-hidden />
          <p>Memuat halaman {pageNumber}</p>
        </div>
      ) : null}

      {status === "error" ? (
        <div className={styles.scanError}>
          <span className={styles.scanStamp}>Halaman {pageNumber}</span>
          <p className={styles.scanErrorTitle}>Halaman ini belum bisa dimuat</p>
          <p className={styles.scanErrorHint}>
            Berkas pindai tidak merespons. Periksa koneksi, lalu coba lagi.
          </p>
          <div className={styles.scanErrorActions}>
            <button
              type="button"
              className={styles.scanRetry}
              onClick={() => setAttempt((value) => value + 1)}
            >
              Coba lagi
            </button>
            {fileId ? (
              <a
                className={styles.scanDrive}
                href={driveFileUrl(fileId)}
                target="_blank"
                rel="noreferrer"
              >
                Buka di Drive
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
