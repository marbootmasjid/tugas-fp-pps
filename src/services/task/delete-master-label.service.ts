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
  const auth = await deps.verifyAdminToken(rawToken);
  const verification = await deps.verifyLabelDeletion(labelId);
  const deleted = await deps.deleteLabelById(verification.label.id);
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
