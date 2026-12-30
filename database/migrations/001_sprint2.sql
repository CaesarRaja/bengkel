-- Migrasi untuk database yang sudah ada (Sprint 2)
-- Jalankan: mysql -u root -p bengkel_db < database/migrations/001_sprint2.sql

-- Soft delete customer & kendaraan agar riwayat WO/transaksi tidak ikut terhapus
ALTER TABLE customers
  ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL;

ALTER TABLE vehicles
  ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL;

-- Counter penomoran WO & invoice (aman terhadap konkurensi)
CREATE TABLE IF NOT EXISTS sequences (
  name VARCHAR(50) PRIMARY KEY,
  value BIGINT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;
