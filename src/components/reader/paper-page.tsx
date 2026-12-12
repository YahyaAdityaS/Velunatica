import type { ReactNode } from "react";
import type { Book, Highlight, PaperTheme } from "@/lib/types";
import { cn } from "@/lib/utils";
import styles from "./reader.module.css";

type PaperPageProps = {
  book: Book;
  pageIndex: number;
  side: "left" | "right" | "single";
  paperTheme: PaperTheme;
  highlights: Highlight[];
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
      const index = rest.indexOf(highlight.text);
      if (index >= 0 && (bestIndex === -1 || index < bestIndex)) {
        bestIndex = index;
        best = highlight;
      }
    }

    if (!best) {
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

export function PaperPage({
  book,
  pageIndex,
  side,
  paperTheme,
  highlights,
  bookmarked,
}: PaperPageProps) {
  const page = book.pages[pageIndex];
  if (!page) return null;

  const startsChapter = Boolean(page.chapterTitle);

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
              {renderParagraph(text, highlights, paperTheme)}
            </p>
          ))}
        </div>

        <div className={styles.pageFoot} aria-hidden>
          <span>{book.title}</span>
          <span className={styles.footPage}>{pageIndex + 1}</span>
        </div>
      </div>
    </div>
  );
}
