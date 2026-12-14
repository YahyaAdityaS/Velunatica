import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import {
  Bricolage_Grotesque,
  Instrument_Sans,
  Newsreader,
} from "next/font/google";
import { LibraryProvider } from "@/lib/store";
import { getCatalog, type Catalog } from "@/lib/catalog";
import { CatalogProvider } from "@/components/catalog-provider";
import { AppShellSkeleton } from "@/components/skeletons";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  // Ganti dengan domain asli saat sudah di-deploy ke production
  metadataBase: new URL("https://velunatica.vercel.app/"),
  title: {
    default: "Velunatica — Ruang Baca & Arsip Pribadi",
    template: "%s — Velunatica",
  },
  description:
    "Ruang baca pribadi kurasi dengan tata letak buku tiga dimensi, penanda warna, catatan halaman, dan sinkronisasi lintas perangkat.",
  applicationName: "Velunatica",
  keywords: [
    "Velunatica",
    "velunatica",
    "ruang baca pribadi",
    "digital reader",
    "rak buku digital",
    "catatan bacaan",
    "bookmark buku",
  ],
  authors: [{ name: "Velunatica" }],
  creator: "Velunatica",
  publisher: "Velunatica",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: "Velunatica",
    title: "Velunatica — Ruang Baca & Arsip Pribadi",
    description:
      "Ruang baca pribadi kurasi dengan tata letak buku tiga dimensi, penanda warna, catatan halaman, dan sinkronisasi lintas perangkat.",
    images: [
      {
        url: "/velu-banner.jpeg", // Disarankan pakai gambar banner/OG 1200x630px di folder public
        width: 1200,
        height: 630,
        alt: "Velunatica — Ruang Baca & Arsip Pribadi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Velunatica — Ruang Baca & Arsip Pribadi",
    description:
      "Ruang baca pribadi kurasi dengan tata letak buku tiga dimensi, penanda warna, dan catatan halaman.",
    images: ["/velu-banner.jpeg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/velu-final.png",
    shortcut: "/velu-final.png",
    apple: "/velu-final.png",
  },
  verification: {
    google: "Lda4PjCzGoNecEjUjuk46YwhwW_zdF1v2QNYTeC0ilc",
  },
};

const themeScript = `
(function () {
  try {
    var stored = null;
    var raw = localStorage.getItem("velunatica:state:v1");
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && (parsed.appTheme === "light" || parsed.appTheme === "dark")) {
          stored = parsed.appTheme;
        }
      } catch (error) {}
    }
    if (!stored) {
      var legacy = localStorage.getItem("velunatica:app-theme");
      if (legacy === "light" || legacy === "dark") stored = legacy;
    }
    var theme = stored
      ? stored
      : (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    document.documentElement.dataset.theme = theme;
  } catch (error) {
    document.documentElement.dataset.theme = "dark";
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${bricolage.variable} ${instrument.variable} ${newsreader.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-bg font-sans text-fg antialiased">
        <Suspense fallback={<AppShellSkeleton />}>
          <CatalogGate>{children}</CatalogGate>
        </Suspense>
      </body>
    </html>
  );
}

/**
 * Resolves the catalog inside a Suspense boundary so a cold load streams the
 * wireframe shell instead of prerendering (or briefly showing) demo books.
 */
async function CatalogGate({ children }: { children: ReactNode }) {
  let catalog: Catalog;

  try {
    catalog = await getCatalog();
  } catch {
    return <CatalogUnavailable />;
  }

  return (
    <CatalogProvider
      books={catalog.books}
      featuredBookId={catalog.featuredBookId}
    >
      <LibraryProvider>{children}</LibraryProvider>
    </CatalogProvider>
  );
}
