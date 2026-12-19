import assert from "node:assert/strict";
import { signToken, verifyToken } from "../src/lib/auth-token";
import { AppError, extractBearerToken } from "../src/lib/http";

process.env.AUTH_SECRET = "test-secret-key-for-unit-tests-only-32chars";

const token = signToken({ sub: "usr-admin-1", email: "admin@kantor.id", role: "ADMIN" });
const decoded = verifyToken(token);
assert.equal(decoded.sub, "usr-admin-1");
assert.equal(decoded.role, "ADMIN");

const tampered = `${token.slice(0, -4)}xxxx`;
assert.throws(() => verifyToken(tampered), (err: unknown) => {
  return err instanceof AppError && err.statusCode === 401 && err.code === "UNAUTHORIZED";
});

assert.equal(extractBearerToken("Bearer abc.123"), "abc.123");
assert.equal(extractBearerToken("bearer xyz"), "xyz");
assert.equal(extractBearerToken(null), null);
assert.equal(extractBearerToken("Basic dXNlcjpwYXNz"), null);

console.log("PASS: scripts/test-core.ts");
