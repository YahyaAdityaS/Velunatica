import type { PDFDocumentProxy } from "pdfjs-dist";

const WORKER_SRC = "/pdf.worker.min.mjs";

/**
 * Scanned PDF pages are rendered once at a fixed, crisp resolution. Every
 * paper page and flip face draws from this shared cache, so turning a page
 * never waits for a second rasterisation and duplicate pages stay identical.
 */
const MAX_RENDER_WIDTH = 1100;
const MAX_RENDER_HEIGHT = 1550;
const MAX_CACHED_PAGES = 10;

type PdfJsModule = typeof import("pdfjs-dist");

let pdfjs: Promise<PdfJsModule> | null = null;
const documents = new Map<string, Promise<PDFDocumentProxy>>();
const pages = new Map<string, Promise<HTMLCanvasElement>>();

async function getPdfjs() {
  if (!pdfjs) {
    pdfjs = import("pdfjs-dist").then((pdfModule) => {
      pdfModule.GlobalWorkerOptions.workerSrc = WORKER_SRC;
      return pdfModule;
    });
    pdfjs.catch(() => {
      pdfjs = null;
    });
  }
  return pdfjs;
}

function rememberPage(key: string, promise: Promise<HTMLCanvasElement>) {
  pages.set(key, promise);
  promise.catch(() => {
    if (pages.get(key) === promise) pages.delete(key);
  });

  while (pages.size > MAX_CACHED_PAGES) {
    const oldest = pages.keys().next().value;
    if (oldest === undefined) break;
    pages.delete(oldest);
  }

  return promise;
}

export function loadPdfDocument(fileId: string) {
  const id = fileId.trim();
  const cached = documents.get(id);
  if (cached) return cached;

  const promise = (async () => {
    const pdfModule = await getPdfjs();
    return pdfModule.getDocument({
      url: `/api/pdf/${encodeURIComponent(id)}`,
      wasmUrl: "/pdfjs/wasm/",
      cMapUrl: "/pdfjs/cmaps/",
      cMapPacked: true,
      standardFontDataUrl: "/pdfjs/standard_fonts/",
      iccUrl: "/pdfjs/iccs/",
    }).promise;
  })();

  documents.set(id, promise);
  promise.catch(() => {
    if (documents.get(id) === promise) documents.delete(id);
  });
  return promise;
}

/**
 * Renders one PDF page to an offscreen canvas. The returned canvas is shared
 * across every consumer and must not be mutated.
 */
export function getPdfPageCanvas(fileId: string, pageNumber: number) {
  const id = fileId.trim();
  const number = Math.trunc(pageNumber);
  if (!id || number < 1) {
    return Promise.reject(new Error("Halaman PDF tidak valid."));
  }

  const key = `${id}:${number}`;
  const cached = pages.get(key);
  if (cached) {
    // Refresh insertion order so the LRU keeps recently used pages.
    pages.delete(key);
    pages.set(key, cached);
    return cached;
  }

  return rememberPage(
    key,
    (async () => {
      const doc = await loadPdfDocument(id);
      if (number > doc.numPages) {
        throw new Error("Halaman PDF tidak tersedia.");
      }

      const page = await doc.getPage(number);
      try {
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(
          MAX_RENDER_WIDTH / base.width,
          MAX_RENDER_HEIGHT / base.height,
        );
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        canvas.getContext("2d", { alpha: false });

        await page.render({
          canvas,
          viewport,
          background: "#ffffff",
          intent: "display",
        }).promise;

        return canvas;
      } finally {
        page.cleanup();
      }
    })(),
  );
}

/** Snapshot of the in-memory PDF caches (used by the settings page). */
export function getPdfCacheStats() {
  return { documents: documents.size, pages: pages.size };
}

/**
 * Drops the in-memory PDF document and page caches. Rendered canvases already
 * held by mounted components keep working; future requests simply refetch.
 */
export function clearPdfCache() {
  const cleared = getPdfCacheStats();
  documents.clear();
  pages.clear();
  return cleared;
}

/** Warms the document and the next few pages without blocking the reader. */
export function preloadPdfPages(fileId: string, pageNumbers: number[]) {
  const id = fileId.trim();
  if (!id) return;

  const targets = [...new Set(pageNumbers)]
    .filter((page) => Number.isFinite(page) && page >= 1)
    .map((page) => Math.trunc(page));
  if (targets.length === 0) return;

  void (async () => {
    try {
      const doc = await loadPdfDocument(id);
      for (const page of targets) {
        if (page > doc.numPages) continue;
        await getPdfPageCanvas(id, page).catch(() => {});
      }
    } catch {
      // The visible page shows the error state and its own retry action.
    }
  })();
}
