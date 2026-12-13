# Velunatica · Google Sheets + Apps Script

Folder ini berisi kode Apps Script dan skema spreadsheet untuk katalog dinamis
serta sinkronisasi progres baca.

## 1. Struktur spreadsheet

Buat satu spreadsheet dengan empat sheet. Nama sheet harus persis seperti ini
(huruf kecil): `books`, `toc`, `pages`, `state`.

`pages` dan `state` boleh kosong dulu — keduanya akan dipakai pada tahap
berikutnya.

### Sheet `books`

Baris pertama adalah header. Tempel baris ini ke A1:

```text
id	title	author	year	genre	synopsis	palette_from	palette_to	palette_ink	palette_accent	motif	thumbnail_drive_id	thumbnail_url	drive_file_id	is_scanned	page_offset	page_count	featured	status	sort_order
```

| Kolom | Wajib | Catatan |
| --- | --- | --- |
| `id` | Ya | Slug unik. Dipakai di URL, jangan diubah setelah dipakai. |
| `title` | Ya | |
| `author` | Ya | |
| `year` | Ya | Angka. |
| `genre` | Ya | Salah satu genre kanonik (lihat bawah). Nilai lain jadi `Lainnya`. |
| `synopsis` | Ya | |
| `palette_from` | Ya | Hex `#rrggbb`, fallback sampul. |
| `palette_to` | Ya | |
| `palette_ink` | Ya | |
| `palette_accent` | Ya | |
| `motif` | Ya | `sun`, `wave`, `arc`, `grid`, `fold`, `orbit`, `seed`, `stack`. |
| `thumbnail_drive_id` | Tidak | ID file PNG sampul di Drive. File harus **Anyone with the link**. |
| `thumbnail_url` | Tidak | URL gambar langsung; menang atas `thumbnail_drive_id`. |
| `drive_file_id` | Tidak | ID PDF; disimpan untuk tahap PDF asli. |
| `is_scanned` | Ya | `TRUE`/`FALSE`. |
| `page_offset` | Ya | `0` bila tidak ada front matter. |
| `page_count` | Ya untuk scanned | Jumlah halaman PDF. |
| `featured` | Tidak | `TRUE` untuk buku utama di hero. |
| `status` | Tidak | `draft` menyembunyikan baris. Default `published`. |
| `sort_order` | Tidak | Angka urutan rak. |

Genre kanonik:

```text
Novel
Cerpen & Antologi
Fantasi & Sci-Fi
Misteri & Thriller
Komik & Manga
Self-Improvement
Filsafat & Pemikiran
Teknologi & Desain
Bisnis & Keuangan
Sejarah & Biografi
Sains & Pengetahuan
Akademik & Bahasa
```

Alias umum (mis. `Novel pendek`, `Cerita pendek`, `sci-fi`) dinormalisasi
otomatis oleh aplikasi. Di luar daftar, genre menjadi `Lainnya`.

### Sheet `toc`

```text
book_id	order	title	pdf_page
```

`pdf_page` adalah **halaman PDF 1-based**, bukan halaman cetak. Aplikasi
menghitung label cetak dari `page_offset`.

### Sheet `pages` (opsional, tahap berikutnya)

```text
book_id	page_number	chapter	chapter_title	epigraph	paragraphs
```

`paragraphs` berupa JSON array string, atau paragraf yang dipisah baris kosong.

### Sheet `state`

```text
user_key	state_json	version	updated_at
```

Jangan diedit manual. Apps Script yang menulis baris ini.

## 2. Deploy Apps Script

1. Buka spreadsheet → **Extensions → Apps Script**.
2. Ganti isi `Code.gs` dengan file `apps-script/Code.gs` di repo ini.
3. Isi `CONFIG.TOKEN` dengan string acak panjang (minimal 32 karakter).
4. Biarkan `CONFIG.SPREADSHEET_ID` kosong jika script terikat ke spreadsheet.
5. **Deploy → New deployment → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Salin URL yang berakhiran `/exec`.
7. Tes di browser:

   ```text
   https://script.google.com/macros/s/XXXX/exec?action=catalog&token=TOKEN
   ```

   Harus muncul JSON, bukan halaman login.

Setiap kali `Code.gs` diubah, buka **Manage deployments → Edit → New version →
Deploy**.

## 3. Hubungkan ke Next.js

Isi `.env.local` di root proyek:

```env
BOOKS_API_URL=https://script.google.com/macros/s/XXXX/exec
BOOKS_API_TOKEN=token-yang-sama-dengan-CONFIG.TOKEN
```

Tanpa nilai ini, aplikasi tetap berjalan memakai katalog lokal dari
`src/lib/books.ts`. Token hanya dibaca di server dan tidak pernah dikirim ke
browser.

## 4. Alur data

```text
Google Sheets
   ↓  Apps Script /exec
Next.js server (validasi + cache, tag "catalog")
   ↓
CatalogProvider
   ↓
Rak, pencarian, detail, reader

localStorage (cache lokal)
   ↓  debounce 1.5 dtk
POST /api/sync
   ↓  token server
Apps Script doPost
   ↓
Sheet state
```

- Katalog berubah muncul dalam ~1 menit (`cacheLife("minutes")`).
- Kunci sinkron dibuat dari dialog awan di navigasi. Kunci yang sama dipakai di
  perangkat lain.
- `saved`, tema aplikasi, dan tema kertas tetap lokal.
- Bookmark dan stabilo yang dihapus memakai tombstone agar tidak muncul lagi
  di perangkat lain.
