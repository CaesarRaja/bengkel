export type Role = "admin" | "kasir" | "mekanik" | "customer";
export type DbDate = Date | string;
export type WorkOrderStatus = "pending" | "dikerjakan" | "selesai" | "diambil" | "batal";
export type BookingStatus = "pending" | "dikonfirmasi" | "checkin" | "selesai" | "batal";
export type PaymentStatus = "lunas" | "belum_lunas" | "cicil";

export interface UserRow {
  id: string;
  nama: string;
  email: string;
  role: Role;
  is_active: number | boolean;
  created_at: DbDate;
}

export interface UserAuthRow extends UserRow {
  password_hash: string;
}

export interface CustomerRow {
  id: string;
  user_id: string | null;
  no_telepon: string;
  alamat: string | null;
  created_at: DbDate;
  deleted_at?: DbDate | null;
  nama?: string | null;
  email?: string | null;
  has_customer_record?: number | boolean;
}

export interface VehicleRow {
  id: string;
  customer_id: string;
  merek: string;
  model: string;
  tahun: number | null;
  no_polisi: string;
  warna: string | null;
  odometer_masuk: number | null;
  created_at: DbDate;
  deleted_at?: DbDate | null;
  no_telepon?: string | null;
  customer_nama?: string | null;
}

export interface ServiceTypeRow {
  id: string;
  nama_layanan: string;
  kategori: string | null;
  harga_dasar: number | string;
  estimasi_durasi_menit: number;
  is_active: number | boolean;
}

export interface SparePartRow {
  id: string;
  nama_part: string;
  kode_part: string;
  merk: string | null;
  harga_beli: number | string;
  harga_jual: number | string;
  stok: number;
  stok_minimum: number;
  updated_at?: DbDate;
}

export interface WorkOrderRow {
  id: string;
  no_wo: string;
  vehicle_id: string;
  kasir_id: string | null;
  mechanic_id: string | null;
  status: WorkOrderStatus;
  tgl_masuk: DbDate;
  tgl_estimasi_selesai: DbDate | null;
  tgl_selesai: DbDate | null;
  keluhan_customer: string | null;
  catatan_mekanik: string | null;
  total_biaya_jasa: number | string;
  total_biaya_part: number | string;
  diskon: number | string;
  total_akhir: number | string;
  customer_approved: number | boolean;
  created_at?: DbDate;
  // Kolom hasil JOIN
  no_polisi?: string;
  merek?: string;
  model?: string;
  tahun?: number | null;
  warna?: string | null;
  odometer_masuk?: number | null;
  no_telepon?: string | null;
  alamat?: string | null;
  customer_nama?: string | null;
  customer_email?: string | null;
  mechanic_nama?: string | null;
  mechanic_id_ref?: string | null;
}

export interface WOServiceRow {
  id: string;
  wo_id: string;
  service_type_id: string;
  harga_satuan: number | string;
  qty: number;
  subtotal: number | string;
  catatan: string | null;
  nama_layanan?: string;
}

export interface WOPartRow {
  id: string;
  wo_id: string;
  spare_part_id: string;
  qty: number;
  harga_satuan: number | string;
  subtotal: number | string;
  catatan: string | null;
  nama_part?: string;
  kode_part?: string;
}

export interface TransactionRow {
  id: string;
  wo_id: string;
  kasir_id: string | null;
  no_invoice: string;
  total_tagihan: number | string;
  diskon_tambahan: number | string;
  pajak: number | string;
  grand_total: number | string;
  jumlah_bayar: number | string;
  kembalian: number | string;
  metode_bayar: string;
  status_bayar: PaymentStatus;
  tgl_transaksi: DbDate;
  ref_payment: string | null;
  no_wo?: string;
  no_polisi?: string;
  kasir_nama?: string | null;
}

export interface BookingRow {
  id: string;
  customer_id: string;
  vehicle_id: string;
  tgl_booking: DbDate;
  keluhan_awal: string | null;
  status_booking: BookingStatus;
  wo_id: string | null;
  created_at?: DbDate;
  no_polisi?: string;
  merek?: string;
  model?: string;
  no_telepon?: string | null;
  customer_nama?: string | null;
  no_wo?: string | null;
}

export interface MechanicRow {
  id: string;
  user_id: string | null;
  spesialisasi: string | null;
  total_wo_selesai: number;
  created_at?: DbDate;
  nama?: string;
  email?: string | null;
}

export interface MechanicLogRow {
  id: string;
  wo_id: string;
  mechanic_id: string;
  aktivitas: string;
  keterangan: string | null;
  logged_at: DbDate;
  mechanic_nama?: string | null;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  wo_id: string | null;
  judul: string;
  pesan: string | null;
  channel: string;
  is_read: number | boolean;
  sent_at: DbDate;
  no_wo?: string | null | undefined;
}

export interface CustomerProfile {
  id: string;
  no_telepon: string;
  alamat: string | null;
  created_at: DbDate;
  nama: string;
  email: string;
}

export interface DashboardStats {
  totalWo: number;
  woPending: number;
  woInProgress: number;
  woDone: number;
  totalWoCompleted: number;
  totalRevenue: number;
  totalCustomers: number;
  totalVehicles: number;
  lowStockItems: number;
}

export interface CountRow {
  cnt: number;
}

export interface TotalRow {
  total: number | string;
}
