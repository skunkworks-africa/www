import test from "node:test";
import assert from "node:assert/strict";
import { createPrivateProfileHandler, professionalFields, readConfig } from "../src/private-profile.mjs";

const env = {
  PRIVATE_PROFILE_TENANT_ID: "338a8916-80d9-467c-a94a-7f61d04ef7d5",
  PRIVATE_PROFILE_API_AUDIENCE: "api://11111111-1111-4111-8111-111111111111",
  PRIVATE_PROFILE_API_SCOPE: "Profile.Read",
  PRIVATE_PROFILE_SPA_CLIENT_ID: "d5cff578-a135-4fc9-b884-45677ec05b1c",
  CARINA_ENTRA_OBJECT_ID: "22222222-2222-4222-8222-222222222222",
  PRIVATE_PROFILE_ALLOWED_ORIGIN: "https://skunkworks.africa",
  PRIVATE_PROFILE_KEY_VAULT_URL: "https://skw-private.vault.azure.net",
  PRIVATE_PROFILE_SECRET_NAME: "Carina-Professional-Profile"
};
const config = readConfig(env);
const profile = {
  displayName: "Carina Coelho", title: "Sales Representative", professionalSummary: "Private test profile.",
  skills: ["Customer enquiries"],
  workHistory: [{ role: "Sales Representative", organisation: "Skunkworks", period: "Current", summary: "Test only", phone: "hidden" }],
  education: [], languages: [], developmentPlan: [],
  phone: "+27123456789", identityNumber: "private"
};
function request({ origin = config.allowedOrigin, authorization = "Bearer valid" } = {}) {
  return { headers: new Headers({ origin, authorization }) };
}
function makeHandler(claims = {}) {
  let reads = 0;
  const instance = createPrivateProfileHandler({
    config, verifyToken: async () => claims,
    getProfile: async () => { reads++; return profile; }
  });
  return { instance, reads: () => reads };
}
const valid = { tid: config.tenant, oid: config.allowedObjectId, azp: config.spaClientId, scp: config.scope };

test("allows only the configured tenant user, client and delegated scope", async () => {
  const h = makeHandler(valid); const result = await h.instance(request());
  assert.equal(result.status, 200); assert.equal(result.jsonBody.displayName, "Carina Coelho");
  assert.equal(h.reads(), 1); assert.equal(result.headers["Cache-Control"], "no-store, max-age=0");
});
test("rejects invalid bearer tokens before storage access", async () => {
  const h = createPrivateProfileHandler({ config, verifyToken: async () => { throw new Error("invalid"); }, getProfile: async () => profile });
  assert.equal((await h(request())).status, 401);
});
test("rejects missing bearer token before storage access", async () => {
  const h = makeHandler(valid); assert.equal((await h.instance(request({ authorization: "" }))).status, 401); assert.equal(h.reads(), 0);
});
test("rejects a different user, tenant, client or scope before storage access", async () => {
  for (const claims of [
    { ...valid, oid: "33333333-3333-4333-8333-333333333333" },
    { ...valid, tid: "44444444-4444-4444-8444-444444444444" },
    { ...valid, azp: "55555555-5555-4555-8555-555555555555" },
    { ...valid, scp: "Other.Scope" }
  ]) {
    const h = makeHandler(claims); assert.equal((await h.instance(request())).status, 403); assert.equal(h.reads(), 0);
  }
});
test("rejects malformed identity claim types", async () => {
  const h = makeHandler({ ...valid, tid: { invalid: true }, oid: 9, azp: null });
  assert.equal((await h.instance(request())).status, 403);
  assert.equal(h.reads(), 0);
});
test("rejects an unapproved origin", async () => {
  const h = makeHandler(valid); assert.equal((await h.instance(request({ origin: "https://attacker.example" }))).status, 403); assert.equal(h.reads(), 0);
});
test("filters direct identifiers and all unapproved fields from Key Vault data", () => {
  const result = professionalFields(profile);
  assert.equal("phone" in result, false); assert.equal("identityNumber" in result, false);
  assert.equal(result.displayName, "Carina Coelho");
});
test("rejects untrusted origins and Key Vault endpoints", () => {
  assert.throws(() => readConfig({ ...env, PRIVATE_PROFILE_ALLOWED_ORIGIN: "https://skunkworks.africa.evil.example" }));
  assert.throws(() => readConfig({ ...env, PRIVATE_PROFILE_KEY_VAULT_URL: "https://vault.example" }));
});
test("fails closed when required deployment configuration is missing", () => {
  assert.throws(() => readConfig({ PRIVATE_PROFILE_TENANT_ID: env.PRIVATE_PROFILE_TENANT_ID }));
});
