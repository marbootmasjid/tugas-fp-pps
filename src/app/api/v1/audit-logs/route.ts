import { NextRequest } from "next/server";
import { AppError, handleApiError, okResponse } from "@/lib/http";
import {
  getRecentAuditLogs,
  recordAuditLog,
  type RecordAuditLogInput,
} from "@/services/utility/audit-log.service";

export async function GET(request: NextRequest) {
  try {
    const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "10");
    const limit = Number.isFinite(limitParam) ? limitParam : 10;
    const logs = await getRecentAuditLogs(limit);
    return okResponse(logs, "Riwayat audit log berhasil diambil.", 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as Partial<RecordAuditLogInput> | null;
    if (!body || !body.actorId || !body.action || !body.module || !body.payload) {
      throw new AppError(
        400,
        "BAD_REQUEST",
        "Body JSON wajib berisi actorId, action, module, dan payload."
      );
    }

    const created = await recordAuditLog({
      actorId: body.actorId,
      action: body.action,
      module: body.module,
      payload: body.payload,
    });
    return okResponse(created, "Log aktivitas berhasil dicatat.", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
