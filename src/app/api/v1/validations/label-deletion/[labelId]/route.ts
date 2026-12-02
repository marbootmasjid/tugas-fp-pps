import { NextRequest } from "next/server";
import { handleApiError, okResponse } from "@/lib/http";
import { verifyLabelDeletion } from "@/services/microservice/verify-label-deletion.service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ labelId: string }> }
) {
  try {
    const { labelId } = await context.params;
    const result = await verifyLabelDeletion(labelId);
    return okResponse(result, "Label lolos verifikasi dan aman untuk dihapus.", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
