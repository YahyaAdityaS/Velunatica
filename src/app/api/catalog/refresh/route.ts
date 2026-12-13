import { revalidateTag } from "next/cache";

/**
 * Forces the next catalog request to hit the Apps Script API again.
 *
 * `expire: 0` means the stale catalog is never served, so the `router.refresh()`
 * that follows this call blocks until the fresh sheet data is in place.
 */
export async function POST() {
  revalidateTag("catalog", { expire: 0 });
  return Response.json({ ok: true, refreshedAt: new Date().toISOString() });
}
