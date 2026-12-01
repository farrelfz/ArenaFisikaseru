// ==========================================================================
// AAS FISIKA XII - BANK 30 SOAL PAS GANJIL TA 2026/2027 (KURIKULUM MERDEKA)
// SMA NEGERI 78 JAKARTA - KEMAGNETAN & INDUKSI ELEKTROMAGNETIK, ARUS AC
// 13 PG • 7 PGK • 6 B-S • 4 MJ
// TEKS, OPSI, DAN KUNCI DISALIN PERSIS DARI NASKAH SOAL (LAMPIRAN GURU)
// ==========================================================================

const MASTER_QUESTIONS = [
    {
        id: "Q01",
        num: 1,
        type: "pg",
        topic: "Medan Magnet Kawat Lurus",
        question: "Sebuah stasiun pengisian kendaraan listrik umum (SPKLU) berteknologi ultra-fast charging menggunakan kabel penghantar vertikal yang dialiri arus searah sebesar 20 A ke arah atas. Seorang teknisi melakukan pengukuran radiasi medan magnetik di titik P yang berjarak 4 cm tepat di sebelah timur kabel tersebut. Jika arah utara ditetapkan masuk tegak lurus bidang gambar menjauhi pengamat, besar dan arah induksi magnetik di titik P adalah ....",
        options: ["1,0 × 10<sup>-4</sup> T ke arah selatan", "1,0 × 10<sup>-4</sup> T ke arah utara", "2,0 × 10<sup>-4</sup> T ke arah utara", "2,0 × 10<sup>-4</sup> T ke arah barat", "4,0 × 10<sup>-4</sup> T ke arah timur"],
        correctIndex: 1,
        diagram: null,
        explanation: "Jawaban: B. Besar induksi magnetik B = (μ<sub>0</sub>·I)/(2πa) = (4π × 10<sup>-7</sup> × 20)/(2π × 4 × 10<sup>-2</sup>) = 1,0 × 10<sup>-4</sup> T. Dengan kaidah tangan kanan (ibu jari ke atas mengikuti arus), di sebelah timur kabel lengkungan keempat jari mengarah masuk bidang gambar (ke arah utara)."
    },
    {
        id: "Q02",
        num: 2,
        type: "pgk",
        topic: "Kawat Melingkar & Solenoida",
        question: "Teknologi pengisian daya nirkabel (wireless charging standar Qi2) pada smartphone modern memanfaatkan kumparan kawat melingkar datar, sedangkan sistem injeksi bahan bakar elektronik pada kendaraan menggunakan katup solenoida untuk mengatur semprotan bahan bakar secara presisi. Berdasarkan prinsip kemagnetan pada kawat melingkar dan solenoida, pilihlah tiga pernyataan yang benar!",
        statements: [
            "Memperbesar jari-jari lilitan kawat melingkar pada kuat arus dan jumlah lilitan tetap akan memperbesar induksi magnetik di pusat lingkaran.",
            "Menambah jumlah lilitan kawat melingkar menjadi dua kali semula tanpa mengubah jari-jari dan arus listrik akan menggandakan kuat medan magnet di pusatnya.",
            "Menyisipkan inti feromagnetik (seperti besi lunak) ke dalam rongga solenoida akan memperkuat medan magnet secara signifikan karena permeabilitas relatif bahan jauh lebih besar dari satu (μ<sub>r</sub> >> 1).",
            "Memanjangkan solenoida menjadi dua kali panjang semula dengan jumlah lilitan dan kuat arus tetap akan memperkecil induksi magnetik di pusatnya menjadi setengahnya.",
            "Kuat medan magnet di ujung solenoida ideal bernilai dua kali lebih besar dibandingkan kuat medan magnet di pusat solenoida."
        ],
        correctSet: [1, 2, 3],
        diagram: null,
        explanation: "Jawaban: Pernyataan 2, 3, dan 4. Medan magnet pusat kawat melingkar B<sub>p</sub> = (μ<sub>0</sub>·I·N)/(2a) sehingga B<sub>p</sub> ∝ N (Pernyataan 2 benar, 1 salah). Pada solenoida berinti bahan B<sub>s</sub> = (μ<sub>r</sub>·μ<sub>0</sub>·I·N)/l sehingga B<sub>s</sub> ∝ μ<sub>r</sub> dan B<sub>s</sub> ∝ 1/l (Pernyataan 3 & 4 benar). Medan di ujung solenoida adalah setengah pusatnya (Pernyataan 5 salah)."
    },
    {
        id: "Q03",
        num: 3,
        type: "bs",
        topic: "Medan Magnet Toroida",
        question: "Dalam pengembangan pembangkit energi bersih masa depan seperti reaktor fusi eksperimental (Tokamak), kumparan berbentuk donat yang disebut toroida digunakan untuk mengurung plasma bersuhu ekstrem agar tidak menyentuh dinding reaktor. Tentukan kebenaran pernyataan-pernyataan berikut terkait karakteristik dan formulasi medan magnet di sumbu efektif toroida!",
        statements: [
            "Garis-garis gaya medan magnet pada toroida ideal terkurung di dalam rongga inti berbentuk lingkaran yang konsentris dengan sumbu toroida.",
            "Besar induksi magnetik di sumbu efektif toroida berbanding lurus dengan jari-jari efektif toroida (R).",
            "Jika jumlah lilitan toroida diperbanyak dua kali lipat dan jari-jari efektifnya juga diperbesar dua kali lipat pada kuat arus yang sama, besar medan magnet di sumbu toroida tetap tidak berubah."
        ],
        correctBools: [true, false, true],
        diagram: null,
        explanation: "Jawaban: Benar – Salah – Benar. Medan magnet terkurung konsentris di dalam rongga toroida (1 Benar). Formula B = (μ<sub>0</sub>·I·N)/(2πR) berbanding terbalik dengan R (2 Salah). Jika N dan R sama-sama dijadikan 2× lipat, besar B tetap (3 Benar)."
    },
    {
        id: "Q04",
        num: 4,
        type: "pg",
        topic: "Gaya Lorentz",
        question: "Pada pengujian purwarupa peluncur elektromagnetik (electromagnetic railgun), sebuah batang penghantar lurus sepanjang 50 cm dialiri arus listrik sebesar 8 A. Batang tersebut berada di dalam medan magnet homogen sebesar 0,4 T dan membentuk sudut 30° terhadap arah garis medan magnet. Besar gaya Lorentz yang dialami oleh batang penghantar tersebut adalah ....",
        options: ["0,4 N", "0,8 N", "0,8√2 N", "0,8√3 N", "1,6 N"],
        correctIndex: 1,
        diagram: null,
        explanation: "Jawaban: B. F = B·I·L·sin 30° = 0,4 × 8 × 0,5 × 0,5 = 0,8 N."
    },
    {
        id: "Q05",
        num: 5,
        type: "pgk",
        topic: "Gaya Lorentz pada Muatan",
        question: "Terapi proton (proton therapy) merupakan teknologi pengobatan kanker presisi tinggi yang memanfaatkan medan magnet homogen untuk membelokkan berkas partikel bermuatan positif (q = +e) tepat menuju jaringan tumor. Seberkas proton ditembakkan lurus ke arah kanan memasuki daerah bermedan magnet homogen yang arahnya masuk tegak lurus bidang gambar. Analisislah lintasan dan dinamika gerak proton tersebut dengan memilih tiga pernyataan yang benar!",
        statements: [
            "Sesaat setelah memasuki medan magnet, proton mengalami gaya Lorentz ke arah atas bidang gambar sehingga lintasannya melengkung berlawanan arah jarum jam.",
            "Jika kelajuan tembak proton ditingkatkan menjadi dua kali semula, jari-jari kelengkungan lintasan proton akan mengecil menjadi setengahnya.",
            "Gaya Lorentz yang bekerja pada proton hanya mengubah arah kecepatan proton tanpa mengubah kelajuan maupun energi kinetiknya.",
            "Memperkuat induksi magnetik (B) di dalam ruang pemandu akan membuat lintasan pembelokan proton menjadi lebih tajam (jari-jari kelengkungan semakin kecil).",
            "Jika berkas proton diganti dengan berkas elektron pada arah tembak yang sama, arah pembelokan lintasannya akan sama dengan arah pembelokan proton."
        ],
        correctSet: [0, 2, 3],
        diagram: null,
        explanation: "Jawaban: Pernyataan 1, 3, dan 4. Kaidah tangan kanan untuk muatan positif (v ke kanan, B masuk bidang ⊗) menghasilkan gaya Lorentz ke atas sehingga lintasan melengkung berlawanan arah jarum jam (1 benar). Gaya Lorentz tegak lurus kecepatan sehingga kelajuan dan energi kinetik tetap (3 benar). Jari-jari R = (m·v)/(q·B), memperbesar B memperkecil R (4 benar)."
    },
    {
        id: "Q06",
        num: 6,
        type: "mj",
        topic: "Penerapan Gaya Lorentz",
        question: "Konsep gaya Lorentz diterapkan secara luas dalam berbagai perangkat elektronik dan transportasi modern. Jodohkan peralatan teknologi pada lajur kiri dengan prinsip kerja gaya Lorentz yang tepat pada lajur kanan!",
        premises: ["Speaker (Pengeras Suara) Dinamis", "Galvanometer Analog", "Kereta Maglev Elektrodinamis"],
        choices: [
            "Gaya tolak dan tarik elektromagnetik antara magnet superkonduktor di badan kereta dan kumparan pemandu di lintasan menghasilkan levitasi serta dorongan tanpa gesekan rel.",
            "Perubahan fluks magnetik pada cakram logam yang berputar menimbulkan arus pusar yang menghasilkan gaya pengereman magnetik tanpa kontak fisik.",
            "Interaksi medan magnet permanen dengan kumparan berarus bolak-balik menghasilkan gaya Lorentz maju-mundur yang menggetarkan membran (konus) sehingga timbul gelombang bunyi.",
            "Momen kopel gaya Lorentz memutar kumparan berarus di dalam medan magnet radial hingga torsinya seimbang dengan pegas spiral yang menggerakkan jarum penunjuk.",
            "Induksi tegangan bolak-balik pada kumparan sekunder akibat perubahan fluks magnetik dari kumparan primer."
        ],
        correctPairs: [2, 3, 0],
        diagram: null,
        explanation: "Jawaban: 1 → C, 2 → D, 3 → A. Speaker dinamis menggetarkan membran melalui gaya Lorentz arus AC (C); galvanometer menggunakan kopel gaya Lorentz yang diimbangi pegas spiral (D); kereta Maglev menggunakan interaksi elektromagnetik superkonduktor dan kumparan pemandu (A)."
    },
    {
        id: "Q07",
        num: 7,
        type: "pg",
        topic: "Fluks Magnetik",
        question: "Sebuah satelit nano pengorbit rendah dilengkapi panel sensor magnetik seluas 200 cm<sup>2</sup> untuk memetakan anomali medan magnet Bumi. Di suatu wilayah orbit dengan induksi magnetik homogen sebesar 5 × 10<sup>-5</sup> T, posisi awal panel sensor tegak lurus terhadap garis-garis medan magnet. Satelit kemudian bermanuver sehingga sudut antara bidang panel sensor dan garis medan magnet menjadi 30°. Fluks magnetik yang menembus bidang panel sensor setelah manuver tersebut adalah ....",
        options: ["1,0 × 10<sup>-6</sup> Wb", "5√3 × 10<sup>-7</sup> Wb", "5,0 × 10<sup>-7</sup> Wb", "2,5 × 10<sup>-7</sup> Wb", "0 Wb"],
        correctIndex: 2,
        diagram: null,
        explanation: "Jawaban: C. Sudut antara garis normal bidang dan medan magnet adalah θ = 90° − 30° = 60°. Fluks magnetik Φ = B·A·cos 60° = (5 × 10<sup>-5</sup>)(2 × 10<sup>-2</sup>)(0,5) = 5,0 × 10<sup>-7</sup> Wb."
    },
    {
        id: "Q08",
        num: 8,
        type: "bs",
        topic: "Hukum Lenz",
        question: "Sistem keamanan pintu rumah pintar (smart door sensor) bekerja menggunakan magnet permanen yang dipasang pada daun pintu dan sebuah kumparan detektor yang terpasang pada kusen pintu. Ketika pintu ditutup, kutub Utara (U) magnet bergerak mendekati mulut kumparan detektor. Tentukan kebenaran pernyataan berikut berdasarkan Hukum Lenz!",
        statements: [
            "Ketika kutub Utara magnet bergerak mendekati kumparan, sisi kumparan yang menghadap magnet akan bertindak sebagai kutub Utara untuk menolak gerakan magnet tersebut.",
            "Apabila pintu dalam keadaan tertutup rapat sehingga magnet diam tepat di depan kumparan, arus induksi yang mengalir pada kumparan mencapai nilai maksimum.",
            "Jika pintu dibuka dengan cepat (kutub Utara magnet menjauhi kumparan), arah arus induksi pada kumparan berbalik arah dan besarnya lebih kuat dibandingkan saat pintu dibuka perlahan."
        ],
        correctBools: [true, false, true],
        diagram: null,
        explanation: "Jawaban: Benar – Salah – Benar. Sesuai Hukum Lenz, kumparan membentuk kutub Utara untuk menolak kutub Utara yang mendekat (1 Benar). Saat magnet diam, ΔΦ = 0 sehingga arus induksi nol (2 Salah). Saat ditarik menjauh dengan cepat, arah arus berbalik dan besarnya lebih kuat (3 Benar)."
    },
    {
        id: "Q09",
        num: 9,
        type: "pg",
        topic: "Hukum Faraday",
        question: "Kompor induksi modern memanaskan peralatan masak secara cepat dan hemat energi melalui perubahan medan magnet berfrekuensi tinggi. Dalam suatu pengujian laboratorium, sebuah kumparan uji berisi 200 lilitan dengan luas penampang 50 cm<sup>2</sup> diletakkan tegak lurus medan magnet. Jika besar induksi magnetik berubah secara linear dari 0,1 T menjadi 0,6 T dalam selang waktu 0,02 s, besar GGL induksi rata-rata yang timbul pada kumparan uji adalah ....",
        options: ["5 V", "10 V", "25 V", "50 V", "125 V"],
        correctIndex: 2,
        diagram: null,
        explanation: "Jawaban: C. |ε| = N·A·(ΔB/Δt) = 200 × (50 × 10<sup>-4</sup>) × (0,6 − 0,1)/0,02 = 1,0 × 25 = 25 V."
    },
    {
        id: "Q10",
        num: 10,
        type: "pgk",
        topic: "Hukum Faraday (Grafik Φ–t)",
        question: "Sebuah kumparan generator mikro yang terdiri atas 100 lilitan diuji pada purwarupa turbin angin vertikal untuk penerangan jalan cerdas (smart street lighting). Perubahan fluks magnetik (Φ) yang menembus kumparan terhadap waktu (t) ditunjukkan pada grafik di bawah ini. Berdasarkan grafik tersebut, pilihlah tiga pernyataan yang benar!",
        statements: [
            "Besar GGL induksi yang dihasilkan kumparan pada selang waktu t = 0 s hingga t = 0,2 s adalah 20 V.",
            "Pada selang waktu t = 0,2 s hingga t = 0,5 s, kumparan menghasilkan GGL induksi konstan sebesar 40 V.",
            "Besar GGL induksi pada selang waktu t = 0,5 s hingga t = 0,6 s adalah dua kali lipat dibandingkan besar GGL induksi pada selang t = 0 s hingga t = 0,2 s.",
            "Polaritas (tanda) GGL induksi pada selang waktu t = 0,5 s hingga t = 0,6 s berlawanan arah dengan polaritas GGL induksi pada selang t = 0 s hingga t = 0,2 s.",
            "Semakin landai kemiringan garis pada grafik Φ – t, semakin besar GGL induksi yang dibangkitkan oleh kumparan."
        ],
        correctSet: [0, 2, 3],
        diagram: SVG_FLUX_GRAPH,
        explanation: "Jawaban: Pernyataan 1, 3, dan 4. Selang 0–0,2 s: |ε<sub>1</sub>| = 100 × (0,04/0,2) = 20 V (1 benar). Selang 0,2–0,5 s: ΔΦ = 0 sehingga ε<sub>2</sub> = 0 (2 salah). Selang 0,5–0,6 s: |ε<sub>3</sub>| = 100 × (0,04/0,1) = 40 V = 2|ε<sub>1</sub>| dengan polaritas berlawanan karena fluks menurun (3 & 4 benar)."
    },
    {
        id: "Q11",
        num: 11,
        type: "mj",
        topic: "Generator",
        question: "Generator listrik mengubah energi mekanik menjadi energi listrik baik dalam bentuk arus bolak-balik (AC) maupun arus searah (DC) bergantung pada komponen penyearah mekanisnya. Jodohkan komponen/karakteristik generator pada lajur kiri dengan penjelasan yang tepat pada lajur kanan!",
        premises: ["Cincin Luncur (Slip Ring)", "Komutator (Cincin Belah)", "Gelombang Keluaran Generator AC"],
        choices: [
            "Satu cincin logam yang terbelah dua berfungsi membalik sambungan ujung kumparan setiap setengah putaran agar arus pada rangkaian luar mengalir satu arah.",
            "Bentuk sinyal arus searah murni yang nilainya selalu konstan mendatar tanpa pernah menyentuh nilai nol.",
            "Sepasang cincin logam utuh yang terhubung ke masing-masing ujung kumparan sehingga mempertahankan arah arus bolak-balik ke rangkaian luar.",
            "Bentuk sinyal sinusoidal yang polaritas tegangan dan arah arusnya berubah secara periodik antara nilai positif dan negatif.",
            "Inti besi berlapis tipis yang berfungsi memperkecil kerugian arus pusar saat rotor berputar cepat."
        ],
        correctPairs: [2, 0, 3],
        diagram: null,
        explanation: "Jawaban: 1 → C, 2 → A, 3 → D. Cincin luncur mempertahankan keluaran AC (C); komutator/cincin belah menyearahkan arus luar (A); gelombang generator AC berbentuk sinusoidal bolak-balik (D)."
    },
    {
        id: "Q12",
        num: 12,
        type: "pg",
        topic: "Generator",
        question: "Sebuah pembangkit listrik tenaga mikrohidro (PLTMH) di desa mandiri energi menggunakan generator AC dengan kumparan berjumlah 500 lilitan dan luas penampang 0,04 m<sup>2</sup>. Kumparan tersebut diputar oleh turbin air dalam medan magnet homogen 0,25 T dengan kecepatan sudut tetap 100 rad/s. Nilai GGL induksi maksimum yang dihasilkan oleh generator tersebut adalah ....",
        options: ["50 V", "125 V", "250 V", "500 V", "1.000 V"],
        correctIndex: 3,
        diagram: null,
        explanation: "Jawaban: D. ε<sub>max</sub> = N·B·A·ω = 500 × 0,25 × 0,04 × 100 = 500 V."
    },
    {
        id: "Q13",
        num: 13,
        type: "bs",
        topic: "Motor Listrik",
        question: "Motor listrik arus searah (brushed DC motor) masih banyak digunakan sebagai aktuator mekanis, seperti pada sistem penggerak kaca jendela mobil (power window) dan lengan robotik sederhana. Tentukan kebenaran pernyataan berikut mengenai prinsip kerja motor listrik DC!",
        statements: [
            "Motor listrik bekerja berdasarkan prinsip konversi energi listrik menjadi energi mekanik akibat timbulnya kopel gaya Lorentz pada kumparan berarus di dalam medan magnet.",
            "Fungsi utama cincin belah (komutator) pada motor listrik DC adalah membalik arah arus listrik di dalam kumparan setiap setengah putaran agar torsi putaran tetap searah.",
            "Tanpa keberadaan cincin belah, kumparan motor listrik DC akan berputar satu arah secara terus-menerus dengan kecepatan sudut yang jauh lebih tinggi."
        ],
        correctBools: [true, true, false],
        diagram: null,
        explanation: "Jawaban: Benar – Benar – Salah. Motor listrik mengubah energi listrik menjadi mekanik via kopel gaya Lorentz (1 Benar); cincin belah membalik arus kumparan tiap setengah putaran agar torsi tetap searah (2 Benar); tanpa cincin belah, kumparan tidak dapat berputar penuh satu arah (3 Salah)."
    },
    {
        id: "Q14",
        num: 14,
        type: "pg",
        topic: "Transformator",
        question: "Sebuah adaptor pengisi daya laptop gaming berdaya tinggi menggunakan transformator step-down untuk menurunkan tegangan jaringan listrik PLN dari 220 V menjadi 20 V. Saat mengisi daya dengan kuat arus keluaran (sekunder) sebesar 4,4 A, efisiensi transformator tercatat sebesar 80%. Besar kuat arus masukan (primer) yang ditarik dari jaringan PLN adalah ....",
        options: ["0,25 A", "0,40 A", "0,50 A", "0,80 A", "1,25 A"],
        correctIndex: 2,
        diagram: null,
        explanation: "Jawaban: C. η = (V<sub>s</sub>·I<sub>s</sub>)/(V<sub>p</sub>·I<sub>p</sub>) ⇒ 0,8 = (20 × 4,4)/(220 × I<sub>p</sub>) = 88/(220·I<sub>p</sub>) = 0,4/I<sub>p</sub> ⇒ I<sub>p</sub> = 0,4/0,8 = 0,50 A."
    },
    {
        id: "Q15",
        num: 15,
        type: "pgk",
        topic: "Transformator",
        question: "Pusat data (data center) kecerdasan buatan (AI) membutuhkan transformator distribusi berdaya besar dengan efisiensi sangat tinggi agar tidak terjadi pemborosan energi listrik menjadi panas berlebih. Analisislah faktor penyebab rugi-rugi daya pada transformator dan upaya teknis untuk meminimalkannya dengan memilih tiga pernyataan yang benar!",
        statements: [
            "Rugi daya akibat efek Joule (I<sup>2</sup>R) terjadi karena hambatan listrik kawat lilitan tembaga yang mengubah energi listrik menjadi kalor, dan diminimalkan dengan menggunakan kawat penghantar berhambatan jenis rendah.",
            "Arus Eddy (arus pusar) timbul di dalam inti besi akibat perubahan fluks magnetik dan diminimalkan dengan menyusun inti besi dari pelat-pelat tipis yang saling diisolasi (dilaminasi).",
            "Rugi histeresis disebabkan oleh energi yang terbuang saat domain magnetik inti besi berulang kali dibalik polaritasnya oleh arus AC, sehingga dikurangi dengan menggunakan bahan inti besi lunak (soft iron / baja silikon).",
            "Mengganti inti besi berlapis dengan satu blok besi pejal utuh akan menghilangkan arus Eddy sepenuhnya karena hambatan listrik inti menjadi sangat besar.",
            "Kebocoran fluks magnetik hanya dapat terjadi pada transformator step-up dan tidak pernah terjadi pada transformator step-down."
        ],
        correctSet: [0, 1, 2],
        diagram: null,
        explanation: "Jawaban: Pernyataan 1, 2, dan 3. Efek Joule (I<sup>2</sup>R) ditekan dengan kawat berhambatan jenis rendah (1 benar); arus Eddy ditekan dengan inti besi berlaminasi (2 benar); rugi histeresis ditekan dengan inti feromagnetik lunak (3 benar)."
    },
    {
        id: "Q16",
        num: 16,
        type: "pg",
        topic: "Arus AC",
        question: "Sistem inverter pada panel surya atap menghasilkan tegangan bolak-balik sinusoidal dengan persamaan V(t) = 220√2 sin(100πt) volt. Jika inverter tersebut dihubungkan pada elemen pemanas air resistif murni dengan hambatan R = 44 Ω, nilai tegangan efektif (V<sub>ef</sub>) dan kuat arus maksimum (I<sub>m</sub>) yang mengalir pada pemanas berturut-turut adalah ....",
        options: ["V<sub>ef</sub> = 220 V dan I<sub>m</sub> = 5 A", "V<sub>ef</sub> = 220 V dan I<sub>m</sub> = 5√2 A", "V<sub>ef</sub> = 220√2 V dan I<sub>m</sub> = 5 A", "V<sub>ef</sub> = 110√2 V dan I<sub>m</sub> = 5√2 A", "V<sub>ef</sub> = 220 V dan I<sub>m</sub> = 10 A"],
        correctIndex: 1,
        diagram: null,
        explanation: "Jawaban: B. Dari V(t) = 220√2 sin(100πt), V<sub>m</sub> = 220√2 V. Maka V<sub>ef</sub> = V<sub>m</sub>/√2 = 220 V dan I<sub>m</sub> = V<sub>m</sub>/R = (220√2)/44 = 5√2 A."
    },
    {
        id: "Q17",
        num: 17,
        type: "bs",
        topic: "Arus AC",
        question: "Dalam perancangan rangkaian penapis sinyal (filter) pada perangkat audio dan catu daya AC, pemahaman mengenai hubungan fase antara arus dan tegangan pada komponen murni sangat menentukan kinerja rangkaian. Tentukan kebenaran pernyataan-pernyataan berikut!",
        statements: [
            "Pada rangkaian resistor murni (R), gelombang tegangan dan gelombang kuat arus bolak-balik berada dalam keadaan sefase (beda fase 0°).",
            "Pada rangkaian induktor murni (L), gelombang arus listrik mendahului gelombang tegangan sebesar sudut fase 90°.",
            "Pada rangkaian kapasitor murni (C), gelombang arus listrik mendahului gelombang tegangan sebesar sudut fase 90°."
        ],
        correctBools: [true, false, true],
        diagram: null,
        explanation: "Jawaban: Benar – Salah – Benar. Pada resistor murni V dan I sefase (1 Benar); pada induktor murni tegangan mendahului arus 90° (2 Salah); pada kapasitor murni arus mendahului tegangan 90° (3 Benar)."
    },
    {
        id: "Q18",
        num: 18,
        type: "pg",
        topic: "Arus AC",
        question: "Seorang siswa SMA N 78 Jakarta mengamati sinyal tegangan bolak-balik dari generator fungsi menggunakan osiloskop digital di laboratorium fisika. Tombol pengatur vertikal (volt/div) diatur pada posisi 2 V/div dan pengatur horizontal (time/div) diatur pada posisi 5 ms/div. Pada layar osiloskop terlihat satu gelombang penuh sinusoidal memiliki tinggi dari lembah terbawah hingga puncak tertinggi sebesar 4 kotak (div) dan panjang horizontal untuk satu siklus penuh sebesar 4 kotak (div). Nilai tegangan puncak-ke-puncak (V<sub>pp</sub>) dan frekuensi gelombang tersebut adalah ....",
        options: ["V<sub>pp</sub> = 4 V dan f = 50 Hz", "V<sub>pp</sub> = 8 V dan f = 20 Hz", "V<sub>pp</sub> = 8 V dan f = 50 Hz", "V<sub>pp</sub> = 16 V dan f = 50 Hz", "V<sub>pp</sub> = 8 V dan f = 200 Hz"],
        correctIndex: 2,
        diagram: null,
        explanation: "Jawaban: C. V<sub>pp</sub> = 4 div × 2 V/div = 8 V. Periode T = 4 div × 5 ms/div = 20 ms = 0,02 s, sehingga frekuensi f = 1/T = 1/0,02 = 50 Hz."
    },
    {
        id: "Q19",
        num: 19,
        type: "mj",
        topic: "Arus AC",
        question: "Sistem kelistrikan arus bolak-balik melibatkan berbagai besaran fisis yang tercantum pada spesifikasi peralatan listrik modern. Jodohkan istilah besaran arus AC pada lajur kiri dengan definisi serta satuan SI yang tepat pada lajur kanan!",
        premises: ["Impedansi (Z)", "Reaktansi Induktif (X<sub>L</sub>)", "Daya Aktif (P)", "Faktor Daya (cos φ)"],
        choices: [
            "Daya listrik sesungguhnya yang diserap beban dan diubah menjadi energi berguna (panas, cahaya, gerak) dengan satuan watt (W).",
            "Perbandingan antara daya aktif terhadap daya tampak yang merupakan besaran tak bersatuan (bernilai 0 hingga 1).",
            "Hambatan total gabungan dari unsur resistif, induktif, dan kapasitif dalam rangkaian arus bolak-balik dengan satuan ohm (Ω).",
            "Daya semu hasil perkalian langsung tegangan efektif dan arus efektif tanpa memperhitungkan sudut fase dengan satuan volt-ampere (VA).",
            "Hambatan yang timbul akibat sifat induktansi diri kumparan terhadap perubahan arus bolak-balik dengan satuan ohm (Ω)."
        ],
        correctPairs: [2, 4, 0, 1],
        diagram: null,
        explanation: "Jawaban: 1 → C, 2 → E, 3 → A, 4 → B. Impedansi (Z) hambatan total dalam Ω (C); reaktansi induktif (X<sub>L</sub>) hambatan induktor dalam Ω (E); daya aktif (P) daya berguna dalam W (A); faktor daya (cos φ) rasio daya aktif terhadap daya tampak, tak bersatuan (B)."
    },
    {
        id: "Q20",
        num: 20,
        type: "pg",
        topic: "Reaktansi & Impedansi",
        question: "Rangkaian crossover pasif pada sistem tata suara (sound system) menggunakan komponen induktor dan kapasitor untuk memisahkan frekuensi nada rendah (bass) dan nada tinggi (treble). Jika sebuah induktor berinduktansi L = 0,2 H dan kapasitor berkapasitansi C = 50 μF dihubungkan dengan sumber tegangan AC berkecepatan sudut ω = 200 rad/s, nilai reaktansi induktif (X<sub>L</sub>) dan reaktansi kapasitif (X<sub>C</sub>) berturut-turut adalah ....",
        options: ["X<sub>L</sub> = 40 Ω dan X<sub>C</sub> = 100 Ω", "X<sub>L</sub> = 40 Ω dan X<sub>C</sub> = 250 Ω", "X<sub>L</sub> = 100 Ω dan X<sub>C</sub> = 40 Ω", "X<sub>L</sub> = 20 Ω dan X<sub>C</sub> = 100 Ω", "X<sub>L</sub> = 400 Ω dan X<sub>C</sub> = 10 Ω"],
        correctIndex: 0,
        diagram: null,
        explanation: "Jawaban: A. X<sub>L</sub> = ω·L = 200 × 0,2 = 40 Ω; X<sub>C</sub> = 1/(ω·C) = 1/(200 × 50 × 10<sup>-6</sup>) = 100 Ω."
    },
    {
        id: "Q21",
        num: 21,
        type: "pg",
        topic: "Reaktansi & Impedansi",
        question: "Suatu modul rangkaian seri RLC pada perangkat elektronik terdiri atas resistor dengan hambatan R = 60 Ω, induktor dengan reaktansi induktif X<sub>L</sub> = 110 Ω, dan kapasitor dengan reaktansi kapasitif X<sub>C</sub> = 30 Ω. Besar impedansi total (Z) rangkaian seri tersebut adalah ....",
        options: ["80 Ω", "100 Ω", "140 Ω", "170 Ω", "200 Ω"],
        correctIndex: 1,
        diagram: null,
        explanation: "Jawaban: B. Z = √[R<sup>2</sup> + (X<sub>L</sub> − X<sub>C</sub>)<sup>2</sup>] = √[60<sup>2</sup> + (110 − 30)<sup>2</sup>] = √(3.600 + 6.400) = 100 Ω."
    },
    {
        id: "Q22",
        num: 22,
        type: "pgk",
        topic: "Rangkaian RLC Seri",
        question: "Dalam suatu eksperimen rangkaian seri RLC menggunakan sumber tegangan AC berfrekuensi variabel, terukur nilai hambatan resistor R = 30 Ω, reaktansi induktif X<sub>L</sub> = 20 Ω, dan reaktansi kapasitif X<sub>C</sub> = 60 Ω. Analisislah sifat kelistrikan rangkaian pada kondisi tersebut dengan memilih tiga pernyataan yang benar!",
        statements: [
            "Rangkaian bersifat kapasitif karena nilai reaktansi kapasitif lebih besar daripada reaktansi induktif (X<sub>C</sub> > X<sub>L</sub>).",
            "Gelombang tegangan total pada ujung-ujung rangkaian mendahului gelombang arus listrik sebesar sudut fase 53°.",
            "Impedansi total rangkaian tersebut adalah 50 Ω dengan faktor daya sebesar 0,6.",
            "Apabila frekuensi sumber tegangan AC dinaikkan secara bertahap, nilai X<sub>L</sub> akan meningkat sedangkan X<sub>C</sub> akan menurun hingga suatu saat rangkaian dapat bersifat resistif.",
            "Jika komponen kapasitor dilepas dari rangkaian (hanya tersisa R dan L), sifat rangkaian akan berubah menjadi resistif murni."
        ],
        correctSet: [0, 2, 3],
        diagram: null,
        explanation: "Jawaban: Pernyataan 1, 3, dan 4. Karena X<sub>C</sub> > X<sub>L</sub> (60 Ω > 20 Ω), rangkaian bersifat kapasitif dengan arus mendahului tegangan (1 benar, 2 salah). Z = √[30<sup>2</sup> + (20 − 60)<sup>2</sup>] = 50 Ω dan cos φ = R/Z = 30/50 = 0,6 (3 benar). Menaikkan frekuensi menaikkan X<sub>L</sub> dan menurunkan X<sub>C</sub> hingga X<sub>L</sub> = X<sub>C</sub> (4 benar)."
    },
    {
        id: "Q23",
        num: 23,
        type: "pg",
        topic: "Reaktansi & Impedansi",
        question: "Sebuah rangkaian seri terdiri atas resistor R = 30 Ω, induktor dengan X<sub>L</sub> = 70 Ω, dan kapasitor dengan X<sub>C</sub> = 30 Ω. Rangkaian tersebut dihubungkan dengan sumber tegangan bolak-balik efektif sebesar V<sub>ef</sub> = 100 V. Kuat arus efektif (I<sub>ef</sub>) yang mengalir dalam rangkaian dan jatuh tegangan efektif pada ujung-ujung induktor (V<sub>L</sub>) berturut-turut adalah ....",
        options: ["I<sub>ef</sub> = 1 A dan V<sub>L</sub> = 70 V", "I<sub>ef</sub> = 2 A dan V<sub>L</sub> = 60 V", "I<sub>ef</sub> = 2 A dan V<sub>L</sub> = 100 V", "I<sub>ef</sub> = 2 A dan V<sub>L</sub> = 140 V", "I<sub>ef</sub> = 4 A dan V<sub>L</sub> = 280 V"],
        correctIndex: 3,
        diagram: null,
        explanation: "Jawaban: D. Z = √[30<sup>2</sup> + (70 − 30)<sup>2</sup>] = 50 Ω. Kuat arus efektif I<sub>ef</sub> = V<sub>ef</sub>/Z = 100/50 = 2 A, sehingga V<sub>L</sub> = I<sub>ef</sub>·X<sub>L</sub> = 2 × 70 = 140 V."
    },
    {
        id: "Q24",
        num: 24,
        type: "pgk",
        topic: "Daya AC",
        question: "Industri manufaktur modern yang mengoperasikan banyak motor listrik induksi wajib menjaga faktor daya (cos φ) agar tetap tinggi supaya penggunaan energi listrik efisien dan terhindar dari denda daya reaktif oleh penyedia listrik. Suatu beban industri dimodelkan sebagai rangkaian RLC seri dengan R = 80 Ω dan impedansi total Z = 100 Ω, yang dihubungkan ke sumber tegangan efektif V<sub>ef</sub> = 200 V. Analisislah parameter daya pada rangkaian tersebut dengan memilih tiga pernyataan yang benar!",
        statements: [
            "Faktor daya (cos φ) rangkaian tersebut bernilai 0,8.",
            "Daya tampak (daya semu) yang ditarik dari sumber tegangan adalah sebesar 400 VA.",
            "Daya sesungguhnya (daya nyata) yang terdisipasi menjadi energi berguna pada resistor adalah 320 W.",
            "Seluruh daya listrik sebesar 400 W diubah menjadi energi panas pada resistor karena induktor dan kapasitor ideal juga mendisipasikan daya aktif.",
            "Pemasangan bank kapasitor (capacitor bank) secara paralel pada beban industri yang terlalu induktif bertujuan memperkecil faktor daya mendekati nol."
        ],
        correctSet: [0, 1, 2],
        diagram: null,
        explanation: "Jawaban: Pernyataan 1, 2, dan 3. Faktor daya cos φ = R/Z = 80/100 = 0,8 (1 benar). I<sub>ef</sub> = 200/100 = 2 A sehingga daya tampak S = V<sub>ef</sub>·I<sub>ef</sub> = 400 VA (2 benar). Daya nyata P = S·cos φ = 400 × 0,8 = 320 W (3 benar)."
    },
    {
        id: "Q25",
        num: 25,
        type: "bs",
        topic: "Diagram Fasor",
        question: "Diagram fasor (vektor putar) digunakan dalam teknik elektro untuk memvisualisasikan perbedaan sudut fase antara tegangan pada tiap komponen dan arus listrik dalam rangkaian seri RLC. Tentukan kebenaran pernyataan berikut terkait konstruksi diagram fasor rangkaian seri RLC saat berada pada kondisi bersifat kapasitif (V<sub>C</sub> > V<sub>L</sub>)!",
        statements: [
            "Jika fasor arus I dijadikan acuan pada arah sumbu horizontal positif (0°), maka fasor tegangan resistor (V<sub>R</sub>) digambarkan searah dengan fasor arus I.",
            "Pada kondisi rangkaian bersifat kapasitif (V<sub>C</sub> > V<sub>L</sub>), fasor tegangan total (V) berada di kuadran IV (di bawah sumbu fasor arus I), yang menunjukkan bahwa tegangan total tertinggal terhadap arus.",
            "Fasor tegangan induktor (V<sub>L</sub>) dan fasor tegangan kapasitor (V<sub>C</sub>) digambarkan saling tegak lurus (90°) satu sama lain dalam diagram fasor rangkaian RLC seri."
        ],
        correctBools: [true, true, false],
        diagram: null,
        explanation: "Jawaban: Benar – Benar – Salah. Fasor V<sub>R</sub> searah dengan arus I (1 Benar). Saat bersifat kapasitif (V<sub>C</sub> > V<sub>L</sub>), fasor tegangan total V berada di kuadran IV (2 Benar). Fasor V<sub>L</sub> (+90°) dan V<sub>C</sub> (−90°) saling berlawanan arah 180° (3 Salah)."
    },
    {
        id: "Q26",
        num: 26,
        type: "mj",
        topic: "Fase Arus & Tegangan",
        question: "Setiap komponen pasif dalam rangkaian arus bolak-balik memiliki karakteristik unik dalam menggeser fase gelombang arus listrik terhadap gelombang tegangannya. Jodohkan komponen pada lajur kiri dengan pergeseran fase arus terhadap tegangan (θ) yang tepat pada lajur kanan!",
        premises: ["Resistor Murni (R)", "Kapasitor Murni (C)", "Induktor Murni (L)"],
        choices: [
            "Membuat gelombang arus mendahului gelombang tegangan sebesar seperempat siklus (θ = +90°).",
            "Membalik fase arus berlawanan sempurna dengan gelombang tegangan pada semua frekuensi (θ = 180°).",
            "Mempertahankan gelombang arus tetap sefase dengan gelombang tegangan (θ = 0°).",
            "Membuat gelombang arus tertinggal di belakang gelombang tegangan sebesar seperempat siklus (θ = −90°).",
            "Menghasilkan pergeseran fase arus yang selalu tetap sebesar θ = +45° tanpa bergantung pada frekuensi."
        ],
        correctPairs: [2, 0, 3],
        diagram: null,
        explanation: "Jawaban: 1 → C, 2 → A, 3 → D. Resistor murni θ = 0° (C); kapasitor murni arus mendahului tegangan θ = +90° (A); induktor murni arus tertinggal tegangan θ = −90° (D)."
    },
    {
        id: "Q27",
        num: 27,
        type: "bs",
        topic: "Resonansi RLC",
        question: "Fenomena resonansi listrik merupakan fondasi utama dalam sistem komunikasi nirkabel modern serta teknologi pengisian daya nirkabel resonan jarak menengah. Tentukan kebenaran pernyataan berikut terkait syarat-syarat fisis terjadinya resonansi pada rangkaian seri RLC!",
        statements: [
            "Resonansi pada rangkaian seri RLC terjadi apabila nilai reaktansi induktif tepat sama dengan nilai reaktansi kapasitif (X<sub>L</sub> = X<sub>C</sub>).",
            "Pada saat terjadi resonansi, impedansi rangkaian mencapai nilai minimum yang sama dengan hambatan resistornya (Z = R) sehingga kuat arus yang mengalir mencapai nilai maksimum.",
            "Ketika rangkaian mengalami resonansi, sudut beda fase antara tegangan dan arus bernilai φ = 90° sehingga faktor daya rangkaian bernilai nol."
        ],
        correctBools: [true, true, false],
        diagram: null,
        explanation: "Jawaban: Benar – Benar – Salah. Syarat resonansi X<sub>L</sub> = X<sub>C</sub> (1 Benar); impedansi minimum Z = R sehingga arus maksimum (2 Benar); saat resonansi φ = 0° dan faktor daya cos φ = 1 (3 Salah)."
    },
    {
        id: "Q28",
        num: 28,
        type: "pg",
        topic: "Resonansi RLC",
        question: "Sebuah sirkuit penala (tuner) penerima sinyal pada perangkat Internet of Things (IoT) tersusun dari rangkaian seri RLC dengan induktor berinduktansi L = 25 mH dan kapasitor berkapasitansi C = 40 μF. Besar frekuensi resonansi (f<sub>r</sub>) dari sistem sirkuit tersebut adalah ....",
        options: ["250/π Hz", "500/π Hz", "1.000/π Hz", "500π Hz", "1.000π Hz"],
        correctIndex: 1,
        diagram: null,
        explanation: "Jawaban: B. f<sub>r</sub> = 1/(2π√(L·C)) = 1/(2π√(25 × 10<sup>-3</sup> × 40 × 10<sup>-6</sup>)) = 1/(2π√(10<sup>-6</sup>)) = 1/(2π × 10<sup>-3</sup>) = 500/π Hz."
    },
    {
        id: "Q29",
        num: 29,
        type: "pgk",
        topic: "Resonansi RLC",
        question: "Teknologi gerbang tol nirsentuh (Multi Lane Free Flow / MLFF) dan penerima gelombang radio komunikasi bekerja berdasarkan prinsip tuning (penyamaan frekuensi) menggunakan sirkuit LC resonan agar perangkat hanya menangkap sinyal dari pemancar yang dituju di tengah ribuan gelombang elektromagnetik di udara. Analisislah prinsip kerja tuning tersebut dengan memilih tiga pernyataan yang benar!",
        statements: [
            "Proses tuning bekerja dengan cara mengatur nilai kapasitansi kapasitor variabel (atau induktansi induktor) hingga frekuensi alami sirkuit penerima tepat sama dengan frekuensi gelombang pemancar yang diinginkan.",
            "Ketika frekuensi gelombang pemancar sama dengan frekuensi resonansi sirkuit penerima, amplitudo arus listrik yang diinduksikan pada sirkuit mencapai nilai maksimum sehingga sinyal stasiun tersebut terseleksi paling kuat.",
            "Sinyal dari stasiun pemancar lain yang frekuensinya jauh berbeda dari frekuensi resonansi akan mengalami impedansi rangkaian yang besar sehingga arusnya teredam (sangat lemah).",
            "Pada saat sirkuit penerima menangkap sinyal secara optimal melalui resonansi, reaktansi induktif bernilai nol sedangkan reaktansi kapasitif bernilai tak hingga.",
            "Memperbesar kapasitas kapasitor variabel pada sirkuit tuner akan menaikkan frekuensi resonansi gelombang yang dapat ditangkap."
        ],
        correctSet: [0, 1, 2],
        diagram: null,
        explanation: "Jawaban: Pernyataan 1, 2, dan 3. Tuning menyamakan frekuensi alami LC dengan frekuensi pemancar (1 benar) sehingga arus sinyal maksimum (2 benar), sedangkan sinyal pemancar lain teredam impedansi besar (3 benar). Saat resonansi X<sub>L</sub> = X<sub>C</sub> ≠ 0 (4 salah) dan memperbesar C menurunkan f<sub>r</sub> (5 salah)."
    },
    {
        id: "Q30",
        num: 30,
        type: "pg",
        topic: "Resonansi RLC",
        question: "Seorang siswa anggota ekstrakurikuler elektronika merancang sirkuit penala penerima sinyal suar darurat yang memancarkan gelombang pada frekuensi f = 10<sup>6</sup>/π Hz. Di meja kerjanya tersedia sebuah induktor tetap dengan nilai induktansi L = 2,5 mH. Agar rangkaian dapat beresonansi dan menangkap sinyal suar darurat tersebut secara optimal, kapasitor variabel (C) pada sirkuit harus diatur pada nilai ....",
        options: ["10 pF (1,0 × 10<sup>-11</sup> F)", "25 pF (2,5 × 10<sup>-11</sup> F)", "100 pF (1,0 × 10<sup>-10</sup> F)", "250 pF (2,5 × 10<sup>-10</sup> F)", "1.000 pF (1,0 × 10<sup>-9</sup> F)"],
        correctIndex: 2,
        diagram: null,
        explanation: "Jawaban: C. f<sub>r</sub> = 1/(2π√(L·C)) ⇒ 10<sup>6</sup>/π = 1/(2π√(2,5 × 10<sup>-3</sup>·C)) ⇒ 10<sup>6</sup> = 1/(2√(2,5 × 10<sup>-3</sup>·C)). Kuadratkan kedua ruas: 10<sup>12</sup> = 1/(4 × 2,5 × 10<sup>-3</sup>·C) = 1/(10<sup>-2</sup>·C) ⇒ C = 10<sup>-10</sup> F = 100 pF."
    }
];

// Bank cadangan (tidak dipakai; disediakan agar kode lama tetap kompatibel)
const QUESTIONS_RESERVE = [];

if (typeof module !== "undefined") {
    module.exports = { MASTER_QUESTIONS, QUESTIONS_RESERVE: [] };
}
