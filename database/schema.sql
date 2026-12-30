-- ============================================================
-- Database: bengkel_db (berdasarkan ERD)
-- ============================================================

CREATE DATABASE IF NOT EXISTS bengkel_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bengkel_db;

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
  id CHAR(36) PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'kasir', 'mekanik', 'customer') NOT NULL DEFAULT 'customer',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- CUSTOMERS
-- ============================================================
CREATE TABLE customers (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) DEFAULT NULL,
  no_telepon VARCHAR(20) NOT NULL,
  alamat TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY uk_customers_user (user_id)
) ENGINE=InnoDB;

-- ============================================================
-- MECHANICS
-- ============================================================
CREATE TABLE mechanics (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) DEFAULT NULL,
  spesialisasi VARCHAR(100),
  total_wo_selesai INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY uk_mechanics_user (user_id)
) ENGINE=InnoDB;

-- ============================================================
-- VEHICLES
-- ============================================================
CREATE TABLE vehicles (
  id CHAR(36) PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  merek VARCHAR(50) NOT NULL,
  model VARCHAR(50) NOT NULL,
  tahun YEAR,
  no_polisi VARCHAR(15) NOT NULL UNIQUE,
  warna VARCHAR(30),
  odometer_masuk INT UNSIGNED,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- SERVICE TYPES
-- ============================================================
CREATE TABLE service_types (
  id CHAR(36) PRIMARY KEY,
  nama_layanan VARCHAR(100) NOT NULL,
  kategori VARCHAR(50),
  harga_dasar DECIMAL(12,2) NOT NULL DEFAULT 0,
  estimasi_durasi_menit INT UNSIGNED DEFAULT 60,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- ============================================================
-- SPARE PARTS
-- ============================================================
CREATE TABLE spare_parts (
  id CHAR(36) PRIMARY KEY,
  nama_part VARCHAR(150) NOT NULL,
  kode_part VARCHAR(30) NOT NULL UNIQUE,
  merk VARCHAR(50),
  harga_beli DECIMAL(12,2) NOT NULL DEFAULT 0,
  harga_jual DECIMAL(12,2) NOT NULL DEFAULT 0,
  stok INT NOT NULL DEFAULT 0,
  stok_minimum INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- WORK ORDERS
-- ============================================================
CREATE TABLE work_orders (
  id CHAR(36) PRIMARY KEY,
  no_wo VARCHAR(30) NOT NULL UNIQUE,
  vehicle_id CHAR(36) NOT NULL,
  kasir_id CHAR(36) DEFAULT NULL,
  mechanic_id CHAR(36) DEFAULT NULL,
  status ENUM('pending', 'dikerjakan', 'selesai', 'diambil', 'batal') NOT NULL DEFAULT 'pending',
  tgl_masuk DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tgl_estimasi_selesai DATETIME,
  tgl_selesai DATETIME,
  keluhan_customer TEXT,
  catatan_mekanik TEXT,
  total_biaya_jasa DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_biaya_part DECIMAL(12,2) NOT NULL DEFAULT 0,
  diskon DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_akhir DECIMAL(12,2) NOT NULL DEFAULT 0,
  customer_approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (kasir_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (mechanic_id) REFERENCES mechanics(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- WO SERVICES
-- ============================================================
CREATE TABLE wo_services (
  id CHAR(36) PRIMARY KEY,
  wo_id CHAR(36) NOT NULL,
  service_type_id CHAR(36) NOT NULL,
  harga_satuan DECIMAL(12,2) NOT NULL DEFAULT 0,
  qty INT NOT NULL DEFAULT 1,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  catatan TEXT,
  FOREIGN KEY (wo_id) REFERENCES work_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (service_type_id) REFERENCES service_types(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- WO SPARE PARTS
-- ============================================================
CREATE TABLE wo_spare_parts (
  id CHAR(36) PRIMARY KEY,
  wo_id CHAR(36) NOT NULL,
  spare_part_id CHAR(36) NOT NULL,
  qty INT NOT NULL DEFAULT 1,
  harga_satuan DECIMAL(12,2) NOT NULL DEFAULT 0,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  catatan TEXT,
  FOREIGN KEY (wo_id) REFERENCES work_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (spare_part_id) REFERENCES spare_parts(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TRANSACTIONS
-- ============================================================
CREATE TABLE transactions (
  id CHAR(36) PRIMARY KEY,
  wo_id CHAR(36) NOT NULL,
  kasir_id CHAR(36) DEFAULT NULL,
  no_invoice VARCHAR(30) NOT NULL UNIQUE,
  total_tagihan DECIMAL(12,2) NOT NULL DEFAULT 0,
  diskon_tambahan DECIMAL(12,2) NOT NULL DEFAULT 0,
  pajak DECIMAL(12,2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  jumlah_bayar DECIMAL(12,2) NOT NULL DEFAULT 0,
  kembalian DECIMAL(12,2) NOT NULL DEFAULT 0,
  metode_bayar ENUM('tunai', 'transfer', 'kartu', 'qris', 'lainnya') NOT NULL DEFAULT 'tunai',
  status_bayar ENUM('lunas', 'belum_lunas', 'cicil') NOT NULL DEFAULT 'belum_lunas',
  tgl_transaksi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ref_payment VARCHAR(100),
  FOREIGN KEY (wo_id) REFERENCES work_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (kasir_id) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY uk_transactions_wo (wo_id)
) ENGINE=InnoDB;

-- ============================================================
-- BOOKINGS
-- ============================================================
CREATE TABLE bookings (
  id CHAR(36) PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  vehicle_id CHAR(36) NOT NULL,
  tgl_booking DATETIME NOT NULL,
  keluhan_awal TEXT,
  status_booking ENUM('pending', 'dikonfirmasi', 'checkin', 'selesai', 'batal') NOT NULL DEFAULT 'pending',
  wo_id CHAR(36) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (wo_id) REFERENCES work_orders(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE notifications (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  wo_id CHAR(36) DEFAULT NULL,
  judul VARCHAR(200) NOT NULL,
  pesan TEXT,
  channel ENUM('in_app', 'email', 'whatsapp') NOT NULL DEFAULT 'in_app',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (wo_id) REFERENCES work_orders(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- MECHANIC LOGS
-- ============================================================
CREATE TABLE mechanic_logs (
  id CHAR(36) PRIMARY KEY,
  wo_id CHAR(36) NOT NULL,
  mechanic_id CHAR(36) NOT NULL,
  aktivitas VARCHAR(100) NOT NULL,
  keterangan TEXT,
  logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (wo_id) REFERENCES work_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (mechanic_id) REFERENCES mechanics(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- SEQUENCES (penomoran WO / invoice bebas bentrok)
-- ============================================================
CREATE TABLE sequences (
  name VARCHAR(50) PRIMARY KEY,
  value BIGINT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_customers_phone ON customers(no_telepon);
CREATE INDEX idx_vehicles_plate ON vehicles(no_polisi);
CREATE INDEX idx_work_orders_status ON work_orders(status);
CREATE INDEX idx_work_orders_date ON work_orders(tgl_masuk);
CREATE INDEX idx_spare_parts_code ON spare_parts(kode_part);
CREATE INDEX idx_bookings_date ON bookings(tgl_booking);
CREATE INDEX idx_bookings_status ON bookings(status_booking);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_mechanic_logs_wo ON mechanic_logs(wo_id);
CREATE INDEX idx_transactions_date ON transactions(tgl_transaksi);

-- ============================================================
-- Note: Run seed via: npx tsx database/seed.ts
-- ============================================================
