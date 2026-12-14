import { SiteShell } from "@/components/site-shell";
import { BookDetailSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <SiteShell>
      <BookDetailSkeleton />
    </SiteShell>
  );
}
