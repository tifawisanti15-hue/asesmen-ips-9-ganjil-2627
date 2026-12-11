import type { Assessment, EssayQuestion, LjkConfig, MCQuestion } from '../types';

export const DEFAULT_LJK_CONFIG: LjkConfig = {
  layoutType: 'standar_2_kolom',
  columns: 2,
  markStyle: 'silang',
  questionRangeNotes: 'Kolom 1: No. 1–20, Kolom 2: No. 21–40 (opsi A, B, C, D)',
};

export const OFFICIAL_MC_QUESTIONS: MCQuestion[] = [
  {
    number: 1,
    topic: 'Pengertian perubahan sosial',
    indicator: 'Mengidentifikasi pengertian perubahan sosial menurut Selo Soemardjan',
    cognitiveLevel: 'C1',
    questionText:
      'Menurut Selo Soemardjan, perubahan sosial adalah perubahan yang terjadi pada ... dalam suatu masyarakat yang memengaruhi sistem sosialnya, termasuk nilai-nilai, sikap, dan perilaku.',
    options: {
      a: 'lembaga-lembaga kemasyarakatan',
      b: 'kondisi alam dan lingkungan hidup',
      c: 'jumlah penduduk dan luas wilayah',
      d: 'peralatan teknologi yang digunakan',
    },
    correctAnswer: 'A',
  },
  {
    number: 2,
    topic: 'Revolusi Industri 4.0 dan Society 5.0',
    indicator: 'Mencocokkan tahapan perkembangan industri dengan ciri utamanya',
    cognitiveLevel: 'C1',
    questionText:
      'Perhatikan tabel tahapan industri (1. Industri 1.0, 2. Industri 2.0, 3. Industri 3.0, 4. Industri 4.0) dengan ciri utama (P. Teknologi digital dan sistem komputerisasi, Q. Penemuan mesin uap yang menggantikan tenaga otot manusia, R. Teknologi internet, jaringan nirkabel, dan kecerdasan buatan (AI), S. Produksi massal dan pengembangan energi listrik). Pasangan tahapan industri dan cirinya yang tepat adalah ...',
    options: {
      a: '1-Q, 2-P, 3-S, 4-R',
      b: '1-Q, 2-S, 3-P, 4-R',
      c: '1-S, 2-Q, 3-R, 4-P',
      d: '1-P, 2-S, 3-Q, 4-R',
    },
    correctAnswer: 'B',
  },
  {
    number: 3,
    topic: 'Bentuk-bentuk perubahan sosial',
    indicator: 'Menentukan bentuk perubahan sosial berdasarkan perencanaan pada sebuah kasus',
    cognitiveLevel: 'C3',
    questionText:
      'Bacalah kasus berikut! Kepala desa bersama karang taruna menggerakkan program bank sampah. Warga diajak memilah sampah rumah tangga lalu menukarkannya dengan tabungan. Setelah satu tahun, kebiasaan memilah sampah menjadi hal yang biasa di desa tersebut. Perubahan sosial pada kasus tersebut termasuk perubahan ...',
    options: {
      a: 'tidak direncanakan karena terjadi tanpa usaha yang disengaja',
      b: 'revolusi karena berlangsung cepat dan mendadak',
      c: 'direncanakan karena digerakkan oleh agen perubahan (agent of change)',
      d: 'regress karena membawa kerugian bagi masyarakat',
    },
    correctAnswer: 'C',
  },
  {
    number: 4,
    topic: 'Faktor penyebab perubahan sosial',
    indicator: 'Menentukan faktor penyebab perubahan sosial (internal/eksternal) pada sebuah kasus',
    cognitiveLevel: 'C3',
    questionText:
      'Bacalah kasus berikut! Warga sebuah desa pesisir sering mengalami banjir rob akibat naiknya permukaan air laut. Akibatnya, warga meninggikan rumah, membangun tanggul, dan mengubah cara menata permukimannya. Faktor penyebab perubahan sosial pada kasus tersebut adalah ...',
    options: {
      a: 'faktor internal berupa konflik dalam masyarakat',
      b: 'faktor internal berupa munculnya penemuan baru',
      c: 'faktor eksternal berupa interaksi dengan lingkungan alam',
      d: 'faktor eksternal berupa interaksi dengan kebudayaan masyarakat lain',
    },
    correctAnswer: 'C',
  },
  {
    number: 5,
    topic: 'Dampak perubahan sosial',
    indicator: 'Menentukan dampak positif perubahan sosial pada sebuah contoh',
    cognitiveLevel: 'C3',
    questionText:
      'Dahulu kedudukan terhormat dalam masyarakat hanya dapat diraih oleh kalangan tertentu. Kini, seorang anak buruh tani dapat menjadi dokter berkat kerja keras dan beasiswa. Fenomena tersebut merupakan dampak positif perubahan sosial berupa ...',
    options: {
      a: 'meningkatnya kesenjangan sosial',
      b: 'terbukanya mobilitas sosial',
      c: 'bergesernya nilai dan norma',
      d: 'munculnya gaya hidup hedonis',
    },
    correctAnswer: 'B',
  },
  {
    number: 6,
    topic: 'Bentuk-bentuk perubahan sosial',
    indicator: 'Menganalisis perbedaan bentuk perubahan sosial berdasarkan waktu dari data pada tabel',
    cognitiveLevel: 'C4',
    questionText:
      'Perhatikan tabel peristiwa P (Terbentuknya karakter masyarakat pesisir dan pedalaman dalam ratusan hingga ribuan tahun) dan Q (Revolusi Industri abad ke-18 yang mengubah cara bekerja dengan cepat karena mesin baru). Kesimpulan yang tepat berdasarkan tabel tersebut adalah ...',
    options: {
      a: 'P dan Q sama-sama revolusi karena sama-sama mengubah cara hidup masyarakat',
      b: 'P revolusi dan Q evolusi karena Q melibatkan penemuan teknologi',
      c: 'P dan Q sama-sama evolusi karena keduanya terjadi akibat adaptasi masyarakat terhadap lingkungan',
      d: 'P termasuk evolusi dan Q termasuk revolusi karena keduanya berbeda dalam kecepatan perubahan',
    },
    correctAnswer: 'D',
  },
  {
    number: 7,
    topic: 'Revolusi Industri 4.0 dan Society 5.0',
    indicator: 'Menganalisis penerapan konsep Society 5.0 pada dua kasus pemanfaatan teknologi',
    cognitiveLevel: 'C4',
    questionText:
      'Bacalah kasus berikut! Kota X memanfaatkan kecerdasan buatan (AI) untuk mengotomatisasi seluruh pabrik sehingga produksi meningkat pesat tanpa memikirkan nasib pekerja. Kota Y memanfaatkan AI untuk memantau kesehatan lansia dan mengatur lalu lintas agar warga lebih aman dan nyaman. Analisis yang tepat mengenai kedua kota tersebut adalah ...',
    options: {
      a: 'Kota X sesuai dengan konsep Society 5.0 karena teknologi berhasil meningkatkan produksi pabrik secara pesat',
      b: 'Kota Y sesuai dengan konsep Society 5.0 karena teknologi dipusatkan pada kebutuhan manusia, sedangkan Kota X lebih menitikberatkan pada alat industri',
      c: 'Kota X dan Kota Y sama-sama sesuai dengan konsep Society 5.0 karena keduanya sudah memanfaatkan teknologi kecerdasan buatan',
      d: 'Kota X dan Kota Y sama-sama belum memasuki Industri 4.0 karena teknologi yang dipakai belum berkaitan dengan internet',
    },
    correctAnswer: 'B',
  },
  {
    number: 8,
    topic: 'Pengertian dan ciri-ciri modernisasi',
    indicator: 'Mengidentifikasi ciri modernisasi dari segi pola pikir',
    cognitiveLevel: 'C1',
    questionText: 'Dari segi pola pikir, masyarakat modern memiliki ciri ...',
    options: {
      a: 'bergantung pada kepercayaan turun-temurun tanpa melalui pembuktian ilmiah',
      b: 'bersikap tertutup dan curiga terhadap hal-hal baru yang datang dari luar',
      c: 'lebih mengutamakan perasaan dan kebiasaan daripada pertimbangan ilmiah',
      d: 'cara pandang yang rasional, ilmiah, dan terbuka (open minded) terhadap perubahan',
    },
    correctAnswer: 'D',
  },
  {
    number: 9,
    topic: 'Fenomena modernisasi dalam kehidupan sehari-hari',
    indicator: 'Menentukan ciri modernisasi pada contoh kehidupan sehari-hari',
    cognitiveLevel: 'C3',
    questionText:
      'Pak Darto, seorang petani, mengganti cangkul dan bajak dengan traktor serta memanfaatkan aplikasi ponsel untuk menjual hasil panennya. Perubahan yang dilakukan Pak Darto menunjukkan ciri modernisasi berupa ...',
    options: {
      a: 'sikap menutup diri terhadap perubahan',
      b: 'penerapan teknologi untuk mengoptimalkan pekerjaan',
      c: 'kepercayaan penuh pada cara-cara tradisional',
      d: 'pergeseran nilai gotong royong menjadi individualistis',
    },
    correctAnswer: 'B',
  },
  {
    number: 10,
    topic: 'Modernisasi dan tradisi',
    indicator: 'Menyimpulkan hubungan antara tradisi dan modernisasi dari contoh masyarakat adat',
    cognitiveLevel: 'C3',
    questionText:
      'Bacalah kasus berikut! Masyarakat adat di sebuah kampung tetap menjalankan upacara adat panen setiap tahun. Namun, mereka juga membangun pembangkit listrik mandiri dan memakai internet untuk memasarkan hasil kerajinan. Sikap masyarakat tersebut menunjukkan bahwa ...',
    options: {
      a: 'modernisasi mengharuskan masyarakat meninggalkan seluruh tradisi',
      b: 'masyarakat adat menolak segala bentuk modernisasi',
      c: 'cara hidup tradisional dapat berjalan beriringan dengan cara hidup modern',
      d: 'penggunaan teknologi pasti menghilangkan tradisi leluhur',
    },
    correctAnswer: 'C',
  },
  {
    number: 11,
    topic: 'Dampak modernisasi terhadap nilai dan norma',
    indicator: 'Menentukan dampak negatif modernisasi terhadap nilai dan norma pada sebuah kasus',
    cognitiveLevel: 'C3',
    questionText:
      'Dahulu warga sebuah perumahan bergotong royong membersihkan lingkungan setiap hari Minggu. Kini sebagian besar warga memilih membayar jasa kebersihan dan jarang bertegur sapa dengan tetangga. Fenomena tersebut menunjukkan dampak negatif modernisasi berupa ...',
    options: {
      a: 'pergeseran nilai dan norma dari kebersamaan menjadi individualistis',
      b: 'kesenjangan sosial akibat sistem yang semakin bebas dan terbuka',
      c: 'meningkatnya urbanisasi yang tidak terkendali di perkotaan',
      d: 'konsumerisme akibat gencarnya iklan produk modern',
    },
    correctAnswer: 'A',
  },
  {
    number: 12,
    topic: 'Modernisasi di bidang ekonomi (industrialisasi dan urbanisasi)',
    indicator: 'Menganalisis hubungan sebab-akibat antara industrialisasi, urbanisasi, dan masalah perkotaan',
    cognitiveLevel: 'C4',
    questionText:
      'Bacalah kasus berikut! Pembangunan pabrik di wilayah perkotaan membuka banyak lapangan kerja. Penduduk desa berbondong-bondong pindah ke kota, tetapi sebagian dari mereka tidak memiliki keterampilan yang dibutuhkan sehingga tidak mendapat pekerjaan. Rangkaian sebab-akibat yang tepat adalah ...',
    options: {
      a: 'industrialisasi -> lapangan kerja di kota meluas -> urbanisasi -> jika tidak terkendali menimbulkan pengangguran dan kemiskinan di perkotaan',
      b: 'urbanisasi -> pabrik di desa bertambah -> lapangan kerja di desa meluas -> pengangguran di perkotaan otomatis berkurang',
      c: 'pengangguran meningkat -> pabrik berdiri di kota -> penduduk desa berpindah -> urbanisasi berhenti dengan sendirinya',
      d: 'kemiskinan kota meningkat -> industrialisasi -> urbanisasi -> lapangan kerja di desa meluas dengan cepat',
    },
    correctAnswer: 'A',
  },
  {
    number: 13,
    topic: 'Pengertian globalisasi',
    indicator: 'Mengidentifikasi salah satu pendorong globalisasi',
    cognitiveLevel: 'C1',
    questionText:
      'Perusahaan yang beroperasi di lebih dari satu negara dan menjadi salah satu pendorong globalisasi disebut perusahaan ...',
    options: {
      a: 'swasta lokal',
      b: 'koperasi',
      c: 'milik negara (BUMN)',
      d: 'multinasional',
    },
    correctAnswer: 'D',
  },
  {
    number: 14,
    topic: 'Globalisasi di bidang ekonomi',
    indicator: 'Mengklasifikasikan contoh globalisasi berdasarkan bidangnya',
    cognitiveLevel: 'C3',
    questionText:
      'Seorang pengusaha kopi di Indonesia dapat mengekspor produknya ke berbagai negara dengan hambatan perdagangan yang rendah berkat kebijakan pasar bebas. Di saat yang sama, sebuah perusahaan multinasional membangun pabrik dan membuka lapangan kerja baru di Indonesia. Kedua peristiwa tersebut merupakan contoh globalisasi di bidang ...',
    options: {
      a: 'budaya',
      b: 'teknologi',
      c: 'ekonomi',
      d: 'politik dan hukum',
    },
    correctAnswer: 'C',
  },
  {
    number: 15,
    topic: 'Asal mula globalisasi',
    indicator: 'Menentukan periode globalisasi berdasarkan ciri-ciri pada sebuah kasus',
    cognitiveLevel: 'C3',
    questionText:
      'Pedagang dari berbagai peradaban dunia berlayar melalui jalur perdagangan kuno dan singgah di pelabuhan-pelabuhan Nusantara untuk membeli rempah-rempah. Peristiwa tersebut menggambarkan globalisasi pada periode ...',
    options: {
      a: 'modern, karena dipicu oleh Revolusi Industri yang memajukan teknologi transportasi',
      b: 'klasik, karena pusat-pusat peradaban dunia terhubung melalui jalur perdagangan kuno',
      c: 'modern, karena keterhubungan antarwilayah dipicu oleh kemajuan teknologi internet',
      d: 'klasik, karena keterhubungan antarwilayah dipicu oleh kemajuan teknologi komunikasi',
    },
    correctAnswer: 'B',
  },
  {
    number: 16,
    topic: 'Globalisasi dan gaya hidup (modernisasi dan westernisasi)',
    indicator: 'Menganalisis perbedaan sikap mengikuti perkembangan global dan westernisasi pada dua tokoh',
    cognitiveLevel: 'C4',
    questionText:
      'Bacalah kasus berikut! Dimas memakai aplikasi belajar buatan luar negeri untuk meningkatkan kemampuannya, tetapi tetap berbahasa Indonesia dan menjaga tradisi keluarganya. Raka meniru gaya berpakaian, bahasa, dan kebiasaan budaya Barat tanpa memilah, bahkan mulai malu terhadap budayanya sendiri. Analisis yang tepat adalah ...',
    options: {
      a: 'Dimas dan Raka sama-sama westernisasi karena keduanya memakai produk buatan luar negeri',
      b: 'Raka lebih modern daripada Dimas karena meniru budaya Barat secara menyeluruh',
      c: 'Dimas kehilangan jati diri karena menggunakan produk dan aplikasi yang dibuat oleh negara lain',
      d: 'Dimas mengikuti perkembangan global tanpa meninggalkan jati diri, sedangkan Raka mengarah pada westernisasi karena meniru budaya Barat tanpa memilah',
    },
    correctAnswer: 'D',
  },
  {
    number: 17,
    topic: 'Globalisasi di bidang ekonomi (peluang dan tantangan)',
    indicator: 'Menganalisis peluang dan tantangan globalisasi ekonomi bagi pelaku usaha di Indonesia pada sebuah kasus',
    cognitiveLevel: 'C4',
    questionText:
      'Bacalah kasus berikut! Sebuah perusahaan multinasional membangun pabrik di Kota Y sehingga ribuan warga mendapatkan pekerjaan baru. Namun, produsen kecil setempat kehilangan pelanggan karena produk pabrik tersebut lebih murah dan lebih dikenal. Peluang dan tantangan globalisasi ekonomi yang tampak secara berurutan adalah ...',
    options: {
      a: 'masuknya investasi asing dan lapangan kerja baru; pelaku usaha lokal harus mampu bersaing dengan produk global',
      b: 'meningkatnya persaingan antarproduk lokal di pasar tradisional; hilangnya seluruh lapangan kerja di perkotaan',
      c: 'berkurangnya pilihan barang bagi konsumen di pasar; masuknya budaya asing secara besar-besaran ke desa',
      d: 'menurunnya harga bahan baku produk lokal; ketergantungan penuh pada perusahaan asing dalam berproduksi',
    },
    correctAnswer: 'A',
  },
  {
    number: 18,
    topic: 'Asal mula uang',
    indicator: 'Mengidentifikasi sistem pertukaran yang digunakan sebelum adanya uang',
    cognitiveLevel: 'C1',
    questionText:
      'Sebelum mengenal uang, manusia memenuhi kebutuhan dengan cara menukarkan barang atau jasa secara langsung. Sistem pertukaran tersebut dinamakan ...',
    options: {
      a: 'barter',
      b: 'kredit',
      c: 'giral',
      d: 'investasi',
    },
    correctAnswer: 'A',
  },
  {
    number: 19,
    topic: 'Fungsi uang',
    indicator: 'Menyebutkan fungsi asli uang',
    cognitiveLevel: 'C1',
    questionText: 'Fungsi asli uang adalah sebagai ...',
    options: {
      a: 'alat pengumpul kekayaan dan alat investasi',
      b: 'alat pembayaran utang dan alat pengumpul kekayaan',
      c: 'alat tukar dan alat ukur nilai',
      d: 'alat investasi dan alat pembayaran utang',
    },
    correctAnswer: 'C',
  },
  {
    number: 20,
    topic: 'Jenis-jenis uang',
    indicator: 'Mengklasifikasikan uang berdasarkan bentuknya (kartal dan giral) pada sebuah contoh',
    cognitiveLevel: 'C3',
    questionText:
      'Ibu Siti memiliki uang kertas dan uang logam di dompetnya, serta rekening giro dan deposito di sebuah bank. Penggolongan uang yang dimiliki Ibu Siti berdasarkan bentuknya adalah ...',
    options: {
      a: 'uang kertas dan logam termasuk uang giral; rekening giro dan deposito termasuk uang kartal',
      b: 'seluruhnya termasuk uang kartal',
      c: 'seluruhnya termasuk uang giral',
      d: 'uang kertas dan logam termasuk uang kartal; rekening giro dan deposito termasuk uang giral',
    },
    correctAnswer: 'D',
  },
  {
    number: 21,
    topic: 'Lembaga keuangan bank',
    indicator: 'Menentukan jenis bank berdasarkan bentuk operasionalnya pada sebuah kasus',
    cognitiveLevel: 'C3',
    questionText:
      'Pak Anwar ingin menabung di bank yang tidak memakai sistem bunga, melainkan sistem bagi hasil. Jenis bank yang sesuai dengan keinginan Pak Anwar adalah ...',
    options: {
      a: 'bank konvensional',
      b: 'bank syariah',
      c: 'bank sentral',
      d: 'bank asing',
    },
    correctAnswer: 'B',
  },
  {
    number: 22,
    topic: 'Lembaga Keuangan Bukan Bank (LKBB)',
    indicator: 'Mengklasifikasikan lembaga keuangan ke dalam kelompok Lembaga Keuangan Bukan Bank',
    cognitiveLevel: 'C3',
    questionText:
      'Perhatikan daftar lembaga keuangan berikut! (1) Bank umum milik pemerintah, (2) Pegadaian, (3) Koperasi, (4) Bank syariah, (5) Perusahaan asuransi. Lembaga keuangan yang termasuk Lembaga Keuangan Bukan Bank (LKBB) ditunjukkan oleh nomor ...',
    options: {
      a: '(1), (2), dan (3)',
      b: '(1), (4), dan (5)',
      c: '(2), (3), dan (4)',
      d: '(2), (3), dan (5)',
    },
    correctAnswer: 'D',
  },
  {
    number: 23,
    topic: 'Alat pembayaran nontunai',
    indicator: 'Menentukan alat pembayaran nontunai yang sesuai dengan kondisi seseorang pada sebuah kasus',
    cognitiveLevel: 'C3',
    questionText:
      'Rani belum memiliki rekening bank, tetapi ia ingin membayar paket kuota internet secara nontunai. Alat pembayaran yang paling sesuai untuk Rani adalah ...',
    options: {
      a: 'cek',
      b: 'kartu kredit',
      c: 'uang elektronik berupa dompet digital',
      d: 'rekening giro',
    },
    correctAnswer: 'C',
  },
  {
    number: 24,
    topic: 'Sistem dan alat pembayaran modern',
    indicator: 'Menganalisis perbedaan ciri alat pembayaran nontunai (uang giral dan uang elektronik) dari data pada tabel',
    cognitiveLevel: 'C4',
    questionText:
      'Perhatikan tabel berikut! Alat pembayaran X: syarat harus memiliki rekening bank, media penyimpanan nilai di bank. Alat pembayaran Y: dapat dimiliki siapa saja tanpa rekening bank, media penyimpanan nilai berupa chip kartu atau aplikasi. Kesimpulan yang tepat adalah ...',
    options: {
      a: 'X dan Y sama-sama uang giral karena keduanya merupakan alat pembayaran nontunai',
      b: 'X contoh uang elektronik karena memerlukan rekening bank, sedangkan Y contoh uang giral',
      c: 'X contoh uang kartal karena berbentuk fisik, sedangkan Y contoh uang giral',
      d: 'X contoh uang giral seperti kartu debit, sedangkan Y contoh uang elektronik seperti GoPay atau DANA',
    },
    correctAnswer: 'D',
  },
  {
    number: 25,
    topic: 'Masyarakat jaringan (network society)',
    indicator: 'Mengidentifikasi tokoh yang mengembangkan konsep masyarakat jaringan',
    cognitiveLevel: 'C1',
    questionText:
      'Konsep masyarakat jaringan dikembangkan secara mendalam oleh seorang sosiolog Spanyol lewat bukunya yang berjudul The Rise of The Network Society (1996). Tokoh tersebut adalah ...',
    options: {
      a: 'Stein Braten',
      b: 'Manuel Castells',
      c: 'Jan Van Dijk',
      d: 'Mike Ribble',
    },
    correctAnswer: 'B',
  },
  {
    number: 26,
    topic: 'Prinsip Respect, Educate, Protect (REP)',
    indicator: 'Menyebutkan tiga prinsip pondasi interaksi yang baik di dunia digital',
    cognitiveLevel: 'C1',
    questionText:
      'Tiga prinsip pondasi interaksi yang baik di dunia digital yang dirumuskan oleh Mike Ribble adalah ...',
    options: {
      a: 'Respect, Educate, Protect',
      b: 'Report, Evaluate, Post',
      c: 'Read, Edit, Publish',
      d: 'Respond, Educate, Promote',
    },
    correctAnswer: 'A',
  },
  {
    number: 27,
    topic: 'Prinsip Respect, Educate, Protect (REP)',
    indicator: 'Menentukan prinsip REP yang diterapkan pada sebuah kasus perilaku bermedia digital',
    cognitiveLevel: 'C3',
    questionText:
      'Bacalah kasus berikut! Dina menerima pesan berantai di grup keluarga yang menyebut sebuah produk makanan berbahaya. Sebelum meneruskannya, ia memeriksa kebenaran informasi tersebut di situs resmi dan ternyata pesan itu hoaks. Sikap Dina menerapkan prinsip ...',
    options: {
      a: 'Respect, karena Dina menghargai orang yang mengirim pesan di grup keluarga',
      b: 'Protect, karena Dina menjaga kerahasiaan kata sandi dan data pribadi akunnya',
      c: 'Educate, karena Dina memahami dan berhati-hati terhadap apa yang ia lakukan di dunia digital',
      d: 'Respect, karena Dina bersikap sopan kepada anggota lain di dalam grup',
    },
    correctAnswer: 'C',
  },
  {
    number: 28,
    topic: 'Ciri-ciri masyarakat jaringan',
    indicator: 'Mengidentifikasi ciri masyarakat jaringan menurut Jan Van Dijk pada sebuah contoh',
    cognitiveLevel: 'C3',
    questionText:
      'Setiap malam keluarga Bu Lina berkumpul di ruang tamu, tetapi masing-masing asyik dengan ponselnya sendiri untuk bermain gim dan berkirim pesan. Ciri masyarakat jaringan menurut Jan Van Dijk yang paling tampak pada contoh tersebut adalah ...',
    options: {
      a: 'individualisasi',
      b: 'gaya hidup dinamis',
      c: 'jejaring koneksi yang tersebar luas secara geografis',
      d: 'interaksi tatap muka secara langsung',
    },
    correctAnswer: 'A',
  },
  {
    number: 29,
    topic: 'Dampak positif dan negatif media sosial',
    indicator: 'Menentukan dampak positif media sosial pada sebuah kasus',
    cognitiveLevel: 'C3',
    questionText:
      'Siswa sebuah SMP menggalang dana melalui unggahan di media sosial untuk membantu korban bencana banjir. Dalam dua hari, dana yang terkumpul melebihi target. Dampak positif media sosial yang tampak pada kasus tersebut adalah ...',
    options: {
      a: 'mempermudah komunikasi jarak jauh',
      b: 'menjadi sarana belajar dan berbagi karya',
      c: 'memperluas jaringan pertemanan semata',
      d: 'menjadi sarana penggalangan dana sosial (crowdfunding)',
    },
    correctAnswer: 'D',
  },
  {
    number: 30,
    topic: 'Masyarakat jaringan dan penyebaran hoaks',
    indicator: 'Menganalisis penyebab cepatnya penyebaran hoaks dengan mengaitkan ciri masyarakat jaringan dan prinsip REP',
    cognitiveLevel: 'C4',
    questionText:
      'Bacalah kasus berikut! Pesan berantai yang menyatakan sekolah akan diliburkan mendadak tersebar sangat cepat di grup WhatsApp orang tua murid, padahal kabar itu tidak benar (hoaks). Analisis yang paling tepat tentang penyebab cepatnya penyebaran kabar tersebut adalah ...',
    options: {
      a: 'masyarakat hanya berinteraksi secara tatap muka di satu ruang geografis sehingga informasi mudah diteruskan',
      b: 'jejaring koneksi yang luas membuat informasi cepat menyebar, sementara sebagian pengguna belum menerapkan prinsip Educate karena tidak memverifikasi',
      c: 'pengguna sudah menerapkan prinsip Protect dengan menjaga kata sandi akun mereka sehingga kabar menjadi lebih cepat dipercaya',
      d: 'jumlah pengguna internet yang sedikit dan terpusat di satu wilayah sehingga informasi mudah dipercaya',
    },
    correctAnswer: 'B',
  },
  {
    number: 31,
    topic: 'Dampak teknologi terhadap perdagangan',
    indicator: 'Mengidentifikasi data peningkatan volume perdagangan dunia menurut WTO',
    cognitiveLevel: 'C1',
    questionText: 'Menurut WTO, volume perdagangan dunia pada tahun 2015 meningkat ... dibandingkan tahun 1950.',
    options: {
      a: 'dua kali lipat',
      b: 'sepuluh kali lipat',
      c: 'dua puluh kali lipat',
      d: 'lima puluh kali lipat',
    },
    correctAnswer: 'C',
  },
  {
    number: 32,
    topic: 'E-commerce dan marketplace',
    indicator: 'Menentukan bentuk platform e-commerce pada sebuah kasus',
    cognitiveLevel: 'C3',
    questionText:
      'Bu Rina mulai menjual pakaian rajutannya melalui sebuah aplikasi yang mewadahi banyak penjual dari berbagai tempat sehingga pembeli dapat membandingkan produk dari beberapa toko sekaligus. Bentuk platform e-commerce yang digunakan Bu Rina adalah ...',
    options: {
      a: 'marketplace',
      b: 'mobile banking',
      c: 'uang elektronik',
      d: 'koperasi',
    },
    correctAnswer: 'A',
  },
  {
    number: 33,
    topic: 'Fintech dan peran OJK',
    indicator: 'Menentukan hal yang perlu dipastikan sebelum menggunakan layanan fintech pada sebuah situasi',
    cognitiveLevel: 'C3',
    questionText:
      'Pak Joko ingin meminjam modal usaha melalui aplikasi fintech. Agar aman, hal pertama yang sebaiknya ia pastikan adalah ...',
    options: {
      a: 'aplikasi tersebut populer dan sudah banyak diunduh oleh pengguna',
      b: 'pinjaman dapat dicairkan dengan cepat tanpa syarat apa pun',
      c: 'bunga yang ditawarkan paling rendah dibandingkan aplikasi lain',
      d: 'lembaga penyelenggara memiliki izin dari Otoritas Jasa Keuangan (OJK)',
    },
    correctAnswer: 'D',
  },
  {
    number: 34,
    topic: 'Literasi keuangan digital dan inklusi keuangan',
    indicator: 'Menganalisis data literasi keuangan digital dan indeks inklusi keuangan Indonesia dibandingkan negara lain',
    cognitiveLevel: 'C4',
    questionText:
      'Perhatikan data berikut! Literasi keuangan digital masyarakat Indonesia baru mencapai 35,5%. Indeks inklusi keuangan: Indonesia 76%, Singapura 86%, Malaysia 85%, Thailand 82%. Kesimpulan yang tepat berdasarkan data tersebut adalah ...',
    options: {
      a: 'Indonesia memiliki indeks inklusi keuangan tertinggi di antara keempat negara karena literasinya sudah baik',
      b: 'Indeks inklusi keuangan Indonesia terendah di antara keempat negara, dan literasi keuangan digitalnya jauh di bawah indeks inklusinya',
      c: 'Literasi keuangan digital Indonesia lebih tinggi daripada indeks inklusi keuangannya sehingga masyarakat sudah paham layanan keuangan',
      d: 'Thailand memiliki indeks inklusi keuangan tertinggi di antara keempat negara, melampaui Singapura dan Malaysia',
    },
    correctAnswer: 'B',
  },
  {
    number: 35,
    topic: 'Dampak ekonomi digital terhadap UMKM',
    indicator: 'Menganalisis manfaat dan risiko pemanfaatan e-commerce, marketplace, dan digital banking bagi UMKM pada sebuah kasus',
    cognitiveLevel: 'C4',
    questionText:
      'Bacalah kasus berikut! Pemilik toko kue rumahan semula hanya melayani pembeli di sekitar tempat tinggalnya. Setelah membuka toko di marketplace dan menerima pembayaran lewat dompet elektronik, pesanan datang dari luar kota dan pencatatan keuangannya lebih rapi. Namun, ia pernah menjadi korban penipuan oleh pembeli palsu dan data pribadinya hampir disalahgunakan. Analisis yang tepat adalah ...',
    options: {
      a: 'pemanfaatan ekonomi digital hanya menguntungkan UMKM sehingga pelaku usaha tidak perlu waspada terhadap penipuan',
      b: 'pemanfaatan ekonomi digital merugikan UMKM karena menambah biaya sewa toko dan biaya operasional usaha setiap bulan',
      c: 'pemanfaatan ekonomi digital memperluas pasar dan mempermudah pencatatan, tetapi UMKM perlu meningkatkan literasi keuangan digital agar terhindar dari penipuan',
      d: 'pemanfaatan ekonomi digital sebaiknya dihentikan karena penjual dan pembeli tidak bertemu langsung',
    },
    correctAnswer: 'C',
  },
  {
    number: 36,
    topic: 'Pengertian literasi finansial',
    indicator: 'Mengidentifikasi pengertian literasi finansial',
    cognitiveLevel: 'C1',
    questionText:
      'Pengetahuan, keterampilan, dan keyakinan yang memengaruhi sikap dan perilaku seseorang dalam mengelola keuangan untuk mencapai kesejahteraan hidup disebut ...',
    options: {
      a: 'literasi finansial',
      b: 'inklusi keuangan',
      c: 'konsumerisme',
      d: 'modernisasi',
    },
    correctAnswer: 'A',
  },
  {
    number: 37,
    topic: 'Perencanaan keuangan (budgeting)',
    indicator: 'Menghitung sisa uang saku setelah alokasi tabungan dan berbagi sesuai rencana pengelolaan keuangan',
    cognitiveLevel: 'C3',
    questionText:
      'Rani menerima uang saku Rp25.000 per hari. Agar mengelola keuangan dengan lebih bijak, ia berencana menabung 20% dan menyisihkan 10% untuk berbagi. Sisa uang saku Rani yang dapat digunakan untuk jajan dan keperluan harian adalah ...',
    options: {
      a: 'Rp17.500',
      b: 'Rp15.000',
      c: 'Rp20.000',
      d: 'Rp22.500',
    },
    correctAnswer: 'A',
  },
  {
    number: 38,
    topic: 'Perilaku konsumen bijak (kebutuhan dan keinginan)',
    indicator: 'Mengklasifikasikan pengeluaran ke dalam kebutuhan (needs) dan keinginan (wants) pada sebuah contoh',
    cognitiveLevel: 'C3',
    questionText:
      'Bacalah kasus berikut! Beni memiliki uang Rp100.000 dan sedang mempertimbangkan pengeluaran: (1) Membeli buku tulis untuk ulangan minggu depan, (2) Membeli skin karakter pada gim daring, (3) Mengganti sepatu sekolah yang sudah rusak, (4) Membeli tiket konser artis idola. Pengeluaran yang termasuk kebutuhan (needs) ditunjukkan oleh nomor ...',
    options: {
      a: '(1) dan (2)',
      b: '(2) dan (4)',
      c: '(3) dan (4)',
      d: '(1) dan (3)',
    },
    correctAnswer: 'D',
  },
  {
    number: 39,
    topic: 'Program aksi penguatan literasi finansial',
    indicator: 'Menentukan bentuk program aksi literasi finansial yang sesuai dengan tujuan kegiatan',
    cognitiveLevel: 'C3',
    questionText:
      'Sekelompok siswa ingin melatih teman-teman sekelasnya menyusun anggaran uang saku sederhana dan membuat tabungan mini bersama. Bentuk program aksi literasi finansial yang paling tepat adalah ...',
    options: {
      a: 'kampanye melalui poster dan stiker',
      b: 'workshop berupa pelatihan singkat',
      c: 'konten digital berupa video pendek',
      d: 'lomba menggambar poster',
    },
    correctAnswer: 'B',
  },
  {
    number: 40,
    topic: 'Cakupan kemampuan dasar literasi finansial',
    indicator: 'Menganalisis kebiasaan keuangan remaja untuk menentukan kemampuan literasi finansial yang perlu diperbaiki',
    cognitiveLevel: 'C4',
    questionText:
      'Bacalah kasus berikut! Dani menerima uang saku Rp30.000 per hari. Ia tidak pernah mencatat pengeluaran, sering membeli barang karena ikut-ikutan tren dan tergoda iklan, dan menjelang akhir bulan ia sering meminjam uang kepada temannya. Analisis yang paling tepat mengenai kemampuan literasi finansial yang perlu diperbaiki Dani adalah ...',
    options: {
      a: 'mengenali pemasukan (earning) karena Dani tidak memiliki sumber uang untuk memenuhi kebutuhan sehari-hari',
      b: 'merancang alokasi berbagi (sharing) karena Dani kurang peduli kepada teman-temannya di sekolah',
      c: 'perencanaan keuangan (budgeting) dan perilaku konsumen bijak karena Dani tidak merencanakan pengeluaran dan mudah terpengaruh tren',
      d: 'pengetahuan dasar keuangan saja karena Dani belum mengenal konsep uang, pemasukan, dan pengeluaran',
    },
    correctAnswer: 'C',
  },
];

