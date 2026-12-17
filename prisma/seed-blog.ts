import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Artikel awal. Artikel yang slug-nya sudah ada tidak ditimpa, jadi aman
// dijalankan ulang setelah artikelnya diedit dari /admin/blog.
const posts = [
  {
    slug: "cara-membuat-undangan-digital-gratis",
    title: "Cara membuat undangan digital gratis, dari pilih tema sampai kirim",
    description:
      "Panduan membuat undangan pernikahan digital gratis di Kekawinan: data yang perlu disiapkan, urutan pengisian, dan hal yang dicek sebelum dikirim.",
    cover: "/images/features/theme-brand.webp",
    coverAlt: "Pasangan memilih tema undangan digital di layar tablet",
    content: `Membuat undangan digital tidak butuh kemampuan desain. Yang sering bikin lama justru mengumpulkan datanya: jam akad yang belum pasti, ejaan gelar orang tua, atau foto yang masih tersebar di beberapa HP. Siapkan itu dulu, sisanya tinggal mengisi form.

## Siapkan datanya dulu

Kumpulkan hal berikut dalam satu catatan sebelum mulai:

- Nama lengkap dan nama panggilan kedua mempelai.
- Nama orang tua, lengkap dengan gelar yang ingin ditulis.
- Tanggal, jam, dan alamat akad atau pemberkatan serta resepsi.
- Link Google Maps untuk setiap lokasi.
- Foto berdua yang ingin ditampilkan.
- Nomor rekening atau e-wallet, kalau ingin menerima amplop digital.

Minta kedua keluarga memeriksa ejaan nama dan gelar. Bagian ini paling sering direvisi setelah undangan jadi.

## Pilih tema lewat demonya

Buka [halaman tema](/tema), lalu lihat demonya lewat HP karena sebagian besar tamu juga akan membukanya dari sana. Perhatikan apakah tulisannya mudah dibaca oleh orang tua kalian, bukan hanya apakah warnanya cocok.

Kalau bingung, mulai dari warna dekorasi atau busana. Tema dengan warna senada membuat undangan dan acaranya terasa menyatu.

## Buat undangan dan isi detailnya

1. [Daftar akun gratis](/auth/register), lalu tekan tombol Buat undangan.
2. Tentukan link undangan, misalnya kekawinan.com/nama-kalian. Pilih yang pendek dan mudah dieja.
3. Pilih tema yang sudah kalian tentukan.
4. Isi cover pembuka, informasi mempelai, dan informasi acara.
5. Tambahkan galeri foto dan love story kalau kalian mau.
6. Atur amplop digital atau daftar kado kalau diperlukan.

Pasangan atau keluarga bisa ikut mengisi lewat fitur kolaborator, jadi kalian tidak perlu berbagi password.

## Cek sebelum dikirim

Buka Pratinjau dan baca pelan-pelan seperti tamu yang belum tahu apa-apa. Pastikan hal ini:

- Hari dan tanggalnya cocok. Cek lagi di kalender.
- Tombol peta membuka lokasi yang benar.
- Nomor rekening sesuai dengan nama pemiliknya.
- Foto wajah tidak terpotong di layar HP.

Kalau ada yang berubah setelah undangan dikirim, kalian tetap bisa mengeditnya. Tamu yang membuka ulang link akan melihat isi terbaru.

## Perhatikan masa aktifnya

Undangan di Kekawinan aktif selama 3 bulan sejak dibuat, atau sampai 2 minggu setelah hari pernikahan kalau tanggal itu lebih lama. Simpan ucapan dan data tamu yang ingin kalian arsipkan sebelum masa aktifnya habis. Penjelasan lengkapnya ada di [halaman FAQ](/faq).`,
  },
  {
    slug: "contoh-kata-kata-undangan-pernikahan",
    title: "Contoh kata-kata undangan pernikahan yang tinggal disesuaikan",
    description:
      "Contoh kata-kata undangan pernikahan digital: formal, Islami, Kristen, santai, dan singkat untuk WhatsApp. Salin, lalu ganti nama dan detail acaranya.",
    cover: "/images/features/love-story-brand.webp",
    coverAlt: "Pasangan melihat album foto sambil menyusun cerita untuk undangan",
    content: `Kata-kata undangan yang baik menjawab tiga hal: siapa yang menikah, kapan dan di mana, serta apa yang kalian harapkan dari tamu. Contoh di bawah bisa langsung disalin. Ganti bagian dalam kurung siku dengan data kalian.

## Formal untuk semua kalangan

Cocok kalau tamu kalian beragam, dari rekan kerja orang tua sampai teman sekolah.

> Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari pernikahan kami, [Nama] dan [Nama], pada [hari, tanggal] di [lokasi]. Kehadiran dan doa restu Bapak/Ibu/Saudara/i menjadi kebahagiaan bagi kami dan keluarga.

## Bernuansa Islami

> Assalamu'alaikum Warahmatullahi Wabarakatuh. Dengan memohon rahmat dan rida Allah SWT, kami bermaksud menyelenggarakan akad nikah dan resepsi pernikahan kami, [Nama] dan [Nama]. Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Banyak pasangan menambahkan QS. Ar-Rum ayat 21. Kalau ingin memakainya, salin ayat dan terjemahannya dari Al-Qur'an terbitan resmi supaya tidak ada yang keliru.

## Bernuansa Kristen dan Katolik

> Dengan penuh syukur atas kasih karunia Tuhan, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan mendoakan kami, [Nama] dan [Nama], dalam pemberkatan pernikahan di [nama gereja] pada [hari, tanggal], dilanjutkan dengan resepsi di [lokasi].

Sesuaikan istilahnya dengan gereja kalian, misalnya pemberkatan nikah atau sakramen perkawinan.

## Santai untuk teman dekat

> Akhirnya kami menikah! Kalian sudah ikut menemani cerita kami, jadi rasanya kurang lengkap kalau kalian tidak ada di hari itu. Sampai ketemu [hari, tanggal] di [lokasi], ya. Salam, [Nama] dan [Nama].

Gaya ini pas untuk pesan pribadi. Di halaman undangan yang juga dibaca keluarga besar, pakai versi yang lebih netral.

## Singkat untuk pesan WhatsApp

> Halo [Nama tamu], kami mengundang kamu ke pernikahan [Nama] dan [Nama] pada [hari, tanggal] di [lokasi]. Detail acara dan konfirmasi kehadiran ada di sini: [link undangan]. Terima kasih, kami tunggu kehadirannya.

Tulis nama tamu di awal pesan. Cara mengirimnya kami bahas di [etika menyebar undangan lewat WhatsApp](/blog/etika-menyebar-undangan-lewat-whatsapp).

## Kalimat penutup dan ucapan terima kasih

> Atas kehadiran dan doa restu yang diberikan, kami dan keluarga mengucapkan terima kasih.

Sebelum dipakai, baca teksnya keras-keras. Kalimat yang membuat kalian kehabisan napas biasanya perlu dipotong. Setelah pas, lihat tampilannya di [tema pilihan kalian](/tema) karena teks yang rapi di catatan bisa terlalu panjang di layar HP.`,
  },
  {
    slug: "etika-menyebar-undangan-lewat-whatsapp",
    title: "Etika menyebar undangan pernikahan lewat WhatsApp",
    description:
      "Kapan mengirim undangan lewat WhatsApp, siapa yang sebaiknya dihubungi langsung, dan cara mengingatkan RSVP tanpa membuat tamu merasa ditagih.",
    cover: "/images/features/whatsapp-brand.webp",
    coverAlt: "Pasangan mengirim undangan digital lewat WhatsApp di HP",
    content: `Undangan lewat WhatsApp praktis, tetapi mudah terasa seperti pesan siaran. Bedanya ada di hal kecil: nama yang disebut, waktu pengiriman, dan siapa yang kalian telepon lebih dulu.

## Hubungi langsung orang yang dituakan

Untuk kakek, nenek, paman, bibi, atau atasan, telepon atau datangi dulu, lalu kirim link sebagai pelengkap. Tanyakan juga ke orang tua siapa saja yang menurut mereka perlu dikunjungi. Kebiasaan tiap keluarga berbeda, dan lebih baik bertanya daripada ada yang merasa terlewat.

## Sebut nama tamu, kirim satu per satu

Pesan yang diawali nama terasa ditujukan untuk orangnya. Membagikan undangan di grup boleh saja sebagai pengumuman, asal tetap diikuti pesan pribadi ke orang yang benar-benar kalian harapkan datang.

Di Kekawinan, setiap tamu di daftar kalian punya link sendiri dengan namanya tercantum. Dari menu Tamu Undangan, kalian bisa membuka WhatsApp dengan pesan yang sudah terisi nama tamu tersebut.

## Pilih waktu yang longgar

Sekitar tiga sampai empat minggu sebelum acara biasanya cukup bagi tamu untuk mengatur jadwal. Kabari lebih awal kalau mereka harus memesan tiket atau mengambil cuti.

Kirim pada jam orang biasa memegang HP dengan santai. Hindari larut malam dan waktu ibadah.

## Tulis inti acaranya di dalam pesan

Jangan hanya mengirim link. Sebutkan nama mempelai, tanggal, dan lokasi supaya tamu tahu isinya sebelum menekan apa pun. Link tanpa penjelasan juga mudah disangka penipuan. Kalau butuh teksnya, ambil dari [contoh kata-kata undangan pernikahan](/blog/contoh-kata-kata-undangan-pernikahan).

## Ingatkan RSVP sekali, dengan alasan

Kalau seminggu sebelum acara masih ada yang belum menjawab, kirim satu pengingat dan jelaskan alasannya:

> Halo [Nama tamu], kami sedang menghitung jumlah kursi dan katering. Boleh kabari apakah kamu bisa hadir tanggal [tanggal]? Tidak apa-apa kalau belum bisa datang, doanya sudah sangat berarti.

Status RSVP setiap tamu terlihat di dashboard, jadi pengingat cukup dikirim ke yang belum menjawab.

## Biarkan info kado ada di halaman undangan

Nomor rekening di pesan pertama bisa terasa seperti permintaan. Taruh informasi amplop digital dan daftar kado di halaman undangan saja, supaya tamu yang ingin memberi bisa menemukannya sendiri.`,
  },
];

async function main() {
  const { count } = await prisma.blogPost.createMany({
    data: posts.map((post) => ({
      ...post,
      id: post.slug.slice(0, 64),
      isPublished: true,
      publishedAt: new Date("2026-12-17T00:00:00+07:00"),
    })),
    skipDuplicates: true,
  });
  console.log(`${count} artikel ditambahkan`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
