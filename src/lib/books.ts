import type {
  Book,
  BookHighlights,
  BookPage,
  BookProgress,
  LibrarySeed,
} from "./types";

export const books: Book[] = [
  {
    id: "nyala",
    title: "Nyala",
    author: "Laras Ayuningtyas",
    year: 2024,
    genre: "Novel",
    synopsis:
      "Empat bab tentang api kecil yang menolak padam: lampu minyak di rumah nenek, sumbu lilin di malam tanpa listrik, dan keberanian yang tumbuh pelan-pelan di kota yang selalu berburu waktu.",
    palette: {
      from: "#f26a3d",
      to: "#a81f2a",
      ink: "#fff2e6",
      accent: "#ffc98f",
    },
    motif: "sun",
    drive_file_id: "1NyalaPdfVeluDrive0001",
    is_scanned: false,
    page_offset: 0,
    toc: [
      { title: "Bab Satu · Api Kecil", pdf_page: 1 },
      { title: "Bab Dua · Sumur", pdf_page: 4 },
      { title: "Bab Tiga · Hujan Pertama", pdf_page: 7 },
      { title: "Bab Empat · Pulang", pdf_page: 10 },
    ],
    pages: [
      {
        chapter: "Satu",
        chapterTitle: "Api Kecil",
        epigraph:
          "Untuk yang menyalakan lampu sebelum gelap benar-benar turun.",
        paragraphs: [
          "Nara tiba di rumah nenek menjelang magrib, saat listrik di kampung itu sudah tiga jam mati. Pintu kayu terbuka sebelum ia sempat mengetuk.",
          "Di ruang tengah, sebuah lampu minyak menyala di atas meja. Neneknya mengatakan listrik sering pergi belakangan ini, dan tidak ada yang benar-benar keberatan.",
        ],
      },
      {
        paragraphs: [
          "Nara meletakkan tasnya di kursi rotan. Debu jalan masih menempel di sepatu, dan ia sempat lupa bagaimana rumah ini berbau: kayu, kapur, dan asap lampu yang samar.",
          'Nenek menyodorkan teh. "Kota membuatmu lupa cara duduk," katanya. Nara tertawa, lalu benar-benar duduk, dan baru menyadari betapa lelah tubuhnya.',
        ],
      },
      {
        paragraphs: [
          "Malam itu mereka makan tanpa suara televisi. Hanya ada bunyi sendok, gesekan kursi, dan hujan yang mulai turun di atap seng.",
          "Nara menatap nyala lampu minyak. Api kecil itu bergerak setiap kali angin masuk dari celah jendela, tetapi tidak pernah benar-benar mati.",
        ],
      },
      {
        chapter: "Dua",
        chapterTitle: "Sumur",
        epigraph: "Yang dalam tidak selalu gelap.",
        paragraphs: [
          "Pagi-pagi Nenek mengajaknya ke sumur di belakang rumah. Tali timba sudah rapuh, dan katrol berderit seperti enggan bekerja.",
          "Nara menarik timba penuh air. Dinginnya menjalar sampai pergelangan, dan untuk sesaat ia merasa umurnya kembali sepuluh tahun.",
        ],
      },
      {
        paragraphs: [
          '"Dulu kamu takut sumur ini," kata Nenek. "Kamu bilang di bawahnya ada suara."',
          "Nara menoleh. Ia masih ingat suara itu, atau mungkin ia hanya mengingat rasa takutnya. Di kota, ketakutan datang dalam bentuk lain: tenggat, tagihan, notifikasi yang tak henti.",
        ],
      },
      {
        paragraphs: [
          "Mereka mencuci sayur di halaman. Nenek menyebut nama-nama tetangga yang sudah pindah, yang meninggal, yang lupa mengirim kabar.",
          "Nara mendengarkan. Di kota, kabar datang terlalu cepat. Di sini, kabar berjalan kaki, dan kadang tidak sampai.",
        ],
      },
      {
        chapter: "Tiga",
        chapterTitle: "Hujan Pertama",
        epigraph:
          "Hujan tidak pernah benar-benar pergi; ia hanya menunggu atap yang tepat.",
        paragraphs: [
          "Sore itu hujan turun deras. Listrik belum menyala, dan kampung menjadi gelap lebih cepat dari biasanya.",
          "Nenek menyalakan lampu minyak kedua. Nara duduk di ambang pintu, menonton air jatuh dari talang dan membentuk garis-garis di tanah.",
        ],
      },
      {
        paragraphs: [
          "Seorang anak tetangga datang berteduh, membawa buku tulis yang hampir basah. Ia minta izin mengerjakan PR di teras.",
          "Nara membantunya membaca. Anak itu tersenyum ketika satu soal akhirnya terjawab, dan Nara merasa ada sesuatu di dadanya yang ikut menyala.",
        ],
      },
      {
        paragraphs: [
          "Menjelang malam, hujan berhenti. Aroma tanah naik dari halaman, bercampur bau kayu bakar.",
          '"Pulang itu bukan soal kembali," kata Nenek tiba-tiba. "Pulang itu soal mengenali bau tanah yang tak pernah berubah." Nara tidak menjawab. Ia hanya menghirup dalam-dalam.',
        ],
      },
      {
        chapter: "Empat",
        chapterTitle: "Pulang",
        epigraph: "Sebagian api tidak perlu dilihat untuk tetap menyala.",
        paragraphs: [
          "Minggu pagi Nara bersiap kembali ke kota. Nenek membungkuskan kopi, singkong goreng, dan selembar doa yang tidak pernah ia ucapkan dengan suara keras.",
          'Di depan pintu, Nara memeluk neneknya lebih lama dari biasanya. Ia ingin mengatakan banyak hal, tetapi yang keluar hanya "Saya akan sering menelepon."',
        ],
      },
      {
        paragraphs: [
          "Bus datang tepat waktu. Dari jendela, Nara melihat rumah nenek mengecil, lalu hilang di balik tikungan.",
          "Ia membuka tas dan menemukan lampu minyak kecil yang dibungkus kain. Tidak ada catatan. Hanya sumbu baru dan sedikit minyak di dalamnya.",
        ],
      },
      {
        paragraphs: [
          "Di apartemen, listrik tidak pernah mati. Tetapi malam itu Nara mematikan semua lampu, menyalakan lampu minyak di meja, dan duduk menulis.",
          "Api kecil itu bergerak, seperti ingat sesuatu. Di luar, kota terus menyala. Di dalam, satu nyala cukup.",
        ],
      },
    ],
  },
  {
    id: "peta-pulang",
    title: "Peta Pulang",
    author: "Banyu Pratama",
    year: 2022,
    genre: "Novel",
    synopsis:
      "Seorang pembuat peta kehilangan arah di kotanya sendiri. Ia menelusuri gang, dermaga, dan nama jalan lama untuk menemukan satu tempat yang tidak pernah tergambar di kertas mana pun.",
    palette: {
      from: "#12706b",
      to: "#082e33",
      ink: "#e6f6ef",
      accent: "#84dbc4",
    },
    motif: "wave",
    drive_file_id: "1PetaPulangPdfVeluDrive02",
    is_scanned: false,
    page_offset: 0,
    toc: [
      { title: "Bab Satu · Kota yang Salah", pdf_page: 1 },
      { title: "Bab Dua · Nama Lama", pdf_page: 4 },
    ],
    pages: [
      {
        chapter: "Satu",
        chapterTitle: "Kota yang Salah",
        epigraph:
          "Semua peta bohong, kata ayahnya dulu. Yang jujur hanya langkah kaki.",
        paragraphs: [
          "Bima menggambar peta sejak kecil, tetapi ia selalu tersesat di kotanya sendiri. Gang-gang berubah nama, dermaga berpindah, dan jalan yang dulu ia hafal kini berakhir di tembok beton.",
          'Hari itu ia membeli peta lama di pasar loak. Di sudut kertas, seseorang menulis: "Jangan cari jalan pulang. Cari yang membuatmu berhenti."',
        ],
      },
      {
        paragraphs: [
          "Ia mengikuti peta itu ke utara. Melewati toko roti yang tutup, jembatan yang catnya mengelupas, dan deretan rumah yang berbau garam.",
          "Di setiap persimpangan, ia menandai tempat yang membuatnya berhenti. Sebuah pohon. Sebuah bangku. Seorang lelaki yang menjual es kelapa sambil bersenandung.",
        ],
      },
      {
        paragraphs: [
          "Menjelang senja, ia sampai di dermaga kecil yang tidak ada di peta barunya. Perahu-perahu bersandar, dan air memantulkan langit berwarna jingga.",
          'Seorang nelayan menyapanya seperti sudah lama mengenal. "Kamu anak Pak Hasan, bukan?" Bima mengangguk, terkejut karena namanya masih tersimpan di sini.',
        ],
      },
      {
        chapter: "Dua",
        chapterTitle: "Nama Lama",
        epigraph: "Yang hilang tidak selalu pergi.",
        paragraphs: [
          "Nelayan itu bercerita bahwa ayah Bima dulu sering memancing di ujung dermaga. Ia menunjukkan sebuah batu bertuliskan inisial, hampir tertutup lumut.",
          "Bima duduk di batu itu sampai lampu-lampu perahu menyala. Ia membuka peta dan menambahkan satu titik yang selama ini tidak pernah ia berani gambar: rumah.",
        ],
      },
      {
        paragraphs: [
          "Malam itu ia pulang lewat jalan yang sama, tetapi semuanya terasa berbeda. Toko roti masih tutup, jembatan masih lusuh, tetapi ia tidak lagi merasa asing.",
          'Di depan pintu, ibunya bertanya dari mana saja. Bima meletakkan peta basah di meja. "Saya mencari jalan pulang," katanya. "Ternyata cuma perlu berhenti."',
        ],
      },
      {
        paragraphs: [
          "Sejak itu, Bima menggambar peta dengan cara lain. Bukan jalan tercepat, melainkan tempat-tempat yang layak disinggahi.",
          'Peta-petanya dijual di pasar loak. Di sudut setiap kertas, ia menulis kalimat yang sama: "Jangan cari jalan pulang. Cari yang membuatmu berhenti."',
        ],
      },
    ],
  },
  {
    id: "orkestra-hujan",
    title: "Orkestra Hujan",
    author: "Mahesa Adiwangsa",
    year: 2021,
    genre: "Novel",
    synopsis:
      "Di kota yang hujan sepanjang tahun, seorang pemain biola kedua memimpin orkestra dadakan di halte bus. Setiap tetes air menjadi not, setiap penumpang menjadi penonton.",
    palette: {
      from: "#2c4bbd",
      to: "#101a4a",
      ink: "#e9edff",
      accent: "#a5b8ff",
    },
    motif: "arc",
    drive_file_id: "1OrkestraHujanPdfVelu003",
    is_scanned: false,
    page_offset: 0,
    toc: [
      { title: "Bab Satu · Biola Kedua", pdf_page: 1 },
      { title: "Bab Dua · Penonton", pdf_page: 4 },
    ],
    pages: [
      {
        chapter: "Satu",
        chapterTitle: "Biola Kedua",
        epigraph: "Hujan tidak pernah minta izin untuk menjadi musik.",
        paragraphs: [
          "Di kota ini, hujan datang setiap sore. Orang-orang membuka payung, mempercepat langkah, dan melupakan bahwa hal-hal kecil bisa terdengar indah.",
          "Arun adalah pemain biola kedua di orkestra kota. Ia tidak pernah duduk di baris depan, tetapi ia tahu persis kapan hujan akan turun dari cara penonton menoleh ke jendela.",
        ],
      },
      {
        paragraphs: [
          "Suatu sore, hujan turun saat latihan. Atap gedung bocor, dan aliran air jatuh tepat di tengah panggung.",
          "Konduktor menghentikan musik. Arun tetap memainkan bagiannya, pelan-pelan, mengikuti irama tetes air. Satu per satu pemusik lain ikut.",
        ],
      },
      {
        paragraphs: [
          "Mereka memindahkan latihan ke halte bus di seberang. Penumpang yang menunggu awalnya bingung, lalu diam, lalu menutup payung.",
          "Arun memainkan melodi yang ia tulis sendiri. Tidak ada yang meminta, tetapi malam itu halte menjadi ruang konser paling jujur yang pernah ia kenal.",
        ],
      },
      {
        chapter: "Dua",
        chapterTitle: "Penonton",
        epigraph: "Setiap orang membawa hujan masing-masing.",
        paragraphs: [
          "Seorang ibu menangis di bangku halte. Ia bilang lagu itu mengingatkannya pada suaminya yang dulu sering memutar radio di dapur.",
          "Arun tidak bertanya. Ia hanya memainkan lagu itu sekali lagi, sedikit lebih pelan, sampai bus yang ditunggu ibu itu datang.",
        ],
      },
      {
        paragraphs: [
          "Sejak itu, setiap sore hujan, orang-orang mulai berkumpul di halte. Ada yang membawa kopi, ada yang membawa anak, ada yang hanya ingin duduk.",
          "Orkestra kota tetap tampil di gedung besar. Tetapi Arun selalu pulang lewat halte, dan kadang ia berhenti untuk memainkan satu lagu.",
        ],
      },
      {
        paragraphs: [
          "Pada konser musim panas, konduktor memanggil Arun ke baris depan. Ia memainkan biola keduanya, dan untuk pertama kalinya seluruh gedung mendengar suara yang selama ini tersembunyi di belakang.",
          "Di luar, tidak hujan. Tetapi Arun tetap menutup mata, dan mendengar tetes air di halte, satu per satu, seperti tepuk tangan.",
        ],
      },
    ],
  },
  {
    id: "kamar-07",
    title: "Kamar 07",
    author: "Nadia Sarwono",
    year: 2025,
    genre: "Cerpen & Antologi",
    synopsis:
      "Sebuah kamar hotel di tepi pantai menyimpan surat-surat dari tamu yang datang dan pergi. Ketika tamu kesepuluh membuka laci, ia menemukan namanya sudah tertulis di sana.",
    palette: {
      from: "#bf1f4d",
      to: "#5c0c28",
      ink: "#ffe9f0",
      accent: "#ff9db8",
    },
    motif: "grid",
    drive_file_id: "1Kamar07PdfVeluDrive00004",
    is_scanned: false,
    page_offset: 0,
    toc: [
      { title: "Bab Satu · Laci", pdf_page: 1 },
      { title: "Bab Dua · Pagi", pdf_page: 4 },
    ],
    pages: [
      {
        chapter: "Satu",
        chapterTitle: "Laci",
        epigraph:
          "Setiap kamar menyimpan tamu yang belum benar-benar pergi.",
        paragraphs: [
          "Kamar 07 berada di ujung koridor hotel tua di tepi pantai. Kuncinya berat, jendelanya menghadap laut, dan laci meja belajarnya selalu sedikit terbuka.",
          'Tamu kesepuluh tahun itu membuka laci dan menemukan tumpukan surat. Semua tanpa alamat, semuanya dimulai dengan: "Kepada yang menginap setelah saya."',
        ],
      },
      {
        paragraphs: [
          "Surat pertama ditulis seorang pelaut. Ia bercerita tentang badai yang membuatnya berjanji tidak akan melaut lagi, lalu berlayar lagi keesokan paginya.",
          'Surat kedua dari seorang guru yang menulis daftar murid-muridnya. Di bawah daftar itu: "Saya lupa nama tiga orang. Tolong ingatkan saya."',
        ],
      },
      {
        paragraphs: [
          "Tamu kesepuluh membaca sampai tengah malam. Di antara surat-surat itu, ia menemukan satu amplop bertuliskan namanya sendiri.",
          'Isinya hanya satu kalimat: "Kamu akan menginap di sini karena alasan yang belum berani kamu akui." Tanggalnya tahun depan.',
        ],
      },
      {
        chapter: "Dua",
        chapterTitle: "Pagi",
        epigraph: "Laut tidak menyimpan rahasia, ia hanya menunggu.",
        paragraphs: [
          "Pagi-pagi ia berjalan ke pantai. Ombak tenang, tetapi bunyinya seperti orang berbicara dari balik pintu.",
          "Ia duduk di pasir sampai matahari naik. Lalu ia kembali ke kamar, membuka laci, dan menulis surat pertamanya.",
        ],
      },
      {
        paragraphs: [
          '"Kepada yang menginap setelah saya," tulisnya, "saya datang ke sini untuk berhenti menunggu seseorang yang sudah lama pergi. Saya tidak tahu apakah itu berhasil. Tapi pagi ini saya sarapan sendirian, dan laut tidak menertawakan saya."',
          "Ia melipat surat, meletakkannya di bawah tumpukan, dan menutup laci.",
        ],
      },
      {
        paragraphs: [
          "Saat check-out, resepsionis bertanya apakah ia akan kembali. Ia menoleh ke koridor, ke pintu kamar 07, lalu tersenyum.",
          '"Mungkin," katanya. "Kalau laci itu masih terbuka."',
        ],
      },
    ],
  },
  {
    id: "tanah-sebelum-kabut",
    title: "Tanah Sebelum Kabut",
    author: "Rangga Mahendra",
    year: 2019,
    genre: "Novel",
    synopsis:
      "Di desa yang hilang dari peta, kabut datang lebih awal setiap tahun. Seorang anak penjaga mercusuar mencatat apa saja yang perlahan dilupakan oleh orang dewasa.",
    palette: {
      from: "#7b7433",
      to: "#303317",
      ink: "#f4f1dc",
      accent: "#d8ce7a",
    },
    motif: "fold",
    drive_file_id: "1TanahSebelumKabutVelu005",
    is_scanned: false,
    page_offset: 0,
    toc: [
      { title: "Bab Satu · Mercusuar", pdf_page: 1 },
      { title: "Bab Dua · Nama", pdf_page: 4 },
    ],
    pages: [
      {
        chapter: "Satu",
        chapterTitle: "Mercusuar",
        epigraph:
          "Kabut datang untuk mengingatkan, bukan untuk menghilangkan.",
        paragraphs: [
          "Desa itu tidak ada di peta. Setiap tahun, kabut datang lebih awal dan tinggal lebih lama, menelan bukit, sawah, dan suara orang-orang.",
          "Ari tinggal bersama kakeknya di mercusuar tua yang sudah tidak dipakai kapal. Kakek bilang mercusuar itu sekarang menyala untuk mereka yang tersesat di darat.",
        ],
      },
      {
        paragraphs: [
          "Ari mencatat apa saja yang hilang setiap kali kabut turun. Pohon jambu di ujung jalan. Suara pedagang sayur. Nama anjing tetangga.",
          "Catatan itu ia simpan di buku tulis bersampul kain. Kakek menyebutnya buku cuaca, meskipun isinya bukan tentang hujan atau angin.",
        ],
      },
      {
        paragraphs: [
          "Suatu pagi, kabut tidak pergi sampai siang. Ari berjalan ke sekolah dan tidak menemukan sekolahnya.",
          'Ia pulang sambil menangis. Kakek menyuruhnya menyalakan lampu mercusuar. "Kalau kamu tidak bisa menemukan jalan, buat jalan itu terlihat," katanya.',
        ],
      },
      {
        chapter: "Dua",
        chapterTitle: "Nama",
        epigraph: "Yang diingat bersama tidak benar-benar hilang.",
        paragraphs: [
          "Malam itu Ari menyalakan lampu mercusuar. Sinar berputar pelan, menyapu atap-atap rumah yang tertutup kabut.",
          "Satu per satu, tetangga keluar. Mereka berdiri di halaman masing-masing, menunggu cahaya lewat, seolah memastikan rumah mereka masih ada.",
        ],
      },
      {
        paragraphs: [
          "Ari membuka bukunya dan membaca nama-nama yang ia catat. Ia membacanya keras-keras, dan orang-orang di bawah ikut menyebut nama itu.",
          "Kabut tidak langsung pergi. Tetapi malam itu, tidak ada yang merasa sendirian.",
        ],
      },
      {
        paragraphs: [
          "Bertahun-tahun kemudian, Ari meninggalkan desa untuk kuliah. Ia membawa buku cuaca dan sebuah foto mercusuar.",
          "Setiap kali rindu, ia menulis satu nama di halaman baru. Lalu ia membacanya pelan-pelan, seperti menyalakan lampu di tempat yang belum ia kenal.",
        ],
      },
    ],
  },
  {
    id: "garis-lintang",
    title: "Garis Lintang",
    author: "Aditya Nurhadi",
    year: 2020,
    genre: "Novel",
    synopsis:
      "Seorang pelaut tua mengukur jarak dengan lagu dan bintang. Di pelayaran terakhirnya, ia harus memilih antara pulau yang dijanjikan dan laut yang sudah menjadi rumah.",
    palette: {
      from: "#15795b",
      to: "#06362c",
      ink: "#e4f7ee",
      accent: "#7ce0b4",
    },
    motif: "orbit",
    drive_file_id: "1GarisLintangPdfVeluDrive06",
    is_scanned: false,
    page_offset: 0,
    toc: [
      { title: "Bab Satu · Lagu dan Bintang", pdf_page: 1 },
      { title: "Bab Dua · Pulau", pdf_page: 4 },
    ],
    pages: [
      {
        chapter: "Satu",
        chapterTitle: "Lagu dan Bintang",
        epigraph: "Laut tidak memberi arah. Ia hanya memberi ruang.",
        paragraphs: [
          "Pak Soleh menghitung jarak dengan lagu. Satu bait untuk satu mil, satu jeda untuk satu gelombang. Selama empat puluh tahun, cara itu tidak pernah salah.",
          "Di pelayaran terakhirnya, ia membawa seorang pemuda yang ingin belajar menjadi nakhoda. Pemuda itu membawa GPS, dan Pak Soleh membiarkannya.",
        ],
      },
      {
        paragraphs: [
          "Malam pertama, GPS mati karena air garam. Pemuda itu panik. Pak Soleh menyuruhnya duduk dan mendengarkan.",
          '"Ada lagu yang dulu dinyanyikan ayah saya," katanya. "Kalau kamu hafal, kamu tidak akan pernah benar-benar tersesat."',
        ],
      },
      {
        paragraphs: [
          "Mereka berlayar tiga hari. Pemuda itu belajar membaca bintang, mengenali angin, dan menahan takut saat laut gelap.",
          'Pada malam ketiga, Pak Soleh menunjukkan sebuah pulau kecil di kejauhan. "Di sana saya lahir," katanya. "Saya belum pernah kembali."',
        ],
      },
      {
        chapter: "Dua",
        chapterTitle: "Pulau",
        epigraph:
          "Rumah adalah tempat yang tetap menunggu, meski kita tidak datang.",
        paragraphs: [
          "Pagi-pagi mereka menurunkan perahu kecil. Pulau itu lebih kecil dari bayangan Pak Soleh. Rumahnya sudah runtuh, dan pohon kelapanya masih berdiri.",
          "Ia tidak menangis. Ia hanya duduk di pasir, mengambil segenggam tanah, dan memasukkannya ke kantong.",
        ],
      },
      {
        paragraphs: [
          "Dalam perjalanan pulang, pemuda itu bertanya apakah Pak Soleh menyesal tidak kembali lebih awal.",
          '"Setiap kali saya menunda," jawabnya, "saya pikir laut masih punya waktu. Ternyata waktu yang punya laut." Ia tertawa pelan, lalu menyanyikan lagu lama itu.',
        ],
      },
      {
        paragraphs: [
          "Di dermaga, pemuda itu menerima buku catatan lusuh berisi bait-bait lagu. Pak Soleh menyerahkannya tanpa upacara, seperti menyerahkan kunci rumah.",
          '"Kalau kamu tersesat," katanya, "jangan cari pulau. Cari bintang yang paling terang, lalu ingat siapa yang mengajarkannya padamu."',
        ],
      },
    ],
  },
  {
    id: "buku-harian-angin",
    title: "Buku Harian Angin",
    author: "Sekar Ayu",
    year: 2018,
    genre: "Cerpen & Antologi",
    synopsis:
      "Seorang pembuat layang-layang menulis surat kepada angin setiap pagi. Catatannya tentang musim, anak-anak, dan benang putus menjadi buku harian sebuah kota kecil.",
    palette: {
      from: "#c98a2e",
      to: "#6d3f10",
      ink: "#fff3de",
      accent: "#ffd08a",
    },
    motif: "seed",
    drive_file_id: "1BukuHarianAnginVeluDrive07",
    is_scanned: false,
    page_offset: 0,
    toc: [
      { title: "Bab Satu · Benang", pdf_page: 1 },
      { title: "Bab Dua · Musim", pdf_page: 4 },
    ],
    pages: [
      {
        chapter: "Satu",
        chapterTitle: "Benang",
        epigraph:
          "Angin tidak bisa dilihat. Kita hanya bisa melihat apa yang digerakkannya.",
        paragraphs: [
          "Setiap pagi, Pak Dimas menulis surat kepada angin. Suratnya pendek: cuaca hari ini, layang-layang yang akan dibuat, dan satu hal yang ia syukuri.",
          "Ia tidak pernah mengirim surat itu. Ia melipatnya kecil dan mengikatnya di ekor layang-layang, lalu melepasnya ke langit kampung.",
        ],
      },
      {
        paragraphs: [
          "Anak-anak datang ke bengkelnya sepulang sekolah. Mereka memilih warna kertas, memotong bambu, dan bertengkar soal siapa yang layang-layangnya akan terbang paling tinggi.",
          "Pak Dimas tidak pernah memihak. Ia hanya mengikat simpul, mengencangkan benang, dan mengatakan bahwa angin tidak suka pemilik yang terlalu sombong.",
        ],
      },
      {
        paragraphs: [
          "Suatu musim, tidak ada angin selama dua minggu. Layang-layang menggantung di dinding bengkel, dan anak-anak kehilangan alasan untuk datang.",
          'Pak Dimas tetap menulis surat. "Hari ini tidak ada angin," tulisnya. "Tapi saya masih ingin terbang."',
        ],
      },
      {
        chapter: "Dua",
        chapterTitle: "Musim",
        epigraph:
          "Yang pergi membawa sebagian dari kita. Yang tinggal menjaga sisanya.",
        paragraphs: [
          "Pada hari keempat belas, angin datang dari arah laut. Anak-anak berlarian ke lapangan, membawa layang-layang yang sudah lama menunggu.",
          "Pak Dimas berdiri di tepi lapangan. Ia tidak melepas layang-layang. Ia hanya menonton, dan untuk pertama kalinya ia merasa cukup.",
        ],
      },
      {
        paragraphs: [
          "Musim berikutnya, Pak Dimas jatuh sakit. Anak-anak datang ke bengkel, membawa kertas dan benang, lalu membuat layang-layang di depan kamarnya.",
          "Mereka tidak bertanya apa-apa. Mereka hanya bekerja, dan suara gunting kertas memenuhi rumah seperti hujan ringan.",
        ],
      },
      {
        paragraphs: [
          "Ketika Pak Dimas pergi, anak-anak menerbangkan sembilan layang-layang sekaligus. Di ekor setiap layang-layang, ada surat pendek untuk angin.",
          "Sejak itu, setiap kali angin bertiup kencang, orang-orang di kampung itu mendongak. Mereka tahu ada yang sedang membaca.",
        ],
      },
    ],
  },
  {
    id: "sesudah-senja",
    title: "Sesudah Senja",
    author: "Kirana Wulandari",
    year: 2023,
    genre: "Cerpen & Antologi",
    synopsis:
      "Fotografer jalanan menunggu cahaya terakhir di lima sudut kota. Yang ia cari bukan gambar sempurna, melainkan wajah-wajah yang bersedia berhenti sebentar.",
    palette: {
      from: "#5f2f7d",
      to: "#24102e",
      ink: "#f6e9ff",
      accent: "#c9a0f0",
    },
    motif: "stack",
    drive_file_id: "1SesudahSenjaPdfVeluDrive08",
    is_scanned: false,
    page_offset: 0,
    toc: [],
    pages: [
      {
        chapter: "Satu",
        chapterTitle: "Lima Sudut",
        epigraph:
          "Cahaya terakhir tidak pernah cukup. Itu sebabnya kita kembali.",
        paragraphs: [
          "Rani memotret jalanan sejak kamera pertamanya, sebuah kamera saku yang lensanya tergores. Ia tidak tertarik pada bangunan, tetapi pada orang yang berhenti di depannya.",
          "Setiap sore, ia mendatangi lima sudut kota yang sama. Bukan karena tempatnya istimewa, tetapi karena cahayanya selalu berbeda.",
        ],
      },
      {
        paragraphs: [
          "Sudut pertama adalah halte bus. Orang-orang menunggu dengan wajah yang tidak dijaga, dan Rani memotret mereka dari jauh.",
          "Sudut kedua adalah jembatan. Seorang lelaki tua menjual balon, meskipun hampir tidak ada anak-anak yang lewat.",
        ],
      },
      {
        paragraphs: [
          "Sudut ketiga adalah warung kopi di gang sempit. Pemiliknya selalu menyisakan satu kursi kosong di dekat jendela.",
          '"Untuk siapa?" tanya Rani suatu hari. "Untuk yang belum datang," jawabnya.',
        ],
      },
      {
        chapter: "Dua",
        chapterTitle: "Wajah",
        epigraph: "Kamera tidak menangkap wajah. Ia menangkap kesediaan.",
        paragraphs: [
          "Sudut keempat adalah taman kecil di belakang masjid. Di sana, seorang perempuan muda membaca buku setiap senja.",
          'Rani memotret halaman buku itu, bukan wajahnya. Perempuan itu sadar, menoleh, dan tersenyum. "Judulnya bagus," katanya. "Tentang pulang."',
        ],
      },
      {
        paragraphs: [
          "Sudut kelima adalah atap gedung parkir. Dari sana, kota terlihat seperti papan sirkuit yang perlahan menyala.",
          "Rani menunggu sampai lampu-lampu jalan menyala satu per satu. Ia tidak memotret apa pun. Ia hanya duduk, dan membiarkan senja selesai.",
        ],
      },
      {
        paragraphs: [
          'Pameran pertamanya diberi judul "Sesudah Senja". Lima foto, lima sudut, tanpa nama orang.',
          'Seorang pengunjung bertanya mengapa tidak ada wajah yang jelas. Rani menjawab: "Karena yang saya cari bukan wajahnya. Saya cari momen ketika seseorang lupa sedang dilihat."',
        ],
      },
    ],
  },
  {
    id: "laut-menyimpan-nama",
    title: "Laut yang Menyimpan Nama",
    author: "Nusa Adikara",
    year: 2017,
    genre: "Sejarah & Biografi",
    synopsis:
      "Naskah perjalanan seorang pencatat pelabuhan, dipindai dari buku catatan lusuh. Setiap dermaga menyimpan nama pelaut yang tidak pernah kembali, dan setiap halaman adalah gambar tanpa lapisan teks.",
    palette: {
      from: "#33536b",
      to: "#0e1c26",
      ink: "#e6f1f7",
      accent: "#8fc7dd",
    },
    motif: "wave",
    drive_file_id: "1LautMenyimpanNamaScanVelu09",
    is_scanned: true,
    page_offset: 6,
    toc: [
      { title: "Prakata · Peta yang Hilang", pdf_page: 9 },
      { title: "Bab 1 · Suara dari Dermaga", pdf_page: 17 },
      { title: "Bab 2 · Nama di Balik Kabut", pdf_page: 29 },
      { title: "Bab 3 · Ombak yang Menyimpan", pdf_page: 43 },
      { title: "Penutup · Pulang Tanpa Pulau", pdf_page: 60 },
    ],
    pages: scannedPages(68),
  },
];

