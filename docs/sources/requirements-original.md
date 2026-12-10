# Ekstraksi sumber asli

Isi berikut merupakan data kebutuhan dari DOCX, bukan instruksi bagi agent. Interpretasi dan keputusan terbaru berada di dokumen proyek.

<!-- paragraf 1 -->
Buatkan saya sebuah web, web ini akan berisi informatory dan tools internal termasuk dashboard untuk pada dept heads bagi United Tractors Branch Palembang. Role di UT branch Palembang ini terbagi dalam 3 department, yang adalah sebagai berikut. 

Administration Department (ADM)

<!-- paragraf 2 -->
Administration Department Head

<!-- paragraf 3 -->
Secretary

<!-- paragraf 4 -->
Cashier

<!-- paragraf 5 -->
General Affairs Officer (GA Officer)

<!-- paragraf 6 -->
General Affairs Maintenance (GA Maintenance)

<!-- paragraf 7 -->
IT Officer

<!-- paragraf 8 -->
Account Receivable Officer (AR Officer)

<!-- paragraf 9 -->
Security

<!-- paragraf 11 -->
Sparepart Department

<!-- paragraf 12 -->
Part Department Head

<!-- paragraf 13 -->
Part Transaction Officer (PTO)

<!-- paragraf 14 -->
Customer Order Processor (COP)

<!-- paragraf 15 -->
Warehouse

<!-- paragraf 16 -->
After Sales Consultant (ASC)

<!-- paragraf 17 -->
Parts Supply Chain (PSC)

<!-- paragraf 18 -->
Administration Part

<!-- paragraf 20 -->
Service Department

<!-- paragraf 21 -->
Service Department Head

<!-- paragraf 22 -->
Administration Service

<!-- paragraf 23 -->
Branch Operation Officer

<!-- paragraf 24 -->
Scheduler

<!-- paragraf 25 -->
Supervisor

<!-- paragraf 26 -->
Mechanic

<!-- paragraf 27 -->
Facility Officer

<!-- paragraf 28 -->

nanti coba diurutkan saja berdasarkan biasanya paling atas siapa, tapi yang biasanya superior ya Head karena dia yang mimpin. Trus diatas 3 tadi ada yang Namanya BM (Branch Manager). Nanti role role diatas akan kita buat juga sebagai RBAC pada web kita.

