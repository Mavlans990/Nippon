# Nippon — Roadmap & Alur Project

Aplikasi belajar bahasa Jepang: **hiragana & katakana**, 3 tahap per baris
(Pahami Kana → Latihan Tulis → Kuis) plus Latihan Ulang dan Profil.

- Frontend (EJS): `http://localhost:3000`
- Backend API: `http://localhost:4000/api`

```
browser → frontend :3000 (EJS/HTML)
              ↓ fetch /api  (proxy http-proxy-middleware)
        backend :4000 (JSON + auth JWT cookie)
```

Frontend mem-proxy `/api` ke backend, jadi cukup membuka port **3000**.
Port frontend dan backend **dipisah**. Diskusikan dulu sebelum ubah/buat/tambah fitur.

---

## Struktur folder

```
.
├── backend/                         # port 4000
│   ├── config/
│   │   ├── connect.js               # koneksi MySQL + fallback data lokal
│   │   ├── env.js                   # load .env, validasi JWT_SECRET
│   │   └── passport.js              # Google OAuth (opsional)
│   ├── controllers/                 # auth, dashboard, script, lesson, review
│   ├── middlewares/                 # auth (JWT cookie), validator, errorHandler
│   ├── models/                      # CRUD (users, kana, lessons, progress)
│   ├── routes/                      # index.js + route per fitur
│   ├── seeds/                       # kanaData.js, schema.sql, seed.js
│   ├── utils/                       # quizGenerator, streakHelper, statsHelper, masteryHelper
│   ├── data/db.json                 # data lokal (tidak di-commit)
│   ├── .env / .env.example
│   └── app.js
└── frontend/                        # port 3000
    ├── layouts/
    │   ├── main-layout.ejs          # kerangka halaman aplikasi
    │   └── partials/                # head, topbar, sidebar, bottom-nav, scripts
    ├── pages/                       # landing, dashboard, scripts, rows, lesson, review, profile, 404
    ├── src/input.css                # sumber Tailwind (@theme + @config + layout.css)
    ├── tailwind.config.js           # token warna & font
    ├── public/
    │   ├── css/
    │   │   ├── layout.css           # CSS komponen (jangan andalkan hasil compile saja)
    │   │   └── style.css            # output Tailwind CLI
    │   └── js/
    │       ├── core/                # api.js (fetch + 401), auth.js (sesi & logout)
    │       ├── kana/                # speech.js, canvas.js, strokePlayer.js, quizEngine.js
    │       └── pages/               # dashboard.js, rows.js, lesson.js, review.js, profile.js, …
    ├── .env / .env.example
    └── app.js
```

Alur API: `request → routes → controllers → models / utils → JSON`.

---

## Route halaman

| URL | Halaman |
| --- | --- |
| `GET /` | Landing + login (`pages/landing.ejs`, **tanpa** layout aplikasi) |
| `GET /dashboard` | Beranda: progres, streak, statistik, pelajaran berikutnya |
| `GET /scripts` | Pilih Huruf (Hiragana / Katakana) |
| `GET /rows?script=hiragana\|katakana` | Pilih Baris (28 baris + status kunci) |
| `GET /lesson/:id` | 3 tahap: Pahami Kana → Latihan Tulis → Kuis → Hasil |
| `GET /review` | Latihan Ulang (kana lemah) |
| `GET /profile` | Profil pengguna |

---

## Kurikulum & aturan kunci

- **214 kana** (107 hiragana + 107 katakana), **28 baris per huruf**, 36 yoon, **56 pelajaran**.
- Baris Dasar 11 → Dakuten 5 → Yoon 12.
- Hiragana Baris N>1 terbuka setelah Hiragana N-1 lulus.
- Katakana Baris 1 terbuka setelah Hiragana Baris 1 lulus; Katakana Baris N>1 terbuka setelah
  Hiragana Baris N lulus **dan** Katakana Baris N-1 lulus.
- Lulus ≥ 80. Nilai = (benar / total) × 100.

## Kuis

- 10 soal per pelajaran: **4 pilihan ganda + 3 suara + 3 tulis** (acak).
- Mengulang pelajaran yang belum lulus: kana yang salah berbobot **2x**.
- **Suara**: Web Speech API `ja-JP`, maksimal 3 percobaan lalu ditandai salah; browser tanpa
  SpeechRecognition otomatis dialihkan ke pilihan ganda.
