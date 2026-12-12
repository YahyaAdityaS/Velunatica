import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Velunatica, kembali ke pustaka"
      className={cn(
        "inline-flex items-baseline gap-[1px] font-display text-[19px] font-semibold leading-none tracking-[-0.045em] text-fg",
        className,
      )}
    >
      Velunatica<span className="text-accent">.</span>
    </Link>
  );
}
