import { Pool, type QueryResultRow } from "pg";
import { AppError } from "@/lib/http";

declare global {
  var __pgPool: Pool | undefined;
}

function getPool(): Pool {
  if (globalThis.__pgPool) {
    return globalThis.__pgPool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new AppError(
      500,
      "DATABASE_CONFIG_ERROR",
      "DATABASE_URL belum dikonfigurasi pada environment server."
    );
  }

  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 15000,
  });

  pool.on("error", (err) => {
    console.error("[DB_POOL_ERROR]", err);
  });

  globalThis.__pgPool = pool;
  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  try {
    const result = await getPool().query<T>(text, params);
    return result.rows;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("[DB_QUERY_ERROR]", error);
    throw new AppError(
      500,
      "DATABASE_ERROR",
      "Koneksi basis data gagal atau habis waktu saat memproses permintaan."
    );
  }
}

export async function closePool(): Promise<void> {
  if (globalThis.__pgPool) {
    await globalThis.__pgPool.end();
    globalThis.__pgPool = undefined;
  }
}
