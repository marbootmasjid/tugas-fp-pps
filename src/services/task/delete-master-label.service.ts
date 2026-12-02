import { verifyAdminToken } from "@/services/utility/auth.service";
import { verifyLabelDeletion } from "@/services/microservice/verify-label-deletion.service";
import { deleteLabelById } from "@/services/entity/label.service";
import { recordAuditLog } from "@/services/utility/audit-log.service";
import type { DeleteMasterLabelResult } from "@/types/uc6";

interface OrchestratorDeps {
  verifyAdminToken: typeof verifyAdminToken;
  verifyLabelDeletion: typeof verifyLabelDeletion;
  deleteLabelById: typeof deleteLabelById;
  recordAuditLog: typeof recordAuditLog;
}

const defaultDeps: OrchestratorDeps = {
  verifyAdminToken,
  verifyLabelDeletion,
  deleteLabelById,
  recordAuditLog,
};

export async function executeDeleteMasterLabel(
  labelId: string,
  rawToken: string | null,
  deps: OrchestratorDeps = defaultDeps
): Promise<DeleteMasterLabelResult> {
  // Step 1: [Utility] Verify session token & ADMIN role (401 / 403)
  const auth = await deps.verifyAdminToken(rawToken);

  // Step 2: [Microservice] Verify label exists (404) and has 0 active tasks (409)
  const verification = await deps.verifyLabelDeletion(labelId);

  // Step 3: [Entity] Permanently delete label from master_labels (200 / 500)
  const deleted = await deps.deleteLabelById(verification.label.id);

  // Step 4: [Utility] Record deletion audit log to activity_logs
  const audit = await deps.recordAuditLog({
    actorId: auth.actorId,
    action: "DELETE",
    module: "MASTER_LABEL",
    payload: {
      labelId: deleted.deletedId,
      labelName: deleted.deletedName,
      colorHex: verification.label.colorHex,
      deletedAt: deleted.deletedAt,
    },
  });

  return {
    deletedLabelId: deleted.deletedId,
    deletedLabelName: deleted.deletedName,
    deletedAt: deleted.deletedAt,
    auditLogId: audit.logId,
  };
}
