import crypto from "node:crypto";
import { query } from "@/lib/db";
import { AppError } from "@/lib/http";
import type { AuditLogItem } from "@/types/uc6";

export interface RecordAuditLogInput {
  actorId: string;
  action: string;
  module: string;
  payload: Record<string, unknown>;
}

export interface RecordedAuditLog {
  logId: string;
  actorId: string;
  action: string;
  module: string;
  createdAt: string;
}

export async function recordAuditLog(input: RecordAuditLogInput): Promise<RecordedAuditLog> {
  if (!input.actorId || !input.action || !input.module || !input.payload) {
    throw new AppError(
      400,
      "BAD_REQUEST",
      "Field actorId, action, module, dan payload wajib diisi untuk mencatat log audit."
    );
  }

  const logId = `log-${crypto.randomUUID().slice(0, 8)}`;
  const rows = await query<{
    id: string;
    actor_id: string;
    action: string;
    module: string;
    created_at: Date | string;
  }>(
    `INSERT INTO activity_logs (id, actor_id, action, module, payload)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     RETURNING id, actor_id, action, module, created_at`,
    [logId, input.actorId, input.action, input.module, JSON.stringify(input.payload)]
  );

  const row = rows[0];
  return {
    logId: row.id,
    actorId: row.actor_id,
    action: row.action,
    module: row.module,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function getRecentAuditLogs(limit = 10): Promise<AuditLogItem[]> {
  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.trunc(limit), 1), 50) : 10;
  const rows = await query<{
    id: string;
    actor_id: string;
    actor_name: string;
    action: string;
    module: string;
    payload: Record<string, unknown>;
    created_at: Date | string;
  }>(
    `SELECT
       al.id,
       al.actor_id,
       u.name AS actor_name,
       al.action,
       al.module,
       al.payload,
       al.created_at
     FROM activity_logs al
     INNER JOIN users u ON u.id = al.actor_id
     ORDER BY al.created_at DESC
     LIMIT $1`,
    [safeLimit]
  );

  return rows.map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    actorName: row.actor_name,
    action: row.action,
    module: row.module,
    payload: row.payload,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}
