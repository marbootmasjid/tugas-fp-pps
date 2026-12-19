import { NextRequest } from "next/server";
import { handleApiError, okResponse } from "@/lib/http";
import { deleteLabelById, getLabelById } from "@/services/entity/label.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ labelId: string }> }
) {
  try {
    const { labelId } = await context.params;
    const label = await getLabelById(labelId);
    return okResponse(label, "Detail master label berhasil diambil.", 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ labelId: string }> }
) {
  try {
    const { labelId } = await context.params;
    const result = await deleteLabelById(labelId);
    return okResponse(result, "Record master label berhasil dihapus.", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
