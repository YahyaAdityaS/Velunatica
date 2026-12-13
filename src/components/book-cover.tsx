import type { Book, CoverMotif } from "@/lib/types";
import { genreShortLabel } from "@/lib/genres";
import { cn } from "@/lib/utils";

function Motif({
  motif,
  accent,
  ink,
}: {
  motif: CoverMotif;
  accent: string;
  ink: string;
}) {
  switch (motif) {
    case "sun":
      return (
        <>
          <div
            aria-hidden
            className="absolute -right-[16%] -top-[14%] aspect-square w-[76%] rounded-full"
            style={{
              background: `radial-gradient(circle at 32% 28%, ${accent}, ${accent}66 46%, transparent 72%)`,
              opacity: 0.9,
            }}
          />
          <div
            aria-hidden
            className="absolute right-[9%] top-[30%] h-px w-[44%]"
            style={{ background: ink, opacity: 0.38 }}
          />
          <div
            aria-hidden
            className="absolute right-[20%] top-[17%] size-[7%] rounded-full"
            style={{ background: ink, opacity: 0.5 }}
          />
        </>
      );
    case "wave":
      return (
        <>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              aria-hidden
              className="absolute left-[-12%] w-[128%] rounded-[50%] border"
              style={{
                top: `${48 + index * 9}%`,
                height: `${24 + index * 3}%`,
                borderColor: `${ink}38`,
                transform: `rotate(-6deg)`,
              }}
            />
          ))}
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-[45%]"
            style={{
              background: `linear-gradient(to top, rgba(0,0,0,.34), transparent)`,
            }}
          />
        </>
      );
    case "arc":
      return (
        <>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              aria-hidden
              className="absolute -left-[32%] aspect-square rounded-full border"
              style={{
                width: `${104 + index * 26}%`,
                bottom: `-${34 + index * 8}%`,
                borderColor: index === 0 ? `${accent}bb` : `${ink}2e`,
              }}
            />
          ))}
          <div
            aria-hidden
            className="absolute right-[12%] top-[18%] size-[5%] rounded-full"
            style={{ background: accent, opacity: 0.9 }}
          />
        </>
      );
    case "grid":
      return (
        <>
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-[58%]"
            style={{
              backgroundImage: `repeating-linear-gradient(0deg, ${ink}24 0 1px, transparent 1px 15px), repeating-linear-gradient(90deg, ${ink}24 0 1px, transparent 1px 15px)`,
              maskImage: "linear-gradient(to bottom, black, transparent)",
              WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
            }}
          />
          <div
            aria-hidden
            className="absolute right-[10%] top-[12%] size-[18%] rounded-full border"
            style={{ borderColor: `${accent}cc`, background: `${accent}22` }}
          />
        </>
      );
    case "fold":
      return (
        <>
          <div
            aria-hidden
            className="absolute -right-[24%] top-[6%] h-[52%] w-[84%] rotate-[16deg]"
            style={{
              background: accent,
              opacity: 0.28,
              clipPath: "polygon(0 0, 100% 20%, 76% 100%, 0 68%)",
            }}
          />
          <div
            aria-hidden
            className="absolute -left-[10%] bottom-[24%] h-[36%] w-[70%] -rotate-[12deg]"
            style={{
              border: `1px solid ${ink}3d`,
              clipPath: "polygon(0 12%, 100% 0, 82% 100%, 0 86%)",
            }}
          />
        </>
      );
    case "orbit":
      return (
        <>
          <div
            aria-hidden
            className="absolute right-[6%] top-[16%] aspect-square w-[54%] rounded-full border"
            style={{ borderColor: `${ink}4d` }}
          />
          <div
            aria-hidden
            className="absolute right-[28%] top-[38%] aspect-square w-[22%] rounded-full"
            style={{ background: accent, opacity: 0.85 }}
          />
          <div
            aria-hidden
            className="absolute right-[16%] top-[14%] size-[3.6%] rounded-full"
            style={{ background: ink, opacity: 0.85 }}
          />
          <div
            aria-hidden
            className="absolute right-[52%] top-[52%] h-px w-[34%] rotate-[-24deg]"
            style={{ background: `${ink}44` }}
          />
        </>
      );
    case "seed":
      return (
        <>
          {[
            [12, 18, 4],
            [30, 12, 2.4],
            [62, 22, 3.4],
            [78, 36, 2],
            [20, 42, 2.2],
            [48, 34, 4.6],
            [84, 56, 2.8],
            [34, 58, 1.8],
          ].map(([left, top, size], index) => (
            <span
              key={index}
              aria-hidden
              className="absolute rounded-full"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${size}%`,
                aspectRatio: "1",
                background: index % 3 === 0 ? accent : ink,
                opacity: index % 3 === 0 ? 0.9 : 0.38,
              }}
            />
          ))}
          <div
            aria-hidden
            className="absolute left-[10%] top-[16%] h-[52%] w-[52%] rounded-[50%] border border-dashed"
            style={{ borderColor: `${ink}33`, transform: "rotate(22deg)" }}
          />
        </>
      );
    case "stack":
      return (
        <>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              aria-hidden
              className="absolute rounded-[3px] border"
              style={{
                left: `${18 + index * 8}%`,
                top: `${12 + index * 9}%`,
                width: "58%",
                height: "40%",
                borderColor: index === 1 ? `${accent}aa` : `${ink}3a`,
                background: index === 1 ? `${accent}1f` : "transparent",
                transform: `rotate(${-8 + index * 4}deg)`,
              }}
            />
          ))}
        </>
      );
    default:
      return null;
  }
}

export function BookCover({
  book,
  className,
}: {
  book: Book;
  className?: string;
}) {
  const { palette } = book;
  const titleSize =
    book.title.length > 15
      ? "9.2cqw"
      : book.title.length > 11
        ? "10.8cqw"
        : "13cqw";

  return (
    <div
      className={cn(
        "relative isolate size-full overflow-hidden rounded-[6px]",
        className,
      )}
      style={{
        background: `linear-gradient(152deg, ${palette.from} 0%, ${palette.to} 100%)`,
        color: palette.ink,
        containerType: "inline-size",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,.26), inset 0 0 0 1px rgba(255,255,255,.09)",
      }}
    >
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background: `radial-gradient(120% 80% at 80% 0%, ${palette.accent}33, transparent 60%), linear-gradient(120deg, rgba(255,255,255,.14), transparent 42%, rgba(0,0,0,.2))`,
        }}
      />
      <Motif
        motif={book.motif}
        accent={palette.accent}
        ink={palette.ink}
      />
      <div
        aria-hidden
        className="absolute inset-[3.4cqw] rounded-[3px] border"
        style={{ borderColor: `${palette.ink}2b` }}
      />

      <div className="relative z-10 flex size-full flex-col p-[8cqw]">
        <div className="flex items-center justify-between">
          <span
            className="max-w-[64%] truncate font-sans text-[4.1cqw] font-semibold uppercase"
            style={{ letterSpacing: "0.19em", opacity: 0.72 }}
          >
            {genreShortLabel(book.genre)}
          </span>
          <span
            className="font-sans text-[4.1cqw] font-medium tabular-nums"
            style={{ opacity: 0.62 }}
          >
            {book.year}
          </span>
        </div>

        <div className="mt-auto">
          <div
            className="font-display font-semibold"
            style={{
              fontSize: titleSize,
              lineHeight: 0.92,
              letterSpacing: "-0.045em",
              textWrap: "balance",
            }}
          >
            {book.title}
          </div>
          <div
            className="my-[5.5cqw] h-px w-[26%]"
            style={{ background: `${palette.ink}59` }}
          />
          <p
            className="font-sans text-[4.6cqw] font-medium"
            style={{ opacity: 0.82, letterSpacing: "-0.005em" }}
          >
            {book.author}
          </p>
        </div>
      </div>

      {book.thumbnail_url ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 bg-cover bg-center"
          style={{
            backgroundImage: `url("${book.thumbnail_url.replace(/"/g, "%22")}")`,
          }}
        />
      ) : null}
    </div>
  );
}
