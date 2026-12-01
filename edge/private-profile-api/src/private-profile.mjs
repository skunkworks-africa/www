const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const noStore = { "Cache-Control": "no-store, max-age=0", Pragma: "no-cache", Vary: "Origin" };

export function readConfig(env) {
  const required = [
    "PRIVATE_PROFILE_TENANT_ID", "PRIVATE_PROFILE_API_AUDIENCE",
    "PRIVATE_PROFILE_API_SCOPE", "PRIVATE_PROFILE_SPA_CLIENT_ID",
    "CARINA_ENTRA_OBJECT_ID", "PRIVATE_PROFILE_ALLOWED_ORIGIN",
    "PRIVATE_PROFILE_KEY_VAULT_URL", "PRIVATE_PROFILE_SECRET_NAME"
  ];
  if (required.some((key) => !env[key]?.trim())) throw new Error("Private profile service is not configured");
  if (!GUID.test(env.PRIVATE_PROFILE_TENANT_ID) ||
      !GUID.test(env.PRIVATE_PROFILE_SPA_CLIENT_ID) ||
      !GUID.test(env.CARINA_ENTRA_OBJECT_ID)) throw new Error("Invalid identity configuration");
  const scope = env.PRIVATE_PROFILE_API_SCOPE.trim();
  if (/\s/.test(scope)) throw new Error("Invalid delegated scope");
  const origin = new URL(env.PRIVATE_PROFILE_ALLOWED_ORIGIN);
  if (origin.protocol !== "https:" || origin.origin !== env.PRIVATE_PROFILE_ALLOWED_ORIGIN ||
      !["https://skunkworks.africa", "https://www.skunkworks.africa"].includes(origin.origin) ||
      origin.username || origin.password || origin.search || origin.hash) throw new Error("Invalid allowed origin");
  const vault = new URL(env.PRIVATE_PROFILE_KEY_VAULT_URL);
  if (vault.protocol !== "https:" || !/^[a-z0-9-]+\.vault\.azure\.net$/i.test(vault.hostname) ||
      vault.username || vault.password || vault.port || vault.pathname !== "/" || vault.search || vault.hash) throw new Error("Invalid Key Vault URL");
  if (!/^[a-zA-Z0-9-]{1,127}$/.test(env.PRIVATE_PROFILE_SECRET_NAME)) throw new Error("Invalid secret name");
  return {
    tenant: env.PRIVATE_PROFILE_TENANT_ID.toLowerCase(),
    audience: env.PRIVATE_PROFILE_API_AUDIENCE.trim(),
    scope,
    spaClientId: env.PRIVATE_PROFILE_SPA_CLIENT_ID.toLowerCase(),
    allowedObjectId: env.CARINA_ENTRA_OBJECT_ID.toLowerCase(),
    allowedOrigin: origin.origin,
    keyVaultUrl: vault.origin,
    secretName: env.PRIVATE_PROFILE_SECRET_NAME
  };
}

function boundedString(value, max) {
  if (typeof value !== "string") throw new Error("Invalid private profile data");
  const result = value.trim();
  if (!result || result.length > max) throw new Error("Invalid private profile data");
  return result;
}
function stringList(value, maxItems = 15) {
  if (!Array.isArray(value) || value.length > maxItems) throw new Error("Invalid private profile data");
  return value.map((item) => boundedString(item, 200));
}
function records(value, allowedFields) {
  if (!Array.isArray(value) || value.length > 15) throw new Error("Invalid private profile data");
  return value.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("Invalid private profile data");
    return Object.fromEntries(allowedFields.filter((field) => item[field] !== undefined)
      .map((field) => [field, boundedString(item[field], field === "summary" || field === "goal" || field === "actions" ? 1200 : 200)]));
  });
}

// Purpose-built response. Identifier, contact, health, family and unapproved fields never serialize.
export function professionalFields(profile) {
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) throw new Error("Invalid private profile data");
  return {
    displayName: boundedString(profile.displayName, 100),
    title: boundedString(profile.title, 120),
    professionalSummary: boundedString(profile.professionalSummary, 1800),
    workHistory: records(profile.workHistory ?? [], ["role", "organisation", "period", "summary"]),
    education: records(profile.education ?? [], ["qualification", "institution", "period"]),
    skills: stringList(profile.skills ?? []),
    languages: stringList(profile.languages ?? []),
    developmentPlan: records(profile.developmentPlan ?? [], ["area", "goal", "actions"])
  };
}

export function createPrivateProfileHandler({ config, verifyToken, getProfile }) {
  return async function handle(request) {
    if (request.headers.get("origin") !== config.allowedOrigin)
      return { status: 403, jsonBody: { error: "Forbidden" }, headers: noStore };
    const match = /^Bearer\s+([^\s]+)$/i.exec(request.headers.get("authorization") || "");
    if (!match) return { status: 401, jsonBody: { error: "Unauthorised" }, headers: noStore };
    let claims;
    try { claims = await verifyToken(match[1], config); }
    catch { return { status: 401, jsonBody: { error: "Unauthorised" }, headers: noStore }; }
    const scopes = typeof claims.scp === "string" ? claims.scp.split(/\s+/) : [];
    if (typeof claims.tid !== "string" || claims.tid.toLowerCase() !== config.tenant ||
        typeof claims.oid !== "string" || claims.oid.toLowerCase() !== config.allowedObjectId ||
        typeof claims.azp !== "string" || claims.azp.toLowerCase() !== config.spaClientId ||
        !scopes.includes(config.scope))
      return { status: 403, jsonBody: { error: "Forbidden" }, headers: noStore };
    try {
      const profile = professionalFields(await getProfile());
      return { status: 200, jsonBody: profile, headers: { ...noStore, "Content-Type": "application/json; charset=utf-8" } };
    } catch {
      return { status: 503, jsonBody: { error: "Private profile unavailable" }, headers: noStore };
    }
  };
}
