import { SiteShell } from "@/components/site-shell";
import { Hero } from "@/components/home/hero";
import { Shelf } from "@/components/home/shelf";
import { LatestHighlights } from "@/components/home/latest-highlights";
import { TentangSection } from "@/components/about/tentang-section";

export default function HomePage() {
  return (
    <SiteShell>
      <Hero />
      <Shelf />
      <LatestHighlights />
      <TentangSection />
    </SiteShell>
  );
}
