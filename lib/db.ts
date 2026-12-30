import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "bengkel_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default pool;

/** Cast hasil query (RowDataPacket[]) ke tipe baris yang spesifik. */
export function rowsOf<T>(rows: unknown): T[] {
  return rows as T[];
}

export function rowOf<T>(rows: unknown): T | undefined {
  return (rows as T[])[0];
}
