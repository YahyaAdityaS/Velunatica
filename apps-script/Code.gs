/**
 * Velunatica · Google Apps Script Web App
 *
 * Deploy:
 *   1. Extensions → Apps Script, paste this file.
 *   2. Fill CONFIG.TOKEN with a long random string.
 *   3. Deploy → New deployment → Web app.
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   4. Copy the `/exec` URL into BOOKS_API_URL in `.env.local`.
 *
 * GET  ?action=catalog            → full catalog JSON
 * GET  ?action=book&id=nyala      → one book JSON
 * POST { action: "state.get" }    → reader state for a sync key
 * POST { action: "state.put" }    → write reader state with version check
 */

const CONFIG = {
  // Leave empty when the script is bound to the spreadsheet.
  SPREADSHEET_ID: "",
  // Must match BOOKS_API_TOKEN in `.env.local`.
  TOKEN: "GANTI_DENGAN_TOKEN_PANJANG",
  SHEETS: {
    books: "books",
    toc: "toc",
    pages: "pages",
    state: "state",
  },
};

const MAX_STATE_CHARS = 45000;
const STATE_HEADERS = ["user_key", "state_json", "version", "updated_at"];

/* ------------------------------- HTTP entry ------------------------------- */

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};

    if (CONFIG.TOKEN && params.token !== CONFIG.TOKEN) {
      return json_({ ok: false, error: "unauthorized" });
    }

    const action = params.action || "catalog";

    if (action === "book") {
      const book =
        buildBooks_().find((item) => item.id === params.id) || null;
      return json_({ ok: true, book: book });
    }

    if (action === "state.get") {
      return json_(readState_(text_(params.userKey)));
    }

    return json_({
      ok: true,
      version: 1,
      generatedAt: new Date().toISOString(),
      books: buildBooks_(),
    });
  } catch (error) {
    return json_({
      ok: false,
      error: String((error && error.message) || error),
    });
  }
}

function doPost(e) {
  try {
    const params = (e && e.parameter) || {};

    if (CONFIG.TOKEN && params.token !== CONFIG.TOKEN) {
      return json_({ ok: false, error: "unauthorized" });
    }

    const body = JSON.parse(
      (e && e.postData && e.postData.contents) || "{}",
    );
    const userKey = text_(body.userKey);

    if (!userKey || userKey.length < 16) {
      return json_({ ok: false, error: "invalid user key" });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(15000);

    try {
      if (body.action === "state.get") {
        return json_(readState_(userKey));
      }

      if (body.action === "state.put") {
        return json_(
          writeState_(userKey, body.state, number_(body.expectedVersion)),
        );
      }

      return json_({ ok: false, error: "unknown action" });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return json_({
      ok: false,
      error: String((error && error.message) || error),
    });
  }
}

function json_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

/* -------------------------------- catalog --------------------------------- */

function spreadsheet_() {
  return CONFIG.SPREADSHEET_ID
    ? SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
}

function readRows_(sheetName) {
  const sheet = spreadsheet_().getSheetByName(sheetName);
  if (!sheet) return [];

  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  const headers = values.shift().map((header) => String(header).trim());

  return values
    .filter((row) => row.some((cell) => String(cell).trim() !== ""))
    .map((row) => {
      const item = {};
      headers.forEach((header, index) => {
        if (!header) return;
        item[header] = row[index];
      });
      return item;
    });
}

function buildBooks_() {
  const tocByBook = readToc_();
  const pagesByBook = readPages_();

  return readRows_(CONFIG.SHEETS.books)
    .filter(
      (row) => text_(row.status || "published").toLowerCase() !== "draft",
    )
    .map((row) => {
      const id = text_(row.id);
      if (!id) return null;

      const isScanned = bool_(row.is_scanned);
      const pages = pagesByBook[id] || [];
      const pageCount = number_(row.page_count) || pages.length;

      const tocFromColumn = parseToc_(row.toc_json);
      const toc = tocFromColumn.length
        ? tocFromColumn
        : tocByBook[id] || [];

      return {
        id: id,
        title: text_(row.title),
        author: text_(row.author),
        year: year_(row.year),
        genre: text_(row.genre),
        synopsis: text_(row.synopsis),
        palette: {
          from: color_(row.palette_from, "#f26a3d"),
          to: color_(row.palette_to, "#a81f2a"),
          ink: color_(row.palette_ink, "#fff2e6"),
          accent: color_(row.palette_accent, "#ffc98f"),
        },
        motif: text_(row.motif) || "sun",
        thumbnail_url: thumbnail_(row.thumbnail_url, row.thumbnail_drive_id),
        drive_file_id: text_(row.drive_file_id),
        is_scanned: isScanned,
        page_offset: number_(row.page_offset),
        page_count: pageCount,
        toc: toc,
        pages:
          pages.length > 0
            ? pages
            : isScanned
              ? placeholderPages_(pageCount)
              : [],
        featured: bool_(row.featured),
        sort_order:
          text_(row.sort_order) === "" ? 9999 : number_(row.sort_order),
      };
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        a.sort_order - b.sort_order || a.title.localeCompare(b.title),
    );
}

function readToc_() {
  const result = {};

  readRows_(CONFIG.SHEETS.toc)
    .slice()
    .sort((a, b) => number_(a.order) - number_(b.order))
    .forEach((row) => {
      const bookId = text_(row.book_id);
      if (!bookId) return;

      if (!result[bookId]) result[bookId] = [];
      result[bookId].push({
        title: text_(row.title),
        pdf_page: number_(row.pdf_page),
      });
    });

  return result;
}

function readPages_() {
  const result = {};

  readRows_(CONFIG.SHEETS.pages)
    .slice()
    .sort((a, b) => number_(a.page_number) - number_(b.page_number))
    .forEach((row) => {
      const bookId = text_(row.book_id);
      if (!bookId) return;

      if (!result[bookId]) result[bookId] = [];

      const page = {
        paragraphs: parseParagraphs_(row.paragraphs),
      };

      if (text_(row.chapter)) page.chapter = text_(row.chapter);
      if (text_(row.chapter_title))
        page.chapterTitle = text_(row.chapter_title);
      if (text_(row.epigraph)) page.epigraph = text_(row.epigraph);

      result[bookId].push(page);
    });

  return result;
}

function parseToc_(value) {
  if (!value) return [];

  try {
    const parsed = JSON.parse(String(value));
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item) => ({
        title: text_(item && item.title),
        pdf_page: number_(item && item.pdf_page),
      }))
      .filter((item) => item.title && item.pdf_page > 0);
  } catch (error) {
    return [];
  }
}

function parseParagraphs_(value) {
  if (value === null || value === undefined || value === "") return [];

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  const raw = String(value).trim();

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean);
    }
  } catch (error) {
    // Not JSON: treat blank-line separated blocks as paragraphs.
  }

  return raw
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function placeholderPages_(count) {
  const total = Math.max(0, number_(count));
  const pages = [];

  for (let i = 0; i < total; i += 1) {
    pages.push({ paragraphs: [] });
  }

  return pages;
}

