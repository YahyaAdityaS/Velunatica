import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBook } from "@/lib/catalog";
import { clamp } from "@/lib/utils";
import { ReaderView } from "@/components/reader/reader-view";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) return { title: "Buku tidak ditemukan" };
  return {
    title: `Baca ${book.title}`,
    description: book.synopsis,
  };
}

export default async function ReaderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const { page } = await searchParams;
  const book = await getBook(id);
  if (!book) notFound();

  const raw = Array.isArray(page) ? page[0] : page;
  const hasPage = raw !== undefined && raw !== "";
  const parsed = Number.parseInt(raw ?? "", 10);
  const initialPage = hasPage
    ? clamp(Number.isFinite(parsed) ? parsed : 1, 1, book.pages.length)
    : null;

  return (
    <ReaderView
      key={initialPage ?? "resume"}
      book={book}
      initialPage={initialPage}
    />
  );
}