- **Tulis**: canvas `#F8FAFC` + grid, dinilai **self-assessment** ("Mirip" / "Belum Mirip") — v1 belum OCR.
- **Kana lemah**: akurasi < 75% atau jawaban terakhir salah; keluar dari daftar bila akurasi ≥ 75%.
  Latihan Ulang memakai maksimal 10 kana terlemah per sesi.

## Streak

Dihitung per hari pada zona **Asia/Jakarta** (`TZ=Asia/Jakarta`), bertambah bila ada aktivitas
pada hari berikutnya dan reset bila terlewat sehari.

---

## API

| Method | URL | Fungsi |
| --- | --- | --- |
| GET | `/api/health` | Status API + jenis penyimpanan |
| GET | `/api/auth/config` | Status konfigurasi Google OAuth |
| GET | `/api/auth/google` | Mulai OAuth Google |
| GET | `/api/auth/google/callback` | Callback OAuth → set cookie JWT |
| POST | `/api/auth/demo` | Masuk mode demo (bila OAuth belum dikonfigurasi) |
| POST | `/api/auth/logout` | Hapus cookie JWT |
| GET | `/api/auth/me` | Profil + statistik pengguna |
| GET | `/api/dashboard` | Ringkasan progres, streak, pelajaran berikutnya |
| GET | `/api/scripts` | Daftar huruf + progres |
| GET | `/api/scripts/:script/rows` | 28 baris + status |
| GET | `/api/lessons/:lessonId` | Kana + 10 soal (403 bila terkunci) |
| POST | `/api/lessons/:lessonId/submit` | Nilai kuis, simpan mastery, buka baris berikutnya |
| GET | `/api/review` | Kana lemah + soal latihan ulang |
| POST | `/api/review/submit` | Simpan hasil latihan ulang |

Semua respons: `{ success, message, data }`. Autentikasi: **JWT di cookie HttpOnly** (`nippon_token`).

---

## Jalankan

```
npm install
npm run install:all
npm run build:css
npm run dev            # backend :4000 + frontend :3000
```

Atau dua terminal:

```
cd backend  && npm run dev     # http://localhost:4000
cd frontend && npm run dev     # http://localhost:3000  (buka ini)
```

Salin `backend/.env.example` → `backend/.env` dan `frontend/.env.example` → `frontend/.env`.
Jangan commit `node_modules/` (root, `backend/`, `frontend/`) dan `.env`.

### CSS

Komponen UI ada di `frontend/public/css/layout.css`; Tailwind (v4 CLI) membangun
`frontend/public/css/style.css` dengan meng-import layout.css pada layer `components`.

```
cd frontend && npm run build:css
```

Token warna/font: `frontend/tailwind.config.js` + blok `@theme` di `src/input.css`
(bg `#000000`, card `#111111`, blue `#4865ff`, green `#10B981`, purple `#8B5CF6`, red `#EF4444`,
canvas `#F8FAFC`).

---

## Database

MySQL opsional: kalau `DB_HOST`/`DB_USER`/`DB_NAME` kosong, backend otomatis memakai
penyimpanan lokal `backend/data/db.json` (struktur tabel sama) supaya aplikasi tetap bisa dipakai.
Skema lengkap: `backend/seeds/schema.sql`; data kurikulum: `import_kana.sql` atau `npm run seed`.
Detail tabel: lihat `database.md`.

```
mysql -u root -p -e "CREATE DATABASE nippon CHARACTER SET utf8mb4;"
# isi DB_* di backend/.env
cd backend && npm run seed
```

Hapus `backend/data/db.json` untuk mereset data demo.

---

## Login

- **Mode demo**: tombol "Coba mode demo" di landing (aktif bila Google OAuth belum dikonfigurasi).
- **Google OAuth 2.0**: isi `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_CALLBACK_URL=http://localhost:4000/api/auth/google/callback` di `backend/.env`.
- Sesi 7 hari, cookie `httpOnly` + `sameSite=lax`.

---

## Catatan font

- Latin/UI: **Poppins** (Google Fonts) — Zona Pro tidak tersedia di sumber publik yang sah.
- Kana: **Noto Sans JP** (Google Fonts), ukuran besar 96–120px.

## Ongoing

- Dataset urutan goresan lengkap (mis. KanjiVG) — sekarang diagram sederhana dari `data_goresan`.
- Penilaian tulisan otomatis (v2) — v1 self-assessment.
- Kredit Google OAuth produksi + HTTPS (`secure` cookie).