function thumbnail_(url, driveId) {
  const direct = text_(url);
  if (direct) return direct;

  const id = text_(driveId);
  return id
    ? "https://drive.google.com/thumbnail?id=" + id + "&sz=w1000"
    : "";
}

/* ------------------------------ reader state ------------------------------ */

function stateSheet_() {
  const ss = spreadsheet_();
  let sheet = ss.getSheetByName(CONFIG.SHEETS.state);

  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEETS.state);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(STATE_HEADERS);
  }

  return sheet;
}

function findStateRow_(values, userKey) {
  for (let i = 1; i < values.length; i += 1) {
    if (text_(values[i][0]) === userKey) return i;
  }
  return -1;
}

function readState_(userKey) {
  if (!userKey) return { ok: false, error: "invalid user key" };

  const sheet = stateSheet_();
  const values = sheet.getDataRange().getValues();
  const index = findStateRow_(values, userKey);

  if (index < 0) {
    return { ok: true, state: null, version: 0, updatedAt: null };
  }

  let state = null;
  try {
    state = JSON.parse(text_(values[index][1]) || "null");
  } catch (error) {
    state = null;
  }

  return {
    ok: true,
    state: state,
    version: number_(values[index][2]),
    updatedAt: values[index][3] || null,
  };
}

function writeState_(userKey, state, expectedVersion) {
  if (!state || typeof state !== "object") {
    return { ok: false, error: "invalid state" };
  }

  const serialized = JSON.stringify(state);
  if (serialized.length > MAX_STATE_CHARS) {
    return { ok: false, error: "state too large" };
  }

  const sheet = stateSheet_();
  const values = sheet.getDataRange().getValues();
  const index = findStateRow_(values, userKey);
  const currentVersion =
    index < 0 ? 0 : number_(values[index][2]);

  if (index >= 0 && expectedVersion !== currentVersion) {
    return {
      ok: false,
      error: "conflict",
      version: currentVersion,
      state: readState_(userKey).state,
    };
  }

  const nextVersion = currentVersion + 1;
  const updatedAt = new Date().toISOString();

  if (index >= 0) {
    sheet
      .getRange(index + 1, 1, 1, STATE_HEADERS.length)
      .setValues([[userKey, serialized, nextVersion, updatedAt]]);
  } else {
    sheet.appendRow([userKey, serialized, nextVersion, updatedAt]);
  }

  return { ok: true, version: nextVersion, updatedAt: updatedAt };
}

/* -------------------------------- helpers --------------------------------- */

function text_(value) {
  return value === null || value === undefined
    ? ""
    : String(value).trim();
}

function number_(value) {
  if (value === null || value === undefined || value === "") return 0;

  const parsed = Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function bool_(value) {
  if (value === true) return true;
  if (value === false) return false;

  const normalized = text_(value).toLowerCase();
  return (
    normalized === "true" ||
    normalized === "1" ||
    normalized === "ya" ||
    normalized === "yes"
  );
}

function color_(value, fallback) {
  const raw = text_(value);
  return /^#[0-9a-f]{6}$/i.test(raw) ? raw : fallback;
}

function year_(value) {
  if (value instanceof Date) return value.getFullYear();
  return number_(value);
}