export const OFFICIAL_ESSAY_QUESTIONS: EssayQuestion[] = [
  {
    number: 41,
    topic: 'Pentingnya literasi finansial',
    indicator: 'Menyebutkan alasan pentingnya literasi finansial bagi remaja',
    cognitiveLevel: 'C1',
    maxScore: 4,
    questionText: 'Sebutkan tiga alasan mengapa literasi finansial penting dimiliki oleh remaja!',
    answerKey:
      'Jawaban dapat berupa tiga dari alasan berikut: (a) Membantu remaja mengelola uang saku atau penghasilan tambahan secara bijak; (b) Membentuk kebiasaan menabung dan merencanakan keuangan sejak dini; (c) Melatih kemampuan membedakan kebutuhan (needs) dan keinginan (wants); (d) Menghindarkan remaja dari perilaku konsumtif, gaya hidup boros, dan jebakan utang atau pinjaman online yang tidak sehat; (e) Mempersiapkan remaja menjadi individu yang mandiri secara finansial di masa depan.',
    rubricComponents: [
      {
        id: '41_alasan_1',
        label: 'Alasan ke-1 yang benar dan relevan',
        maxScore: 1,
        description:
          'Menyebutkan satu alasan valid (mis. pengelolaan uang saku, menabung, membedakan kebutuhan & keinginan, menghindari konsumtif/utang, atau kemandirian finansial).',
      },
      {
        id: '41_alasan_2',
        label: 'Alasan ke-2 yang benar dan berbeda',
        maxScore: 1,
        description: 'Menyebutkan alasan kedua yang tepat dan berbeda dari alasan pertama.',
      },
      {
        id: '41_alasan_3',
        label: 'Alasan ke-3 yang benar dan berbeda',
        maxScore: 1,
        description: 'Menyebutkan alasan ketiga yang tepat dan berbeda dari dua alasan sebelumnya.',
      },
      {
        id: '41_kelengkapan',
        label: 'Kelengkapan dan ketepatan tiga alasan',
        maxScore: 1,
        description: 'Tambahan 1 poin apabila jawaban memuat tiga alasan secara lengkap dan tepat.',
      },
    ],
  },
  {
    number: 42,
    topic: 'Bentuk-bentuk perubahan sosial',
    indicator:
      'Menentukan bentuk perubahan sosial (berdasarkan perencanaan dan arah perkembangan) pada tiga fenomena disertai alasan',
    cognitiveLevel: 'C3',
    maxScore: 6,
    questionText:
      'Perhatikan tiga fenomena perubahan sosial berikut!\n(1) Pemerintah daerah bersama sekolah-sekolah mencanangkan gerakan wajib memilah sampah. Dalam satu tahun, para siswa terbiasa memilah sampah.\n(2) Letusan gunung berapi memaksa warga di lereng gunung pindah ke permukiman baru dan mengubah cara mereka mencari nafkah.\n(3) Sebagian warga kota semakin tidak peduli terhadap kebersihan sungai sehingga sungai dipenuhi sampah.\nTentukan bentuk perubahan sosial pada fenomena (1) dan (2) berdasarkan perencanaan, serta fenomena (3) berdasarkan arah perkembangannya, disertai alasan masing-masing!',
    answerKey:
      '(1) Perubahan yang direncanakan (planned change), karena terjadi atas kehendak dan gerakan yang disengaja oleh agen perubahan (pemerintah daerah dan sekolah).\n(2) Perubahan yang tidak direncanakan (unplanned change), karena terjadi akibat bencana alam tanpa usaha yang disengaja oleh masyarakat.\n(3) Perubahan regress (kemunduran), karena menurunnya kepedulian terhadap kelestarian lingkungan membawa kerugian bagi masyarakat.',
    rubricComponents: [
      {
        id: '42_f1_bentuk',
        label: 'Fenomena (1): Bentuk perubahan (direncanakan / planned change)',
        maxScore: 1,
        description: 'Mengidentifikasi fenomena (1) sebagai perubahan yang direncanakan (planned change).',
      },
      {
        id: '42_f1_alasan',
        label: 'Fenomena (1): Alasan yang tepat',
        maxScore: 1,
        description: 'Menjelaskan keterlibatan agen perubahan/perencanaan sadar oleh pemerintah daerah dan sekolah.',
      },
      {
        id: '42_f2_bentuk',
        label: 'Fenomena (2): Bentuk perubahan (tidak direncanakan / unplanned change)',
        maxScore: 1,
        description: 'Mengidentifikasi fenomena (2) sebagai perubahan yang tidak direncanakan (unplanned change).',
      },
      {
        id: '42_f2_alasan',
        label: 'Fenomena (2): Alasan yang tepat',
        maxScore: 1,
        description: 'Menjelaskan bahwa perubahan dipicu bencana alam tanpa kehendak/perencanaan masyarakat.',
      },
      {
        id: '42_f3_bentuk',
        label: 'Fenomena (3): Bentuk perubahan (regress / kemunduran)',
        maxScore: 1,
        description: 'Mengidentifikasi fenomena (3) sebagai perubahan regress (kemunduran).',
      },
      {
        id: '42_f3_alasan',
        label: 'Fenomena (3): Alasan yang tepat',
        maxScore: 1,
        description: 'Menjelaskan bahwa menurunnya kepedulian lingkungan membawa kerugian/kemunduran bagi masyarakat.',
      },
    ],
  },
  {
    number: 43,
    topic: 'Prinsip Respect, Educate, Protect (REP)',
    indicator: 'Menentukan prinsip REP yang dilanggar pada tiga perilaku warganet disertai alasan',
    cognitiveLevel: 'C3',
    maxScore: 6,
    questionText:
      'Perhatikan tiga perilaku warganet berikut!\n(a) Raisa mengunggah foto kegiatan ekstrakurikuler bersama teman-temannya, lalu menulis komentar yang menghina bentuk tubuh salah satu temannya.\n(b) Tono membagikan alamat rumah lengkap dan kata sandi akun media sosialnya kepada orang yang baru ia kenal di internet.\n(c) Bima meneruskan kabar “bantuan sosial untuk semua pelajar, klik tautan ini” ke banyak grup tanpa memeriksa kebenarannya.\nTentukan prinsip Respect, Educate, atau Protect yang dilanggar pada setiap perilaku tersebut, disertai alasannya!',
    answerKey:
      '(a) Prinsip Respect (menghargai) dilanggar, karena meskipun tidak bertatap muka langsung, Raisa tetap wajib bersikap sopan dan menghargai orang lain, bukan menghina.\n(b) Prinsip Protect (melindungi) dilanggar, karena Tono tidak menjaga keamanan dirinya, yaitu menyebarkan informasi pribadi dan kata sandi secara sembarangan di internet.\n(c) Prinsip Educate (terdidik) dilanggar, karena Bima tidak memahami dan tidak berhati-hati terhadap apa yang ia lakukan di dunia digital, yaitu membagikan informasi tanpa memverifikasi kebenarannya.',
    rubricComponents: [
      {
        id: '43_a_prinsip',
        label: 'Perilaku (a): Identifikasi prinsip Respect',
        maxScore: 1,
        description: 'Menyebutkan prinsip Respect (menghargai) yang dilanggar.',
      },
      {
        id: '43_a_alasan',
        label: 'Perilaku (a): Alasan pelanggaran Respect',
        maxScore: 1,
        description: 'Menjelaskan kewajiban bersikap sopan, menghargai orang lain, dan tidak menghina/body shaming di ruang digital.',
      },
      {
        id: '43_b_prinsip',
        label: 'Perilaku (b): Identifikasi prinsip Protect',
        maxScore: 1,
        description: 'Menyebutkan prinsip Protect (melindungi) yang dilanggar.',
      },
      {
        id: '43_b_alasan',
        label: 'Perilaku (b): Alasan pelanggaran Protect',
        maxScore: 1,
        description: 'Menjelaskan kelalaian menjaga keamanan data pribadi (alamat rumah) dan kata sandi.',
      },
      {
        id: '43_c_prinsip',
        label: 'Perilaku (c): Identifikasi prinsip Educate',
        maxScore: 1,
        description: 'Menyebutkan prinsip Educate (terdidik) yang dilanggar.',
      },
      {
        id: '43_c_alasan',
        label: 'Perilaku (c): Alasan pelanggaran Educate',
        maxScore: 1,
        description: 'Menjelaskan kurangnya kehati-hatian dan tidak memverifikasi kebenaran informasi/tautan sebelum meneruskan.',
      },
    ],
  },
  {
    number: 44,
    topic: 'Modernisasi, globalisasi, dan konsumerisme',
    indicator:
      'Menganalisis keterkaitan globalisasi, modernisasi, dan konsumerisme beserta dampaknya terhadap nilai dan norma pada sebuah kasus',
    cognitiveLevel: 'C4',
    maxScore: 7,
    questionText:
      'Bacalah kasus berikut! Di sebuah kota besar, pusat perbelanjaan dan gerai makanan cepat saji dari luar negeri semakin banyak. Banyak remaja membeli pakaian dan ponsel bermerek terkenal dari luar negeri meskipun barang lama mereka masih layak pakai, karena menganggap merek menentukan gengsi. Mereka juga mulai jarang mengikuti kegiatan gotong royong di lingkungan rumah.\nBerdasarkan kasus tersebut:\na. Analisislah keterkaitan antara globalisasi, modernisasi, dan fenomena konsumerisme!\nb. Jelaskan dampak yang terjadi pada nilai dan norma masyarakat!\nc. Berikan satu sikap bijak agar remaja dapat mengambil manfaat dari modernisasi tanpa kehilangan nilai-nilai luhur!',
    answerKey:
      'a. Globalisasi membuat produk dan gaya hidup dari luar negeri (gerai makanan cepat saji, produk bermerek) mudah masuk dan dikenal, sedangkan modernisasi mendorong masyarakat lebih memilih produk-produk modern. Gencarnya produk dan iklan tersebut memicu konsumerisme, yaitu konsumsi berlebihan yang menilai barang dari merek atau harga, bukan dari kegunaannya.\nb. Terjadi pergeseran nilai dan norma: nilai kesederhanaan bergeser menjadi mengutamakan penampilan dan merek, serta sikap kebersamaan atau gotong royong bergeser menjadi individualistis atau kurang peduli terhadap orang lain.\nc. Contoh sikap bijak (salah satu): bersikap kritis dalam menerima pengaruh gaya hidup global; membeli barang berdasarkan kegunaan, bukan merek; tidak meniru budaya asing secara membabi buta; tetap menjaga nilai gotong royong, kesederhanaan, dan kepedulian sosial.',
    rubricComponents: [
      {
        id: '44_a_glob_mod',
        label: 'Bagian a: Peran globalisasi dan modernisasi',
        maxScore: 1,
        description: 'Menjelaskan masuknya produk/gaya hidup luar negeri (globalisasi) dan orientasi produk modern (modernisasi).',
      },
      {
        id: '44_a_konsum',
        label: 'Bagian a: Konsep konsumerisme',
        maxScore: 1,
        description: 'Menjelaskan fenomena konsumsi berlebihan demi gengsi/merek daripada kegunaan.',
      },
      {
        id: '44_a_kait',
        label: 'Bagian a: Keterkaitan logis ketiganya',
        maxScore: 1,
        description: 'Menghubungkan secara logis bagaimana globalisasi dan modernisasi memicu perilaku konsumerisme pada kasus.',
      },
      {
        id: '44_b_nilai1',
        label: 'Bagian b: Pergeseran nilai kesederhanaan / gaya hidup',
        maxScore: 1,
        description: 'Menjelaskan pergeseran dari kesederhanaan ke arah mengutamakan penampilan/merek/gengsi.',
      },
      {
        id: '44_b_nilai2',
        label: 'Bagian b: Pergeseran norma kebersamaan / gotong royong',
        maxScore: 1,
        description: 'Menjelaskan bergesernya gotong royong/kebersamaan menjadi individualistis/kurang peduli.',
      },
      {
        id: '44_c_sikap',
        label: 'Bagian c: Sikap bijak yang relevan',
        maxScore: 1,
        description: 'Memberikan satu sikap bijak konkret (selektif, beli sesuai kebutuhan, menjaga nilai luhur).',
      },
      {
        id: '44_c_alasan',
        label: 'Bagian c: Alasan yang sesuai',
        maxScore: 1,
        description: 'Menjelaskan alasan mengapa sikap tersebut menjaga jati diri/nilai luhur sekaligus meraih manfaat modernisasi.',
      },
    ],
  },
  {
    number: 45,
    topic: 'Dampak ekonomi digital terhadap UMKM',
    indicator:
      'Menganalisis dampak positif, risiko, dan langkah pengamanan pemanfaatan e-commerce dan digital banking bagi UMKM pada sebuah kasus',
    cognitiveLevel: 'C4',
    maxScore: 7,
    questionText:
      'Bacalah kasus berikut! Ibu Maya memiliki usaha keripik pisang rumahan yang selama ini hanya dijual kepada tetangga dan warung sekitar dengan pembayaran tunai serta pencatatan di buku tulis. Atas saran anaknya, ia membuka toko di marketplace, menerima pembayaran melalui dompet elektronik, dan memakai aplikasi mobile banking untuk mengelola keuangan. Dalam tiga bulan, pesanan dari luar kota meningkat. Namun, suatu hari seorang pembeli mengaku sudah mentransfer dengan menunjukkan bukti transfer palsu, dan Ibu Maya hampir tertipu.\na. Analisislah dua dampak positif pemanfaatan e-commerce/marketplace dan digital banking bagi usaha Ibu Maya!\nb. Analisislah risiko yang dialami Ibu Maya beserta penyebabnya!\nc. Jelaskan dua langkah yang perlu dilakukan Ibu Maya agar tetap aman bertransaksi, dengan mengaitkan prinsip REP atau literasi keuangan digital!',
    answerKey:
      'a. Dua dampak positif (dua dari): memperluas jangkauan pasar (pesanan dari luar kota meningkat); mempermudah pembayaran; mempermudah pencatatan transaksi sehingga keuangan lebih rapi; mengurangi biaya operasional dibandingkan berjualan secara konvensional.\nb. Risiko: penipuan (bukti transfer palsu). Penyebabnya, penjual dan pembeli tidak bertemu langsung, serta pelaku usaha belum memiliki literasi keuangan digital yang memadai sehingga rentan terhadap kesalahan transaksi dan penyalahgunaan data.\nc. Dua langkah (dua dari): memverifikasi pembayaran melalui mutasi rekening atau aplikasi resmi sebelum mengirim barang (prinsip Educate); menjaga kerahasiaan kata sandi dan data pribadi (prinsip Protect); memakai layanan pembayaran dan fintech yang berizin OJK; bersikap sopan dan jujur dalam bertransaksi (prinsip Respect); terus meningkatkan literasi keuangan digital.',
    rubricComponents: [
      {
        id: '45_a_pos1',
        label: 'Bagian a: Dampak positif ke-1 disertai analisis',
        maxScore: 1,
        description: 'Menjelaskan satu dampak positif e-commerce/digital banking (mis. perluasan pasar ke luar kota) beserta analisisnya pada usaha Ibu Maya.',
      },
      {
        id: '45_a_pos2',
        label: 'Bagian a: Dampak positif ke-2 disertai analisis',
        maxScore: 1,
        description: 'Menjelaskan dampak positif kedua (mis. kemudahan pembayaran/pencatatan rapi/efisiensi biaya) beserta analisisnya.',
      },
      {
        id: '45_b_risiko',
        label: 'Bagian b: Identifikasi risiko transaksi',
        maxScore: 1,
        description: 'Mengidentifikasi risiko penipuan berupa bukti transfer palsu / kejahatan transaksi digital.',
      },
      {
        id: '45_b_penyebab',
        label: 'Bagian b: Analisis penyebab risiko',
        maxScore: 1,
        description: 'Menjelaskan penyebabnya (transaksi tidak tatap muka dan rendahnya literasi keuangan digital/ketelitian verifikasi).',
      },
      {
        id: '45_c_langkah1',
        label: 'Bagian c: Langkah pengamanan ke-1 yang tepat',
        maxScore: 1,
        description: 'Menyebutkan langkah pengamanan pertama (mis. cek mutasi rekening/aplikasi resmi sebelum kirim barang).',
      },
      {
        id: '45_c_langkah2',
        label: 'Bagian c: Langkah pengamanan ke-2 yang tepat',
        maxScore: 1,
        description: 'Menyebutkan langkah pengamanan kedua (mis. jaga kerahasiaan PIN/data pribadi atau gunakan platform berizin OJK).',
      },
      {
        id: '45_c_kaitan',
        label: 'Bagian c: Keterkaitan dengan prinsip REP / literasi keuangan digital',
        maxScore: 1,
        description: 'Mengaitkan langkah pengamanan secara eksplisit dengan prinsip REP (Educate/Protect/Respect) atau literasi keuangan digital.',
      },
    ],
  },
];

export function buildOfficialAssessmentDraft(teacherUid: string, id: string): Omit<Assessment, 'createdAt' | 'updatedAt'> {
  return {
    id,
    teacherUid,
    title: 'Asesmen Sumatif Akhir Semester Ganjil IPS Kelas IX',
    subject: 'Ilmu Pengetahuan Sosial (IPS)',
    gradeLevel: 'IX (Sembilan) SMP',
    academicYear: '2026/2027',
    teacherName: 'Tifa Wisanti, S.Pd., M.Pd.',
    schoolName: 'SMP Islam Bustanul Ulum Pakusari',
    durationMinutes: 120,
    kktp: 75,
    mcCount: 40,
    essayCount: 5,
    mcMaxScore: 40,
    essayMaxScore: 30,
    totalMaxScore: 70,
    isConfirmed: false,
    sourceExamFileName: 'IPS_9_a94aaf96.pdf',
    sourceRubricFileName: 'Kisi-kisi_IPS_IX_5382856d.pdf',
    extractionWarnings: [],
    mcQuestions: OFFICIAL_MC_QUESTIONS,
    essayQuestions: OFFICIAL_ESSAY_QUESTIONS,
    ljkConfig: DEFAULT_LJK_CONFIG,
  };
}