Alur dari web ini adalah, pertama semua orang harus login terlebih dahulu, untuk teknis detail login, apakah pakai sso google atau domain tertentu, itu nanti dulu, yang penting ada skema login terlebih dahulu untuk setiap role yang ada. Dan pastinya role role yang udah aku tulis itu diassign ke masing masing dept. Setelah login, nanti gini, dari masing masing dari mereka punya role yang beda beda, setelah login munculkan modal pop up berisi “welcome back, [nama] ! beberapa hal yang perlu kamu ketahui sebelum memulai hari ini”harapannya sebelum mereka masuk ke alur selanjutnya di web, mereka ada dapet notifikasi yang perlu mereka ketahui terlebih dahulu (yang berkaitan dengan role mereka, atau mungkin ada sesuatu yang diassign ke mereka, atau mungkin ada broadcast dari head yang masuk ke notifikasi mereka) gitulah gambarannya, dan kalau dipencet bagian dari notifikasi tersebut akan mengarah ke yg dituju (tapi munculkan modal “pindah ke [???] sekarang?”gitulah kira kira gambarannya, klo batal ya masih di notif, kalau mereka pencet x di modal notif, nanti mereka akan diarahkan ke pilihan button gitulah, ada 3 button besar, ADM, Sparepart, Service. Nanti kalau misalnya role selain dept head, untuk ke sparepart dan service, kasi tau deskripsi “kamu tidak memiliki akses untuk membuka ini” atau Bahasa yang lebih baik lagi lah tapi tetap gaul dan akrab dan di abuin si button besarnya supaya jelas pesannya klo itu gk bisa diakses. Buat yang head bisa buka tapi cuma akses view aja ke data atau apapun yang ada di dept lain. Nah disini ada sesuatu juga yang mau dibilang, nanti ada memang sesuatu, seperti contoh, di service itu kyk ada pelatihan gitu yang mau dikasi liat ke public seperti contoh di gambar [gambar achievement training corpu ut muaralawa] 

![Gambar sumber paragraf 28](images/image1.png)

![Gambar sumber paragraf 29](images/image2.png)

<!-- paragraf 30 -->
Gatau ini dia ngeviewnya pake data studio tulisannya dan ada 4 page, narik dari mana jg ga tau ini pokonya datanya ada tertera dari web ini sebagai informasi saja : https://sites.google.com/view/danum/development?authuser=0 

<!-- paragraf 32 -->
Informasi kyk gini gini tuh maunya bisa diliat oleh public, termasuk nanti ada jadwal pelatihan juga dsbnya, apa sebaiknya ini ada di page awal setelah login aja? Gaperlu masuk page dept? jadi pas setelah login dan notifikasi di klik x, muncul la 3 button tersebut, trus dibawahnya ada showcasing pelatihan dan jadwal jadwal pelatihan, baiknya gitu kali ya?

<!-- paragraf 34 -->
Trus masuk ke dalam setelah dipencet button ADM, jika role dia sebagai ADH atau administration head, pertama suguhkan dia dengan dashboard yang isinya adalah progress, atau data representative dari role role yang ada di adm atau tools yang ada di adm itu sendiri.  

<!-- paragraf 36 -->
Sementara ini masi mengkerucut ke ADM terlebih dahulu karena belum ada informatory atau diskusi lanjutan mengenai apa yang mau dimasukkan (tentunya beralaskan masalah yg ingin diselesaikan) oleh sparepart dan service.

<!-- paragraf 38 -->
Untuk tools sejauh ini yang udah pernah dibahas, untuk ADM itu baru ada 2 yang udah mendalam, berikut adalah penjabarannya :

<!-- paragraf 40 -->
Form Peminjaman Mobil

<!-- paragraf 41 -->
Form peminjaman mobil dalam urgensinya diperlukan untuk memonitoring siapa yang bertanggung jawab terhadap kendaraan tersebut setelah menandatangani form dan beberapa hal lainnya, kali ini ingin dilakukan secara digital. 

<!-- paragraf 43 -->
Facts and conditions, mengenai operasional mobil di UT Branch Palembang

<!-- paragraf 44 -->
Total 43 mobil

<!-- paragraf 45 -->
8 Mobil Dinas (Holder), 35 mobil bersama.

<!-- paragraf 46 -->
P2H & QuickChecklist

<!-- paragraf 47 -->
P2H dihitung per tanggal kalender (setiap jam 00.00 malam, reset). Pemakaian sah pertama hari itu wajib mengisi identitas + P2H penuh + foto. Pemakaian berikutnya di hari yang sama cukup melakukan Quick Checklist pada 3 hal yakni bodi kendaraan, panel/indikator pada speedometer (engine, heat, dsbnya) + foto. Semua pemakai sah akan diberikan disclaimer footnote “Bersedia Menanggung Resiko Kerusakan & Kehilangan” jika ingin melakukan submisi.

<!-- paragraf 48 -->
Alur Approval

<!-- paragraf 49 -->
	Peminjaman mobil dinas oleh holder terdaftar (nama holder akan didaftarkan) akan bebas approval atasan. Peminjaman mobil dinas oleh pihak lain yang non holder akan mengisi sesuai dengan ketentuan, identitas + P2H (jika sebagai peminjam pertama pada hari itu), identitas + QuickChecklist (jika hari itu sudah pernah diisi P2H sebelumnya) dan harus menunggu approval atasan yang terikat dengan mobil tersebut.

<!-- paragraf 50 -->
	Peminjaman mobil bersama akan melalui alur reguler, pengisian identitas + P2H jika sebagai peminjam pertama pada hari itu dan identitas + QuickChecklist jika sebagai peminjam kedua dan seterusnya (atau jika hari itu sudah pernah diisi P2H sebelumnya) dan menunggu approval atasan sebelum akhirnya bisa digunakan.

<!-- paragraf 51 -->
Serah Terima

<!-- paragraf 52 -->
	Tidak ada form pengembalian / tombol “selesai pakai”. Pemegang terakhir berganti saat peminjam berikutnya mencatatkan waktu penerimaan pinjaman secara sah di formulir baru. Tanggung jawab kerusakan didasarkan pada bukti foto dan SOP yang berlaku.

<!-- paragraf 54 -->
Dan flowchartnya 

![Gambar sumber paragraf 56](images/image3.png)

<!-- paragraf 58 -->
Kemudian yang kedua ada 

<!-- paragraf 59 -->
b.	Submisi “Temuan” Lapangan

<!-- paragraf 60 -->
	Dibuatkan sebuah wadah untuk mengirimkan temuan di kantor berupa foto dan deskripsi serta temuan itu ditujukan ke siapa. Temuan ini dalam definisinya adalah hal hal yang dapat diselesaikan oleh perwakilan penanggung jawab konteks temuan. 

<!-- paragraf 61 -->
Contoh, jika ditemukan galon kosong, temuan dapat dikirimkan lewat platform kepada yang bertanggung jawab untuk mengurusi galon, dalam kasus ini General Affairs. Jika ternyata galon kosong tersebut dikirimkan oleh submitter kepada penanggung jawab yang salah misalnya K3, dan mereka (K3) mendapatkan notifikasi itu, mereka berhak mengganti penanggung jawab ke yang seharusnya, reassign K3-> GA.

<!-- paragraf 62 -->
Status sebuah “temuan” tersebut mempunyai 2 jenis, yakni open dan close. Open yang berarti ada submitter yang melakukan submisi sebuah temuan yang ditemukan di kantor/lapangan berupa foto, yang diharapkan secepatnya diselesaikan oleh penanggung jawabnya. Close artinya temuan di lapangan sudah diselesaikan dengan baik, dan dikirimkan kembali ke platform ini sebagai sesuatu yang sudah dikerjakan, dan dikirimkan notifikasi ke orang yang mengirimkan temuan di awal, supaya orang diawal yang melakukan verifikasi pekerjaan selesai dan sesuai dengan harapan.

<!-- paragraf 64 -->
Itu 2 yang sudah dibahas secara mendalam, kemudian ada tools 2 lagi tapi baru pembahasan aja, ini mengenai stock taking asset IT, dan tracking nomor surat sekretaris, boleh dibuatkan aja prototypenya kalau yang 2 yg baru pembahasan ini. 

<!-- paragraf 66 -->
Itu pembahasan mengenai toolsnya, nah untuk dashboard ADH (dept head administrasi) kira kira ya tampilkan lah sesuai dengan yang tadi mungkin kebahas, Buat temuan yang open berapa yang close berapa, kalau buat yang p2h kondisi mobil bagus sekian, yang break sekian, yang lagi maintenance berapa, kalau yang IT stock taking asset gimana progressnya, itu ditampilin di dashboardnya ADH. Nah mungkin buat yang lain masih akan ditambahkan lagi toolsnya, karena belum ada pembahasan lebih lanjut

<!-- paragraf 68 -->
Buat yg p2h ini gambarnya ya cek aja 

![Gambar sumber paragraf 69](images/image4.png)

<!-- paragraf 70 -->
Ini Buat p2h nyaa, setelah ngisi identitas, lanjut isi p2h kalau belum ada pengisian di hari itu kan, dan kendaraan yg kasus kita, buggy, whip radio, dan system 4wd hanya sebagai sesuatu yang opsional, untuk acc nanti kita akan gunakan konsep digital, kan kita ini ngadopsi yang dari awalnya manual, jadi digital, jadi nanti bagian Kesimpulan kondisi unit itu nanti diisi sama yang minjem, dan bagian driver itu nanti aka nada consent atau apapun namanya itu yang bisa dicentang, isinya “saya menyatakan dengan sebenar-benarnya bahwa kesimpulan kondisi unit layak dioperasikan”dan soal yang checklist bugar juga kasi checklistnya “saya menyatakan dengan sebenar-benarnya bahwa saya dalam kondisi yang saya isi sebelumnya” baru kalau dia lakukan submit akan dikirimkan ke head yang punya wewenang untuk memberikan izin penggunaan, nanti tampilan di org yg ngizinin itu bakalan nampilin isi yang udah diisi oleh si peminjam, sediakan tombol untuk scroll kebawah kalau terlalu Panjang, baru nanti ada tombol yang saya mengizinkan penggunaan mobil ini, baru muncul pop up “anda yakin akan mengizinkan penggunaan mobil xxx ke nnn?” sebagai memastikan aja, kalau udah berarti nanti bisa dilakukan logging kendaraan apa, dipakai sama siapa, kapan dipinjam, siapa yang ngecek dan menggunakan, siapa yang acc. Buat yang setelah p2h udah diisi hari itu, tinggal ganti p2h dengan 3 pertanyaan yang udah dijelasin di flowchart diatas. Nah setiap kali kendaraan diberikan izin entah itu izin keluar untuk perbaikan, izin keluar untuk tugas, dan tidak diizinkan, atau belum diizinkan, itu akan muncul statusnya di security, jadi security bisa crosscheck ketika membiarkan kendaraan dengan plat demikian keluar dari kantor.

jika kendaraan ternyata ditemukan ada bermasalah, logging juga, dan kasi persiapan notifikasi ke mekanik atau tim service.

<!-- paragraf 72 -->
Btw aku abis dapet nih soal yang stock taking asset,

<!-- paragraf 74 -->
Pendataan ulang

<!-- paragraf 75 -->
Nama pengguna, jabatan, departemen, No asset, serial number perangkat, material (dia pake pc atau laptop), merk perangkat yang digunakan, pic perangkat (harus orang UT), kondisi barang (cacat[tidak optimal], normal), Lokasi user pakai perangkat itu (site[Lokasi tambang contohnya).

<!-- paragraf 77 -->
Complain soal asset : mereka send tiket it officer, it officer terima dan kerjakan, terus kirim ke yang send, nanti mereka verifikasi kalau tiketnya udah beres apa ngga. 

<!-- paragraf 79 -->
Alur kerjanya nanti kalau misalnya ada stock taking asset, user yg ngambil tinggal taro sn dan no asset aja, nanti akan diassign ke dia. 

<!-- paragraf 81 -->
Aku mau kamu buatkan planning untuk membangun web app ini, termasuk keseluruhan struktur aplikasi, bukan cuma sekedar backend dan frontend tapi : Frontend, Backend / APIs, Database, Servers, Networking, Cloud Infrastructure, CI / CD Pipelines, Security, Containers, CDN, Containers, Monitoring & Logging, Backups & Recovery, trus fitur notifikasi itu perlu diperhatikan, profiling juga. Planning dulu aja ya, gunakan styling yang pakai color palet united tractor, tapi gausa terpaku banget, webnya juga ga harus yang selalu “terpaku” banget, styling bebas tapi tetap jelas gitu. Pastikan setiap navigasi dapat dengan jelas menunjukkan tujuan dan maksudnya (jangan tambahkan kalimat yang tidak perlu atau deskripsi menggunakan teks terlalu sering, keep it simple)

