import { query } from "@/lib/db";
import { signToken, verifyToken } from "@/lib/auth-token";
import { AppError } from "@/lib/http";
import type { AuthVerifyResult, UserRecord, UserRole } from "@/types/uc6";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
}

export async function loginByEmail(email: string): Promise<{
  accessToken: string;
  user: UserRecord;
}> {
  if (!email || !email.trim()) {
    throw new AppError(400, "BAD_REQUEST", "Field email wajib diisi.");
  }

  const rows = await query<UserRow>(
    `SELECT id, name, email, role, is_active
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email.trim()]
  );

  if (rows.length === 0 || !rows[0].is_active) {
    throw new AppError(401, "UNAUTHORIZED", "Email tidak terdaftar atau akun tidak aktif.");
  }

  const user: UserRecord = {
    id: rows[0].id,
    name: rows[0].name,
    email: rows[0].email,
    role: rows[0].role,
    isActive: rows[0].is_active,
  };

  const accessToken = signToken({ sub: user.id, email: user.email, role: user.role });
  return { accessToken, user };
}

export async function verifyAdminToken(rawToken: string | null): Promise<AuthVerifyResult> {
  if (!rawToken) {
    throw new AppError(
      401,
      "UNAUTHORIZED",
      "Akses ditolak: token autentikasi tidak disertakan pada header Authorization."
    );
  }

  const claims = verifyToken(rawToken);

  const rows = await query<UserRow>(
    `SELECT id, name, email, role, is_active
     FROM users
     WHERE id = $1`,
    [claims.sub]
  );

  if (rows.length === 0 || !rows[0].is_active) {
    throw new AppError(401, "UNAUTHORIZED", "Sesi tidak valid: pengguna tidak ditemukan atau nonaktif.");
  }

  const user = rows[0];
  if (user.role !== "ADMIN") {
    throw new AppError(
      403,
      "FORBIDDEN",
      `Akses ditolak: peran "${user.role}" tidak memiliki hak akses ADMIN untuk operasi ini.`
    );
  }

  return {
    isValid: true,
    actorId: user.id,
    actorName: user.name,
    role: user.role,
  };
}
