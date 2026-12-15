"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Plus } from "@phosphor-icons/react";

type TabId = "tentang" | "faq";

const tabs: { id: TabId; label: string }[] = [
  { id: "tentang", label: "Tentang Ruang Baca" },
  { id: "faq", label: "Pertanyaan Umum" },
];

const features = [
  {
    index: "01",
    title: "Rak buku 3D",
    body: "Koleksi ditata seperti rak fisik. Sampul bisa diputar untuk melihat judul dari sisi lain tanpa meninggalkan halaman.",
  },
  {
    index: "02",
    title: "Penanda, catatan & waktu baca",
    body: "Simpan halaman, kutipan, catatan pendek, hingga durasi membaca aktif secara lokal untuk menjaga ritme tiap sesi.",
  },
  {
    index: "03",
    title: "Sinkron antar perangkat",
    body: "Posisi bacaan, bookmark, dan catatan mengikuti sesi yang sama, dari laptop sampai ponsel.",
  },
  {
    index: "04",
    title: "Tampilan halaman bersih",
    body: "Arsip pilihan dikurasi untuk meminimalkan watermark atau gangguan visual pada halaman, sehingga teks tetap jelas dan nyaman dibaca.",
  },
];

const faqs = [
  {
    question: "Apa itu Velunatica?",
    answer:
      "Velunatica adalah ruang baca dan arsip buku digital pribadi dengan tata letak rak buku 3D yang dilengkapi fitur penanda halaman, highlight teks, serta catatan bacaan.",
  },
  {
    question: "Dari mana asal buku-bukunya dan bagaimana penyimpanannya?",
    answer:
      "Koleksi buku dikurasi dari sumber digital yang tersedia di internet, lalu metadata katalog dan berkasnya dikelola serta disimpan secara terstruktur di layanan Google (Google Drive dan Google Sheets) agar akses tetap ringan dan mudah diperbarui.",
  },
  {
    question:
      "Apa itu fitur Sinkron Antar Perangkat dan bagaimana cara menggunakannya?",
    answer:
      "Fitur ini menyelaraskan posisi halaman terakhir, bookmark, dan catatan bacaan saat kamu berpindah perangkat (misalnya dari laptop ke ponsel). Untuk menggunakannya, cukup buka alamat web Velunatica yang sama di perangkat lain dan gunakan kode/sesi sinkronisasi yang sama agar progres otomatis dimuat.",
  },
  {
    question:
      "Apakah ada batas perangkat untuk sinkronisasi?",
    answer:
      "Tidak ada batasan jumlah perangkat untuk satu kunci, tetapi hindari mengedit bacaan yang sama secara bersamaan di lebih dari satu layar agar progres terbaru tidak tertimpa, serta simpan kunci hanya untuk perangkat pribadimu.",
  },
  {
    question:
      "Kenapa beberapa buku membutuhkan waktu muat lebih lama atau berformat pindaian?",
    answer:
      "Sebagian arsip merupakan dokumen pindaian (scanned PDF) atau berkas berukuran besar yang dimuat langsung dari penyimpanan awan, sehingga kecepatan buka dan tampilannya menyesuaikan ukuran berkas serta koneksi internet.",
  },
  {
    question: "Bagaimana dengan hak cipta dan kepemilikan buku di Velunatica?",
    answer:
      "Velunatica berfungsi semata-mata sebagai ruang baca dan arsip kurasi non-komersial. Seluruh hak cipta atas judul, sampul, dan isi buku sepenuhnya tetap menjadi milik penulis, penerbit, atau pemegang hak masing-masing. Jika ada pemegang hak yang menghendaki peninjauan atau penghapusan tautan arsip tertentu, permintaan dapat disampaikan melalui kontak pengelola.",
  },
];

