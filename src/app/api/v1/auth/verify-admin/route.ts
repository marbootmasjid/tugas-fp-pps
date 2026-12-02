import { NextRequest } from "next/server";
import { extractBearerToken, handleApiError, okResponse } from "@/lib/http";
import { verifyAdminToken } from "@/services/utility/auth.service";

export async function POST(request: NextRequest) {
  try {
    let token = extractBearerToken(request.headers.get("authorization"));
    if (!token) {
      const body = (await request.json().catch(() => null)) as { accessToken?: unknown } | null;
      token = typeof body?.accessToken === "string" ? body.accessToken : null;
    }

    const result = await verifyAdminToken(token);
    return okResponse(result, "Sesi dan peran ADMIN valid.", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
