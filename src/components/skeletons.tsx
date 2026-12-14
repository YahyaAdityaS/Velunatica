import { cn } from "@/lib/utils";

/** Neutral wireframe bar. Uses theme line tokens so it works in both modes. */
function Bar({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-full bg-line-strong/60 motion-reduce:animate-none",
        className,
      )}
    />
  );
}

/** Bigger surface block, for covers and cards. */
function Block({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-[14px] bg-line motion-reduce:animate-none",
        className,
      )}
    />
  );
}

const SHELF_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7];
const CHAPTER_SLOTS = [0, 1, 2, 3];

/**
 * Full-page wireframe shown while the catalog resolves on a cold load. It only
 * mirrors the homepage layout: no titles, authors, or numbers are invented.
 */
export function AppShellSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[100dvh] flex-col"
    >
      <span className="sr-only">Memuat katalog buku…</span>

      <div className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="glass mx-auto flex h-16 max-w-[1400px] items-center gap-4 rounded-full px-4">
          <Bar className="h-5 w-24" />
          <div className="ml-2 hidden items-center gap-3 sm:flex">
            <Bar className="h-3.5 w-14" />
            <Bar className="h-3.5 w-16" />
            <Bar className="h-3.5 w-14" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Bar className="hidden h-10 w-[230px] rounded-full md:block" />
            <Bar className="size-10" />
            <Bar className="size-10" />
          </div>
        </div>
      </div>

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-center gap-10 px-5 pb-14 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:pb-20">
          <div className="max-w-[560px]">
            <Bar className="h-3 w-32" />
            <div className="mt-5 space-y-3">
              <Bar className="h-12 w-[92%] rounded-[10px] sm:h-16" />
              <Bar className="h-12 w-[68%] rounded-[10px] sm:h-16" />
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Bar className="h-4 w-28" />
              <Bar className="h-4 w-24" />
            </div>
            <Bar className="mt-9 h-[5px] w-full max-w-[420px]" />
            <div className="mt-9 flex flex-wrap gap-3">
              <Bar className="h-12 w-36 rounded-full" />
              <Bar className="h-12 w-28 rounded-full" />
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[360px] pb-6">
            <Block className="aspect-[3/4.4] w-full rounded-[10px] shadow-[0_30px_60px_-40px_var(--shadow-ink)]" />
            <Block className="absolute inset-x-[-2%] bottom-0 h-1.5 rounded-full" />
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1400px] px-5 sm:px-8">
          <div className="border-t border-line pt-9 pb-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <Bar className="h-8 w-44 rounded-[8px]" />
                <Bar className="mt-3 h-3.5 w-52" />
              </div>
              <Bar className="h-11 w-full rounded-full sm:w-[300px]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-10">
            {SHELF_SLOTS.map((slot) => (
              <div key={slot}>
                <Block className="aspect-[3/4.4] w-full rounded-[8px]" />
                <Bar className="mt-5 h-4 w-3/4" />
                <Bar className="mt-2 h-3 w-1/2" />
                <Bar className="mt-4 h-px w-full" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

/** Wireframe for `/buku/[id]` while the book resolves on the server. */
export function BookDetailSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto w-full max-w-[1400px] px-5 pb-4 sm:px-8"
    >
      <span className="sr-only">Memuat detail buku…</span>

      <Bar className="mt-6 h-4 w-40" />

      <section className="mt-8 grid grid-cols-1 items-center gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
        <div className="relative flex justify-center py-6 sm:py-10">
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 h-[72%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-3xl"
            style={{
              background:
                "radial-gradient(closest-side, var(--accent-soft), transparent 70%)",
            }}
          />
          <Block className="relative aspect-[3/4.4] w-full max-w-[300px] rounded-[10px] sm:max-w-[340px]" />
        </div>

        <div>
          <Bar className="h-3.5 w-56" />
          <Bar className="mt-5 h-12 w-[88%] rounded-[10px] sm:h-16" />
          <Bar className="mt-5 h-4 w-40" />
          <div className="mt-7 max-w-[54ch] space-y-2.5">
            <Bar className="h-3.5 w-full" />
            <Bar className="h-3.5 w-[92%]" />
            <Bar className="h-3.5 w-[68%]" />
          </div>
          <Bar className="mt-8 h-[5px] w-full max-w-[440px]" />
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Bar className="h-12 w-36 rounded-full" />
            <Bar className="size-12 rounded-full" />
          </div>
          <div className="mt-10 grid max-w-[440px] grid-cols-3 gap-6 border-t border-line pt-6">
            {CHAPTER_SLOTS.slice(0, 3).map((slot) => (
              <div key={slot}>
                <Bar className="h-7 w-14 rounded-[6px]" />
                <Bar className="mt-2 h-3 w-16" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-16 border-t border-line pt-10 sm:mt-20">
        <div className="flex items-center gap-7 border-b border-line pb-3.5">
          <Bar className="h-4 w-20" />
          <Bar className="h-4 w-16" />
          <Bar className="h-4 w-16" />
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <Bar className="h-3 w-20" />
            <div className="mt-5 space-y-3">
              <Bar className="h-8 w-[90%] rounded-[8px]" />
              <Bar className="h-8 w-[64%] rounded-[8px]" />
            </div>
            <div className="mt-6 max-w-[52ch] space-y-2.5">
              <Bar className="h-3.5 w-full" />
              <Bar className="h-3.5 w-[78%]" />
            </div>
          </div>

          <div>
            <Bar className="h-3 w-24" />
            <div className="mt-4 space-y-4">
              {CHAPTER_SLOTS.map((slot) => (
                <div
                  key={slot}
                  className="flex items-center justify-between gap-4 border-b border-line pb-3.5"
                >
                  <Bar className="h-4 w-40" />
                  <Bar className="h-3 w-14" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const PAGE_LINES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

function PaperLine({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "h-2.5 animate-pulse rounded-full bg-[#241c13]/10 motion-reduce:animate-none",
        className,
      )}
    />
  );
}

/** Wireframe for `/baca/[id]`, kept outside `SiteShell` like the reader. */
export function ReaderSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[100dvh] flex-col bg-bg"
    >
      <span className="sr-only">Membuka buku…</span>

      <header className="flex items-center gap-4 px-5 py-4 sm:px-8">
        <Bar className="size-10" />
        <div className="min-w-0 flex-1">
          <Bar className="h-3.5 w-40" />
          <Bar className="mt-2 h-3 w-24" />
        </div>
        <Bar className="h-10 w-28 rounded-full" />
        <Bar className="size-10" />
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-6">
        <div className="grid w-full max-w-[1100px] overflow-hidden rounded-[18px] border border-line bg-paper shadow-[0_40px_80px_-60px_var(--shadow-ink)] md:grid-cols-2">
          {[0, 1].map((page) => (
            <div key={page} className="min-h-[58vh] p-8 sm:p-12">
              <div
                aria-hidden
                className="h-3 w-24 animate-pulse rounded-full bg-[#241c13]/12 motion-reduce:animate-none"
              />
              <div className="mt-8 space-y-3">
                {PAGE_LINES.slice(0, page === 0 ? 12 : 10).map((line) => (
                  <PaperLine
                    key={line}
                    className={line % 7 === 6 ? "w-3/5" : "w-full"}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <footer className="flex items-center justify-center gap-4 px-5 pb-6 pt-2">
        <Bar className="size-11 rounded-full" />
        <Bar className="h-3 w-24" />
        <Bar className="size-11 rounded-full" />
      </footer>
    </div>
  );
}
