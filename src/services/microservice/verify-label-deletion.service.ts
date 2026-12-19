import { AppError } from "@/lib/http";
import { getLabelById } from "@/services/entity/label.service";
import { getActiveTasksByLabel } from "@/services/entity/task.service";
import type { VerifyDeletionResult } from "@/types/uc6";

interface VerifyDeps {
  getLabelById: typeof getLabelById;
  getActiveTasksByLabel: typeof getActiveTasksByLabel;
}

const defaultDeps: VerifyDeps = {
  getLabelById,
  getActiveTasksByLabel,
};

export async function verifyLabelDeletion(
  labelId: string,
  deps: VerifyDeps = defaultDeps
): Promise<VerifyDeletionResult> {
  const label = await deps.getLabelById(labelId);
  const ref = await deps.getActiveTasksByLabel(label.id);

  if (ref.referencedCount > 0) {
    throw new AppError(
      409,
      "LABEL_IN_USE",
      `Label "${label.name}" tidak dapat dihapus karena masih digunakan oleh ${ref.referencedCount} tugas aktif.`,
      {
        labelId: label.id,
        labelName: label.name,
        referencedCount: ref.referencedCount,
        blockingTasks: ref.tasks,
      }
    );
  }

  return {
    canDelete: true,
    label,
    referencedCount: 0,
    blockingTasks: [],
  };
}
