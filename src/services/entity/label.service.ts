import { query } from "@/lib/db";
import { AppError } from "@/lib/http";
import type { MasterLabelDetail, MasterLabelItem } from "@/types/uc6";

interface LabelListRow {
  id: string;
  name: string;
  color_hex: string;
  description: string | null;
  created_at: Date | string;
  active_task_count: string;
}

interface LabelRow {
  id: string;
  name: string;
  color_hex: string;
  description: string | null;
  created_at: Date | string;
}

export async function getAllLabels(search?: string): Promise<MasterLabelItem[]> {
  const keyword = search?.trim();
  const rows = await query<LabelListRow>(
    `SELECT
       ml.id,
       ml.name,
       ml.color_hex,
       ml.description,
       ml.created_at,
       COUNT(ct.id) FILTER (WHERE ct.status NOT IN ('Selesai', 'Diarsipkan')) AS active_task_count
     FROM master_labels ml
     LEFT JOIN task_labels tl ON tl.label_id = ml.id
     LEFT JOIN content_tasks ct ON ct.id = tl.task_id
     WHERE ($1::text IS NULL OR ml.name ILIKE '%' || $1 || '%' OR COALESCE(ml.description, '') ILIKE '%' || $1 || '%')
     GROUP BY ml.id
     ORDER BY ml.name ASC`,
    [keyword || null]
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    colorHex: row.color_hex,
    description: row.description,
    activeTaskCount: Number(row.active_task_count),
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function getLabelById(labelId: string): Promise<MasterLabelDetail> {
  if (!labelId || !labelId.trim()) {
    throw new AppError(400, "BAD_REQUEST", "Parameter labelId wajib diisi.");
  }

  const rows = await query<LabelRow>(
    `SELECT id, name, color_hex, description, created_at
     FROM master_labels
     WHERE id = $1`,
    [labelId.trim()]
  );

  if (rows.length === 0) {
    throw new AppError(
      404,
      "LABEL_NOT_FOUND",
      `Data master label dengan ID "${labelId}" tidak ditemukan.`
    );
  }

  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    colorHex: row.color_hex,
    description: row.description,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function deleteLabelById(labelId: string): Promise<{
  deletedId: string;
  deletedName: string;
  deletedAt: string;
}> {
  if (!labelId || !labelId.trim()) {
    throw new AppError(400, "BAD_REQUEST", "Parameter labelId wajib diisi.");
  }

  const rows = await query<{ id: string; name: string }>(
    `DELETE FROM master_labels
     WHERE id = $1
     RETURNING id, name`,
    [labelId.trim()]
  );

  if (rows.length === 0) {
    throw new AppError(
      404,
      "LABEL_NOT_FOUND",
      `Data master label dengan ID "${labelId}" tidak ditemukan.`
    );
  }

  return {
    deletedId: rows[0].id,
    deletedName: rows[0].name,
    deletedAt: new Date().toISOString(),
  };
}
