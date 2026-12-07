# Database Nippon

MySQL 8 / MariaDB, charset `utf8mb4`. Skema: `backend/seeds/schema.sql`.
Tanpa MySQL, backend memakai `backend/data/db.json` dengan struktur tabel yang sama.

```
users ──< user_lesson_progress >── lessons ──< kana
  └────< user_kana_mastery  >──── kana
  └────< quiz_attempts      >──── kana, lessons
```

## `users`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | INT PK AI | |
| google_id | VARCHAR(191) UNIQUE | dari Google OAuth (`demo-maulana` pada mode demo) |
| nama | VARCHAR(120) | |
| email | VARCHAR(191) | |
| avatar_url | VARCHAR(255) NULL | foto dari Google |
| current_streak | INT DEFAULT 0 | streak berjalan (hari, Asia/Jakarta) |
| longest_streak | INT DEFAULT 0 | streak terpanjang |
| last_activity_date | DATE NULL | tanggal aktivitas terakhir (Jakarta) |
| dibuat_pada | TIMESTAMP | tanggal bergabung |

## `lessons` (56 baris)

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | INT PK AI | 1–28 hiragana, 29–56 katakana |
| script | ENUM('hiragana','katakana') | |
| kelompok | ENUM('dasar','dakuten','yoon') | 11 / 5 / 12 baris |
| baris | VARCHAR(10) | A, KA, SA, … PYA |
| judul | VARCHAR(60) | mis. “Hiragana Baris KA” |
| urutan_baris_script | TINYINT | 1–28 (dipakai aturan kunci) |
| urutan | INT | 1–56 (urutan global) |
| jumlah_soal | TINYINT DEFAULT 10 | |

## `kana` (214 baris)

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | INT PK AI | 1–107 hiragana, 108–214 katakana |
| lesson_id | INT FK → lessons.id | |
| script | ENUM('hiragana','katakana') | |
| kelompok | ENUM('dasar','dakuten','yoon') | |
| baris | VARCHAR(10) | |
| karakter | VARCHAR(10) | mis. か / キャ |
| romaji | VARCHAR(20) | mis. ka / kya |
| urutan_baris | TINYINT | urutan dalam baris |
| data_goresan | JSON | array langkah `{ desc, points }` |
| audio_teks | VARCHAR(10) | teks untuk TTS `ja-JP` |

## `user_lesson_progress`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | INT PK AI | |
| user_id | INT FK → users.id | |
| lesson_id | INT FK → lessons.id | UNIQUE (user_id, lesson_id) |
| nilai_terbaik | TINYINT | 0–100, selalu nilai tertinggi |
| lulus | BOOLEAN | nilai ≥ 80 pernah tercapai |
| percobaan | INT | jumlah percobaan |
| terakhir_dipelajari | TIMESTAMP | |

## `user_kana_mastery`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | INT PK AI | |
| user_id | INT FK → users.id | UNIQUE (user_id, kana_id) |
| kana_id | INT FK → kana.id | |
| jumlah_benar | INT | |
| jumlah_salah | INT | |
| terakhir_benar | BOOLEAN | dipakai kriteria kana lemah |
| terakhir_dijawab | TIMESTAMP | |

Kana lemah = `jumlah_benar/(jumlah_benar+jumlah_salah) < 0.75` **atau** `terakhir_benar = 0`.

## `quiz_attempts`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | INT PK AI | |
| user_id | INT FK → users.id | |
| lesson_id | INT FK NULL | NULL untuk sesi Latihan Ulang |
| kana_id | INT FK → kana.id | |
| mode_soal | ENUM('pilihan_ganda','voice','tulis') | |
| benar | BOOLEAN | |
| waktu_jawab_ms | INT NULL | durasi menjawab |
| dibuat_pada | TIMESTAMP | |

## Seed

```
mysql -u root -p -e "CREATE DATABASE nippon CHARACTER SET utf8mb4;"
mysql -u root -p nippon < backend/seeds/schema.sql
mysql -u root -p nippon < import_kana.sql          # 56 lessons + 214 kana
```

atau otomatis: `cd backend && npm run seed` (membaca `kanaData.js`).
