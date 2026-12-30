/** Helper validasi input form/aksi. Semua melempar Error dengan pesan berbahasa Indonesia. */

export function requireText(value: unknown, label: string, maxLength?: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new Error(`${label} wajib diisi`);
  if (maxLength !== undefined && text.length > maxLength) {
    throw new Error(`${label} maksimal ${maxLength} karakter`);
  }
  return text;
}

export function optionalText(value: unknown, maxLength?: number): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return null;
  if (maxLength !== undefined && text.length > maxLength) {
    throw new Error(`Teks maksimal ${maxLength} karakter`);
  }
  return text;
}

export type NumberOptions = {
  min?: number;
  max?: number;
  integer?: boolean;
};

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return NaN;
}

export function requireNumber(value: unknown, label: string, opts: NumberOptions = {}): number {
  const num = toNumber(value);
  if (!Number.isFinite(num)) throw new Error(`${label} tidak valid`);
  if (opts.integer && !Number.isInteger(num)) {
    throw new Error(`${label} harus berupa bilangan bulat`);
  }
  if (opts.min !== undefined && num < opts.min) {
    throw new Error(`${label} minimal ${opts.min}`);
  }
  if (opts.max !== undefined && num > opts.max) {
    throw new Error(`${label} maksimal ${opts.max}`);
  }
  return num;
}

export function optionalNumber(value: unknown, label: string, opts: NumberOptions = {}): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  return requireNumber(value, label, opts);
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function requireEmail(value: unknown, label = "Email"): string {
  const email = requireText(value, label, 100);
  if (!isEmail(email)) throw new Error(`${label} tidak valid`);
  return email;
}