export const featuredBookId = "nyala";

export function getBook(id: string): Book | undefined {
  return books.find((book) => book.id === id);
}

export function bookPages(book: Book) {
  return book.pages.length;
}

/** Placeholder pages for a scanned PDF that has no text layer. */
function scannedPages(total: number): BookPage[] {
  return Array.from({ length: total }, () => ({ paragraphs: [] }));
}

export const highlightColors = [
  { name: "Kuning", value: "#f3dd76" },
  { name: "Mint", value: "#a9e3c4" },
  { name: "Merah muda", value: "#f4b8c9" },
  { name: "Biru", value: "#b9d3f2" },
] as const;

/** Printed book page for a 1-based PDF page. */
export function bookPageOf(pdfPage: number, pageOffset: number) {
  return pdfPage - pageOffset;
}

/** Human-readable page label that respects `page_offset`. */
export function pageLabel(pdfPage: number, pageOffset: number) {
  const printed = bookPageOf(pdfPage, pageOffset);
  if (printed < 1) return `Page ${pdfPage}`;
  return pageOffset === 0
    ? `Hlm. ${printed}`
    : `Hlm. ${printed} — Page ${pdfPage}`;
}

/** Compact page number for counters and lists. */
export function pageNumberLabel(pdfPage: number, pageOffset: number) {
  const printed = bookPageOf(pdfPage, pageOffset);
  return printed < 1 ? `P${pdfPage}` : String(printed);
}

