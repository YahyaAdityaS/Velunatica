import type { CSSProperties, ReactNode } from "react";
import type { Book, Highlight, PaperTheme } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ScannedPdfPage } from "./scanned-pdf-page";
import styles from "./reader.module.css";

type PaperPageProps = {
  book: Book;
  pageIndex: number;
  side: "left" | "right" | "single";
  paperTheme: PaperTheme;
  highlights: Highlight[];
  pins: Highlight[];
  bookmarked: boolean;
};

function renderParagraph(
  text: string,
  highlights: Highlight[],
  paperTheme: PaperTheme,
): ReactNode {
  if (highlights.length === 0) return text;

  const parts: ReactNode[] = [];
  let rest = text;
  let key = 0;

  while (rest.length > 0) {
    let bestIndex = -1;
    let best: Highlight | null = null;

    for (const highlight of highlights) {
      const needle = highlight.text ?? "";
      if (!needle) continue;
      const index = rest.indexOf(needle);
      if (index >= 0 && (bestIndex === -1 || index < bestIndex)) {
        bestIndex = index;
        best = highlight;
      }
    }

    if (!best || !best.text) {
      parts.push(rest);
      break;
    }

    if (bestIndex > 0) {
      parts.push(rest.slice(0, bestIndex));
    }

    parts.push(
      <mark
        key={`mark-${key}`}
        className={styles.paragraphMark}
        style={{
          backgroundColor:
            paperTheme === "malam" ? `${best.color}45` : `${best.color}bf`,
        }}
      >
        {rest.slice(bestIndex, bestIndex + best.text.length)}
      </mark>,
    );

    rest = rest.slice(bestIndex + best.text.length);
    key += 1;
  }

  return parts;
}

function footLabel(book: Book, pageIndex: number) {
  const printed = pageIndex + 1 - book.page_offset;
  return printed < 1 ? `Page ${pageIndex + 1}` : `${printed}`;
}

function ScanPage({
  book,
  pageIndex,
  side,
  paperTheme,
  pins,
  bookmarked,
}: PaperPageProps) {
  const previewable = book.drive_file_id.trim().length > 0;

  return (
    <div
      className={styles.paper}
      data-paper={paperTheme}
      data-side={side}
      data-page-index={pageIndex}
      data-scanned="true"
    >
      <div className={styles.scanFilter}>
        {previewable ? (
          <ScannedPdfPage book={book} pageIndex={pageIndex} />
        ) : (
          <div className={styles.surface}>
            <div className={styles.runningHead} aria-hidden>
              <span>{book.author}</span>
              <span>{book.title}</span>
            </div>

            <div className={styles.scanBody}>
              <span className={styles.scanStamp}>Pindai</span>
              <p className={styles.scanTitle}>Halaman hasil pindai</p>
              <div className={styles.scanRules} aria-hidden>
                {Array.from({ length: 8 }).map((_, index) => (
                  <span key={index} />
                ))}
              </div>
              <p className={styles.scanHint}>
                Halaman ini berupa gambar tanpa lapisan teks. Gunakan daftar isi
                atau tandai halaman untuk menyimpan catatan.
              </p>
            </div>

            <div className={styles.pageFoot} aria-hidden>
              <span>{book.title}</span>
              <span className={styles.footPage}>
                {footLabel(book, pageIndex)}
              </span>
            </div>
          </div>
        )}
      </div>

      {bookmarked ? <span className={styles.ribbon} aria-hidden /> : null}

      {pins.length > 0 ? (
        <div className={styles.pinLayer}>
          {pins.slice(0, 3).map((pin) => (
            <div
              key={pin.id}
              className={styles.pinNote}
              style={{ "--pin": pin.color } as CSSProperties}
            >
              <span className={styles.pinDot} aria-hidden />
              <span className={styles.pinText}>
                {pin.note || "Penanda halaman"}
              </span>
            </div>
          ))}
          {pins.length > 3 ? (
            <span className={styles.pinMore}>
              +{pins.length - 3} catatan lain
            </span>
          ) : null}
        </div>
      ) : null}

    </div>
  );
}

export function PaperPage(props: PaperPageProps) {
  const { book, pageIndex, side, paperTheme, highlights, bookmarked } = props;
  const page = book.pages[pageIndex];
  if (!page) return null;

  if (book.is_scanned) return <ScanPage {...props} />;

  const startsChapter = Boolean(page.chapterTitle);
  const textMarks = highlights.filter(
    (highlight) => highlight.type === "text" && Boolean(highlight.text),
  );

  return (
    <div
      className={styles.paper}
      data-paper={paperTheme}
      data-side={side}
      data-page-index={pageIndex}
    >
      <div className={styles.surface}>
        {bookmarked ? <span className={styles.ribbon} aria-hidden /> : null}

        <div className={styles.runningHead} aria-hidden>
          <span>{book.author}</span>
          <span>
            {startsChapter
              ? `${page.chapter} · ${page.chapterTitle}`
              : book.title}
          </span>
        </div>

        <div className={styles.pageBody}>
          {startsChapter ? (
            <header className={styles.chapterHead}>
              <p className={styles.chapterLabel}>Bab {page.chapter}</p>
              <h2 className={styles.chapterTitle}>{page.chapterTitle}</h2>
              <span className={styles.ornament} aria-hidden />
              {page.epigraph ? (
                <p className={styles.epigraph}>
                  &ldquo;{page.epigraph}&rdquo;
                </p>
              ) : null}
            </header>
          ) : null}

          {page.paragraphs.map((text, index) => (
            <p
              key={index}
              className={cn(
                styles.paragraph,
                index === 0 &&
                  (startsChapter || pageIndex === 0) &&
                  styles.firstParagraph,
              )}
            >
              {renderParagraph(text, textMarks, paperTheme)}
            </p>
          ))}
        </div>

        <div className={styles.pageFoot} aria-hidden>
          <span>{book.title}</span>
          <span className={styles.footPage}>
            {footLabel(book, pageIndex)}
          </span>
        </div>
      </div>
    </div>
  );
}
