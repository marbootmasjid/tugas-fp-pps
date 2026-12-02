import { NextRequest } from "next/server";
import { handleApiError, okResponse } from "@/lib/http";
import { getActiveTasksByLabel } from "@/services/entity/task.service";

export async function GET(request: NextRequest) {
  try {
    const labelId = request.nextUrl.searchParams.get("labelId") ?? "";
    const summary = await getActiveTasksByLabel(labelId);
    return okResponse(summary, "Daftar tugas aktif terkait label berhasil diambil.", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
