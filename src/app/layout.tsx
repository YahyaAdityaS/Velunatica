import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Instrument_Sans,
  Newsreader,
} from "next/font/google";
import { LibraryProvider } from "@/lib/store";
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
  title: {
    default: "Velunatica - Ruang baca pribadi",
    template: "%s - Velunatica",
  },
  description:
    "Rak buku pribadi dengan pengalaman membaca tiga dimensi, stabilo, dan penanda halaman.",
  icons: {
    icon: "/velu-final.png", // Ganti sesuai nama & lokasi file di dalam folder public
  },
};

const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem("velunatica:app-theme");
    var theme = stored === "light" || stored === "dark"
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
}: Readonly<{ children: React.ReactNode }>) {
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
      <body className="min-h-[100dvh] bg-bg font-sans text-fg antialiased">
        <LibraryProvider>{children}</LibraryProvider>
      </body>
    </html>
  );
}
