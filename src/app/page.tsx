import { SiteShell } from "@/components/site-shell";
import { Hero } from "@/components/home/hero";
import { Shelf } from "@/components/home/shelf";
import { LatestHighlights } from "@/components/home/latest-highlights";

export default function HomePage() {
  return (
    <SiteShell>
      <Hero />
      <Shelf />
      <LatestHighlights />
    </SiteShell>
  );
}
