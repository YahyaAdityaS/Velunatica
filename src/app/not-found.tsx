import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

function BookGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="size-[52%] text-fg"
    >
      <path d="M12 6.5c-1.6-1.4-3.9-2-6.5-2H4v13h1.5c2.6 0 4.9.6 6.5 2 1.6-1.4 3.9-2 6.5-2H20v-13h-1.5c-2.6 0-4.9.6-6.5 2Z" />
      <path d="M12 6.5v13" />
    </svg>
  );
}

export default function NotFound() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[1400px] flex-col items-center px-5 pt-14 pb-6 text-center sm:px-8 sm:pt-24">
        <p className="meta">Tidak ditemukan</p>

        <div className="relative mt-7 flex items-center justify-center gap-1 sm:gap-3">
          <span
            aria-hidden
            className="display select-none text-[clamp(5rem,17vw,11rem)] leading-none text-fg/10"
          >
            4
          </span>

          <span className="relative flex size-[clamp(4.25rem,13vw,8.25rem)] items-center justify-center rounded-full border border-line-strong bg-surface shadow-[0_28px_60px_-44px_var(--shadow-ink)]">
            <span
              aria-hidden
              className="absolute inset-0 rounded-full opacity-70 blur-2xl"
              style={{
                background:
                  "radial-gradient(closest-side, var(--accent-soft), transparent 72%)",
              }}
            />
            <BookGlyph />
            <span
              aria-hidden
              className="absolute inset-[-7px] rounded-full border border-line"
            />
          </span>

          <span
            aria-hidden
            className="display select-none text-[clamp(5rem,17vw,11rem)] leading-none text-fg/10"
          >
            4
          </span>
        </div>

        <span className="sr-only">404</span>

        <h1 className="display mt-7 text-[clamp(1.85rem,3.4vw,2.8rem)]">
          Halaman ini tidak ada di rak.
        </h1>
        <p className="mx-auto mt-4 max-w-[46ch] text-[15px] leading-relaxed text-muted">
          Tautannya mungkin salah, atau halaman sudah dipindahkan. Kembali ke
          pustaka untuk memilih buku lain.
        </p>

        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link href="/" className="btn btn-primary">
            Kembali ke pustaka
          </Link>
          <Link href="/#catatan" className="btn btn-ghost">
            Lihat catatan
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}
