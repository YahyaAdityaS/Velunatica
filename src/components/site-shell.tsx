import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "./logo";
import { SiteNav } from "./site-nav";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <SiteNav />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <footer className="mx-auto mt-24 w-full max-w-[1400px] px-5 pb-8 sm:px-8">
        <div className="hairline" />
        <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-4">
            <Logo />
            <p className="text-[13px] text-muted">Ruang baca pribadi</p>
          </div>
          <div className="flex items-center gap-5 text-[12px] text-muted">
            <Link href="/" className="transition-colors hover:text-fg">
              Pustaka
            </Link>
            <Link
              href="/#catatan"
              className="transition-colors hover:text-fg"
            >
              Catatan
            </Link>
            <Link href="/#tentang" className="transition-colors hover:text-fg">
              Tentang
            </Link>
            <Link
              href="/pengaturan"
              className="transition-colors hover:text-fg"
            >
              Pengaturan
            </Link>
            <span className="tabular-nums">|</span>
            <span className="tabular-nums">2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
