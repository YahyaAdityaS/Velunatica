"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import type { Book } from "@/lib/types";

type CatalogContextValue = {
  books: Book[];
  featuredBookId: string;
  getBook: (id: string) => Book | undefined;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({
  books,
  featuredBookId,
  children,
}: {
  books: Book[];
  featuredBookId: string;
  children: ReactNode;
}) {
  const value = useMemo<CatalogContextValue>(
    () => ({
      books,
      featuredBookId,
      getBook: (id) => books.find((book) => book.id === id),
    }),
    [books, featuredBookId],
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error("useCatalog must be used inside CatalogProvider");
  }
  return context;
}
