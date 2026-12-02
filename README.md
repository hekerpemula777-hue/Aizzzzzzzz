# DevHub Pro

Dashboard tools dan developer console berbasis Node.js + Express + SQL.js.

## Fitur
- Halaman utama dengan Overview, Tools Center, Profil, dan Saran.
- 24 utilitas: password generator, hash, JSON, Base64, UUID, regex, timestamp, URL encode/decode, word counter, text case, color converter, contrast checker, Markdown text preview, CSV preview, kalkulator, text compare, public IP lookup, DNS lookup, domain DNS info, HTTP headers, robots.txt, sitemap, link checker, dan TikTok/YouTube link helper.
- Profil pengguna dan pilihan tema.
- Login/register dengan hash password bcrypt, session cookie HttpOnly, role admin di server.
- Developer console untuk melihat saran, pesan, pengguna, backup database, dan mengganti password admin.
- SQLite database disimpan di `data/devhub.sqlite`.

## Jalankan di Termux / Linux
```bash
pkg update -y
pkg install nodejs-lts -y
# masuk ke folder project
npm install
npm start
```
Buka `http://127.0.0.1:3000`.

Untuk mode pengembangan:
```bash
npm run dev
```

## Akun admin pertama
Saat server pertama kali berjalan, terminal akan menampilkan username dan password admin awal yang dibuat otomatis. Simpan password itu. Setelah login, buka `Developer panel` dan ganti password admin menjadi password kuat (minimal 12 karakter).

Bisa juga menentukan akun awal sebelum database dibuat:
```bash
ADMIN_USER=admin ADMIN_PASSWORD='GantiDenganPasswordKuat!' npm start
```
Variabel tersebut hanya dipakai saat membuat akun admin pertama kali. Jika database sudah ada, kredensial lama tetap berlaku.

## Catatan keamanan
- Server default hanya bind ke `127.0.0.1` agar hanya bisa diakses dari perangkat lokal. Untuk akses LAN, ubah `HOST=0.0.0.0` dan gunakan firewall serta HTTPS reverse proxy.
- Jangan publikasikan server development ke internet tanpa konfigurasi HTTPS, backup, pembatasan akses, dan hardening tambahan.
- Session disimpan sebagai hash token di database dan cookie HttpOnly + SameSite=Strict.
- SQL.js menyimpan SQLite ke file setelah perubahan. Matikan server dengan Ctrl+C dan salin folder `data/` untuk backup manual tambahan.
- Tools OSINT dibatasi pada metadata IP/domain dan sumber publik. IP geolocation hanya perkiraan jaringan, bukan lokasi rumah atau identitas seseorang.
- Browser dapat membatasi request ke situs lain karena CORS. Tool HTTP headers/robots/sitemap/link checker mungkin tidak bisa membaca respons dari semua website.
- Link helper TikTok/YouTube hanya memvalidasi URL dan mengarahkan pengguna ke metode resmi. Tidak ada bypass watermark, login, DRM, atau pembatasan hak cipta.
- Kalkulator menerima operasi aritmetika terbatas; tidak menggunakan `eval`.
- Ini starter project untuk lab lokal, bukan layanan produksi yang telah diaudit.

## Struktur
```
devhub-pro/
├── server.js
├── package.json
├── README.md
├── data/                 # dibuat otomatis
└── public/
    ├── index.html
    ├── app.js
    ├── style.css
    ├── dev.html
    └── dev.js
```
