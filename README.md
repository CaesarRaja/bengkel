# BengkelKu

Aplikasi manajemen bengkel berbasis Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, dan MySQL.

## Fitur

- **Admin**: kelola user, customer, kendaraan, layanan, spare part, work order, transaksi, dan booking.
- **Kasir**: kelola customer, kendaraan, work order, dan transaksi.
- **Mekanik**: melihat dan mengerjakan work order yang ditugaskan kepadanya, termasuk jasa/spare part selama status masih `pending`/`dikerjakan`.
- **Customer**: daftar mandiri, kelola profil & kendaraan, booking servis, pesan service, menyetujui pengerjaan WO, dan lihat riwayat.

Fitur umum:

- Penomoran otomatis work order (`WO-YYYYMMDD-0001`) dan invoice (`INV-YYYYMMDD-0001`).
- Stok spare part berkurang otomatis saat dipakai di WO dan kembali saat item dihapus atau WO dibatalkan.
- Transaksi mendukung pembayaran penuh (`lunas`) maupun sebagian (`cicil`) dan pelunasan bertahap.
- Booking servis: `pending` → `dikonfirmasi` → check-in membuat work order → otomatis `selesai` saat WO selesai.
- Notifikasi in-app untuk admin/kasir/mekanik/customer, log aktivitas mekanik, dan estimasi waktu selesai.
- Pencarian & pagination di tabel dashboard, dialog konfirmasi hapus, status pending pada form, dan sidebar responsif (drawer di layar kecil).

## Persyaratan

- Node.js 20+ (disarankan versi terbaru LTS)
- MySQL 8.x
- npm

## Persiapan

1. Pastikan MySQL berjalan, lalu import skema database:

   ```bash
   mysql -u root -p < database/schema.sql
   ```

2. Salin `.env.example` menjadi `.env.local`, lalu isi kredensial database dan `JWT_SECRET`:

   ```bash
   cp .env.example .env.local
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

   Variabel yang dipakai:

   | Variabel | Contoh | Keterangan |
   |---|---|---|
   | `DB_HOST` | `localhost` | Host MySQL |
   | `DB_PORT` | `3306` | Port MySQL |
   | `DB_USER` | `root` | User MySQL |
   | `DB_PASSWORD` | _(kosong)_ | Password MySQL |
   | `DB_NAME` | `bengkel_db` | Nama database |
   | `JWT_SECRET` | _(acak base64)_ | Wajib diisi; aplikasi menolak login jika kosong |
   | `JWT_EXPIRES_IN` | `8h` | Opsional, masa berlaku token |

3. Install dependensi dan isi data awal (seed):

   ```bash
   npm install
   npm run seed
   ```

   `npm run seed` membaca `.env.local`/`.env` secara otomatis, mereset isi tabel, lalu mengisi data awal (user admin/kasir/mekanik, mekanik, customer, kendaraan, layanan, dan spare part).

4. Jalankan server pengembangan:

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000).

## Akun dari Seed

| Role | Email | Password |
|---|---|---|
| Admin | admin@bengkelku.com | admin123 |
| Kasir | kasir@bengkelku.com | kasir123 |
| Mekanik | mekanik@bengkelku.com | mekanik123 |

Customer dapat mendaftar sendiri lewat halaman `/signup`.

> Ganti password akun-akun tersebut sebelum dipakai di produksi.

## Perintah

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Jalankan server pengembangan |
| `npm run build` | Build produksi |
| `npm run start` | Jalankan hasil build |
| `npm run lint` | Jalankan ESLint |
| `npm test` | Jalankan unit test (Node test runner + `tsx`) |
| `npm run seed` | Reset & isi ulang database dengan data contoh |

## Pengujian

Unit test berada di folder `tests/` dan dijalankan dengan Node.js test runner (`node --test`) melalui `tsx`, tanpa framework tambahan:

```bash
npm test
```

Cakupan test:

- `tests/auth.test.ts` — sign/verify JWT, penolakan token rusak/secret salah, wajib `JWT_SECRET`, hash & verifikasi password.
- `tests/calc.test.ts` — perhitungan subtotal, total work order, pembayaran awal (`lunas`/`cicil`/`belum_lunas`), pembayaran tambahan/pelunasan, validasi nominal.
- `tests/stock.test.ts` — cek ketersediaan stok dan pengurangan stok.
- `tests/access.test.ts` — matriks otorisasi halaman per role (`admin`, `kasir`, `mekanik`, `customer`).
- `tests/validation.test.ts` — validasi input teks, angka, dan email.

Test berjalan tanpa koneksi database karena menguji modul murni di `lib/`.

## Struktur Folder

```
app/
  (auth)/            Halaman login & signup
  (dashboard)/       Area staf (admin, kasir, mekanik) + sidebar responsif
    dashboard/       Halaman users, customers, vehicles, services,
                     spare-parts, work-orders, transactions, bookings, notifications
  (customer)/        Area customer
database/
  schema.sql         Skema 14 tabel MySQL
  seed.ts            Data contoh
lib/
  actions/           Server actions per domain (users, customers, vehicles, services,
                     spare-parts, mechanics, dashboard, work-orders, transactions,
                     bookings, notifications, auth, customer)
  components/        Komponen UI (table, form, toast, notifications, icons)
  access.ts          Aturan akses halaman (murni, mudah diuji)
  auth.ts            JWT & hash password
  calc.ts            Perhitungan biaya & stok (murni)
  validation.ts      Validasi input (murni)
  db.ts              Koneksi MySQL & helper baris bertipe
  permissions.ts     Guard halaman berbasis access.ts
  session.ts         Guard sesi/role untuk server
  work-order-helpers.ts  Helper transaksi WO (lock, recalc, log)
  notify.ts          Pembuatan notifikasi in-app
  types.ts           Tipe baris database & domain
tests/               Unit test (node:test)
proxy.ts             Middleware autentikasi
```

## Catatan Keamanan & Perilaku

- Semua aksi server memeriksa sesi & role (`requireUser`/`requireRole`/`requireStaff`), dan halaman dashboard divalidasi lewat `lib/access.ts`.
- Password di-hash dengan bcrypt; sesi disimpan di cookie `httpOnly` berisi JWT dan diverifikasi ulang ke database (user nonaktif langsung ditolak).
- Customer hanya dapat mengakses kendaraan, booking, dan WO miliknya sendiri.
- Mekanik hanya melihat WO yang ditugaskan kepadanya dan tidak dapat melihat data pendapatan/transaksi.
- Soft delete diterapkan untuk customer & kendaraan agar riwayat servis tetap tersimpan.
- Menghapus data yang masih dipakai (mis. customer dengan WO aktif, layanan/spare part yang dipakai WO) akan ditolak dengan pesan error.
