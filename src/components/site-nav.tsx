"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cloud,
  CloudArrowUp,
  CloudCheck,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { useLibrary } from "@/lib/store";
import { Logo } from "./logo";
import { SearchDialog } from "./search-dialog";
import { SyncDialog } from "./sync-dialog";
import { ThemeToggle } from "./theme-toggle";

const links = [
  { href: "/", label: "Pustaka" },
  { href: "/#catatan", label: "Catatan" },
  { href: "/#tentang", label: "Tentang" },
];

export function SiteNav() {
  const pathname = usePathname();
  const { syncStatus } = useLibrary();
  const [searchOpen, setSearchOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [catatanActive, setCatatanActive] = useState(false);
  const [tentangActive, setTentangActive] = useState(false);

  const SyncIcon =
    syncStatus === "synced"
      ? CloudCheck
      : syncStatus === "syncing"
        ? CloudArrowUp
        : Cloud;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (typing) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "/") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Highlight the nav item for the section currently crossing the top of the
  // reading area. Picking the last section that has passed the anchor line
  // keeps "Catatan" active while scrolling toward "Tentang".
  useEffect(() => {
    if (pathname !== "/") return;

    let frame = 0;
    const ANCHOR_LINE = 150;
    const update = () => {
      let active: string | null = null;
      for (const id of ["catatan", "tentang"]) {
        const section = document.getElementById(id);
        if (!section) continue;
        if (section.getBoundingClientRect().top <= ANCHOR_LINE) active = id;
      }
      setCatatanActive(active === "catatan");
      setTentangActive(active === "tentang");
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };

    const initial = window.setTimeout(update, 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onScroll);
    return () => {
      window.clearTimeout(initial);
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onScroll);
    };
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-3 h-24 bg-gradient-to-b from-bg via-bg/80 to-transparent"
      />
      <nav
        aria-label="Navigasi utama"
        className="glass relative mx-auto flex h-16 max-w-[1400px] items-center gap-2 rounded-full px-2.5 sm:px-4"
      >
        <Logo className="px-2 sm:px-1" />

        <div className="ml-4 hidden items-center gap-1 sm:flex">
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/" && !catatanActive && !tentangActive
                : link.href === "/#catatan"
                  ? pathname === "/" && catatanActive && !tentangActive
                  : link.href === "/#tentang"
                    ? pathname === "/" && tentangActive
                    : pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors ${
                  active
                    ? "bg-surface-2 text-fg"
                    : "text-muted hover:text-fg"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-10 items-center gap-2.5 rounded-full border border-line bg-surface-2/60 pl-3 pr-2 text-[13px] text-muted transition-colors hover:border-line-strong hover:text-fg md:flex md:w-[230px]"
            aria-label="Cari buku"
          >
            <MagnifyingGlass size={16} />
            <span className="flex-1 text-left">Cari buku</span>
            <span className="kbd">⌘K</span>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="icon-btn md:hidden"
            aria-label="Cari buku"
          >
            <MagnifyingGlass size={19} />
          </button>
          <button
            type="button"
            onClick={() => setSyncOpen(true)}
            className={`icon-btn relative ${
              syncStatus === "synced" ? "text-accent" : ""
            }`}
            aria-label="Sinkronisasi antar perangkat"
            title={
              syncStatus === "synced"
                ? "Tersinkron"
                : syncStatus === "syncing"
                  ? "Menyinkronkan…"
                  : "Sinkronisasi"
            }
          >
            <SyncIcon size={19} />
            {syncStatus === "error" ? (
              <span
                aria-hidden
                className="absolute right-2 top-2 size-1.5 rounded-full bg-[#e06a5a]"
              />
            ) : null}
          </button>
          <ThemeToggle />
        </div>
      </nav>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <SyncDialog open={syncOpen} onClose={() => setSyncOpen(false)} />
    </header>
  );
}
