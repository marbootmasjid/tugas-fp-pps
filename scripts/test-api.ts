import assert from "node:assert/strict";

const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

async function req(path: string, init?: RequestInit) {
  const res = await fetch(`${BASE_URL}${path}`, init);
  const body = await res.json();
  return { status: res.status, body };
}

async function run() {
  console.log(`Testing against ${BASE_URL} ...`);

  // Obtain real Admin & Manager tokens
  const adminLogin = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@kantor.id" }),
  });
  assert.equal(adminLogin.status, 200);
  const adminToken: string = adminLogin.body.data.accessToken;

  const managerLogin = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "manager@kantor.id" }),
  });
  assert.equal(managerLogin.status, 200);
  const managerToken: string = managerLogin.body.data.accessToken;

  // TC-04: FAILED (401) — missing Authorization token
  const tc04 = await req("/api/v1/admin/master-labels/lbl-tiktok", { method: "DELETE" });
  assert.equal(tc04.status, 401);
  assert.equal(tc04.body.error.code, "UNAUTHORIZED");
  console.log("PASS TC-04 (401 UNAUTHORIZED)");

  // TC-05: FAILED (403) — non-ADMIN role (MANAGER)
  const tc05 = await req("/api/v1/admin/master-labels/lbl-tiktok", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${managerToken}` },
  });
  assert.equal(tc05.status, 403);
  assert.equal(tc05.body.error.code, "FORBIDDEN");
  console.log("PASS TC-05 (403 FORBIDDEN)");

  // TC-03: FAILED (404) — label not found
  const tc03 = await req("/api/v1/admin/master-labels/lbl-tidak-ada", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(tc03.status, 404);
  assert.equal(tc03.body.error.code, "LABEL_NOT_FOUND");
  console.log("PASS TC-03 (404 LABEL_NOT_FOUND)");

  // TC-02: FAILED (409) — label still used by 2 active tasks
  const tc02 = await req("/api/v1/admin/master-labels/lbl-instagram", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(tc02.status, 409);
  assert.equal(tc02.body.error.code, "LABEL_IN_USE");
  assert.equal(tc02.body.error.details.referencedCount, 2);
  console.log("PASS TC-02 (409 LABEL_IN_USE)");

  // TC-01: SUCCESS (200) — delete lbl-linkedin (0 active tasks, 1 Selesai task)
  const tc01 = await req("/api/v1/admin/master-labels/lbl-linkedin", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(tc01.status, 200);
  assert.equal(tc01.body.data.deletedLabelId, "lbl-linkedin");
  assert.ok(tc01.body.data.auditLogId);
  console.log(`PASS TC-01 (200 OK, auditLogId=${tc01.body.data.auditLogId})`);

  // Verify audit log persisted
  const logs = await req("/api/v1/audit-logs?limit=5");
  assert.equal(logs.status, 200);
  assert.ok(
    logs.body.data.some((l: { id: string }) => l.id === tc01.body.data.auditLogId),
    "Deleted audit log should appear in GET /api/v1/audit-logs"
  );
  console.log("PASS AuditLog persistence check");
}

run().catch((err) => {
  console.error("API test failed:", err);
  process.exit(1);
});
