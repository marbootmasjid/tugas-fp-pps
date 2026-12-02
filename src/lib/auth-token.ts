import crypto from "node:crypto";
import type { UserRole } from "@/types/uc6";
import { AppError } from "@/lib/http";

export interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  exp: number;
}

const TOKEN_TTL_SECONDS = 60 * 60 * 8; // 8 hours

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new AppError(
      500,
      "SERVER_CONFIG_ERROR",
      "AUTH_SECRET belum dikonfigurasi pada environment server."
    );
  }
  return secret;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

// ponytail: stdlib HMAC-SHA256 JWT-like token; avoids adding jsonwebtoken/jose for 1 demo UC.
export function signToken(input: { sub: string; email: string; role: UserRole }): string {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload: TokenPayload = {
    ...input,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${encodedPayload}`;
  const signature = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${signature}`;
}

export function verifyToken(token: string): TokenPayload {
  if (!token || typeof token !== "string") {
    throw new AppError(401, "UNAUTHORIZED", "Token sesi tidak ditemukan.");
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new AppError(401, "UNAUTHORIZED", "Format token sesi tidak valid.");
  }

  const [header, encodedPayload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(`${header}.${encodedPayload}`)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new AppError(401, "UNAUTHORIZED", "Tanda tangan token sesi tidak valid.");
  }

  let payload: TokenPayload;
  try {
    payload = JSON.parse(base64UrlDecode(encodedPayload)) as TokenPayload;
  } catch {
    throw new AppError(401, "UNAUTHORIZED", "Payload token sesi rusak.");
  }

  if (!payload.sub || !payload.role || !payload.exp) {
    throw new AppError(401, "UNAUTHORIZED", "Struktur klaim token tidak lengkap.");
  }

  if (payload.exp < Math.floor(Date.now() / 1000)) {
    throw new AppError(401, "UNAUTHORIZED", "Token sesi sudah kedaluwarsa.");
  }

  return payload;
}
