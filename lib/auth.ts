import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET belum diset. Tambahkan JWT_SECRET di file .env.local");
  }
  return new TextEncoder().encode(secret);
}

export type UserPayload = {
  id: string;
  nama: string;
  email: string;
  role: "admin" | "kasir" | "mekanik" | "customer";
};

export async function signToken(payload: UserPayload) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN || "8h")
    .sign(getSecret());
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as UserPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
