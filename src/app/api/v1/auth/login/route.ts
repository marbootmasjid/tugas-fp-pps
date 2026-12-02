import { NextRequest } from "next/server";
import { AppError, handleApiError, okResponse } from "@/lib/http";
import { loginByEmail } from "@/services/utility/auth.service";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as { email?: string } | null;
    if (!body?.email) {
      throw new AppError(400, "BAD_REQUEST", "Body JSON harus berisi field email.");
    }

    const result = await loginByEmail(body.email);
    return okResponse(result, `Berhasil masuk sebagai ${result.user.role}.`, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
