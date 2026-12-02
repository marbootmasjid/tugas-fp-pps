import assert from "node:assert/strict";
import { AppError } from "../src/lib/http";
import { verifyLabelDeletion } from "../src/services/microservice/verify-label-deletion.service";
import { executeDeleteMasterLabel } from "../src/services/task/delete-master-label.service";

async function run() {
  const sampleLabel = {
    id: "lbl-linkedin",
    name: "LinkedIn",
    colorHex: "#0891b2",
    description: "Artikel",
    createdAt: "2026-12-01T00:00:00.000Z",
  };

  // TC-01: SUCCESS (200) — calls Auth -> Verify -> Delete -> AuditLog in order
  const callOrder: string[] = [];
  const successResult = await executeDeleteMasterLabel("lbl-linkedin", "valid-admin-token", {
    verifyAdminToken: async () => {
      callOrder.push("AuthService");
      return { isValid: true, actorId: "usr-admin-1", actorName: "Rayhan Admin", role: "ADMIN" };
    },
    verifyLabelDeletion: async (labelId) => {
      callOrder.push("VerifyLabelDeletionService");
      return { canDelete: true, label: { ...sampleLabel, id: labelId }, referencedCount: 0, blockingTasks: [] };
    },
    deleteLabelById: async (labelId) => {
      callOrder.push("LabelService.delete");
      return { deletedId: labelId, deletedName: "LinkedIn", deletedAt: "2026-12-02T10:00:00.000Z" };
    },
    recordAuditLog: async () => {
      callOrder.push("AuditLogService");
      return { logId: "log-123", actorId: "usr-admin-1", action: "DELETE", module: "MASTER_LABEL", createdAt: "2026-12-02T10:00:01.000Z" };
    },
  });

  assert.equal(successResult.deletedLabelId, "lbl-linkedin");
  assert.equal(successResult.auditLogId, "log-123");
  assert.deepEqual(callOrder, [
    "AuthService",
    "VerifyLabelDeletionService",
    "LabelService.delete",
    "AuditLogService",
  ]);

  // TC-02: FAILED (409) — VerifyLabelDeletionService blocks when active tasks > 0
  await assert.rejects(
    () =>
      verifyLabelDeletion("lbl-instagram", {
        getLabelById: async () => ({ ...sampleLabel, id: "lbl-instagram", name: "Instagram" }),
        getActiveTasksByLabel: async () => ({
          labelId: "lbl-instagram",
          referencedCount: 2,
          tasks: [
            { id: "tsk-101", title: "Reels Promo", status: "Dikerjakan", assigneeName: "Budi" },
            { id: "tsk-102", title: "Carousel", status: "Menunggu Disetujui", assigneeName: "Siti" },
          ],
        }),
      }),
    (err: unknown) =>
      err instanceof AppError &&
      err.statusCode === 409 &&
      err.code === "LABEL_IN_USE" &&
      err.details?.referencedCount === 2
  );

  // TC-03: FAILED (404) — label not found stops before TaskService
  await assert.rejects(
    () =>
      verifyLabelDeletion("lbl-missing", {
        getLabelById: async () => {
          throw new AppError(404, "LABEL_NOT_FOUND", "Label tidak ditemukan.");
        },
        getActiveTasksByLabel: async () => {
          throw new Error("Should not call TaskService when label does not exist");
        },
      }),
    (err: unknown) => err instanceof AppError && err.statusCode === 404
  );

  // TC-04: FAILED (401) — unauthorized auth failure stops orchestration immediately
  await assert.rejects(
    () =>
      executeDeleteMasterLabel("lbl-tiktok", "", {
        verifyAdminToken: async () => {
          throw new AppError(401, "UNAUTHORIZED", "Token tidak valid atau tidak disediakan.");
        },
        verifyLabelDeletion: async () => {
          throw new Error("Should not verify label when unauthorized");
        },
        deleteLabelById: async () => {
          throw new Error("Should not delete label when unauthorized");
        },
        recordAuditLog: async () => {
          throw new Error("Should not audit when unauthorized");
        },
      }),
    (err: unknown) => err instanceof AppError && err.statusCode === 401 && err.code === "UNAUTHORIZED"
  );

  // TC-05: FAILED (403) — forbidden auth failure stops orchestration immediately
  await assert.rejects(
    () =>
      executeDeleteMasterLabel("lbl-tiktok", "manager-token", {
        verifyAdminToken: async () => {
          throw new AppError(403, "FORBIDDEN", "Hanya ADMIN.");
        },
        verifyLabelDeletion: async () => {
          throw new Error("Should not verify label when forbidden");
        },
        deleteLabelById: async () => {
          throw new Error("Should not delete label when forbidden");
        },
        recordAuditLog: async () => {
          throw new Error("Should not audit when forbidden");
        },
      }),
    (err: unknown) => err instanceof AppError && err.statusCode === 403 && err.code === "FORBIDDEN"
  );

  console.log("PASS: scripts/test-services.ts");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
