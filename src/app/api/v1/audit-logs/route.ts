import { NextRequest } from "next/server";
import { AppError, handleApiError, okResponse } from "@/lib/http";
import {
  getRecentAuditLogs,
  recordAuditLog,
  type RecordAuditLogInput,
} from "@/services/utility/audit-log.service";

export async function GET(request: NextRequest) {
  try {
    const rawLimit = request.nextUrl.searchParams.get("limit");
    const parsedLimit =
      rawLimit === null || rawLimit.trim() === "" ? 10 : Number(rawLimit);
    const limit = Number.isFinite(parsedLimit) ? parsedLimit : 10;
    const logs = await getRecentAuditLogs(limit);
    return okResponse(logs, "Riwayat audit log berhasil diambil.", 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (
      !body ||
      typeof body.actorId !== "string" ||
      body.actorId.trim().length === 0 ||
      typeof body.action !== "string" ||
      body.action.trim().length === 0 ||
      typeof body.module !== "string" ||
      body.module.trim().length === 0 ||
      typeof body.payload !== "object" ||
      body.payload === null ||
      Array.isArray(body.payload)
    ) {
      throw new AppError(
        400,
        "BAD_REQUEST",
        "Body JSON wajib berisi actorId, action, module bertipe string dan payload bertipe object."
      );
    }

    const created = await recordAuditLog({
      actorId: body.actorId,
      action: body.action,
      module: body.module,
      payload: body.payload as RecordAuditLogInput["payload"],
    });
    return okResponse(created, "Log aktivitas berhasil dicatat.", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
