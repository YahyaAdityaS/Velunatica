import type { CSSProperties } from "react";
import type { Book } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BookCover } from "./book-cover";
import styles from "./book-3d.module.css";

type Book3DProps = {
  book: Book;
  progress?: number;
  className?: string;
  interactive?: boolean;
  depthExtra?: number;
  yaw?: number;
  pitch?: number;
};

export function Book3D({
  book,
  progress = 0,
  className,
  interactive = true,
  depthExtra = 0,
  yaw = -16,
  pitch = 2.5,
}: Book3DProps) {
  // The closed book's page block and read line both follow the reading ratio.
  const ratio = Math.min(Math.max(progress, 0), 1);
  const depth = Math.round(depthExtra + 10 + ratio * 22);
  const style = {
    "--depth": `${depth}px`,
    "--spine-color": book.palette.from,
    "--ry": `${yaw}deg`,
    "--rx": `${pitch}deg`,
  } as CSSProperties;

  return (
    <div
      className={cn(styles.scene, interactive && styles.interactive, className)}
      style={style}
    >
      <div className={styles.object}>
        <div className={styles.back} aria-hidden />
        <div className={styles.spine} aria-hidden />
        <div className={styles.pages} aria-hidden>
          <span
            className={styles.readLine}
            style={{ bottom: `${ratio * 100}%` }}
          />
        </div>
        <div className={styles.topEdge} aria-hidden />
        <div className={styles.front}>
          <BookCover book={book} />
        </div>
      </div>
      <div className={styles.shadow} aria-hidden />
    </div>
  );
}
