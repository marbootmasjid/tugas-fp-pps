import { NextRequest } from "next/server";
import { extractBearerToken, handleApiError, okResponse } from "@/lib/http";
import { executeDeleteMasterLabel } from "@/services/task/delete-master-label.service";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ labelId: string }> }
) {
  try {
    const { labelId } = await context.params;
    const token = extractBearerToken(request.headers.get("authorization"));
    const result = await executeDeleteMasterLabel(labelId, token);

    return okResponse(
      result,
      `Label "${result.deletedLabelName}" berhasil dihapus permanen.`,
      200
    );
  } catch (error) {
    return handleApiError(error);
  }
}
