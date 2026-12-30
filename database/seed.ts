import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import * as crypto from "crypto";

function uuid() {
  return crypto.randomUUID();
}

async function main() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "bengkel_db",
    connectionLimit: 5,
  });

  const adminPwd = await bcrypt.hash("admin123", 10);
  const kasirPwd = await bcrypt.hash("kasir123", 10);
  const mekanikPwd = await bcrypt.hash("mekanik123", 10);

  const adminId = uuid();
  const kasirId = uuid();
  const mekanikId = uuid();
  const cust1Id = uuid();
  const cust2Id = uuid();

  // Clean existing data
  await pool.execute("SET FOREIGN_KEY_CHECKS = 0");
  for (const table of ["mechanic_logs", "notifications", "transactions", "wo_spare_parts", "wo_services", "work_orders", "bookings", "vehicles", "customers", "mechanics", "users", "service_types", "spare_parts", "sequences"]) {
    await pool.execute(`DELETE FROM ${table}`);
  }
  await pool.execute("SET FOREIGN_KEY_CHECKS = 1");

  // Users
  await pool.execute(
    "INSERT INTO users (id, nama, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
    [adminId, "Admin BengkelKu", "admin@bengkelku.com", adminPwd, "admin"]
  );
  await pool.execute(
    "INSERT INTO users (id, nama, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
    [kasirId, "Kasir BengkelKu", "kasir@bengkelku.com", kasirPwd, "kasir"]
  );
  await pool.execute(
    "INSERT INTO users (id, nama, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
    [mekanikId, "Mekanik BengkelKu", "mekanik@bengkelku.com", mekanikPwd, "mekanik"]
  );

  // Mechanics
  const mekanikRefId = uuid();
  await pool.execute(
    "INSERT INTO mechanics (id, user_id, spesialisasi) VALUES (?, ?, ?)",
    [mekanikRefId, mekanikId, "Mesin & Kelistrikan"]
  );

  // Customers
  await pool.execute(
    "INSERT INTO customers (id, no_telepon, alamat) VALUES (?, ?, ?)",
    [cust1Id, "081234567890", "Jl. Merdeka No. 123, Jakarta"]
  );
  await pool.execute(
    "INSERT INTO customers (id, no_telepon, alamat) VALUES (?, ?, ?)",
    [cust2Id, "089876543210", "Jl. Sudirman No. 456, Jakarta"]
  );

  // Service types
  const services = [
    { name: "Ganti Oli Mesin", cat: "ringan", price: 50000, dur: 30 },
    { name: "Tune Up", cat: "sedang", price: 150000, dur: 90 },
    { name: "Servis AC", cat: "sedang", price: 100000, dur: 60 },
    { name: "Turun Mesin", cat: "berat", price: 500000, dur: 480 },
    { name: "Cat Body", cat: "body", price: 300000, dur: 240 },
    { name: "Spooring & Balancing", cat: "ringan", price: 80000, dur: 45 },
    { name: "Ganti Busi", cat: "ringan", price: 30000, dur: 20 },
    { name: "Servis Rem", cat: "sedang", price: 75000, dur: 40 },
    { name: "Ganti Filter Udara", cat: "ringan", price: 25000, dur: 15 },
    { name: "Overhaul Mesin", cat: "berat", price: 1500000, dur: 600 },
    { name: "Drain & Flush Radiator", cat: "sedang", price: 60000, dur: 45 },
    { name: "Ganti Aki", cat: "ringan", price: 35000, dur: 15 },
  ];
  for (const s of services) {
    await pool.execute(
      "INSERT INTO service_types (id, nama_layanan, kategori, harga_dasar, estimasi_durasi_menit) VALUES (?, ?, ?, ?, ?)",
      [uuid(), s.name, s.cat, s.price, s.dur]
    );
  }

  // Spare parts
  const parts = [
    { name: "Oli Mesin 1L", code: "OLI-001", merk: "Shell", hb: 40000, hj: 55000, stok: 20, min: 5 },
    { name: "Filter Oli", code: "FIL-001", merk: "Bosch", hb: 25000, hj: 40000, stok: 15, min: 5 },
    { name: "Busi NGK", code: "BUS-001", merk: "NGK", hb: 15000, hj: 25000, stok: 30, min: 10 },
    { name: "Kampas Rem Depan", code: "KRM-001", merk: "Bendix", hb: 80000, hj: 120000, stok: 10, min: 3 },
    { name: "Aki Mobil 60Ah", code: "AKI-001", merk: "GS", hb: 500000, hj: 700000, stok: 5, min: 2 },
    { name: "Filter Udara", code: "FIL-002", merk: "Bosch", hb: 30000, hj: 50000, stok: 12, min: 4 },
    { name: "Oli Gardan 1L", code: "OLI-002", merk: "Shell", hb: 50000, hj: 70000, stok: 8, min: 3 },
    { name: "Coolant 1L", code: "COL-001", merk: "Toyota", hb: 20000, hj: 35000, stok: 10, min: 5 },
    { name: "V-Belt", code: "VBL-001", merk: "Mitsuboshi", hb: 35000, hj: 55000, stok: 8, min: 3 },
    { name: "Lampu Depan H4", code: "LMP-001", merk: "Philips", hb: 40000, hj: 65000, stok: 15, min: 5 },
  ];
  for (const p of parts) {
    await pool.execute(
      "INSERT INTO spare_parts (id, nama_part, kode_part, merk, harga_beli, harga_jual, stok, stok_minimum) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [uuid(), p.name, p.code, p.merk, p.hb, p.hj, p.stok, p.min]
    );
  }

  // Vehicles
  await pool.execute(
    "INSERT INTO vehicles (id, customer_id, merek, model, tahun, no_polisi, warna) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [uuid(), cust1Id, "Toyota", "Avanza", 2020, "B 1234 ABC", "Putih"]
  );
  await pool.execute(
    "INSERT INTO vehicles (id, customer_id, merek, model, tahun, no_polisi, warna) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [uuid(), cust1Id, "Honda", "Civic", 2022, "B 5678 DEF", "Hitam"]
  );
  await pool.execute(
    "INSERT INTO vehicles (id, customer_id, merek, model, tahun, no_polisi, warna) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [uuid(), cust2Id, "Suzuki", "Ertiga", 2021, "D 9012 GHI", "Silver"]
  );

  console.log("Database seeded successfully!");
  console.log("");
  console.log("Login credentials:");
  console.log("  admin@bengkelku.com / admin123");
  console.log("  kasir@bengkelku.com  / kasir123");
  console.log("  mekanik@bengkelku.com / mekanik123");

  await pool.end();
}

main().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