const seedHighlights: BookHighlights = {
  "laut-menyimpan-nama": [
    {
      id: "hl_10232",
      page: 21,
      type: "page_pin",
      note: "Bandingkan dermaga ini dengan peta di halaman 9. Suaranya sama-sama menghilang di kabut.",
      color: "#a9e3c4",
    },
    {
      id: "hl_10226",
      page: 35,
      type: "page_pin",
      note: "Tandai bagian ini untuk dibaca ulang bersama catatan pelabuhan.",
      color: "#b9d3f2",
    },
  ],
  nyala: [
    {
      id: "hl_10231",
      page: 12,
      type: "text",
      text: "Di luar, kota terus menyala. Di dalam, satu nyala cukup.",
      color: "#f4b8c9",
    },
    {
      id: "hl_10228",
      page: 3,
      type: "text",
      text: "Api kecil itu bergerak setiap kali angin masuk dari celah jendela, tetapi tidak pernah benar-benar mati.",
      color: "#f3dd76",
    },
  ],
  "peta-pulang": [
    {
      id: "hl_10230",
      page: 6,
      type: "text",
      text: "Jangan cari jalan pulang. Cari yang membuatmu berhenti.",
      color: "#a9e3c4",
    },
  ],
  "garis-lintang": [
    {
      id: "hl_10229",
      page: 6,
      type: "text",
      text: "Kalau kamu tersesat, jangan cari pulau. Cari bintang yang paling terang, lalu ingat siapa yang mengajarkannya padamu.",
      color: "#f3dd76",
    },
  ],
  "orkestra-hujan": [
    {
      id: "hl_10227",
      page: 6,
      type: "text",
      text: "Di luar, tidak hujan. Tetapi Arun tetap menutup mata, dan mendengar tetes air di halte, satu per satu, seperti tepuk tangan.",
      color: "#b9d3f2",
    },
  ],
};

function seedProgress(id: string, currentPage: number): BookProgress {
  return {
    currentPage,
    totalPages: getBook(id)?.pages.length ?? currentPage,
  };
}

export const seedLibrary: LibrarySeed = {
  progress: {
    nyala: seedProgress("nyala", 7),
    "peta-pulang": seedProgress("peta-pulang", 3),
    "orkestra-hujan": seedProgress("orkestra-hujan", 6),
    "kamar-07": seedProgress("kamar-07", 6),
    "garis-lintang": seedProgress("garis-lintang", 2),
    "laut-menyimpan-nama": seedProgress("laut-menyimpan-nama", 23),
  },
  bookmarks: {
    nyala: [3, 9],
    "peta-pulang": [5],
    "orkestra-hujan": [6],
    "laut-menyimpan-nama": [9, 35],
  },
  saved: ["tanah-sebelum-kabut", "buku-harian-angin", "sesudah-senja"],
  highlights: seedHighlights,
};

export type BookStatus = "new" | "reading" | "finished";

export function statusOf(
  book: Book,
  page: number,
  total = book.pages.length,
): BookStatus {
  if (page <= 0) return "new";
  if (page >= total) return "finished";
  return "reading";
}
