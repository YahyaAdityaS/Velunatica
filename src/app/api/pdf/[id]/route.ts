import type { NextRequest } from "next/server";

const DRIVE_ID = /^[A-Za-z0-9_-]{10,200}$/;
const DOWNLOAD_BASE = "https://drive.usercontent.google.com/download";

/** Files above this size are streamed with ranges instead of buffered. */
const MAX_FILE_BYTES = 48 * 1024 * 1024;
/** Total bytes kept across every cached book, oldest evicted first. */
const MAX_CACHE_BYTES = 96 * 1024 * 1024;

type CachedFile = {
  data: Uint8Array<ArrayBuffer>;
  etag: string | null;
  lastModified: string | null;
};

class FileTooLargeError extends Error {}

const files = new Map<string, CachedFile>();
const inflight = new Map<string, Promise<CachedFile>>();
let cachedBytes = 0;

function downloadUrl(id: string, confirm?: string) {
  const url = new URL(DOWNLOAD_BASE);
  url.searchParams.set("id", id);
  url.searchParams.set("export", "download");
  if (confirm) url.searchParams.set("confirm", confirm);
  else url.searchParams.set("confirm", "t");
  return url.toString();
}

function isHtml(response: Response) {
  return (response.headers.get("content-type") ?? "").includes("text/html");
}

