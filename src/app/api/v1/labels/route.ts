import { NextRequest } from "next/server";
import { handleApiError, okResponse } from "@/lib/http";
import { getAllLabels } from "@/services/entity/label.service";

export async function GET(request: NextRequest) {
  try {
    const search = request.nextUrl.searchParams.get("search") ?? undefined;
    const labels = await getAllLabels(search);
    return okResponse(labels, "Daftar master label berhasil diambil.", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
