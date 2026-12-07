-- Nippon — Skema Database MySQL (PRD §7)
-- Jalankan: mysql -u root -p < backend/seeds/schema.sql
-- Zona waktu sesi: Asia/Jakarta (+07:00)

CREATE DATABASE IF NOT EXISTS db_nippon CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_nippon;

SET time_zone = '+07:00';

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  google_id VARCHAR(100) NOT NULL UNIQUE,
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  avatar_url TEXT NULL,
  current_streak INT UNSIGNED NOT NULL DEFAULT 0,
  longest_streak INT UNSIGNED NOT NULL DEFAULT 0,
  last_activity_date DATE NULL,
  dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lessons (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  script ENUM('hiragana','katakana') NOT NULL,
  kelompok ENUM('dasar','dakuten','yoon') NOT NULL,
  baris VARCHAR(20) NOT NULL,
  judul VARCHAR(100) NOT NULL,
  urutan_baris_script INT UNSIGNED NOT NULL,
  urutan INT UNSIGNED NOT NULL UNIQUE,
  jumlah_soal TINYINT UNSIGNED NOT NULL DEFAULT 10,
  UNIQUE KEY uq_script_baris (script, urutan_baris_script)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS kana (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  lesson_id INT UNSIGNED NOT NULL,
  script ENUM('hiragana','katakana') NOT NULL,
  kelompok ENUM('dasar','dakuten','yoon') NOT NULL,
  baris VARCHAR(20) NOT NULL,
  karakter VARCHAR(10) NOT NULL,
  romaji VARCHAR(20) NOT NULL,
  urutan_baris TINYINT UNSIGNED NOT NULL,
  data_goresan JSON NOT NULL,
  audio_teks VARCHAR(20) NOT NULL,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  INDEX idx_kana_lesson (lesson_id),
  INDEX idx_kana_script_baris (script, baris)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_lesson_progress (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  lesson_id INT UNSIGNED NOT NULL,
  nilai_terbaik DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  lulus BOOLEAN NOT NULL DEFAULT FALSE,
  percobaan INT UNSIGNED NOT NULL DEFAULT 0,
  terakhir_dipelajari TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_lesson (user_id, lesson_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_kana_mastery (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  kana_id INT UNSIGNED NOT NULL,
  jumlah_benar INT UNSIGNED NOT NULL DEFAULT 0,
  jumlah_salah INT UNSIGNED NOT NULL DEFAULT 0,
  terakhir_benar BOOLEAN NOT NULL DEFAULT TRUE,
  terakhir_dijawab TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (kana_id) REFERENCES kana(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_kana (user_id, kana_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  lesson_id INT UNSIGNED NULL,
  kana_id INT UNSIGNED NOT NULL,
  mode_soal ENUM('pilihan_ganda','voice','tulis') NOT NULL,
  benar BOOLEAN NOT NULL,
  waktu_jawab_ms INT UNSIGNED NULL,
  dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE SET NULL,
  FOREIGN KEY (kana_id) REFERENCES kana(id) ON DELETE CASCADE,
  INDEX idx_attempts_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