function confirmToken(html: string) {
  return (
    html.match(/name=["']confirm["']\s+value=["']([^"']+)["']/i)?.[1] ??
    html.match(/[?&]confirm=([A-Za-z0-9_-]+)/)?.[1] ??
    null
  );
}

function looksLikePdf(data: Uint8Array) {
  return (
    data.length >= 5 &&
    data[0] === 0x25 &&
    data[1] === 0x50 &&
    data[2] === 0x44 &&
    data[3] === 0x46
  );
}

async function fetchDrive(id: string, range: string | null): Promise<Response> {
  const headers = new Headers({ accept: "application/pdf,*/*" });
  if (range) headers.set("range", range);

  const first = await fetch(downloadUrl(id), {
    headers,
    cache: "no-store",
    redirect: "follow",
  });

  if (!isHtml(first)) return first;

  // Large Drive files answer with an interstitial that carries a confirm
  // token. Ask once more with that token before giving up.
  const token = confirmToken(await first.text());
  if (!token) {
    throw new Error("Drive returned an HTML page instead of a PDF.");
  }

  return fetch(downloadUrl(id, token), {
    headers,
    cache: "no-store",
    redirect: "follow",
  });
}

function remember(id: string, file: CachedFile) {
  const previous = files.get(id);
  if (previous) cachedBytes -= previous.data.byteLength;
  files.delete(id);
  files.set(id, file);
  cachedBytes += file.data.byteLength;

  while (cachedBytes > MAX_CACHE_BYTES) {
    const oldest = files.keys().next().value;
    if (oldest === undefined || oldest === id) break;
    const dropped = files.get(oldest);
    files.delete(oldest);
    if (dropped) cachedBytes -= dropped.data.byteLength;
  }
}

/**
 * Downloads a whole PDF once. PDF.js issues several byte-range requests while
 * it indexes a scanned book; serving them from one buffered copy removes the
 * repeated Drive round-trips that made a cold page take several seconds.
 */
function loadFile(id: string) {
  const cached = files.get(id);
  if (cached) {
    // Refresh insertion order so the LRU keeps recently read books.
    files.delete(id);
    files.set(id, cached);
    return Promise.resolve(cached);
  }

  const pending = inflight.get(id);
  if (pending) return pending;

  const promise = (async () => {
    const upstream = await fetchDrive(id, null);
    if (!upstream.ok && upstream.status !== 206) {
      upstream.body?.cancel();
      throw new Error("Drive tidak mengirim berkas PDF.");
    }
    if (isHtml(upstream)) {
      upstream.body?.cancel();
      throw new Error("Drive tidak mengirim berkas PDF.");
    }

    const declared = Number(upstream.headers.get("content-length") ?? "0");
    if (declared > MAX_FILE_BYTES) {
      upstream.body?.cancel();
      throw new FileTooLargeError("Berkas PDF terlalu besar untuk di-cache.");
    }

    const data = new Uint8Array(await upstream.arrayBuffer());
    if (data.byteLength > MAX_FILE_BYTES) {
      throw new FileTooLargeError("Berkas PDF terlalu besar untuk di-cache.");
    }
    if (!looksLikePdf(data)) {
      throw new Error("Drive tidak mengirim berkas PDF.");
    }

    const file: CachedFile = {
      data,
      etag: upstream.headers.get("etag"),
      lastModified: upstream.headers.get("last-modified"),
    };
    remember(id, file);
    return file;
  })();

  inflight.set(id, promise);
  promise.then(
    () => inflight.delete(id),
    () => inflight.delete(id),
  );
  return promise;
}

type ByteRange = { start: number; end: number };

/** Parses a single `bytes=` range; returns null for none and "invalid" for 416. */
function parseRange(header: string | null, size: number): ByteRange | null | "invalid" {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match) return "invalid";

  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") return "invalid";

  let start: number;
  let end: number;

  if (rawStart === "") {
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === "" ? size - 1 : Number(rawEnd);
  }

  if (!Number.isFinite(start) || !Number.isFinite(end)) return "invalid";
  if (start > end || start >= size) return "invalid";

  return { start, end: Math.min(end, size - 1) };
}

const CACHE_HEADERS = {
  "content-type": "application/pdf",
  "cache-control":
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  "accept-ranges": "bytes",
  "x-content-type-options": "nosniff",
} as const;

function serveFile(request: NextRequest, file: CachedFile) {
  const size = file.data.byteLength;
  const range = parseRange(request.headers.get("range"), size);

  if (range === "invalid") {
    return new Response(null, {
      status: 416,
      headers: {
        ...CACHE_HEADERS,
        "content-range": `bytes */${size}`,
      },
    });
  }

  const headers = new Headers(CACHE_HEADERS);
  if (file.etag) headers.set("etag", file.etag);
  if (file.lastModified) headers.set("last-modified", file.lastModified);

  if (range) {
    const body = file.data.subarray(range.start, range.end + 1);
    headers.set("content-range", `bytes ${range.start}-${range.end}/${size}`);
    headers.set("content-length", String(body.byteLength));
    return new Response(body, { status: 206, headers });
  }

  headers.set("content-length", String(size));
  return new Response(file.data, { status: 200, headers });
}

/** Streaming fallback for PDFs too large to buffer in memory. */
async function streamRange(request: NextRequest, id: string) {
  let upstream: Response;
  try {
    upstream = await fetchDrive(id, request.headers.get("range"));
  } catch {
    return new Response("Berkas PDF tidak bisa diambil dari Drive.", {
      status: 502,
    });
  }

  if (!upstream.ok && upstream.status !== 206) {
    upstream.body?.cancel();
    return new Response("Berkas PDF tidak ditemukan di Drive.", {
      status: upstream.status === 404 ? 404 : 502,
    });
  }

  if (isHtml(upstream)) {
    upstream.body?.cancel();
    return new Response("Drive tidak mengirim berkas PDF.", { status: 502 });
  }

  const headers = new Headers(CACHE_HEADERS);

  for (const name of [
    "content-length",
    "content-range",
    "etag",
    "last-modified",
  ]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  });
}

/**
 * Serves a public Google Drive PDF as `application/pdf` with range support so
 * PDF.js can page through a scanned book without the Drive viewer iframe.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!DRIVE_ID.test(id)) {
    return new Response("ID berkas PDF tidak valid.", { status: 400 });
  }

  try {
    return serveFile(request, await loadFile(id));
  } catch (error) {
    if (error instanceof FileTooLargeError) {
      return streamRange(request, id);
    }
    return new Response("Berkas PDF tidak bisa diambil dari Drive.", {
      status: 502,
    });
  }
}
