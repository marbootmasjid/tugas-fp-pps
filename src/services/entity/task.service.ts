import { query } from "@/lib/db";
import { AppError } from "@/lib/http";
import type { TaskReferenceSummary } from "@/types/uc6";

interface ActiveTaskRow {
  id: string;
  title: string;
  status: string;
  assignee_name: string;
}

export async function getActiveTasksByLabel(labelId: string): Promise<TaskReferenceSummary> {
  if (!labelId || !labelId.trim()) {
    throw new AppError(400, "BAD_REQUEST", "Query parameter labelId wajib diisi.");
  }

  const rows = await query<ActiveTaskRow>(
    `SELECT ct.id, ct.title, ct.status, ct.assignee_name
     FROM content_tasks ct
     INNER JOIN task_labels tl ON tl.task_id = ct.id
     WHERE tl.label_id = $1
       AND ct.status NOT IN ('Selesai', 'Diarsipkan')
     ORDER BY ct.id ASC`,
    [labelId.trim()]
  );

  return {
    labelId: labelId.trim(),
    referencedCount: rows.length,
    tasks: rows.map((row) => ({
      id: row.id,
      title: row.title,
      status: row.status,
      assigneeName: row.assignee_name,
    })),
  };
}
