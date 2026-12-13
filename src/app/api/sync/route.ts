import type { NextRequest } from "next/server";

const TIMEOUT_MS = 10000;
const MAX_STATE_CHARS = 45000;
const MIN_KEY_LENGTH = 16;

type UpstreamResult = {
  status: number;
  body: Record<string, unknown>;
};

function upstreamConfig() {
  const url = process.env.BOOKS_API_URL?.trim();
  const token = process.env.BOOKS_API_TOKEN?.trim() ?? "";
  return url ? { url, token } : null;
}

/**
 * Proxy to the Apps Script Web App. The Apps Script token stays on the server;
 * the browser only sends its sync key.
 */
async function callAppsScript(
  action: string,
  values: Record<string, unknown>,
): Promise<UpstreamResult> {
  const config = upstreamConfig();
  if (!config) {
    return {
      status: 503,
      body: { ok: false, error: "Sinkronisasi belum dikonfigurasi di server." },
    };
  }

  const endpoint = new URL(config.url);
  if (config.token) endpoint.searchParams.set("token", config.token);

  try {
    const response = await fetch(endpoint.toString(), {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({ action, ...values }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return {
        status: 502,
        body: { ok: false, error: "Respons sinkron tidak valid." },
      };
    }

    if (!data || typeof data !== "object") {
      return {
        status: 502,
        body: { ok: false, error: "Respons sinkron kosong." },
      };
    }

    return {
      status: response.ok ? 200 : 502,
      body: data as Record<string, unknown>,
    };
  } catch {
    return {
      status: 504,
      body: {
        ok: false,
        error: "Server sinkron tidak merespons. Coba lagi sebentar.",
      },
    };
  }
}

function syncKeyOf(request: NextRequest) {
  return (request.headers.get("x-sync-key") ?? "").trim();
}

export async function GET(request: NextRequest) {
  const key = syncKeyOf(request);
  if (key.length < MIN_KEY_LENGTH) {
    return Response.json(
      { ok: false, error: "Kunci sinkron tidak valid." },
      { status: 400 },
    );
  }

  const result = await callAppsScript("state.get", { userKey: key });
  return Response.json(result.body, { status: result.status });
}

export async function POST(request: NextRequest) {
  const key = syncKeyOf(request);
  if (key.length < MIN_KEY_LENGTH) {
    return Response.json(
      { ok: false, error: "Kunci sinkron tidak valid." },
      { status: 400 },
    );
  }

  let payload: { state?: unknown; expectedVersion?: unknown };
  try {
    payload = (await request.json()) as {
      state?: unknown;
      expectedVersion?: unknown;
    };
  } catch {
    return Response.json(
      { ok: false, error: "Body sinkron tidak valid." },
      { status: 400 },
    );
  }

  const state = payload.state;
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    return Response.json(
      { ok: false, error: "State sinkron tidak valid." },
      { status: 400 },
    );
  }

  const serialized = JSON.stringify(state);
  if (serialized.length > MAX_STATE_CHARS) {
    return Response.json(
      {
        ok: false,
        error:
          "Data sinkron terlalu besar. Hapus beberapa stabilo lama lalu coba lagi.",
      },
      { status: 413 },
    );
  }

  const parsedVersion = Number(payload.expectedVersion);
  const expectedVersion = Number.isFinite(parsedVersion) ? parsedVersion : 0;

  const result = await callAppsScript("state.put", {
    userKey: key,
    state,
    expectedVersion,
  });

  return Response.json(result.body, { status: result.status });
}