function AboutTab() {
  return (
    <div>
      <p className="max-w-[46ch] font-serif text-[clamp(1.45rem,2.5vw,2rem)] leading-[1.45] tracking-[-0.01em] text-fg">
        Velunatica adalah ruang baca pribadi kurasi dengan tampilan rak buku 3D,
        penanda warna (highlight), penyimpanan bookmark, dan catatan halaman
        lintas perangkat. Situs ini dibangun untuk menghadirkan pengalaman
        membaca yang tenang, rapi, dan terfokus.
      </p>

      <div className="mt-10 divide-y divide-line border-t border-line">
        {features.map((feature) => (
          <div
            key={feature.index}
            className="grid gap-2 py-6 sm:grid-cols-[auto_1fr] sm:gap-6"
          >
            <span className="text-[11px] tabular-nums text-muted">
              {feature.index}
            </span>
            <div>
              <h2 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-fg">
                {feature.title}
              </h2>
              <p className="mt-1.5 max-w-[52ch] text-[13.5px] leading-[1.75] text-muted">
                {feature.body}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FaqTab() {
  const reduceMotion = useReducedMotion();
  // Click pins an answer open; hovering previews another answer and releases
  // back to the pinned one (or to all-closed when nothing is pinned).
  const [pinned, setPinned] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div className="border-t border-line">
      {faqs.map((item, index) => {
        const open = pinned === index || hovered === index;
        const panelId = `faq-panel-${index}`;
        return (
          <div
            key={item.question}
            className="group border-b border-line"
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") setHovered(index);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") {
                setHovered((current) => (current === index ? null : current));
              }
            }}
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => {
                if (pinned === index) {
                  setPinned(null);
                  setHovered((current) => (current === index ? null : current));
                } else {
                  setPinned(index);
                }
              }}
              className="flex w-full cursor-pointer items-start justify-between gap-5 py-6 text-left"
            >
              <span className="flex min-w-0 items-start gap-4">
                <span className="mt-1 text-[10.5px] tabular-nums text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-[16.5px] font-semibold leading-snug tracking-[-0.015em] text-fg transition-colors group-hover:text-accent sm:text-[18px]">
                  {item.question}
                </span>
              </span>
              <span
                className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  open
                    ? "border-line-strong text-fg"
                    : "border-line text-muted"
                }`}
              >
                <Plus
                  size={14}
                  className={`transition-transform duration-300 ${
                    open ? "rotate-45" : ""
                  }`}
                />
              </span>
            </button>

            <AnimatePresence initial={false}>
              {open ? (
                <motion.div
                  key="answer"
                  id={panelId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.26,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="overflow-hidden"
                >
                  <p className="max-w-[62ch] pb-7 pl-8 text-[13.5px] leading-[1.75] text-muted">
                    {item.answer}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export function TentangSection() {
  const [tab, setTab] = useState<TabId>("tentang");

  return (
    <section
      id="tentang"
      className="mx-auto mt-24 w-full max-w-350 scroll-mt-28 px-5 sm:px-8"
    >
      <header className="max-w-205">
        <p className="meta">Tentang Velunatica</p>
        <h2 className="display mt-3 text-[clamp(2.2rem,4vw,3.4rem)]">
          Tentang &amp; FAQ
        </h2>
        <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-muted">
          Ruang baca pribadi untuk menyimpan, menandai, dan melanjutkan bacaan
          tanpa distraksi. Kenali cara kerjanya, atau cari jawaban atas
          pertanyaan yang sering muncul.
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Tentang dan FAQ"
        className="mt-8 flex items-center gap-7 border-b border-line"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={active ? `panel-${item.id}` : undefined}
              onClick={() => setTab(item.id)}
              className={`relative -mb-px flex items-center gap-2 py-3.5 text-[13.5px] font-medium transition-colors ${
                active ? "text-fg" : "text-muted hover:text-fg"
              }`}
            >
              {item.label}
              {active ? (
                <motion.span
                  layoutId="tentang-tab-underline"
                  className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-accent"
                  transition={{ type: "spring", stiffness: 320, damping: 32 }}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        id={`panel-${tab}`}
        role="tabpanel"
        className="pt-8 sm:pt-10"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-16">
              <aside className="lg:sticky lg:top-28 lg:self-start">
                <p className="inline-block max-w-full bg-fg px-2.5 py-1 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-bg">
                  {tab === "tentang" ? "Tentang Ruang Baca" : "Pertanyaan Umum"}
                </p>
                <p className="mt-5 max-w-[34ch] text-[13.5px] leading-[1.75] text-muted">
                  {tab === "tentang"
                    ? "Rak, penanda, dan catatan yang menyatu dalam satu ruang baca—dibangun agar kamu tinggal fokus pada buku."
                    : "Jawaban singkat untuk hal yang paling sering ditanyakan tentang koleksi, sinkronisasi, dan hak cipta."}
                </p>
              </aside>

              <div>{tab === "tentang" ? <AboutTab /> : <FaqTab />}</div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
