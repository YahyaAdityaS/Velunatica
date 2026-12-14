import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBook } from "@/lib/catalog";
import { SiteShell } from "@/components/site-shell";
import { BookDetailView } from "@/components/book/book-detail-view";

export const instant = false;

type TabId = "ringkasan" | "penanda" | "catatan";

function normalizeTab(value: string | string[] | undefined): TabId {
  const tab = Array.isArray(value) ? value[0] : value;
  return tab === "penanda" || tab === "catatan" ? tab : "ringkasan";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) return { title: "Buku tidak ditemukan" };
  return {
    title: book.title,
    description: book.synopsis,
  };
}

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const book = await getBook(id);
  if (!book) notFound();

  return (
    <SiteShell>
      <BookDetailView book={book} initialTab={normalizeTab(tab)} />
    </SiteShell>
  );
}
