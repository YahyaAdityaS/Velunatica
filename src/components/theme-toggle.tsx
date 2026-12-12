"use client";

import { MoonStars, Sun } from "@phosphor-icons/react";
import { useLibrary } from "@/lib/store";

export function ThemeToggle({ className }: { className?: string }) {
  const { appTheme, toggleAppTheme } = useLibrary();
  const nextMode = appTheme === "dark" ? "terang" : "gelap";

  return (
    <button
      type="button"
      onClick={toggleAppTheme}
      className={`icon-btn ${className ?? ""}`}
      aria-label={`Ganti ke tema ${nextMode}`}
      title={`Ganti ke tema ${nextMode}`}
    >
      {appTheme === "dark" ? (
        <Sun size={19} weight="regular" />
      ) : (
        <MoonStars size={19} weight="regular" />
      )}
    </button>
  );
}
